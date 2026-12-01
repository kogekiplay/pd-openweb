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

console.log(`desktopModern/scope.spec: ${parityCases.length} 组首屏等价断言 + 真实 React Router 单监听器/入口规范化/主题存储联测全部通过`);
