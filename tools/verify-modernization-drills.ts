const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const { load }: typeof import('cheerio') = require('cheerio');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const { runInNewContext }: typeof import('node:vm') = require('node:vm');

const UPSTREAM_BASELINE = 'd3866c315';
const UPSTREAM_EDITS = [
  ['src/pages/AppHomepage/Dashboard/index.tsx', '({ noCache } = {}) =>', '({ noCache = false } = {}) =>'],
  ['src/pages/Admin/homePage/index.tsx', 'effectiveVectorKnowledgeCount || 0', 'effectiveVectorKnowledgeCount ?? 0'],
  [
    'src/pages/worksheet/common/recordInfo/RecordInfoWrapper.tsx',
    'viewId = res.viewId;',
    'viewId = res.viewId || viewId;',
  ],
  ['src/pages/worksheet/components/WorksheetTable/index.tsx', 'debounceTime: 0,', 'debounceTime: 16,'],
] as const;

const gitEnvironment = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
for (const key of [
  'GIT_DIR',
  'GIT_COMMON_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_PREFIX',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_QUARANTINE_PATH',
]) {
  delete gitEnvironment[key];
}

function git(cwd: string, args: string[], env = gitEnvironment, input?: string): string {
  return execFileSync('git', args, { cwd, env, input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: 'pipe' });
}

