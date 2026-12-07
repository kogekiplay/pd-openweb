import type { Gate, GateCache } from './gate-cache';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const { execFileSync, spawnSync }: typeof import('node:child_process') = require('node:child_process');
const { createGateCache }: GateCache = require('./gate-cache.ts');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openweb-gate-cache-'));
const stampPath = path.join(root, 'node_modules/.cache/openweb-gate-stamp.json');
// Isolate the fixture from Git hook variables, global ignore rules and caller gate flags.
const looseEnv: NodeJS.ProcessEnv = {
  PATH: process.env['PATH'],
  SystemRoot: process.env['SystemRoot'],
  GIT_CONFIG_GLOBAL: path.join(root, 'empty-gitconfig'),
  GIT_CONFIG_NOSYSTEM: '1',
};
const strictEnv = { ...looseEnv, NODE_OPTIONS: '--unhandled-rejections=strict' };

function writeFile(file: string, content: string): void {
  fs.writeFileSync(path.join(root, file), content);
}

function git(...args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=Gate Fixture', '-c', 'user.email=fixture@example.test', ...args], {
    cwd: root,
    env: looseEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function fixtureTree(parent?: string): string {
  git('add', '-A');
  const tree = git('write-tree');
  const commit = git('commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', 'Gate cache fixture');
  git('update-ref', 'HEAD', commit);
  return commit;
}

try {
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.mkdirSync(path.join(root, 'node_modules'));
  writeFile('.gitignore', 'node_modules/\nbuild/\n');
  writeFile('package.json', '{}\n');
  writeFile('bun.lock', 'fixture lock\n');
  writeFile('tracked.txt', 'original\n');
  fs.copyFileSync(path.join(__dirname, 'gate-cache.ts'), path.join(root, 'scripts/gate-cache.ts'));
  git('init', '--quiet');
  const initial = fixtureTree();
  let time = Date.now();
  const normal = createGateCache(root, looseEnv, () => time);
  const strict = createGateCache(root, strictEnv, () => time);
  const production = createGateCache(root, { ...looseEnv, NODE_ENV: 'production' }, () => time);

  assert.equal(normal.check('specs'), false);
  assert.ok(normal.write('specs'));
  assert.ok(normal.check('specs'));
  assert.equal(production.check('specs'), false, 'Direct spec runs still bind their NODE_ENV');
  assert.equal(strict.check('specs'), false, 'Default results cannot satisfy strict rejection handling');
  assert.equal(normal.check('typecheck'), false, 'A behaviour result cannot satisfy the typecheck gate');
  assert.ok(production.write('typecheck'));
  assert.ok(normal.check('typecheck'), 'A production typecheck stamp is valid when NODE_ENV is unset');
  assert.ok(strict.write('specs'));
  assert.ok(normal.write('specs'), 'A later default write preserves the stronger stamp');
  assert.ok(strict.check('specs'));
  assert.ok(normal.check('specs'));
  assert.ok(normal.check('typecheck'));
  assert.ok(strict.write('typecheck') && normal.check('typecheck'));
  assert.ok(normal.write('typecheck') && strict.check('typecheck'));
  const withOptions = (NODE_OPTIONS: string) => createGateCache(root, { ...looseEnv, NODE_OPTIONS }, () => time);
  assert.ok(withOptions('  --unhandled-rejections=strict ').check('typecheck'));
  const warnThenStrict = withOptions('--unhandled-rejections=warn --unhandled-rejections=strict');
  const strictThenWarn = withOptions('--unhandled-rejections=strict --unhandled-rejections=warn');
  assert.equal(warnThenStrict.check('typecheck'), false);
  assert.equal(strictThenWarn.check('typecheck'), false);
  assert.ok(warnThenStrict.write('typecheck'));
  assert.equal(strictThenWarn.check('typecheck'), false);
  assert.ok(strictThenWarn.write('typecheck'));
  assert.equal(warnThenStrict.check('typecheck'), false);
  assert.ok(normal.write('typecheck'));

  const before = fs.readFileSync(stampPath, 'utf8');
  const disabledCases: Array<[Gate, NodeJS.ProcessEnv]> = [
    ['specs', { NO_GATE_CACHE: '1' }],
    ['specs', { GATE_CACHE: '0' }],
    ['specs', { SKIP_TESTS: '1' }],
    ['specs', { WAVE20_VERIFY_BUNDLES: '1' }],
    ['specs', { PRINT_BEFORE_SOURCE: '/mutable/reference' }],
    ['specs', { HAP755_TEST_REV: 'refs/heads/baseline' }],
    ['typecheck', { STRICT_DEBT_BASE_REF: 'refs/heads/baseline' }],
  ];
  for (const [gate, disabled] of disabledCases) {
    const cache = createGateCache(root, { ...looseEnv, ...disabled }, () => time);
    assert.equal(cache.check(gate), false);
    assert.equal(cache.write(gate), false);
    assert.equal(fs.readFileSync(stampPath, 'utf8'), before);
  }

  const snapshot = normal.currentKey('specs');
  writeFile('tracked.txt', 'local edit\n');
  assert.equal(normal.check('specs'), false);
  assert.equal(normal.write('specs'), false);
  git('add', 'tracked.txt');
  assert.equal(normal.check('specs'), false, 'A staged edit is still a dirty tree');
  git('restore', '--source=HEAD', '--staged', '--worktree', 'tracked.txt');
  writeFile('untracked.txt', 'local addition\n');
  assert.equal(normal.check('typecheck'), false);
  assert.equal(normal.write('typecheck'), false);
  fs.unlinkSync(path.join(root, 'untracked.txt'));
  assert.equal(fs.readFileSync(stampPath, 'utf8'), before);
  assert.ok(normal.check('specs'));

  fs.mkdirSync(path.join(root, 'build/dist'), { recursive: true });
  assert.ok(normal.check('specs'), 'Creating release assets preserves an existing specs stamp');
  assert.ok(strict.write('specs'), 'Specs can write a stamp with release assets present');
  assert.ok(strict.check('specs'));
  assert.ok(normal.check('typecheck'));
  fs.rmSync(path.join(root, 'build'), { recursive: true });

  writeFile('tracked.txt', 'new committed tree\n');
  fixtureTree(initial);
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '');
  assert.notEqual(normal.currentKey('specs'), snapshot);
  assert.equal(normal.check('specs'), false);
  assert.equal(normal.write('specs', snapshot), false, 'A gate cannot stamp a different tree than it started on');
  assert.ok(strict.write('specs'));

  writeFile('node_modules/.install-stamp', 'dependency environment A\n');
  assert.equal(normal.check('specs'), false);
  assert.ok(strict.write('specs'));
  writeFile('node_modules/.install-stamp', 'dependency environment B\n');
  assert.equal(normal.check('specs'), false);
  assert.ok(strict.write('specs'));

  time += 6 * 60 * 60 * 1000 - 1;
  assert.ok(strict.check('specs'));
  time++;
  assert.equal(strict.check('specs'), false, 'TTL expires at six hours');

  const overridden = createGateCache(root, {
    ...looseEnv, NODE_OPTIONS: '--unhandled-rejections=strict --unhandled-rejections=warn',
  }, () => time);
  assert.ok(overridden.write('specs'));
  assert.equal(JSON.parse(fs.readFileSync(stampPath, 'utf8')).specs.strictRejections, false);
  assert.equal(strict.check('specs'), false);

  const cli = (args: string[], env = looseEnv) => spawnSync(process.execPath, ['scripts/gate-cache.ts', ...args], {
    cwd: root, env, encoding: 'utf8',
  });
  fs.writeFileSync(stampPath, '{ truncated');
  const miss = cli(['check', 'specs']);
  assert.equal(miss.status, 1);
  assert.equal(miss.stdout + miss.stderr, '');
  assert.equal(cli(['write', 'specs'], strictEnv).status, 0);
  for (const env of [looseEnv, strictEnv]) {
    const hit = cli(['check', 'specs'], env);
    assert.equal(hit.status, 0);
    assert.match(hit.stdout, /specs .*命中/);
  }
  assert.deepEqual(fs.readdirSync(path.dirname(stampPath)), ['openweb-gate-stamp.json']);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

console.log('Gate stamp cleanliness, dependencies, rejection mode, expiry and CLI passed');
