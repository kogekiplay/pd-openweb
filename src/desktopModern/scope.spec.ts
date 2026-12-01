const assert = require('assert');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { transformFileSync } = require('../../scripts/spec-harness.ts');

interface ScopeModule {
  DESKTOP_MODERN_ATTR: string;
  DESKTOP_MODERN_STORAGE_KEY: string;
  normalizeDesktopPathname: (pathname: string, customSubPath?: string) => string;
  isProtectedDesktopPath: (pathname: string, customSubPath?: string) => boolean;
  isPublicAppHash: (hash: string) => boolean;
  isDesktopModernFlagEnabled: (search: string, storageValue: string | null, globalFlag?: boolean) => boolean;
  shouldEnableDesktopModern: (input: {
    pathname: string;
    search: string;
    hash?: string;
    customSubPath?: string;
    storageValue: string | null;
    globalFlag?: boolean;
    isMingDaoApp: boolean;
    isMobile: boolean;
    isPortal: boolean;
    isInIframe: boolean;
  }) => boolean;
  syncDesktopModernScope: (pathname?: string, search?: string, hash?: string) => boolean;
  setDesktopModernEnabled: (enabled: boolean) => boolean;
}

function loadScope(): ScopeModule {
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, 'scope.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports as unknown as ScopeModule;
}

const {
  DESKTOP_MODERN_ATTR,
  DESKTOP_MODERN_STORAGE_KEY,
  normalizeDesktopPathname,
  isProtectedDesktopPath,
  isPublicAppHash,
  shouldEnableDesktopModern,
  syncDesktopModernScope,
  setDesktopModernEnabled,
} = loadScope();

// 抽取真实 src/html-templates/desktop-modern.html 中的 <head> 同步内联脚本
const templateHtml = fs.readFileSync(
  path.resolve(__dirname, '../html-templates/desktop-modern.html'),
  'utf8',
);
const $ = cheerio.load(templateHtml);
const inlineHeadScript = $('head script')
  .toArray()
  .map((node: unknown) => $(node).html() || '')
  .join('\n');
assert.ok(inlineHeadScript.includes('data-pd-desktop'), 'desktop-modern.html 必须包含 <head> 内联守卫脚本');

interface ParityCase {
  label: string;
  pathname: string;
  search?: string;
  hash?: string;
  customSubPath?: string;
  storageValue?: string | null;
  storageThrows?: boolean;
  globalFlag?: boolean;
  isMingDaoApp?: boolean;
  userAgent?: string;
  isMobile?: boolean;
  isPortal?: boolean;
  isPublicApp?: boolean;
  subPath?: string;
  isInIframe?: boolean;
  iframeThrows?: boolean;
  expected: boolean;
}

function runHeadScriptInSandbox(c: ParityCase): boolean {
  const attrs = new Map<string, string>();
  attrs.set('data-pd-stale', '1');
  const docEl = {
    setAttribute(name: string, value: string) {
      attrs.set(name, value);
    },
    removeAttribute(name: string) {
      attrs.delete(name);
    },
    getAttribute(name: string) {
      return attrs.get(name) ?? null;
    },
    getAttributeNames() {
      return [...attrs.keys()];
    },
  };
  const fakeDoc = { documentElement: docEl };
  const fakeLocation = {
    pathname: c.pathname,
    search: c.search ?? '',
    hash: c.hash ?? '',
  };
  const ua =
    c.userAgent ??
    (c.isMobile
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) Mobile'
      : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/128.0.0.0');
  const fakeNavigator = { userAgent: ua };
  const fakeWin: Record<string, unknown> = {
    isMingDaoApp: Boolean(c.isMingDaoApp),
    isPublicApp: Boolean(c.isPublicApp),
    subPath: c.subPath,
    __customSubPath__: c.customSubPath,
    __PD_DESKTOP_MODERN_ENABLED__: c.globalFlag,
    md: { global: { Account: { isPortal: Boolean(c.isPortal) } } },
    matchMedia: () => ({ matches: false }),
  };
  fakeWin['self'] = fakeWin;
  if (c.iframeThrows) {
    Object.defineProperty(fakeWin, 'top', {
      get() {
        throw new Error('SecurityError');
      },
    });
  } else {
    fakeWin['top'] = c.isInIframe ? {} : fakeWin;
  }

  const fakeStorage = c.storageThrows
    ? {
        get themeMode(): string {
          throw new Error('SecurityError: storage blocked');
        },
        getItem(): string | null {
          throw new Error('SecurityError: storage blocked');
        },
      }
    : {
        themeMode: 'light',
        getItem(key: string) {
          return key === DESKTOP_MODERN_STORAGE_KEY ? (c.storageValue ?? null) : null;
        },
      };

  // eslint-disable-next-line no-new-func
  new Function('window', 'document', 'location', 'navigator', 'localStorage', 'URLSearchParams', inlineHeadScript)(
    fakeWin,
    fakeDoc,
    fakeLocation,
    fakeNavigator,
    fakeStorage,
    URLSearchParams,
  );

  const enabled = attrs.get(DESKTOP_MODERN_ATTR) === '1';
  if (!enabled) {
    assert.strictEqual(attrs.has('data-pd-stale'), false, `${c.label}: 拒绝时必须同步清理残留 data-pd-*`);
  }
  return enabled;
}

// 1. 路径规范化与 #publicapp 判定
assert.strictEqual(normalizeDesktopPathname('/HAP/PrInTfOrM/123', '/hap/'), '/printform/123');
assert.strictEqual(normalizeDesktopPathname('/HAP/dashboard', '/hap'), '/dashboard');
assert.strictEqual(normalizeDesktopPathname('/happy/dashboard', '/hap'), '/happy/dashboard');
assert.strictEqual(isProtectedDesktopPath('/HAP/PrInTfOrM/123', '/hap/'), true);
assert.strictEqual(isPublicAppHash('#publicapp'), true);
assert.strictEqual(isPublicAppHash('#PUBLICAPP/foo'), true);
assert.strictEqual(isPublicAppHash('#normal'), false);

