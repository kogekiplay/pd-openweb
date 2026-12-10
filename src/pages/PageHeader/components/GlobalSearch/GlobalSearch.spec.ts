const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { installRequireHook, transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness =
  require('../../../../../scripts/spec-harness.ts');

installRequireHook();

const g = globalThis as Record<string, unknown>;
if (typeof g['location'] === 'undefined') {
  g['location'] = { origin: 'https://example.test', pathname: '/', search: '', hash: '', href: 'https://example.test/' };
}
if (typeof g['window'] === 'undefined') {
  g['window'] = {
    location: g['location'],
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
  };
}
if (typeof g['document'] === 'undefined') {
  g['document'] = {
    documentElement: {},
    body: { classList: { add: () => {}, remove: () => {} } },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}
if (typeof g['navigator'] === 'undefined') {
  g['navigator'] = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' };
}
if (typeof g['md'] === 'undefined') {
  g['md'] = { global: { Account: { projects: [], isPortal: false }, Config: {} } };
}

const { buildGlobalSearchUrl, RequestSequenceGuard } = require('../../../globalSearch/utils.ts') as {
  buildGlobalSearchUrl: (params?: { searchKey?: string | null; searchType?: string | null; appId?: string | null }) => string;
  RequestSequenceGuard: new () => { next: () => number; isLatest: (token: number) => boolean; invalidate: () => void };
};

const {
  buildQuickCommands,
  clearSearchHistory,
  GLOBAL_SEARCH_HISTORY_KEY,
  isMacPlatform,
  readSearchHistory,
  saveSearchHistory,
  shouldCommitSearchOnInput,
  stepActiveIndex,
} = require('./paletteUtils.ts') as typeof import('./paletteUtils');

const Module: any = require('module');
const origLoad = Module._load;
Module._load = function (request: string, parent: unknown, isMain: boolean) {
  if (request === 'src/pages/Portal/util.js') {
    return { compatibleWorksheetRoute: () => {} };
  }
  if (request === './navigateTo' && String((parent as any)?.filename || '').endsWith('globalEvents.ts')) {
    return { navigateTo: () => {} };
  }
  if (request === 'src/utils/platform/theme/themeStorage') {
    return {
      getStoredThemeMode: () => 'light',
      hasStoredThemeMode: () => false,
      setStoredThemeMode: () => {},
    };
  }
  return origLoad.apply(this, arguments);
};

let globalEventsMod: {
  buildGlobalSearchMatchFromPathname: (pathname: string) => { params: { appId?: string } };
  isEditableShortcutTarget: (target: unknown) => boolean;
  resolveGlobalSearchShortcut: (event: Record<string, unknown>, options?: Record<string, unknown>) => 'toggle' | 'open' | null;
};
try {
  globalEventsMod = require('../../../../router/globalEvents.ts');
} finally {
  Module._load = origLoad;
}
const { buildGlobalSearchMatchFromPathname, isEditableShortcutTarget, resolveGlobalSearchShortcut } = globalEventsMod;

// 1. URL 编码回归：特殊字符 A&B #1 绝不被截断
{
  const encoded = buildGlobalSearchUrl({ searchKey: 'A&B #1' });
  assert.equal(encoded, '/search?search_key=A%26B%20%231');
  const parsed = new URL(`https://example.test${encoded}`);
  assert.equal(parsed.searchParams.get('search_key'), 'A&B #1');

  const withTypeAndApp = buildGlobalSearchUrl({
    searchKey: '合同=2026&甲#乙?',
    searchType: 'record',
    appId: 'app_01',
  });
  const parsed2 = new URL(`https://example.test${withTypeAndApp}`);
  assert.equal(parsed2.searchParams.get('search_key'), '合同=2026&甲#乙?');
  assert.equal(parsed2.searchParams.get('search_type'), 'record');
  assert.equal(parsed2.searchParams.get('appId'), 'app_01');

  assert.equal(buildGlobalSearchUrl({ searchKey: '' }), '/search?search_key=');
}

// 2. 请求序号防竞态（慢响应绝不覆盖新关键词）
{
  const guard = new RequestSequenceGuard();
  const seqA = guard.next();
  assert.equal(guard.isLatest(seqA), true);

  const seqAB = guard.next();
  assert.equal(guard.isLatest(seqA), false, '旧请求回包必须被丢弃');
  assert.equal(guard.isLatest(seqAB), true, '最新请求回包必须被接受');

  guard.invalidate();
  assert.equal(guard.isLatest(seqAB), false, '清空或卸载后所有在途请求必须失效');
}

// 3. 零输入命令面板 + IME 组合态 + 键盘索引循环 + 搜索历史存储
{
  assert.equal(shouldCommitSearchOnInput(true), false, 'IME 组合输入期间不得提交查询');
  assert.equal(shouldCommitSearchOnInput(false), true, '非 IME 组合态应立即提交查询');

  const lightCmds = buildQuickCommands('light');
  assert.deepEqual(
    lightCmds.map(c => c.id),
    ['dashboard', 'my-apps', 'my-process', 'toggle-theme'],
  );
  assert.equal(lightCmds.find(c => c.id === 'dashboard')?.path, '/dashboard');
  assert.equal(lightCmds.find(c => c.id === 'my-apps')?.path, '/app/my');
  assert.equal(lightCmds.find(c => c.id === 'my-process')?.path, '/myprocess');
  assert.equal(lightCmds.find(c => c.id === 'toggle-theme')?.nextThemeMode, 'dark');

  const darkCmds = buildQuickCommands('dark');
  assert.equal(darkCmds.find(c => c.id === 'toggle-theme')?.nextThemeMode, 'light');

  assert.equal(stepActiveIndex(-1, 0, 'next'), -1);
  assert.equal(stepActiveIndex(-1, 4, 'next'), 0);
  assert.equal(stepActiveIndex(0, 4, 'next'), 1);
  assert.equal(stepActiveIndex(3, 4, 'next'), 0);
  assert.equal(stepActiveIndex(-1, 4, 'prev'), 3);
  assert.equal(stepActiveIndex(0, 4, 'prev'), 3);
  assert.equal(stepActiveIndex(2, 4, 'prev'), 1);

  assert.equal(isMacPlatform('MacIntel'), true);
  assert.equal(isMacPlatform('Win32'), false);

  const map = new Map<string, string>();
  const fakeStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };

  map.set(GLOBAL_SEARCH_HISTORY_KEY, '{broken-json');
  assert.deepEqual(readSearchHistory(fakeStorage), []);

  saveSearchHistory('  ', fakeStorage);
  assert.deepEqual(readSearchHistory(fakeStorage), []);

  for (const kw of ['一', '二', '三', '四', '五', '六']) {
    saveSearchHistory(kw, fakeStorage);
  }
  assert.deepEqual(readSearchHistory(fakeStorage), ['六', '五', '四', '三', '二']);
  saveSearchHistory('三', fakeStorage);
  assert.deepEqual(readSearchHistory(fakeStorage), ['三', '六', '五', '四', '二']);

  clearSearchHistory(fakeStorage);
  assert.deepEqual(readSearchHistory(fakeStorage), []);
}

// 4. 全局快捷键 Cmd+K / Ctrl+K 与非输入态 F（含 IME/编辑态/移动端屏蔽）
{
  const inputTarget = { tagName: 'INPUT', isContentEditable: false };
  const textareaTarget = { tagName: 'TEXTAREA', isContentEditable: false };
  const selectTarget = { tagName: 'SELECT', isContentEditable: false };
  const editableTarget = { tagName: 'DIV', isContentEditable: true };
  const divTarget = { tagName: 'DIV', isContentEditable: false };

  assert.equal(isEditableShortcutTarget(inputTarget), true);
  assert.equal(isEditableShortcutTarget(textareaTarget), true);
  assert.equal(isEditableShortcutTarget(selectTarget), true);
  assert.equal(isEditableShortcutTarget(editableTarget), true);
  assert.equal(isEditableShortcutTarget(divTarget), false);

  // Cmd+K / Ctrl+K 在输入框内也应切换打开/关闭
  assert.equal(resolveGlobalSearchShortcut({ key: 'k', metaKey: true, target: inputTarget }), 'toggle');
  assert.equal(resolveGlobalSearchShortcut({ key: 'K', ctrlKey: true, target: divTarget }), 'toggle');
  assert.equal(resolveGlobalSearchShortcut({ key: 'k', metaKey: true, shiftKey: true, target: divTarget }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'k', metaKey: true, isComposing: true, target: divTarget }), null);

  // 裸 F 仅在非输入态生效
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: divTarget }), 'open');
  assert.equal(resolveGlobalSearchShortcut({ key: 'F', target: divTarget }), 'open');
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: inputTarget }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: textareaTarget }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: editableTarget }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: divTarget }, { hasEditingCell: true }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', ctrlKey: true, target: divTarget }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: divTarget }, { isMobile: true }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: divTarget }, { isPortal: true }), null);
  assert.equal(resolveGlobalSearchShortcut({ key: 'f', target: divTarget }, { isPublicApp: true }), null);

  // 路由上下文解析
  assert.deepEqual(buildGlobalSearchMatchFromPathname('/dashboard'), { params: {} });
  assert.deepEqual(buildGlobalSearchMatchFromPathname('/app/my'), { params: {} });
  assert.deepEqual(buildGlobalSearchMatchFromPathname('/app/lib'), { params: {} });
  assert.deepEqual(buildGlobalSearchMatchFromPathname('/app/64f1abc/64f2def/64f3ghi'), {
    params: { appId: '64f1abc' },
  });
}

