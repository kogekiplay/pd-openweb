const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const fs: typeof import('node:fs') = require('node:fs');
const { tmpdir }: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
// Isolate both the fixture's Git commands and subprocesses reached through the drill.
for (const key of [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
]) {
  delete process.env[key];
}
const { seamRegistryAudit, upstreamMergeDrill, tierOneEntry, tierTwoAssets, loadRoutes } =
  require('./verify-modernization-drills.ts') as import('./verify-modernization-drills').ModernizationDrills;

const root = path.resolve(__dirname, '..');
const fixture = fs.mkdtempSync(path.join(tmpdir(), 'modernization-drills-spec-'));
const gitEnv = {
  ...process.env,
  GIT_OPTIONAL_LOCKS: '0',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.invalid',
};

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: fixture, env: gitEnv, encoding: 'utf8', stdio: 'pipe' }).trim();
}

function write(folder: string, relative: string, content: string): void {
  const filename = path.join(folder, relative);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, content);
}

function objectCounts(): string[] {
  return git('count-objects', '-v')
    .split('\n')
    .filter(line => /^(count|in-pack): /.test(line));
}

try {
  git('init', '--quiet');
  write(fixture, 'src/business.ts', 'baseline\n');
  write(fixture, 'src/nested/deleted.ts', 'old\n');
  write(fixture, 'src/replaced', 'old file\n');
  write(fixture, 'src/replace-directory/old', 'old nested file\n');
  git('add', '.');
  const baseline = git('commit-tree', git('write-tree'), '-m', 'Baseline');
  git('reset', '--hard', baseline);
  const cleanCounts = objectCounts();
  assert.equal(
    upstreamMergeDrill(
      fixture,
      baseline,
      clone => write(clone, 'src/upstream.ts', 'upstream fix\n'),
      clone => assert.ok(fs.existsSync(path.join(clone, 'src/upstream.ts'))),
    ),
    'HEAD',
  );
  assert.deepEqual(objectCounts(), cleanCounts);

  write(fixture, 'docs/desktop-modern-seams.md', '| `src/business.ts` | logic | context | preserve fallback |\n');
  write(fixture, 'src/business.ts', 'current change\n');
  write(fixture, 'src/desktopModern/isolated.ts', '');
  write(fixture, 'tools/diagnostic.ts', '');
  assert.equal(seamRegistryAudit(fixture, baseline), 1);
  write(fixture, 'src/unregistered.ts', '');
  assert.throws(() => seamRegistryAudit(fixture, baseline), /未登记接缝\nsrc\/unregistered\.ts/);
  fs.unlinkSync(path.join(fixture, 'src/unregistered.ts'));

  fs.unlinkSync(path.join(fixture, 'src/nested/deleted.ts'));
  fs.unlinkSync(path.join(fixture, 'src/replaced'));
  write(fixture, 'src/replaced/nested.ts', 'new nested contents\n');
  fs.rmSync(path.join(fixture, 'src/replace-directory'), { recursive: true });
  fs.symlinkSync('business.ts', path.join(fixture, 'src/replace-directory'));
  write(fixture, 'src/nested/staged.ts', 'staged contents\n');
  git('add', 'src/nested/staged.ts');
  write(fixture, 'src/nested/staged.ts', 'post-stage edits\n');
  write(fixture, 'src/nested/untracked.ts', 'untracked contents\n');

  const originalIndex = fs.readFileSync(path.join(fixture, '.git/index'));
  const originalStatus = git('status', '--porcelain');
  const originalWorktrees = git('worktree', 'list', '--porcelain');
  const originalCounts = objectCounts();
  assert.equal(
    upstreamMergeDrill(
      fixture,
      baseline,
      clone => write(clone, 'src/upstream.ts', 'upstream fix\n'),
      clone => {
        const read = (file: string) => fs.readFileSync(path.join(clone, 'src', file), 'utf8');
        assert.equal(read('business.ts'), 'current change\n');
        assert.equal(read('upstream.ts'), 'upstream fix\n');
        assert.equal(read('nested/staged.ts'), 'post-stage edits\n');
        assert.equal(read('nested/untracked.ts'), 'untracked contents\n');
        assert.equal(read('replaced/nested.ts'), 'new nested contents\n');
        assert.equal(fs.readlinkSync(path.join(clone, 'src/replace-directory')), 'business.ts');
        assert.ok(!fs.existsSync(path.join(clone, 'src/nested/deleted.ts')));
        assert.ok(fs.existsSync(path.join(clone, 'src/desktopModern/isolated.ts')));
      },
    ),
    'working tree snapshot',
  );
  assert.deepEqual(objectCounts(), originalCounts, 'A successful merge drill cannot create source objects');
  assert.throws(
    () =>
      upstreamMergeDrill(
        fixture,
        baseline,
        worktree => write(worktree, 'src/business.ts', 'conflicting upstream change\n'),
        () => assert.fail('Conflicting worktree must never pass the source audit'),
      ),
    /上游合并冲突\nsrc\/business\.ts/,
  );
  assert.deepEqual(objectCounts(), originalCounts, 'A conflicting merge cannot create source objects');
  assert.equal(git('worktree', 'list', '--porcelain'), originalWorktrees);
  assert.equal(git('rev-parse', 'HEAD'), baseline);
  assert.deepEqual(fs.readFileSync(path.join(fixture, '.git/index')), originalIndex);
  assert.equal(git('status', '--porcelain'), originalStatus);
  console.log(
    'PASS seam registry and real upstream merges, including staged/deleted/untracked/symlink snapshots and zero source objects',
  );

  const template = (name: string) => fs.readFileSync(path.join(root, 'src/html-templates', name), 'utf8');
  const index = template('index.html');
  const mobile = template('mobile.html');
  const route = loadRoutes(root);
  tierOneEntry(index, mobile, route);
  const wrongDefaultSkin = index.replace(
    "docEl.setAttribute('data-pd-skin', effectiveSkin);",
    "docEl.setAttribute('data-pd-skin', 'pure-minimal');",
  );
  assert.notEqual(wrongDefaultSkin, index);
  assert.throws(() => tierOneEntry(wrongDefaultSkin, mobile, route), /Tier 1 浅色默认皮肤/);
  const wrongLightCanvas = index.replaceAll('background-color: #edf3f9;', 'background-color: #f5f2ec;');
  assert.notEqual(wrongLightCanvas, index);
  assert.throws(() => tierOneEntry(wrongLightCanvas, mobile, route), /Tier 1 浅色默认画布/);
  const wrongDarkCanvas = index.replaceAll('background-color: #0d1117;', 'background-color: #0b0d11;');
  assert.notEqual(wrongDarkCanvas, index);
  assert.throws(() => tierOneEntry(wrongDarkCanvas, mobile, route), /Tier 1 深色默认画布/);
  const staleModern = index.replace("names[n].indexOf('data-pd-') === 0", "names[n].indexOf('data-never-') === 0");
  assert.notEqual(staleModern, index);
  assert.throws(() => tierOneEntry(staleModern, mobile, route), /Tier 1 受保护浅色画布/);
  const unscopedCanvas = index.replace('</style>', 'html { background-color: #edf3f9; }\n</style>');
  assert.throws(() => tierOneEntry(unscopedCanvas, mobile, route), /Tier 1 受保护浅色画布/);
  assert.throws(
    () =>
      tierOneEntry(index, mobile, (url, agent) =>
        url.startsWith('/dashboard') ? '/files/desktop-modern.html' : route(url, agent),
      ),
    /files\/index\.html/,
  );
  console.log('PASS Tier 1 translucent-frost defaults, protected canvases, and unified desktop request routing');

  const build = path.join(fixture, 'build');
  write(
    build,
    'dist/manifest.json',
    JSON.stringify({
      'index-abcd': { js: 'index.js', css: 'pack/9d1f0be.css' },
    }),
  );
  write(build, 'dist/pack/9d1f0be.css', 'desktop stylesheet');
  write(build, 'dist/pack/index.js', 'desktop');
  write(build, 'dist/pack/mobile.css', 'mobile');
  write(build, 'files/staticfiles/favicon.png', 'icon');
  const indexEntry = `
    <head><link rel="stylesheet" href="/dist/pack/9d1f0be.css"></head>
    <script src="/deploy/dist/pack/index.js?test"></script>
    <link rel="preload" as="script" href="/dist/pack/index.js">
    <link rel="icon" href="/favicon.png">
    <img srcset="data:image/gif;base64,R0lGODlh 1x, /favicon.png 2x">
    <script src="https://external.example/sdk.js"></script>
  `;
  write(build, 'files/index.html', indexEntry);
  const mobileEntry = '<link rel="stylesheet" href="https://cdn.example/release/dist/pack/mobile.css">';
  write(build, 'files/mobile.html', mobileEntry);
  assert.deepEqual(tierTwoAssets(build), { index: 3, mobile: 1 });
  write(build, 'files/index.html', `${indexEntry}<script src="/dist/pack/missing.js"></script>`);
  assert.throws(() => tierTwoAssets(build), /index\.html 悬空本地引用 dist\/pack\/missing\.js/);
  write(build, 'files/index.html', indexEntry);
  write(build, 'files/mobile.html', `${mobileEntry}<link rel="stylesheet" href="/dist/pack/9d1f0be.css">`);
  assert.throws(() => tierTwoAssets(build), /mobile\.html 引用桌面资产 dist\/pack\/9d1f0be\.css/);
  write(build, 'files/mobile.html', mobileEntry);
  write(build, 'files/index.html', indexEntry.replace('rel="stylesheet"', 'rel="preload" as="style"'));
  assert.throws(() => tierTwoAssets(build), /index\.html 缺少直接引用的 CSS 资源/);
  write(build, 'files/index.html', indexEntry.replace('<script src=', '<script type="application/json" src='));
  assert.throws(() => tierTwoAssets(build), /index\.html 缺少直接引用的 JS 资源/);
  console.log('PASS Tier 2 direct index assets, dangling resources, and hashed desktop stylesheet leaks');
} finally {
  fs.rmSync(fixture, { recursive: true, force: true });
}