// 2. 真实 desktop-modern.html <head> 内联脚本与 shouldEnableDesktopModern() 100% 等价矩阵
const parityCases: ParityCase[] = [
  { label: '专属入口默认开启', pathname: '/dashboard', expected: true },
  { label: 'query pd_modern=0 强制关闭', pathname: '/dashboard', search: '?foo=1&pd_modern=0', storageValue: '1', expected: false },
  { label: 'localStorage=0 关闭', pathname: '/dashboard', storageValue: '0', expected: false },
  { label: 'query pd_modern=1 覆盖 localStorage=0', pathname: '/dashboard', search: '?pd_modern=1', storageValue: '0', expected: true },
  { label: 'globalFlag=false 关闭', pathname: '/dashboard', globalFlag: false, expected: false },
  { label: '隐私模式 localStorage 抛错降级不崩且允许开启', pathname: '/dashboard', storageThrows: true, expected: true },
  { label: '#publicapp 强拒绝', pathname: '/app/example', search: '?pd_modern=1', hash: '#publicapp', expected: false },
  { label: '#PUBLICAPP 大小写无关强拒绝', pathname: '/app/example', search: '?pd_modern=1', hash: '#PUBLICAPP', expected: false },
  { label: '大小写无关 customSubPath 剥离命中 /print', pathname: '/HAP/PrInTfOrM/123', customSubPath: '/hap/', search: '?pd_modern=1', expected: false },
  { label: '大小写无关 customSubPath 剥离放行普通路径', pathname: '/HAP/app/123', customSubPath: '/hap/', expected: true },
  { label: 'Mingdao App 标志强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isMingDaoApp: true, expected: false },
  { label: 'Mingdao App UA 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', userAgent: 'Mozilla/5.0 Mingdao Application Android', expected: false },
  { label: '移动端 UA 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isMobile: true, expected: false },
  { label: '非 PC OpenHarmony 强拒绝', pathname: '/dashboard', userAgent: 'Mozilla/5.0 (Phone; OpenHarmony 5.0)', expected: false },
  { label: 'PC OpenHarmony 放行', pathname: '/dashboard', userAgent: 'Mozilla/5.0 (PC; OpenHarmony 5.0)', expected: true },
  { label: '外部门户 isPortal 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isPortal: true, expected: false },
  { label: 'isPublicApp 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isPublicApp: true, expected: false },
  { label: 'subPath=/portal 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', subPath: '/portal', expected: false },
  { label: 'iframe 内嵌强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isInIframe: true, expected: false },
  { label: '跨域 iframe SecurityError 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', iframeThrows: true, expected: false },
  { label: '/printPivotTable 强拒绝', pathname: '/printPivotTable/abc', expected: false },
  { label: '/mobile/dashboard 强拒绝', pathname: '/mobile/dashboard', expected: false },
  { label: '/portal/app/123 强拒绝', pathname: '/portal/app/123', expected: false },
  { label: '/public/view/123 强拒绝', pathname: '/public/view/123', expected: false },
  { label: '/embed/chart/123 强拒绝', pathname: '/embed/chart/123', expected: false },
  { label: '/viewembed/123 强拒绝', pathname: '/viewembed/123', expected: false },
  { label: '/sso/login 强拒绝', pathname: '/sso/login', expected: false },
  { label: '/auth/workwx 强拒绝', pathname: '/auth/workwx', expected: false },
  { label: '/tpAuthPortal 强拒绝', pathname: '/tpAuthPortal', expected: false },
];

for (const c of parityCases) {
  const fromHeadScript = runHeadScriptInSandbox(c);
  const fromScopeFn = shouldEnableDesktopModern({
    pathname: c.pathname,
    search: c.search ?? '',
    hash: c.hash ?? '',
    customSubPath: c.customSubPath ?? '',
    storageValue: c.storageThrows ? null : (c.storageValue ?? null),
    globalFlag: c.globalFlag,
    isMingDaoApp: Boolean(c.isMingDaoApp) || Boolean(c.userAgent?.toLowerCase().includes('mingdao application')),
    isMobile:
      Boolean(c.isMobile) ||
      Boolean(c.userAgent?.toLowerCase().includes('openharmony') && !/\(\s*pc\s*;/i.test(c.userAgent || '')) ||
      Boolean(c.userAgent?.toLowerCase().includes('android')),
    isPortal: Boolean(c.isPortal) || Boolean(c.isPublicApp) || Boolean(c.subPath?.toLowerCase().endsWith('/portal')),
    isInIframe: Boolean(c.isInIframe) || Boolean(c.iframeThrows),
  });

  assert.strictEqual(fromScopeFn, c.expected, `shouldEnableDesktopModern(${c.label}) 与预期不符`);
  assert.strictEqual(
    fromHeadScript,
    fromScopeFn,
    `desktop-modern.html 内联脚本与 scope.ts 在「${c.label}」下结果不一致（head=${fromHeadScript}, scope=${fromScopeFn}）`,
  );
}

// 3. 运行时 DOM 同步与 SPA 切换零残留清理（含开发模式无独立 <link> 时靠移除 data-pd-* 生效）
{
  const docAttrs = new Map<string, string>();
  const storage = new Map<string, string>();
  const fakeDocEl = {
    setAttribute(name: string, value: string) {
      docAttrs.set(name, value);
    },
    removeAttribute(name: string) {
      docAttrs.delete(name);
    },
    getAttribute(name: string) {
      return docAttrs.get(name) ?? null;
    },
    getAttributeNames() {
      return [...docAttrs.keys()];
    },
  };
  const fakeWin: Record<string, unknown> = {
    isMingDaoApp: false,
    isPublicApp: false,
    __customSubPath__: '/hap/',
    md: { global: { Account: { isPortal: false } } },
    location: { pathname: '/hap/dashboard', search: '', hash: '' },
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/128.0.0.0' },
  };
  fakeWin['self'] = fakeWin;
  fakeWin['top'] = fakeWin;

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  const prevDocument = g['document'];
  const prevLocalStorage = g['localStorage'];

  try {
    g['window'] = fakeWin;
    g['document'] = { documentElement: fakeDocEl };
    g['localStorage'] = {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
    };

    assert.strictEqual(syncDesktopModernScope('/hap/dashboard', '', ''), true);
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');

    // SPA 跳往带大小写混合前缀的 /HAP/PrInTfOrM/123：立即清空 data-pd-*
    docAttrs.set('data-pd-density', 'compact');
    assert.strictEqual(syncDesktopModernScope('/HAP/PrInTfOrM/123', '?pd_modern=1', ''), false);
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false);
    assert.strictEqual(docAttrs.has('data-pd-density'), false);

    // 回到正常路径恢复
    assert.strictEqual(syncDesktopModernScope('/hap/dashboard', '', ''), true);
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');

    // SPA 跳往 #publicapp：立即清空
    assert.strictEqual(syncDesktopModernScope('/hap/app/example', '?pd_modern=1', '#publicapp'), false);
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false);

    // 显式关闭开关
    assert.strictEqual(setDesktopModernEnabled(false), false);
    assert.strictEqual(storage.get(DESKTOP_MODERN_STORAGE_KEY), '0');
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false);

    // 重新开启
    assert.strictEqual(setDesktopModernEnabled(true), true);
    assert.strictEqual(storage.get(DESKTOP_MODERN_STORAGE_KEY), '1');
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevLocalStorage === undefined) delete g['localStorage'];
    else g['localStorage'] = prevLocalStorage;
  }
}

// 4. normalizeDesktopModernEntryUrl 与真实 React Router 8.4.0 DesktopModernScopeObserver 集成回归测试
{
  const React = require('react') as typeof import('react');
  const { renderToStaticMarkup } = require('react-dom/server') as typeof import('react-dom/server');
  const reactRouter = require('react-router') as typeof import('react-router');
  const { installRequireHook } = require('../../scripts/spec-harness.ts') as { installRequireHook: () => void };
  installRequireHook();
  const { createNavigationHistory } = require('../router/navigationHistory.ts') as {
    createNavigationHistory: (
      confirm: () => boolean,
      browser: unknown,
    ) => ReturnType<typeof reactRouter.UNSAFE_createBrowserHistory>;
  };

  // 断言 bootstrap.ts 编译后代码绝不调用 history.listen（防止 React Router 8.4.0 单监听器崩溃）
  const bootstrapCompiled = transformFileSync(path.join(__dirname, 'bootstrap.ts'), {
    babelrc: false,
    comments: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  }).code;
  assert.strictEqual(/\.listen\s*\(/.test(bootstrapCompiled), false, 'bootstrap.ts 禁止调用 history.listen()');

  const pendingEffects: Array<() => (() => void) | void> = [];
  const cleanups: Array<() => void> = [];
  const flushEffects = () => {
    while (pendingEffects.length) {
      const fn = pendingEffects.shift();
      const cleanup = fn?.();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    }
  };
  const cleanupAll = () => {
    while (cleanups.length) {
      cleanups.pop()?.();
    }
  };

  const loadBootstrap = () => {
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const { code } = transformFileSync(path.join(__dirname, 'bootstrap.ts'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
      if (req === './scope') return loadScope();
      if (req === 'react') {
        return {
          ...React,
          useLayoutEffect(effect: () => (() => void) | void) {
            pendingEffects.push(effect);
          },
        };
      }
      if (req === 'react-router') return reactRouter;
      return require(req);
    });
    return mod.exports as {
      normalizeDesktopModernEntryUrl: () => boolean;
      DesktopModernScopeObserver: () => null;
    };
  };

  const { normalizeDesktopModernEntryUrl, DesktopModernScopeObserver } = loadBootstrap();

  // 构造最小 browser stub 喂给真实的 createNavigationHistory（底层走 UNSAFE_createBrowserHistory，
  // 严格执行 React Router 8.4.0 的单监听器约束）
  const entries: Array<{ url: URL; state: unknown }> = [{ url: new URL('https://app.test/hap/dashboard'), state: null }];
  let entryIdx = 0;
  const events = new EventTarget();
  const fakeBrowser = {
    get location() {
      return entries[entryIdx]?.url ?? new URL('https://app.test/');
    },
    history: {
      get state() {
        return entries[entryIdx]?.state ?? null;
      },
      pushState(state: unknown, _title: string, url?: string | URL | null) {
        const nextUrl = new URL(String(url ?? '/'), entries[entryIdx]?.url ?? 'https://app.test/');
        entries.splice(entryIdx + 1, entries.length - entryIdx - 1, { url: nextUrl, state });
        entryIdx = entries.length - 1;
      },
      replaceState(state: unknown, _title: string, url?: string | URL | null) {
        const nextUrl = new URL(String(url ?? '/'), entries[entryIdx]?.url ?? 'https://app.test/');
        entries[entryIdx] = { url: nextUrl, state };
      },
      go(delta: number) {
        entryIdx = Math.max(0, Math.min(entries.length - 1, entryIdx + delta));
        events.dispatchEvent(new Event('popstate'));
      },
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };

  const realHistory = createNavigationHistory(() => true, fakeBrowser);

  const docAttrs = new Map<string, string>();
  const fakeDocEl = {
    setAttribute: (k: string, v: string) => docAttrs.set(k, v),
    removeAttribute: (k: string) => docAttrs.delete(k),
    getAttribute: (k: string) => docAttrs.get(k) ?? null,
    getAttributeNames: () => [...docAttrs.keys()],
  };
  const replacedUrls: string[] = [];
  const winListeners = new Map<string, Set<() => void>>();
  const fakeWin: Record<string, unknown> = {
    isMingDaoApp: false,
    isPublicApp: false,
    __customSubPath__: '',
    md: { global: { Account: { isPortal: false } } },
    location: { pathname: '/desktop-modern.html', search: '?tab=1', hash: '#top' },
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/128.0.0.0' },
    history: {
      replaceState: (_data: unknown, _unused: string, url?: string) => {
        if (url) replacedUrls.push(url);
      },
    },
    addEventListener: (type: string, fn: () => void) => {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type)?.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      winListeners.get(type)?.delete(fn);
    },
  };
  fakeWin['self'] = fakeWin;
  fakeWin['top'] = fakeWin;

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  const prevDocument = g['document'];
  const prevLocalStorage = g['localStorage'];

  try {
    g['window'] = fakeWin;
    g['document'] = { documentElement: fakeDocEl };
    g['localStorage'] = { getItem: () => null, setItem: () => {} };

    // 4a. /desktop-modern.html 规范化为 /dashboard 并保留 query/hash
    assert.strictEqual(normalizeDesktopModernEntryUrl(), true);
    assert.deepStrictEqual(replacedUrls, ['/dashboard?tab=1#top']);

    // 4b. 带大小写混合 customSubPath 规范化
    fakeWin['__customSubPath__'] = '/hap/';
    fakeWin['location'] = { pathname: '/HAP/desktop-modern', search: '?a=2', hash: '#sec' };
    assert.strictEqual(normalizeDesktopModernEntryUrl(), true);
    assert.strictEqual(replacedUrls[1], '/HAP/dashboard?a=2#sec');

    // 4c. 普通路由不触发 replaceState
    fakeWin['location'] = { pathname: '/hap/dashboard', search: '', hash: '' };
    assert.strictEqual(normalizeDesktopModernEntryUrl(), false);
    assert.strictEqual(replacedUrls.length, 2);

    // 4d. 模拟 unstable_HistoryRouter 占用 realHistory 唯一的 listen 槽位
    const renderObserverInRouter = (loc: { pathname: string; search: string; hash: string }) => {
      renderToStaticMarkup(
        React.createElement(
          reactRouter.Router,
          { location: loc, navigator: realHistory },
          React.createElement(DesktopModernScopeObserver),
        ),
      );
      flushEffects();
    };

    const unlistenRouter = realHistory.listen(({ location }) => {
      fakeWin['location'] = { pathname: location.pathname, search: location.search, hash: location.hash };
      renderObserverInRouter(location);
    });

    // 证明该 realHistory 严格执行 React Router 8.4.0 单监听器约束（第二次 listen 必抛）
    assert.throws(() => realHistory.listen(() => {}), /only accepts one active listener/i);

    // 初始挂载 DesktopModernScopeObserver：绝不触发第二次 history.listen，且挂上 data-pd-desktop=1
    renderObserverInRouter(realHistory.location);
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');

    // SPA push 到受保护路径 /hap/printForm/1：自动清理 data-pd-desktop
    realHistory.push('/hap/printForm/1');
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false, 'push /printForm/1 后必须自动清理 data-pd-desktop');

    // SPA 返回 /hap/dashboard：自动恢复 data-pd-desktop=1
    realHistory.push('/hap/dashboard');
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1', '返回 /dashboard 后必须恢复 data-pd-desktop=1');

    // hashchange 切往 #publicapp：自动清理
    fakeWin['location'] = { pathname: '/hap/dashboard', search: '', hash: '#publicapp' };
    for (const fn of winListeners.get('hashchange') ?? []) fn();
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false, 'hashchange #publicapp 后必须清理 data-pd-desktop');

    cleanupAll();
    unlistenRouter();
    assert.strictEqual(winListeners.get('hashchange')?.size ?? 0, 0);
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevLocalStorage === undefined) delete g['localStorage'];
    else g['localStorage'] = prevLocalStorage;
  }
}