// 5. 架构护栏：懒加载、独立 Root 宿主、微透无反杀、Dashboard 零 backdrop-filter
{
  const repoRoot = path.resolve(__dirname, '../../../../..');
  const globalEventsSrc = fs.readFileSync(path.join(repoRoot, 'src/router/globalEvents.ts'), 'utf8');
  assert.match(globalEventsSrc, /launchGlobalSearch\(\{ match \}, action\)/);
  const launchSource = fs.readFileSync(path.join(__dirname, 'launch.ts'), 'utf8');
  assert.match(launchSource, /import\(['"]\.\/index['"]\)/);
  assert.doesNotMatch(launchSource, /^\s*import\s+[^'"\n]+from ['"]\.\/index['"]/m);

  const globalSearchEntrySrc = fs.readFileSync(path.join(__dirname, 'index.tsx'), 'utf8');
  assert.match(globalSearchEntrySrc, /AppIconTile/);

  const allContentSrc = fs.readFileSync(
    path.join(repoRoot, 'src/pages/globalSearch/containers/GlobalSearchAllContent.tsx'),
    'utf8',
  );
  assert.match(allContentSrc, /\},\s*200\);/, 'GlobalSearchAllContent 防抖应收敛为 200ms');
  assert.match(allContentSrc, /new RequestSequenceGuard\(\)/);

  const frostLess = fs.readFileSync(path.join(repoRoot, 'src/desktopModern/styles/frost.less'), 'utf8');
  assert.match(frostLess, /\.ant-modal-container[\s\S]*background:\s*transparent\s*!important;/);
  assert.match(frostLess, /\.ant-drawer\s+\.ant-drawer-header[\s\S]*background:\s*transparent\s*!important;/);

  const dashboardLess = fs.readFileSync(path.join(repoRoot, 'src/desktopModern/styles/dashboard.less'), 'utf8');
  const dashboardLessNoComments = dashboardLess.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.strictEqual(/backdrop-filter\s*:/i.test(dashboardLess), false, 'dashboard.less 严禁启用 backdrop-filter');
  assert.strictEqual(
    /\btransform\s*:/i.test(dashboardLessNoComments),
    false,
    'dashboard.less 严禁启用 transform（避免为内部 SortableList position: fixed 拖动浮层创建新包含块）',
  );
  assert.match(dashboardLess, /--pd-frost-surface/);
  assert.match(dashboardLess, /--pd-inset-highlight/);
  assert.match(dashboardLess, /@media\s*\(hover:\s*none\)\s*and\s*\(pointer:\s*coarse\)/);
}

const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const React: typeof import('react') = require('react');

test('GlobalSearch captures the opening seed and restores focus after unmount', async t => {
  const browser = new Window();
  const { document } = browser;
  t.after(() => browser.happyDOM.close());
  const button = document.createElement('button');
  document.body.appendChild(button);
  button.focus();

  const entry = path.join(__dirname, 'index.tsx');
  const compiled = transformFileSync(entry);
  assert.ok(compiled?.code);
  type SearchEntry = {
    default: (props?: { onClose?: () => void }) => void;
    closeGlobalSearch: () => void;
    isGlobalSearchOpen: () => boolean;
  };
  const module = { exports: {} as SearchEntry };
  type SearchContainer = import('happy-dom').HTMLElement;
  const roots: Array<{ node: SearchContainer; seed: string; focus: ReturnType<typeof t.mock.fn>; unmounts: number }> = [];
  let seed = '#e91e63';
  let closeCalls = 0;
  const createRoot = (node: SearchContainer, options: { seed: string }) => {
    const root = { node, seed: options.seed, focus: t.mock.fn(), unmounts: 0 };
    roots.push(root);
    return {
      render(tree: import('react').ReactElement<{ children: unknown }>) {
        const palette = tree.props.children;
        assert.ok(React.isValidElement<{ registerFocus: (focus: () => void) => void }>(palette));
        palette.props.registerFocus(root.focus);
        const input = document.createElement('input');
        node.append(input);
        input.focus();
      },
      unmount() {
        assert.equal(node.parentNode, document.body);
        root.unmounts++;
      },
    };
  };
  new Function('module', 'exports', 'require', 'document', 'window', 'HTMLElement', compiled.code)(
    module,
    module.exports,
    (id: string) => {
      if (['react', 'react/jsx-runtime', 'lodash', 'classnames', './paletteUtils'].includes(id)) return require(id);
      if (id === 'styled-components') return { StyleSheetManager: React.Fragment };
      if (id === 'src/common/theme/applyThemeVars') return { currentThemeSeed: () => seed };
      if (id === 'src/common/theme/createRootWithAntdConfig') return createRoot;
      if (id === 'src/utils/common') return { browserIsMobile: () => false };
      return {};
    },
    document,
    browser,
    browser.HTMLElement,
  );

  const { default: open, closeGlobalSearch, isGlobalSearchOpen } = module.exports;
  open({ onClose: () => closeCalls++ });
  assert.equal(isGlobalSearchOpen(), true);
  assert.equal(roots[0]?.seed, '#e91e63');
  seed = '#00b96b';
  open();
  assert.equal(roots.length, 1);
  assert.equal(roots[0]?.focus.mock.callCount(), 1);
  assert.equal(roots[0]?.seed, '#e91e63');

  closeGlobalSearch();
  closeGlobalSearch();
  assert.equal(closeCalls, 1);
  assert.equal(isGlobalSearchOpen(), false);
  assert.equal(roots[0]?.unmounts, 0);
  await Promise.resolve();
  assert.equal(roots[0]?.unmounts, 1);
  assert.equal(roots[0]?.node.parentNode, null);
  assert.equal(document.activeElement, button);

  open();
  assert.equal(roots[1]?.seed, '#00b96b');
  button.remove();
  browser.dispatchEvent(new browser.Event('popstate'));
  await Promise.resolve();
  assert.equal(isGlobalSearchOpen(), false);
  assert.equal(roots[1]?.unmounts, 1);
  assert.notEqual(document.activeElement, button);
});

console.log('GlobalSearch.spec: URL 编码、请求序号防竞态、Cmd+K/F 快捷键、IME/零输入命令与微透护栏断言全部通过');