function seamRegistryAudit(root: string, baseline = UPSTREAM_BASELINE): number {
  const registry = fs.readFileSync(path.join(root, 'docs/desktop-modern-seams.md'), 'utf8');
  const registered = new Set([...registry.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map(match => match[1]));
  const changed = new Set(
    [
      ...git(root, ['diff', '--no-renames', '--name-only', '-z', baseline, '--']).split('\0'),
      ...git(root, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
    ].filter(name => name && !/^(src\/desktopModern|tools|docs)\//.test(name)),
  );
  const missing = [...changed].filter(name => !registered.has(name)).sort();
  if (missing.length) throw new Error(`未登记接缝\n${missing.join('\n')}`);
  return changed.size;
}

function auditProtectedSources(root: string, dependencies: string): void {
  execFileSync(
    process.execPath,
    [path.join(root, 'tools/audit-webview-compat.ts'), '--source-protected', '--unidirectional'],
    {
      cwd: root,
      env: { ...process.env, NODE_PATH: [dependencies, process.env.NODE_PATH].filter(Boolean).join(path.delimiter) },
      stdio: 'inherit',
    },
  );
}

function worktreeFile(root: string, name: string): import('node:fs').Stats | undefined {
  const parts = name.split('/');
  let directory = root;
  for (const part of parts.slice(0, -1)) {
    directory = path.join(directory, part);
    if (!fs.lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) return undefined;
  }
  const stat = fs.lstatSync(path.join(directory, parts.at(-1)), { throwIfNoEntry: false });
  return stat?.isFile() || stat?.isSymbolicLink() ? stat : undefined;
}

function copyWorktreeChanges(root: string, clone: string, head: string): void {
  const names = new Set([
    ...git(root, ['diff', '--no-renames', '--name-only', '-z', head, '--']).split('\0'),
    ...git(root, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
  ]);
  names.delete('');
  const changes = [...names].map(name => ({ name, stat: worktreeFile(root, name) }));
  // Remove old files first so a file can become a directory, or the other way around.
  for (const { name, stat } of changes) {
    if (!stat && worktreeFile(clone, name)) fs.unlinkSync(path.join(clone, name));
  }
  for (const { name, stat } of changes) {
    if (!stat) continue;
    const source = path.join(root, name);
    const target = path.join(clone, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.rmSync(target, { force: true, recursive: true });
    if (stat.isSymbolicLink()) {
      fs.symlinkSync(fs.readlinkSync(source), target);
    } else {
      fs.copyFileSync(source, target);
      fs.chmodSync(target, stat.mode & 0o777);
    }
  }
}

function upstreamMergeDrill(
  root: string,
  baseline: string,
  patch: (clone: string) => void,
  verify: (clone: string) => void,
): 'HEAD' | 'working tree snapshot' {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'modernization-merge-'));
  const clone = path.join(temp, 'repo');
  const isolated = ['-c', `core.hooksPath=${path.join(temp, 'hooks')}`, '-c', 'rerere.enabled=false'];
  const identity = {
    ...gitEnvironment,
    GIT_AUTHOR_NAME: 'Modernization Drill',
    GIT_AUTHOR_EMAIL: 'modernization-drill@example.invalid',
    GIT_COMMITTER_NAME: 'Modernization Drill',
    GIT_COMMITTER_EMAIL: 'modernization-drill@example.invalid',
  };
  try {
    const head = git(root, ['rev-parse', 'HEAD']).trim();
    const base = git(root, ['rev-parse', '--verify', `${baseline}^{commit}`]).trim();
    // Shared clones borrow source objects via alternates. Every new object and ref belongs to the clone.
    git(temp, [...isolated, 'clone', '--quiet', '--shared', '--no-checkout', '--', root, clone]);
    git(clone, [...isolated, 'checkout', '--quiet', '--detach', head]);
    copyWorktreeChanges(root, clone, head);
    git(clone, ['add', '-A', '-f', '--', '.']);
    const snapshotTree = git(clone, ['write-tree']).trim();
    const dirty = snapshotTree !== git(clone, ['rev-parse', `${head}^{tree}`]).trim();
    const current = dirty
      ? git(
          clone,
          ['commit-tree', snapshotTree, '-p', head],
          identity,
          'Working tree snapshot for modernization drill\n',
        ).trim()
      : head;

    git(clone, [...isolated, 'checkout', '--quiet', '--force', '--detach', base]);
    patch(clone);
    git(clone, ['add', '-A', '--', '.']);
    const upstreamTree = git(clone, ['write-tree']).trim();
    assert.notEqual(upstreamTree, git(clone, ['rev-parse', `${base}^{tree}`]).trim(), '模拟上游补丁为空');
    const upstream = git(
      clone,
      ['commit-tree', upstreamTree, '-p', base],
      identity,
      'Synthetic upstream patch\n',
    ).trim();
    git(clone, [...isolated, 'reset', '--hard', upstream]);
    try {
      git(clone, [...isolated, 'merge', '--no-commit', '--no-ff', '--no-autostash', current], identity);
    } catch (error) {
      const unresolved = git(clone, ['diff', '--name-only', '--diff-filter=U']).trim();
      if (unresolved) throw new Error(`上游合并冲突\n${unresolved}`, { cause: error });
      throw error;
    }
    verify(clone);
    return dirty ? 'working tree snapshot' : 'HEAD';
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function patchUpstream(worktree: string): void {
  for (const [name, before, after] of UPSTREAM_EDITS) {
    const filename = path.join(worktree, name);
    const text = fs.readFileSync(filename, 'utf8');
    assert.equal(text.split(before).length, 2, `模拟上游补丁必须唯一命中 ${name}`);
    fs.writeFileSync(filename, text.replace(before, after));
  }
}

type Route = (startUrl: string, userAgent: string) => string;

function loadRoutes(root: string): Route {
  const { createRequestHandlers } = require(path.join(root, 'CI/serve.ts'));
  const handle = createRequestHandlers();
  return (url, userAgent) => {
    for (let i = 0; i < 6; i++) {
      const req = { url, headers: { 'user-agent': userAgent } };
      let location: string | undefined;
      let served = false;
      handle(
        req,
        {
          writeHead(status: number, headers: { Location?: string }) {
            if (status >= 300 && status < 400) location = headers.Location;
          },
          end() {},
        },
        () => {
          served = true;
        },
      );
      if (served) return req.url;
      if (!location) break;
      url = location;
    }
    throw new Error(`CI/serve.ts 未交付 HTML：${url}`);
  };
}

function prePaint(
  html: string,
  pathname: string,
  userAgent: string,
  mode: string,
  initial: Record<string, string>,
) {
  const attrs = new Map(Object.entries(initial));
  const window: { self?: unknown; top?: unknown } = {};
  window.self = window.top = window;
  const $ = load(html);
  const inline = $('head script:not([src])').toArray();
  const location = { pathname, hash: '' };
  for (const script of inline) {
    runInNewContext(
      $(script).text(),
      {
        document: {
          documentElement: {
            getAttributeNames: () => [...attrs.keys()],
            removeAttribute: (name: string) => attrs.delete(name),
            setAttribute: (name: string, value: string) => attrs.set(name, value),
          },
        },
        location,
        window,
        navigator: { userAgent },
        localStorage: { themeMode: mode, getItem: () => null },
      },
      { timeout: 1000 },
    );
  }
  // Match the active first-paint background declarations against the resulting HTML attributes.
  for (const [name, value] of attrs) $('html').attr(name, value);
  const rules = $('head style').text().matchAll(/([^{}]+)\{\s*background-color:\s*([^;]+);/g);
  const matched = [...rules].filter(([, selector]) => $('html').is(selector.trim()));
  // First-paint background rules use html with zero or more attribute selectors.
  const specificity = (selector: string) => (selector.match(/\[/g) ?? []).length;
  const canvas = matched.sort((a, b) => specificity(a[1]) - specificity(b[1])).at(-1)?.[2];
  return { attrs: Object.fromEntries(attrs), canvas };
}

function tierOneEntry(index: string, mobile: string, route: Route): void {
  const desktopUA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/128.0.0.0';
  const mobileUA = 'Mozilla/5.0 (iPhone) Mobile Safari/604.1';
  assert.equal(route('/dashboard', desktopUA), '/files/index.html');
  assert.equal(route('/desktop-modern?tab=1', desktopUA), '/files/index.html');
  assert.equal(route('/desktop-modern.html?tab=1', mobileUA), '/files/mobile.html');
  assert.equal(load(index)('script[src]').last().attr('src'), 'webpack[index]?src/router/');
  assert.equal(load(mobile)('script[src]').last().attr('src'), 'webpack[singleExtractModules]?src/pages/Mobile/index.tsx');
  assert.doesNotMatch(mobile, /data-pd-|desktop[/-]?modern/i, 'Tier 1 移动入口隔离');

  const light = prePaint(index, '/dashboard', desktopUA, 'light', {});
  assert.equal(light.attrs['data-pd-desktop'], '1', 'Tier 1 开启桌面入口');
  assert.equal(light.attrs['data-pd-skin'], 'translucent-frost', 'Tier 1 浅色默认皮肤');
  assert.equal(light.canvas, '#edf3f9', 'Tier 1 浅色默认画布');
  const dark = prePaint(index, '/dashboard', desktopUA, 'dark', {});
  assert.equal(dark.attrs['data-pd-skin'], 'translucent-frost', 'Tier 1 深色默认皮肤');
  assert.equal(dark.canvas, '#0d1117', 'Tier 1 深色默认画布');
  const stale = {
    'data-pd-desktop': '1',
    'data-pd-skin': 'translucent-frost',
    'data-pd-density': 'compact',
    'data-pd-radius': 'rounded',
    'data-pd-motion': 'reduced',
    'data-pd-unknown': '1',
  };
  for (const [pathname, ua] of [['/print/1', desktopUA], ['/dashboard', mobileUA]]) {
    assert.deepEqual(prePaint(index, pathname, ua, 'light', stale), { attrs: {}, canvas: undefined }, 'Tier 1 受保护浅色画布');
    assert.deepEqual(
      prePaint(index, pathname, ua, 'dark', stale),
      { attrs: { 'data-theme': 'dark' }, canvas: '#161616' },
      'Tier 1 受保护深色画布',
    );
  }
}

const BUILD_ORIGIN = 'https://modernization-drill.invalid';
const RESOURCE_LINKS = new Set([
  'stylesheet',
  'preload',
  'modulepreload',
  'prefetch',
  'icon',
  'manifest',
  'apple-touch-icon',
  'apple-touch-icon-precomposed',
  'mask-icon',
]);

function localBuildPath(reference: string, base: URL): string | undefined {
  const url = new URL(reference, base);
  if (!/^https?:$/.test(url.protocol)) return undefined;
  const pathname = path.posix.normalize(`/${decodeURIComponent(url.pathname).replaceAll('\\', '/')}`);
  const mount = /(?:^|\/)(dist|files|staticfiles)\/(.+)$/.exec(pathname);
  if (mount) return `${mount[1] === 'staticfiles' ? 'files/staticfiles' : mount[1]}/${mount[2]}`;
  if (url.origin !== BUILD_ORIGIN) return undefined;
  if (/^\/favicon[^/]*$/.test(pathname)) return `files/staticfiles${pathname}`;
  return `files${pathname}`;
}

function srcSetReferences(srcset = ''): string[] {
  const refs: string[] = [];
  let rest = srcset;
  while ((rest = rest.replace(/^[\s,]+/, ''))) {
    const url = /^\S+/.exec(rest)![0];
    refs.push(url.replace(/,+$/, ''));
    rest = rest.slice(url.length);
    // URL tokens can contain commas (for example data URLs). Only skip descriptors when there was no trailing delimiter.
    if (!url.endsWith(',')) rest = rest.replace(/^[^,]*/, '');
  }
  return refs;
}

function localResources(html: string, name: string, kind?: 'js' | 'css'): Set<string> {
  const $ = load(html);
  const pageUrl = new URL(`/${name}`, BUILD_ORIGIN);
  const href = $('base[href]').first().attr('href');
  const base = href ? new URL(href, pageUrl) : pageUrl;
  const files = new Set<string>();
  const selector = kind === 'js'
    ? 'script[src]:not([nomodule])'
    : kind === 'css'
      ? 'head link[rel="stylesheet"]:not([disabled]):not([onload])'
      : 'script[src], link[href], img, input[type=image][src], audio[src], video, source, track[src], iframe[src], embed[src], object[data]';
  for (const { attribs, name: tag } of $(selector).toArray()) {
    if (kind === 'js' && !/^(?:module|(?:text|application)\/(?:java|ecma)script)?$/i.test(attribs.type?.trim() ?? '')) {
      continue;
    }
    if (kind === 'css' && !/^(?:screen|all)?$/i.test(attribs.media?.trim() ?? '')) continue;
    if (
      tag === 'link' &&
      !(attribs.rel ?? '')
        .toLowerCase()
        .split(/\s+/)
        .some(rel => RESOURCE_LINKS.has(rel))
    )
      continue;
    const references = [attribs.src, attribs.poster, tag === 'link' ? attribs.href : attribs.data];
    for (const ref of [...references, ...srcSetReferences(attribs.srcset ?? attribs.imagesrcset)]) {
      const reference = ref?.trim();
      if (!reference || reference.startsWith('#')) continue;
      const filename = localBuildPath(reference, base);
      if (filename) files.add(filename);
    }
  }
  return files;
}

function tierTwoAssets(build: string): { index: number; mobile: number } {
  const manifest: Record<string, { js?: string; css?: string }> = JSON.parse(
    fs.readFileSync(path.join(build, 'dist/manifest.json'), 'utf8'),
  );
  const desktopEntries = Object.entries(manifest).filter(([name]) => /^index-[0-9a-f]+$/.test(name));
  assert.equal(desktopEntries.length, 1, 'Tier 2 主站 manifest 必须包含唯一 index-<hash> 入口');
  const [[name, entry]] = desktopEntries;
  const indexHtml = fs.readFileSync(path.join(build, 'files/index.html'), 'utf8');
  const desktopFiles = new Set<string>();
  for (const kind of ['js', 'css'] as const) {
    const ref = entry?.[kind];
    assert.ok(typeof ref === 'string' && ref, `Tier 2 ${name} 缺少 ${kind.toUpperCase()} manifest 路径`);
    const base = new URL(/^(?:\.\/)?pack\//.test(ref) ? '/dist/' : '/dist/pack/', BUILD_ORIGIN);
    const filename = localBuildPath(ref, base);
    const direct = localResources(indexHtml, 'index.html', kind);
    assert.ok(filename && direct.has(filename), `Tier 2 index.html 缺少直接引用的 ${kind.toUpperCase()} 资源 ${ref}`);
    desktopFiles.add(filename);
  }
  const checkedResources = (page: string, html: string): number => {
    const resources = localResources(html, page);
    assert.ok(resources.size, `Tier 2 ${page} 缺少本地资源`);
    for (const filename of resources) {
      if (page === 'mobile.html' && desktopFiles.has(filename)) {
        throw new Error(`Tier 2 ${page} 引用桌面资产 ${filename}`);
      }
      if (!fs.statSync(path.join(build, filename), { throwIfNoEntry: false })?.isFile()) {
        throw new Error(`Tier 2 ${page} 悬空本地引用 ${filename}`);
      }
    }
    return resources.size;
  };
  const mobileHtml = fs.readFileSync(path.join(build, 'files/mobile.html'), 'utf8');
  assert.doesNotMatch(mobileHtml, /data-pd-|desktop[/-]?modern/i, 'Tier 2 移动入口隔离');
  return { index: checkedResources('index.html', indexHtml), mobile: checkedResources('mobile.html', mobileHtml) };
}

function main(root: string): void {
  const count = seamRegistryAudit(root);
  const dependencies = path.join(root, 'node_modules');
  auditProtectedSources(root, dependencies);
  console.log(`PASS 接缝登记审计（${count} 个路径，${UPSTREAM_BASELINE} 至当前工作树）`);

  const snapshot = upstreamMergeDrill(root, UPSTREAM_BASELINE, patchUpstream, worktree => {
    auditProtectedSources(worktree, dependencies);
  });
  console.log(`PASS 上游合并演练（${snapshot}，${UPSTREAM_EDITS.length} 个业务文件，0 冲突）`);

  const template = (name: string) => fs.readFileSync(path.join(root, 'src/html-templates', name), 'utf8');
  tierOneEntry(template('index.html'), template('mobile.html'), loadRoutes(root));
  console.log('PASS Tier 1（统一桌面入口、书签重定向与受保护宿主首屏隔离）');

  const build = path.join(root, 'build');
  if (!fs.existsSync(build)) {
    console.log('SKIP Tier 2（build/ 不存在）');
    return;
  }
  const resources = tierTwoAssets(build);
  console.log(`PASS Tier 2（桌面 ${resources.index} 个、移动 ${resources.mobile} 个直接本地资源，0 悬空）`);
}

if (require.main === module) {
  try {
    main(path.resolve(__dirname, '..'));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

module.exports = { seamRegistryAudit, upstreamMergeDrill, tierOneEntry, tierTwoAssets, loadRoutes };
export type ModernizationDrills = {
  seamRegistryAudit: typeof seamRegistryAudit;
  upstreamMergeDrill: typeof upstreamMergeDrill;
  tierOneEntry: typeof tierOneEntry;
  tierTwoAssets: typeof tierTwoAssets;
  loadRoutes: typeof loadRoutes;
};