// 5. initThemeMode() 与 ThemeMode / PortalUserInfoDrawer 共享 theme.ts 读写源联测
{
  const loadThemeStore = () => {
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const { code } = transformFileSync(path.resolve(__dirname, '../utils/platform/theme/themeStorage.ts'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
    return mod.exports as {
      getStoredThemeMode: (fallbackMode?: string) => string;
      hasStoredThemeMode: () => boolean;
      setStoredThemeMode: (value: string) => void;
      resetThemeModeSessionForTest: () => void;
    };
  };

  const loadGlobalEvents = (
    themeStore: ReturnType<typeof loadThemeStore>,
    onThemeApplied: (mode: string) => void,
  ) => {
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const { code } = transformFileSync(path.resolve(__dirname, '../router/globalEvents.ts'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
      if (req === 'src/pages/Portal/util.js') return { compatibleWorksheetRoute: () => {} };
      if (req === './navigateTo') return { navigateTo: () => {} };
      if (req === 'src/utils/platform/theme/themeStorage') return themeStore;
      if (req === 'src/utils/common') {
        return {
          emitter: { emit: () => {} },
          getDefaultThemeMode: () => 'light',
          setBodyThemeMode: onThemeApplied,
        };
      }
      return require(req);
    });
    return mod.exports as { initThemeMode: () => void };
  };

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  const prevDocument = g['document'];
  const prevLocalStorage = g['localStorage'];
  const prevMd = g['md'];

  try {
    g['document'] = { referrer: '' };
    g['md'] = { global: { Config: { HDPUrl: 'https://hdp.invalid' } } };

    // 5a. 首次启动（存储可写）→ 模拟 ThemeMode 抽屉选 dark（调 setStoredThemeMode）→ matchMedia 触发浅色事件 → 仍保持 dark 不回弹
    {
      const themeStore = loadThemeStore();
      themeStore.resetThemeModeSessionForTest();
      const applied: string[] = [];
      const backing = new Map<string, string>();
      let mediaChangeListener: ((e: { matches: boolean }) => void) | null = null;
      const win: Record<string, unknown> = {
        matchMedia: () => ({
          matches: false,
          addEventListener: (_type: string, fn: (e: { matches: boolean }) => void) => {
            mediaChangeListener = fn;
          },
        }),
      };
      win['self'] = win;
      win['top'] = win;
      g['window'] = win;
      g['localStorage'] = {
        getItem: (k: string) => backing.get(k) ?? null,
        setItem: (k: string, v: string) => backing.set(k, v),
      };

      const { initThemeMode } = loadGlobalEvents(themeStore, mode => applied.push(mode));
      initThemeMode();
      assert.strictEqual(win['themeMode'], 'light');

      // 模拟 ThemeMode 抽屉选中 dark
      themeStore.setStoredThemeMode('dark');
      win['themeMode'] = 'dark';
      assert.strictEqual(backing.get('themeMode'), 'dark');

      // 系统浅色 matchMedia 事件触发：页面必须保持 dark，不回弹
      assert.ok(mediaChangeListener);
      (mediaChangeListener as (e: { matches: boolean }) => void)({ matches: false });
      assert.strictEqual(win['themeMode'], 'dark', '抽屉选 dark 后触发 matchMedia 浅色事件不得回弹');
      assert.strictEqual(applied[applied.length - 1], 'dark');
    }

    // 5b. 只读存储已有 dark（setItem 抛错）→ 抽屉选 light（不抛异常）→ matchMedia 触发暗色事件 → 仍保持 light 不回弹
    {
      const themeStore = loadThemeStore();
      themeStore.resetThemeModeSessionForTest();
      const applied: string[] = [];
      let mediaChangeListener: ((e: { matches: boolean }) => void) | null = null;
      const win: Record<string, unknown> = {
        matchMedia: () => ({
          matches: true,
          addEventListener: (_type: string, fn: (e: { matches: boolean }) => void) => {
            mediaChangeListener = fn;
          },
        }),
      };
      win['self'] = win;
      win['top'] = win;
      g['window'] = win;
      g['localStorage'] = {
        getItem: () => 'dark',
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      };

      const { initThemeMode } = loadGlobalEvents(themeStore, mode => applied.push(mode));
      initThemeMode();
      assert.strictEqual(win['themeMode'], 'dark');

      // 模拟抽屉切到 light：不抛异常，且同步更新共享会话态
      themeStore.setStoredThemeMode('light');
      win['themeMode'] = 'light';
      assert.strictEqual(themeStore.getStoredThemeMode(), 'light');

      // 系统暗色 matchMedia 事件触发：仍保持 light 不回弹
      assert.ok(mediaChangeListener);
      (mediaChangeListener as (e: { matches: boolean }) => void)({ matches: true });
      assert.strictEqual(win['themeMode'], 'light', '只读存储下抽屉切 light 后触发 matchMedia 暗色事件不得回弹');
      assert.strictEqual(applied[applied.length - 1], 'light');
    }

    // 5c. 存储读写全抛错：initThemeMode() 与 onChangeThemeMode 正常工作
    {
      const themeStore = loadThemeStore();
      themeStore.resetThemeModeSessionForTest();
      const applied: string[] = [];
      const win: Record<string, unknown> = {
        matchMedia: () => ({ matches: false, addEventListener: () => {} }),
      };
      win['self'] = win;
      win['top'] = win;
      g['window'] = win;
      g['localStorage'] = {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('SecurityError');
        },
      };

      const { initThemeMode } = loadGlobalEvents(themeStore, mode => applied.push(mode));
      initThemeMode();
      assert.strictEqual(win['themeMode'], 'light');
      (win['onChangeThemeMode'] as (v: string) => void)('dark');
      assert.strictEqual(win['themeMode'], 'dark');
      (win['onChangeThemeMode'] as (v: string) => void)('light');
      assert.strictEqual(win['themeMode'], 'light');
      assert.deepStrictEqual(applied, ['light', 'dark', 'light']);
    }

    // 5d. 移动端 MyHome 与外部直写 localStorage 联测：可写存储下直写 localStorage 或调 setStoredThemeMode 均无过期缓存回弹
    {
      const themeStore = loadThemeStore();
      themeStore.resetThemeModeSessionForTest();
      const applied: string[] = [];
      const backing = new Map<string, string>();
      let mediaChangeListener: ((e: { matches: boolean }) => void) | null = null;
      const win: Record<string, unknown> = {
        matchMedia: () => ({
          matches: false,
          addEventListener: (_type: string, fn: (e: { matches: boolean }) => void) => {
            mediaChangeListener = fn;
          },
        }),
      };
      win['self'] = win;
      win['top'] = win;
      g['window'] = win;
      g['localStorage'] = {
        getItem: (k: string) => backing.get(k) ?? null,
        setItem: (k: string, v: string) => backing.set(k, v),
      };

      const { initThemeMode } = loadGlobalEvents(themeStore, mode => applied.push(mode));
      initThemeMode();
      assert.strictEqual(win['themeMode'], 'light');

      // 模拟原生 WebView / 外部代码直接写 localStorage（不经 setStoredThemeMode）
      backing.set('themeMode', 'dark');
      assert.strictEqual(themeStore.getStoredThemeMode('light'), 'dark', '可写存储下必须优先读取最新 localStorage 值');
      assert.ok(mediaChangeListener);
      (mediaChangeListener as (e: { matches: boolean }) => void)({ matches: false });
      assert.strictEqual(win['themeMode'], 'dark', '外部直写 dark 后触发 matchMedia 浅色事件不得回弹');

      // 模拟 MyHome 调用 setStoredThemeMode('light') 后切到只读存储再切 'dark'
      themeStore.setStoredThemeMode('light');
      assert.strictEqual(backing.get('themeMode'), 'light');
      g['localStorage'] = {
        getItem: () => 'light',
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      };
      themeStore.setStoredThemeMode('dark');
      (mediaChangeListener as (e: { matches: boolean }) => void)({ matches: false });
      assert.strictEqual(win['themeMode'], 'dark', '只读存储下 setStoredThemeMode(dark) 不抛错且不回弹');
    }
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevLocalStorage === undefined) delete g['localStorage'];
    else g['localStorage'] = prevLocalStorage;
    if (prevMd === undefined) delete g['md'];
    else g['md'] = prevMd;
  }
}

// 6. skinRuntime 激活写入、明暗切换、退出零残留与防重入同步验证
{
  const { DESKTOP_SKIN_VAR_KEYS } = require('./skins.ts') as { DESKTOP_SKIN_VAR_KEYS: readonly string[] };
  const {
    DESKTOP_SKIN_ATTR,
    applyDesktopSkin,
    clearDesktopSkin,
    installDesktopSkinSync,
  } = require('./skinRuntime.ts') as {
    DESKTOP_SKIN_ATTR: string;
    applyDesktopSkin: (el?: unknown) => void;
    clearDesktopSkin: (el?: unknown) => void;
    installDesktopSkinSync: () => () => void;
  };

  const attrs = new Map<string, string>();
  const styleProps = new Map<string, string>();
  const fakeStyle = {
    setProperty(key: string, value: string) {
      styleProps.set(key, value);
    },
    removeProperty(key: string) {
      styleProps.delete(key);
    },
    getPropertyValue(key: string) {
      return styleProps.get(key) ?? '';
    },
  };
  const fakeDocEl = {
    style: fakeStyle,
    setAttribute(name: string, value: string) {
      attrs.set(name, value);
    },
    removeAttribute(name: string) {
      attrs.delete(name);
    },
    getAttribute(name: string) {
      return attrs.get(name) ?? null;
    },
    getAttributeNames() {
      return [...attrs.keys()];
    },
  };

  const observers: Array<{ cb: () => void; filter: string[] }> = [];
  const notifyObservers = (attrName: string) => {
    for (const obs of [...observers]) {
      if (!obs.filter.length || obs.filter.includes(attrName)) obs.cb();
    }
  };
  let observedTarget: unknown = null;
  let observedFilter: string[] = [];
  let disconnected = false;
  let takeRecordsCalls = 0;

  class FakeMutationObserver {
    private entry: { cb: () => void; filter: string[] };
    constructor(cb: () => void) {
      this.entry = { cb, filter: [] };
      observers.push(this.entry);
    }
    observe(target: unknown, opts?: { attributeFilter?: string[] }) {
      this.entry.filter = opts?.attributeFilter ?? [];
      if (observedTarget === null) {
        observedTarget = target;
        observedFilter = this.entry.filter;
      }
    }
    takeRecords() {
      takeRecordsCalls += 1;
      return [];
    }
    disconnect() {
      const idx = observers.indexOf(this.entry);
      if (idx >= 0) observers.splice(idx, 1);
      disconnected = true;
    }
  }

  const g = globalThis as unknown as Record<string, unknown>;
  const prevDocument = g['document'];
  const prevMutationObserver = g['MutationObserver'];

  try {
    g['document'] = { documentElement: fakeDocEl };
    g['MutationObserver'] = FakeMutationObserver;

    // 6a. 浅色激活写入 pure-minimal 与全部皮肤变量
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    const dispose = installDesktopSkinSync();
    assert.strictEqual(observedTarget, fakeDocEl);
    assert.deepStrictEqual(observedFilter, ['data-theme', DESKTOP_MODERN_ATTR, 'style']);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'pure-minimal');
    for (const key of DESKTOP_SKIN_VAR_KEYS) {
      assert.ok(styleProps.get(key), `浅色激活后必须写入变量 ${key}`);
    }
    const lightShell = styleProps.get('--pd-shell-bg');

    // 6b. 切暗色：自动更新为 deep-space
    attrs.set('data-theme', 'dark');
    notifyObservers('data-theme');
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'deep-space');
    assert.notStrictEqual(styleProps.get('--pd-shell-bg'), lightShell);

    // 6c. 退出桌面作用域：清理 data-pd-skin 与全部 --pd-* 变量，并恢复经典平台底座变量
    attrs.delete(DESKTOP_MODERN_ATTR);
    notifyObservers(DESKTOP_MODERN_ATTR);
    assert.strictEqual(attrs.has(DESKTOP_SKIN_ATTR), false, '退出后必须清理 data-pd-skin');
    for (const key of DESKTOP_SKIN_VAR_KEYS) {
      if (key.startsWith('--pd-')) {
        assert.strictEqual(styleProps.has(key), false, `退出后不得残留桌面变量 ${key}`);
      }
    }
    assert.ok(styleProps.get('--color-primary'), '退出后必须通过 installPlatformTheme 恢复经典主题底座变量');

    // 6d. 同皮肤同种子下，部分接管变量被外部单独篡改后必须立即全量恢复（而非仅校验前两个变量就短路返回）
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    attrs.delete('data-theme');
    notifyObservers(DESKTOP_MODERN_ATTR);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'pure-minimal');
    const expectedBorderPrimary = styleProps.get('--color-border-primary');
    const expectedAccentSoft = styleProps.get('--pd-accent-soft');
    const expectedTextSecondary = styleProps.get('--color-text-secondary');
    assert.ok(expectedBorderPrimary && expectedAccentSoft && expectedTextSecondary);

    styleProps.set('--color-border-primary', 'tampered-border');
    styleProps.set('--pd-accent-soft', 'tampered-soft');
    styleProps.set('--color-text-secondary', 'tampered-text');
    notifyObservers('style');
    assert.strictEqual(
      styleProps.get('--color-border-primary'),
      expectedBorderPrimary,
      '同皮肤同种子下被外部篡改的 --color-border-primary 必须被恢复',
    );
    assert.strictEqual(
      styleProps.get('--pd-accent-soft'),
      expectedAccentSoft,
      '同皮肤同种子下被外部篡改的 --pd-accent-soft 必须被恢复',
    );
    assert.strictEqual(
      styleProps.get('--color-text-secondary'),
      expectedTextSecondary,
      '同皮肤同种子下被外部篡改的 --color-text-secondary 必须被恢复',
    );

    // 6e. 直接调用 applyDesktopSkin / clearDesktopSkin 行为一致
    styleProps.set('--color-border-primary', 'tampered-direct');
    applyDesktopSkin(fakeDocEl);
    assert.strictEqual(styleProps.get('--color-border-primary'), expectedBorderPrimary);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'pure-minimal');
    clearDesktopSkin(fakeDocEl);
    assert.strictEqual(attrs.has(DESKTOP_SKIN_ATTR), false);
    assert.strictEqual(styleProps.has('--pd-shell-bg'), false);
    assert.ok(takeRecordsCalls > 0, '防重入锁必须清空自身触发的 MutationRecord');

    dispose();
    assert.strictEqual(disconnected, true);
  } finally {
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevMutationObserver === undefined) delete g['MutationObserver'];
    else g['MutationObserver'] = prevMutationObserver;
  }
}

// 7. desktop-modern.html 首屏 Zero-FOUC 亮暗背景校验
{
  const headStyles = $('head style')
    .toArray()
    .map((node: unknown) => $(node).html() || '')
    .join('\n');
  assert.match(headStyles, /html\[data-pd-desktop=['"]1['"]\]\s*\{[^}]*background-color:\s*#f7f8fa/i);
  assert.match(
    headStyles,
    /html\[data-pd-desktop=['"]1['"]\]\[data-theme=['"]dark['"]\]\s*\{[^}]*background-color:\s*#0b0d11/i,
  );
}

// 8. Button.tsx 键盘 Enter/Tab 无障碍回归校验（不得被无条件 preventDefault 拦截）
{
  const React = require('react') as typeof import('react');
  const buttonSource = fs.readFileSync(path.resolve(__dirname, '../ming-ui/components/Button.tsx'), 'utf8');
  const { code } = transformFileSync(path.resolve(__dirname, '../ming-ui/components/Button.tsx'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  const mod: { exports: { default?: new (props: Record<string, unknown>) => { render(): React.ReactElement<Record<string, unknown>> } } } = {
    exports: {},
  };
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
    if (req.endsWith('.less')) return {};
    if (req === './Icon') return { __esModule: true, default: () => React.createElement('i') };
    return require(req);
  });
  const ButtonClass = mod.exports.default;
  assert.ok(ButtonClass, 'Button 导出缺失');
  assert.strictEqual(buttonSource.includes('e.preventDefault()'), false, 'Button.tsx 禁止无条件拦截键盘 preventDefault');

  const defaultInstance = new ButtonClass({ type: 'primary', size: 'medium', children: '确认' });
  const defaultEl = defaultInstance.render();
  assert.strictEqual(defaultEl.props['onKeyDown'], undefined, '未传 onKeyDown 时不得挂载默认拦截器');

  const keysSeen: string[] = [];
  let prevented = 0;
  const keyInstance = new ButtonClass({
    type: 'primary',
    size: 'medium',
    children: '确认',
    onKeyDown: (e: { key: string }) => keysSeen.push(e.key),
  });
  const keyHandler = keyInstance.render().props['onKeyDown'] as (e: { key: string; preventDefault: () => void }) => void;
  assert.strictEqual(typeof keyHandler, 'function');
  keyHandler({ key: 'Enter', preventDefault: () => prevented++ });
  keyHandler({ key: 'Tab', preventDefault: () => prevented++ });
  assert.deepStrictEqual(keysSeen, ['Enter', 'Tab']);
  assert.strictEqual(prevented, 0, 'Enter/Tab 不得被 Button 自动 preventDefault');
}

// 9. DesktopModernProvider 4 层固定拓扑 + 嵌套 Application AntdThemeResolverContext 亮暗双皮肤与回退验证
{
  const React = require('react') as typeof import('react');
  const { renderToStaticMarkup } = require('react-dom/server') as typeof import('react-dom/server');
  const { readability } = require('@ctrl/tinycolor') as { readability: (a: string, b: string) => number };
  const { IconRendererContext } = require('../ming-ui/components/IconRendererContext.ts') as {
    IconRendererContext: React.Context<unknown>;
  };
  const { AntdThemeResolverContext, defaultAntdThemeResolver } = require('../common/theme/antdThemeResolver.ts') as {
    AntdThemeResolverContext: React.Context<(seed?: string | null) => Record<string, unknown>>;
    defaultAntdThemeResolver: (seed?: string | null) => Record<string, unknown>;
  };
  const { antdTheme, PLATFORM_PRIMARY } = require('../common/theme/palette.ts') as {
    antdTheme: (seed?: string | null) => Record<string, unknown>;
    PLATFORM_PRIMARY: string;
  };
  const { buildDesktopAntdTheme } = require('./antdBridge.ts') as {
    buildDesktopAntdTheme: (mode: 'light' | 'dark', appSeed?: string | null) => Record<string, unknown>;
  };
  const { buildDesktopSkinVars } = require('./skins.ts') as {
    buildDesktopSkinVars: (mode: 'light' | 'dark', appSeed?: string | null) => Record<string, string>;
  };

  // 9a. antdThemeResolver.ts 严禁出现任何桌面专属标记（保证 common.js 零污染）
  const resolverSource = fs.readFileSync(path.resolve(__dirname, '../common/theme/antdThemeResolver.ts'), 'utf8');
  assert.strictEqual(
    /desktopModern|desktop-modern|data-pd-desktop|__PD_DESKTOP/i.test(resolverSource),
    false,
    'antdThemeResolver.ts 禁止包含任何桌面现代化专属标记',
  );

  // 经典无 Provider 场景：Consumer 默认回落 defaultAntdThemeResolver -> antdTheme
  let classicConsumerTheme: Record<string, unknown> | null = null;
  renderToStaticMarkup(
    React.createElement(AntdThemeResolverContext.Consumer, {
      children: resolve => {
        classicConsumerTheme = resolve('#ff9800');
        return React.createElement('span', null, 'classic');
      },
    }),
  );
  assert.deepStrictEqual(classicConsumerTheme, defaultAntdThemeResolver('#ff9800'));
  assert.deepStrictEqual(classicConsumerTheme, antdTheme('#ff9800'));

  const FakeMotionConfig = ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children);
  const FakeAntdConfigProvider = ({ children }: { theme?: Record<string, unknown>; children?: React.ReactNode }) =>
    React.createElement('div', null, children);
  const fakeLucideRenderer = () => null;

  let stateSlot: unknown;
  let stateInitialized = false;
  let pendingEffect: (() => (() => void) | void) | null = null;
  let effectCleanup: (() => void) | void;
  let observerCb: (() => void) | null = null;
  const attrs = new Map<string, string>();
  const fakeDocEl = {
    getAttribute: (k: string) => attrs.get(k) ?? null,
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    removeAttribute: (k: string) => attrs.delete(k),
  };

  class FakeProviderObserver {
    constructor(cb: () => void) {
      observerCb = cb;
    }
    observe() {}
    disconnect() {
      observerCb = null;
    }
  }

  const loadProvider = () => {
    const mod: { exports: { default?: (props: { children: React.ReactNode }) => React.ReactElement<Record<string, unknown>> } } =
      { exports: {} };
    const { code } = transformFileSync(path.join(__dirname, 'DesktopModernProvider.tsx'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
      if (req === 'react') {
        return {
          ...React,
          useState(init: unknown) {
            if (!stateInitialized) {
              stateInitialized = true;
              stateSlot = typeof init === 'function' ? (init as () => unknown)() : init;
            }
            const setState = (updater: unknown) => {
              stateSlot = typeof updater === 'function' ? (updater as (prev: unknown) => unknown)(stateSlot) : updater;
            };
            return [stateSlot, setState];
          },
          useEffect(effect: () => (() => void) | void) {
            if (!pendingEffect) pendingEffect = effect;
          },
          useCallback<T>(fn: T): T {
            return fn;
          },
          useMemo(factory: () => unknown) {
            return factory();
          },
        };
      }
      if (req === 'motion/react') return { MotionConfig: FakeMotionConfig };
      if (req === 'src/common/providers/theme/AntdConfigProvider') return { __esModule: true, default: FakeAntdConfigProvider };
      if (req === 'src/common/theme/antdThemeResolver') return { AntdThemeResolverContext };
      if (req === 'src/common/theme/applyThemeVars') {
        return {
          currentThemeMode: () => (attrs.get('data-theme') === 'dark' ? 'dark' : 'light'),
          currentThemeSeed: () => PLATFORM_PRIMARY,
        };
      }
      if (req === 'src/common/theme/palette') {
        return { antdTheme, PLATFORM_PRIMARY };
      }
      if (req === 'src/ming-ui/components/IconRendererContext') return { IconRendererContext };
      if (req === './antdBridge') return { buildDesktopAntdTheme };
      if (req === './lucideIconMap') return { renderDesktopLucideIcon: fakeLucideRenderer };
      return require(req);
    });
    assert.ok(mod.exports.default, 'DesktopModernProvider 默认导出缺失');
    return mod.exports.default;
  };

  const DesktopModernProvider = loadProvider();
  const routerSubtree = React.createElement('section', { id: 'router-subtree-sentinel' }, 'Router');

  const g = globalThis as unknown as Record<string, unknown>;
  const prevDocument = g['document'];
  const prevMutationObserver = g['MutationObserver'];

  try {
    g['document'] = { documentElement: fakeDocEl };
    g['MutationObserver'] = FakeProviderObserver;

    const inspectTree = (tree: React.ReactElement<Record<string, unknown>>) => {
      assert.strictEqual(tree.type, FakeMotionConfig, '第 1 层必须恒为 MotionConfig');
      assert.strictEqual(tree.props['reducedMotion'], 'user');
      const iconLayer = tree.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(iconLayer.type, IconRendererContext.Provider, '第 2 层必须恒为 IconRendererContext.Provider');
      const resolverLayer = iconLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(
        resolverLayer.type,
        AntdThemeResolverContext.Provider,
        '第 3 层必须恒为 AntdThemeResolverContext.Provider',
      );
      const antdLayer = resolverLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(antdLayer.type, FakeAntdConfigProvider, '第 4 层必须恒为 AntdConfigProvider');
      const themeProp = antdLayer.props['theme'] as Record<string, unknown> | undefined;
      assert.ok(themeProp && typeof themeProp === 'object', 'AntdConfigProvider 的 theme 必须始终为非空 ThemeConfig');
      assert.strictEqual(antdLayer.props['children'], routerSubtree, 'Router 子树必须始终位于同一位置且引用不变');
      return {
        iconRenderer: iconLayer.props['value'],
        resolveAntdTheme: resolverLayer.props['value'] as (seed?: string | null) => Record<string, unknown>,
        outerTheme: themeProp,
      };
    };

    // 9b. 初始激活（浅色 + 暗色）：内层 Application 通过 AntdThemeResolverContext.Consumer 解析 #ff9800 / #00bcd4
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    const initial = inspectTree(DesktopModernProvider({ children: routerSubtree }));
    effectCleanup = pendingEffect?.();
    assert.strictEqual(initial.iconRenderer, fakeLucideRenderer);

    for (const mode of ['light', 'dark'] as const) {
      if (mode === 'dark') attrs.set('data-theme', 'dark');
      else attrs.delete('data-theme');
      observerCb?.();

      const observed = inspectTree(DesktopModernProvider({ children: routerSubtree }));
      const expectedSkin = buildDesktopSkinVars(mode, '#ff9800');

      for (const appSeed of ['#ff9800', '#00bcd4']) {
        let nestedTheme: Record<string, unknown> | null = null;
        renderToStaticMarkup(
          React.createElement(
            AntdThemeResolverContext.Provider,
            { value: observed.resolveAntdTheme },
            React.createElement(AntdThemeResolverContext.Consumer, {
              children: resolve => {
                nestedTheme = resolve(appSeed);
                return React.createElement('div', { 'data-nested-app': appSeed });
              },
            }),
          ),
        );
        assert.ok(nestedTheme, '内层 Consumer 必须解析出非空 ThemeConfig');
        const expectedDesktop = buildDesktopAntdTheme(mode, appSeed);
        assert.deepStrictEqual(nestedTheme, expectedDesktop, `${mode}/${appSeed} 内层必须命中 buildDesktopAntdTheme`);

        const btn = (nestedTheme['components'] as Record<string, Record<string, string>>)['Button'];
        const tok = nestedTheme['token'] as Record<string, string>;
        assert.strictEqual(btn['primaryColor'], btn['solidTextColor']);
        assert.ok(
          readability(btn['colorPrimary'], btn['primaryColor']) >= 4.5,
          `${mode}/${appSeed} Button colorPrimary 对比度必须 >= 4.5`,
        );
        assert.ok(
          readability(btn['colorPrimaryHover'], btn['primaryColor']) >= 4.5,
          `${mode}/${appSeed} Button colorPrimaryHover 对比度必须 >= 4.5`,
        );
        assert.ok(
          readability(btn['colorPrimaryActive'], btn['primaryColor']) >= 4.5,
          `${mode}/${appSeed} Button colorPrimaryActive 对比度必须 >= 4.5`,
        );
        assert.strictEqual(tok['colorBgContainer'], expectedSkin['--pd-surface-bg']);
        assert.strictEqual(tok['colorBgElevated'], expectedSkin['--pd-elevated-bg']);
      }
    }

    // 9c. 连续切换 '1' -> removed -> '1' -> removed：4 层拓扑零变化，退出时内层切回经典 antdTheme
    attrs.delete('data-theme');
    const transitions = [false, true, false];
    for (const active of transitions) {
      if (active) attrs.set(DESKTOP_MODERN_ATTR, '1');
      else attrs.delete(DESKTOP_MODERN_ATTR);
      observerCb?.();
      const observed = inspectTree(DesktopModernProvider({ children: routerSubtree }));
      assert.strictEqual(observed.iconRenderer, active ? fakeLucideRenderer : null);
      const resolvedApp = observed.resolveAntdTheme('#ff9800');
      assert.deepStrictEqual(
        resolvedApp,
        active ? buildDesktopAntdTheme('light', '#ff9800') : antdTheme('#ff9800'),
        active ? '重入激活态内层必须恢复桌面主题' : '退出态内层必须切回经典 antdTheme',
      );
    }

    if (typeof effectCleanup === 'function') effectCleanup();
  } finally {
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevMutationObserver === undefined) delete g['MutationObserver'];
    else g['MutationObserver'] = prevMutationObserver;
  }
}

// 10. 样式回归护栏：弹窗纯 opacity 入场、禁用主按钮不被覆写、prefers-reduced-motion 零通配 *
{
  const primitivesLess = fs.readFileSync(path.join(__dirname, 'styles/primitives.less'), 'utf8');
  const tokensLess = fs.readFileSync(path.join(__dirname, 'styles/tokens.less'), 'utf8');

  const dialogKeyframes = /@keyframes\s+pdDialogEnter\s*\{([\s\S]*?)\n\}/.exec(primitivesLess)?.[1] ?? '';
  assert.ok(dialogKeyframes.includes('opacity'), 'pdDialogEnter 必须包含 opacity 淡入');
  assert.strictEqual(
    /\btransform\b/.test(dialogKeyframes),
    false,
    'pdDialogEnter 禁止使用 transform 以免破坏居中与内部 fixed 定位',
  );
  assert.strictEqual(
    /animation:\s*pdDialogEnter[^;]*\b(?:both|forwards)\b/.test(primitivesLess),
    false,
    '.mui-dialog-dialog 入场动画禁止滞留 forwards/both 副作用',
  );
  assert.match(primitivesLess, /&--primary:not\(:disabled\):not\(\.Button--disabled\)/);

  const reducedMotionBlock =
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)$/.exec(tokensLess)?.[1] ?? '';
  assert.strictEqual(
    /(?:^|[\s,{])\*+(?:\s*,\s*\*+::(?:before|after))?/.test(reducedMotionBlock),
    false,
    'prefers-reduced-motion: reduce 禁止使用通配符 * 以免污染万级 WorksheetTable .cell',
  );
  assert.match(reducedMotionBlock, /--pd-duration-instant:\s*0ms/);
  assert.match(reducedMotionBlock, /--pd-duration-fast:\s*0ms/);
  assert.match(reducedMotionBlock, /--pd-duration-normal:\s*0ms/);
  assert.match(reducedMotionBlock, /--pd-duration-slow:\s*0ms/);
}

console.log(
  `desktopModern/scope.spec: ${parityCases.length} 组首屏等价断言 + 真实 React Router 单监听器/入口规范化/主题存储/皮肤运行时/Provider拓扑稳定/样式护栏/Zero-FOUC/Button键盘无障碍联测全部通过`,
);
