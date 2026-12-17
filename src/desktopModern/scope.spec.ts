const assert = require('assert');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { transformFileSync } = require('../../scripts/spec-harness.ts');

interface ScopeModule {
  DESKTOP_MODERN_ATTR: string;
  normalizeDesktopPathname: (pathname: string, customSubPath?: string) => string;
  isMobileUserAgent: (userAgent: string) => boolean;
  isProtectedDesktopPath: (pathname: string, customSubPath?: string) => boolean;
  isPublicAppHash: (hash: string) => boolean;
  syncDesktopModernScope: (pathname?: string, hash?: string) => boolean;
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
  normalizeDesktopPathname,
  isMobileUserAgent,
  isProtectedDesktopPath,
  isPublicAppHash,
  syncDesktopModernScope,
} = loadScope();

const templateHtml = fs.readFileSync(path.resolve(__dirname, '../html-templates/index.html'), 'utf8');
const $ = cheerio.load(templateHtml);
const inlineHeadScript = $('head script').text();
assert.ok(inlineHeadScript.includes('data-pd-desktop'), 'index.html 必须包含 <head> 内联守卫脚本');

interface ParityCase {
  label: string;
  pathname: string;
  search?: string;
  hash?: string;
  customSubPath?: string;
  legacySettings?: boolean;
  storageThrows?: boolean;
  cookie?: string;
  cookieThrows?: 'get' | 'set';
  isMingDaoApp?: boolean;
  userAgent?: string;
  isMobile?: boolean;
  isPortal?: boolean;
  isPublicApp?: boolean;
  subPath?: string;
  isInIframe?: boolean;
  iframeThrows?: boolean;
  expected: boolean;
  clearsCookie?: boolean;
}

function runScopeInSandbox(c: ParityCase, runHead: boolean) {
  const attrs = new Map([['data-pd-stale', '1']]);
  const cookieWrites: string[] = [];
  const doc = {
    documentElement: {
      setAttribute: (name: string, value: string) => attrs.set(name, value),
      removeAttribute: (name: string) => attrs.delete(name),
      getAttribute: (name: string) => attrs.get(name) ?? null,
      getAttributeNames: () => [...attrs.keys()],
    },
    get cookie() {
      if (c.cookieThrows === 'get') throw new Error('SecurityError');
      return c.cookie ?? '';
    },
    set cookie(value: string) {
      if (c.cookieThrows === 'set') throw new Error('SecurityError');
      cookieWrites.push(value);
    },
  };
  const location = { pathname: c.pathname, search: c.search ?? '', hash: c.hash ?? '' };
  const navigator = {
    userAgent:
      c.userAgent ??
      (c.isMobile ? 'Mozilla/5.0 (iPhone) Mobile' : 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/128.0.0.0'),
  };
  const win: Record<string, unknown> = {
    location,
    navigator,
    isMingDaoApp: Boolean(c.isMingDaoApp),
    isPublicApp: Boolean(c.isPublicApp),
    subPath: c.subPath,
    __customSubPath__: c.customSubPath,
    __PD_DESKTOP_MODERN_ENABLED__: c.legacySettings ? false : undefined,
    md: { global: { Account: { isPortal: Boolean(c.isPortal) } } },
    matchMedia: () => ({ matches: false }),
  };
  win['self'] = win;
  Object.defineProperty(win, 'top', {
    get() {
      if (c.iframeThrows) throw new Error('SecurityError');
      return c.isInIframe ? {} : win;
    },
  });
  const storage = {
    get themeMode() {
      if (c.storageThrows) throw new Error('SecurityError');
      return 'light';
    },
    getItem(key: string) {
      if (c.storageThrows) throw new Error('SecurityError');
      return c.legacySettings && key === 'pd_desktop_modern' ? '0' : null;
    },
  };

  if (runHead) {
    new Function('window', 'document', 'location', 'navigator', 'localStorage', inlineHeadScript)(
      win, doc, location, navigator, storage,
    );
  } else {
    const g = globalThis as unknown as Record<string, unknown>;
    const previous = { window: g['window'], document: g['document'], localStorage: g['localStorage'] };
    Object.assign(g, { window: win, document: doc, localStorage: storage });
    try {
      assert.equal(syncDesktopModernScope(), c.expected, c.label);
    } finally {
      for (const [name, value] of Object.entries(previous)) {
        if (value === undefined) delete g[name];
        else g[name] = value;
      }
    }
  }
  const enabled = attrs.get(DESKTOP_MODERN_ATTR) === '1';
  if (!enabled) {
    assert.ok(![...attrs.keys()].some(name => name.startsWith('data-pd-')), `${c.label}: 残留 data-pd-*`);
  }
  return { enabled, cookieWrites, attrs: Object.fromEntries(attrs) };
}

// 1. 路径规范化与 #publicapp 判定
assert.strictEqual(normalizeDesktopPathname('/HAP/PrInTfOrM/123', '/hap/'), '/printform/123');
assert.strictEqual(normalizeDesktopPathname('/HAP/dashboard', '/hap'), '/dashboard');
assert.strictEqual(normalizeDesktopPathname('/happy/dashboard', '/hap'), '/happy/dashboard');
assert.strictEqual(isProtectedDesktopPath('/HAP/PrInTfOrM/123', '/hap/'), true);
assert.strictEqual(isPublicAppHash('#publicapp'), true);
assert.strictEqual(isPublicAppHash('#PUBLICAPP/foo'), true);
assert.strictEqual(isPublicAppHash('#normal'), false);

// 2. 用相同宿主输入执行真实首屏脚本和运行时守卫。
const androidTabletUa =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const samsungTabletUa =
  'Mozilla/5.0 (Linux; Android 13; SM-X900) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
const ipadMobileSafariUa =
  'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const tabletUas: Array<[string, string]> = [
  ['Android 10; K', androidTabletUa],
  ['Samsung SM-X900', samsungTabletUa],
  ['iPad Safari', 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Version/17.0 Safari/604.1'],
  ['iPad Mobile Safari', ipadMobileSafariUa],
  ['OpenHarmony Tablet', 'Mozilla/5.0 (Tablet; OpenHarmony 5.0)'],
  ['其他 Tablet Mobile 浏览器', 'Mozilla/5.0 (Tablet) Mobile Safari/537.36'],
];
const mobileUas: Array<[string, string]> = [
  ['Android 手机', 'Mozilla/5.0 (Linux; Android 13; Pixel 7) Chrome/116.0.0.0 Mobile Safari/537.36'],
  ['Android + Mobile + Tablet', 'Mozilla/5.0 (Linux; Android 13; Tablet) Mobile Safari/537.36'],
  ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148 Safari/604.1'],
  ['平板明道 App', `${androidTabletUa} Mingdao Application`],
  ['iPad 小程序', `${ipadMobileSafariUa} MiniProgram`],
  ['平板飞书 WebView', `${samsungTabletUa} Feishu TTWebView`],
  ['OpenHarmony 手机', 'Mozilla/5.0 (Phone; OpenHarmony 5.0)'],
  ['其他 Mobile 浏览器', 'Mozilla/5.0 (Other) Mobile Safari/537.36'],
  ...['iPod', 'MIDP', 'rv:1.2.3.4', 'UCWEB', 'Windows CE', 'Windows Mobile', 'Mobile HuaweiBrowser'].map(
    (marker): [string, string] => [marker, `Mozilla/5.0 (Tablet) ${marker}`],
  ),
];
for (const [label, userAgent] of tabletUas) {
  assert.equal(isMobileUserAgent(userAgent), false, label);
}
for (const [label, userAgent] of mobileUas) {
  assert.equal(isMobileUserAgent(userAgent), true, label);
}

const parityCases: ParityCase[] = [
  { label: '普通桌面默认开启', pathname: '/dashboard', expected: true },
  { label: '忽略旧 URL、存储和全局开关', pathname: '/dashboard', search: '?foo=1&pd_modern=0', legacySettings: true, expected: true },
  { label: '桌面清理旧 Cookie', pathname: '/dashboard', cookie: 'foo=1; pd_classic_ui=1; bar=2', clearsCookie: true, expected: true },
  { label: '受保护入口清理旧 Cookie', pathname: '/print/123', cookie: 'pd_classic_ui=1', clearsCookie: true, expected: false },
  { label: '保持其余 Cookie', pathname: '/dashboard', cookie: 'my_pd_classic_ui=1; pd_classic_ui=10', expected: true },
  { label: 'Cookie 读取受限', pathname: '/dashboard', cookieThrows: 'get', expected: true },
  { label: 'Cookie 写入受限', pathname: '/dashboard', cookie: 'pd_classic_ui=1', cookieThrows: 'set', expected: true },
  { label: '本地存储受限', pathname: '/dashboard', storageThrows: true, expected: true },
  { label: '#publicapp 强拒绝', pathname: '/app/example', search: '?pd_modern=1', hash: '#publicapp', expected: false },
  { label: '#PUBLICAPP 大小写无关强拒绝', pathname: '/app/example', search: '?pd_modern=1', hash: '#PUBLICAPP', expected: false },
  { label: '大小写无关 customSubPath 剥离命中 /print', pathname: '/HAP/PrInTfOrM/123', customSubPath: '/hap/', search: '?pd_modern=1', expected: false },
  { label: '大小写无关 customSubPath 剥离放行普通路径', pathname: '/HAP/app/123', customSubPath: '/hap/', expected: true },
  { label: '平板 Mingdao App 标志强拒绝', pathname: '/dashboard', search: '?pd_modern=1', userAgent: androidTabletUa, isMingDaoApp: true, expected: false },
  { label: '移动端 UA 强拒绝', pathname: '/dashboard', search: '?pd_modern=1', isMobile: true, expected: false },
  { label: 'PC OpenHarmony 放行', pathname: '/dashboard', userAgent: 'Mozilla/5.0 (PC; OpenHarmony 5.0)', expected: true },
  ...tabletUas.flatMap(([label, userAgent]) => [
    { label: `${label} 普通桌面放行`, pathname: '/app/my', userAgent, expected: true },
    ...['/mobile/dashboard', '/public/form/xxx', '/portal/app/123', '/print/123', '/embed/chart/123'].map(
      pathname => ({ label: `${label} ${pathname} 强拒绝`, pathname, userAgent, expected: false }),
    ),
    { label: `${label} iframe 强拒绝`, pathname: '/app/my', userAgent, isInIframe: true, expected: false },
  ]),
  ...mobileUas.map(([label, userAgent]) => ({
    label: `${label} 强拒绝`,
    pathname: '/app/my',
    search: '?pd_modern=1',
    userAgent,
    expected: false,
  })),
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
  const head = runScopeInSandbox(c, true);
  assert.equal(head.enabled, c.expected, c.label);
  assert.deepEqual(head, runScopeInSandbox(c, false), `${c.label}: 首屏与运行时守卫必须一致`);
  assert.deepEqual(head.cookieWrites, c.clearsCookie ? ['pd_classic_ui=; path=/; max-age=0; SameSite=Lax'] : [], c.label);
}

// 3. 运行时 DOM 同步与 SPA 切换零残留清理（含开发模式无独立 <link> 时靠移除 data-pd-* 生效）
{
  const docAttrs = new Map<string, string>();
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
    g['localStorage'] = { getItem: () => null };

    assert.strictEqual(syncDesktopModernScope('/hap/dashboard', ''), true);
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');

    // SPA 跳往带大小写混合前缀的 /HAP/PrInTfOrM/123：立即清空 data-pd-*
    docAttrs.set('data-pd-density', 'compact');
    assert.strictEqual(syncDesktopModernScope('/HAP/PrInTfOrM/123', ''), false);
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false);
    assert.strictEqual(docAttrs.has('data-pd-density'), false);

    // 回到正常路径恢复
    assert.strictEqual(syncDesktopModernScope('/hap/dashboard', ''), true);
    assert.strictEqual(docAttrs.get(DESKTOP_MODERN_ATTR), '1');

    // SPA 跳往 #publicapp：立即清空
    assert.strictEqual(syncDesktopModernScope('/hap/app/example', '#publicapp'), false);
    assert.strictEqual(docAttrs.has(DESKTOP_MODERN_ATTR), false);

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

    const desktopNavigator = fakeWin['navigator'];
    const redirects: string[] = [];
    fakeWin['location'] = {
      pathname: '/HAP/desktop-modern',
      search: '?tab=1',
      hash: '#top',
      replace: (url: string) => redirects.push(url),
    };
    fakeWin['navigator'] = { userAgent: androidTabletUa };
    assert.strictEqual(normalizeDesktopModernEntryUrl(), true);
    assert.strictEqual(replacedUrls[2], '/HAP/dashboard?tab=1#top');
    assert.deepEqual(redirects, []);

    fakeWin['navigator'] = { userAgent: 'Mozilla/5.0 (iPhone) Mobile Safari' };
    assert.strictEqual(normalizeDesktopModernEntryUrl(), true);
    assert.deepEqual(redirects, ['/HAP/mobile/dashboard?tab=1#top']);
    assert.strictEqual(replacedUrls.length, 3);
    fakeWin['navigator'] = desktopNavigator;
    fakeWin['location'] = { pathname: '/hap/dashboard', search: '', hash: '' };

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
  const { buildDesktopSkinVars, DESKTOP_SKIN_VAR_KEYS } = require('./skins.ts') as {
    buildDesktopSkinVars: (mode: 'light' | 'dark', seed?: string | null, prefs?: Record<string, unknown>) => Record<string, string>;
    DESKTOP_SKIN_VAR_KEYS: readonly string[];
  };
  const { buildThemeVars } = require('../common/theme/palette.ts') as typeof import('../common/theme/palette');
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

    // 6a. 浅色激活写入默认 translucent-frost 与全部皮肤变量，且观察全部 4 个受管 data-pd-* 属性
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    const dispose = installDesktopSkinSync();
    assert.strictEqual(observedTarget, fakeDocEl);
    assert.deepStrictEqual(observedFilter, [
      'data-theme',
      DESKTOP_MODERN_ATTR,
      'data-pd-skin',
      'data-pd-density',
      'data-pd-radius',
      'data-pd-motion',
      'style',
    ]);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
    for (const key of DESKTOP_SKIN_VAR_KEYS) {
      assert.ok(styleProps.get(key), `浅色激活后必须写入变量 ${key}`);
    }
    const expectedLightPrimary = styleProps.get('--color-primary');
    assert.strictEqual(expectedLightPrimary, '#0e7490');
    assert.strictEqual(styleProps.get('--pd-shell-bg'), '#edf3f9');

    // 6b. 切暗色后保留 translucent-frost 并应用暗色令牌
    attrs.set('data-theme', 'dark');
    notifyObservers('data-theme');
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
    assert.strictEqual(styleProps.get('--pd-shell-bg'), '#0d1117');
    assert.strictEqual(styleProps.get('--color-primary'), buildThemeVars('#38bdf8', 'dark')['--color-primary']);

    // 6c. 退出桌面作用域：清理 data-pd-skin 与全部 --pd-* 变量，并恢复经典平台底座变量
    attrs.delete(DESKTOP_MODERN_ATTR);
    notifyObservers(DESKTOP_MODERN_ATTR);
    assert.strictEqual(attrs.has(DESKTOP_SKIN_ATTR), false, '退出后必须清理 data-pd-skin');
    for (const key of DESKTOP_SKIN_VAR_KEYS) {
      if (key.startsWith('--pd-')) {
        assert.strictEqual(styleProps.has(key), false, `退出后不得残留桌面变量 ${key}`);
      }
    }
    assert.ok(styleProps.get('--color-primary'), '退出后必须恢复经典主题底座变量');

    // 6d. 同皮肤同种子下，部分接管变量或共享 --color-primary 被外部篡改（例如工作台旧粉色）后必须立即全量恢复且零死循环
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    attrs.delete('data-theme');
    notifyObservers(DESKTOP_MODERN_ATTR);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
    const expectedBorderPrimary = styleProps.get('--color-border-primary');
    const expectedAccentSoft = styleProps.get('--pd-accent-soft');
    const expectedTextSecondary = styleProps.get('--color-text-secondary');
    assert.ok(expectedBorderPrimary && expectedAccentSoft && expectedTextSecondary);

    styleProps.set('--color-primary', '#eb2f96');
    styleProps.set('--color-border-primary', 'tampered-border');
    styleProps.set('--pd-accent-soft', 'tampered-soft');
    styleProps.set('--color-text-secondary', 'tampered-text');
    notifyObservers('style');
    assert.strictEqual(
      styleProps.get('--color-primary'),
      expectedLightPrimary,
      '被外部篡改的 --color-primary 必须立即恢复为主题精选色',
    );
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
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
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

// 7. index.html 首屏 Zero-FOUC 默认亮暗背景校验
{
  const headStyles = $('head style')
    .toArray()
    .map((node: unknown) => $(node).html() || '')
    .join('\n');
  assert.match(headStyles, /html\[data-pd-desktop=['"]1['"]\]\s*\{[^}]*background-color:\s*#edf3f9/i);
  assert.match(
    headStyles,
    /html\[data-pd-desktop=['"]1['"]\]\[data-theme=['"]dark['"]\]\s*\{[^}]*background-color:\s*#0d1117/i,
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

// 9. DesktopModernProvider 5 层固定拓扑 + 嵌套 Application AntdThemeResolverContext + UserDrawer 插槽 + 独立 Root 适配器联测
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
  const { AppearancePanelBridgeContext, UserDrawerThemeExtraContext } = require('../common/theme/appearancePanelSlot.ts') as {
    AppearancePanelBridgeContext: React.Context<{ open: () => void } | null>;
    UserDrawerThemeExtraContext: React.Context<unknown>;
  };
  const { TableDimensionAdapterContext } = require('../common/theme/tableDensityContext.ts') as {
    TableDimensionAdapterContext: React.Context<{
      densityKey: string;
      resolveRowHeight: (base: number, rowHeightEnum?: number) => number;
      resolveHeadHeight?: (base: number) => number;
    } | null>;
  };
  const tableDensityMod = require('./tableDensity.ts') as {
    createDesktopTableDimensionAdapter: (density: 'compact' | 'default' | 'comfortable') => {
      densityKey: string;
      resolveRowHeight: (base: number, rowHeightEnum?: number) => number;
      resolveHeadHeight?: (base: number) => number;
    };
  };
  const standaloneHost = require('../common/theme/standaloneRootHost.ts') as {
    StandaloneCssVarsContext: React.Context<Record<string, string> | null>;
    registerStandaloneRootAdapter: (adapter: unknown) => () => void;
    resolveStandaloneAntdTheme: (seed?: string | null) => Record<string, unknown>;
    wrapStandaloneRootTree: (children: React.ReactNode, seed?: string | null) => React.ReactNode;
    hasStandaloneRootWrapper: () => boolean;
    subscribeThemeAccountContext: (listener: () => void) => () => void;
    notifyThemeAccountContextChanged: () => void;
  };
  const { antdTheme, buildThemeVars, PLATFORM_PRIMARY } = require('../common/theme/palette.ts') as {
    antdTheme: (seed?: string | null) => Record<string, unknown>;
    buildThemeVars: (seed?: string | null, mode?: 'light' | 'dark') => Record<string, string>;
    PLATFORM_PRIMARY: string;
  };
  const prefsMod = require('./preferences.ts') as {
    DEFAULT_DESKTOP_PREFS: Record<string, unknown>;
    readDesktopPrefs: (scope?: unknown) => Record<string, unknown>;
    resolveEffectiveDesktopSkin: (mode: 'light' | 'dark', skinPref?: string) => string;
    subscribeDesktopPrefs: (listener: (prefs: Record<string, unknown>) => void) => () => void;
    writeDesktopPrefs: (prefs: Record<string, unknown>, scope?: unknown) => void;
  };
  const { buildDesktopAntdTheme } = require('./antdBridge.ts') as {
    buildDesktopAntdTheme: (
      mode: 'light' | 'dark',
      appSeed?: string | null,
      prefs?: Record<string, unknown>,
    ) => Record<string, unknown>;
  };
  const { buildDesktopSkinVars, resolveCuratedSkinAccent } = require('./skins.ts') as {
    buildDesktopSkinVars: (
      mode: 'light' | 'dark',
      appSeed?: string | null,
      prefs?: Record<string, unknown>,
    ) => Record<string, string>;
    resolveCuratedSkinAccent: (skinId: string, mode: 'light' | 'dark') => string;
  };

  // 9a. antdThemeResolver.ts 与 appearancePanelSlot.ts 严禁出现任何桌面专属标记（保证 common.js 零污染）
  for (const cleanFile of ['../common/theme/antdThemeResolver.ts', '../common/theme/appearancePanelSlot.ts']) {
    const cleanSource = fs.readFileSync(path.resolve(__dirname, cleanFile), 'utf8');
    assert.strictEqual(
      /desktopModern|desktop-modern|data-pd-desktop|__PD_DESKTOP/i.test(cleanSource),
      false,
      `${cleanFile} 禁止包含任何桌面现代化专属标记`,
    );
  }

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
  const innerConfigProviderProps: Array<Record<string, unknown>> = [];
  const FakeInnerConfigProvider = (props: Record<string, unknown> & { children?: React.ReactNode }) => {
    innerConfigProviderProps.push(props);
    return React.createElement('div', null, props.children);
  };
  const FakeAntdConfigProvider = ({ children }: { theme?: Record<string, unknown>; children?: React.ReactNode }) =>
    React.createElement('div', null, children);
  const FakeAppearanceDrawer = ({ open }: { open: boolean }) =>
    React.createElement('aside', { 'data-drawer-open': String(open) });
  const FakeAppearanceTrigger = () => React.createElement('div', null, '外观偏好');
  const fakeLucideRenderer = () => null;
  const OPEN_EVENT = 'pd:open-appearance-panel';

  const providerStates: unknown[] = [];
  let stateCursor = 0;
  let pendingEffect: (() => (() => void) | void) | null = null;
  let effectCleanup: (() => void) | void;
  let observerCb: (() => void) | null = null;
  let currentGlobalSeed = PLATFORM_PRIMARY;
  const attrs = new Map<string, string>();
  const fakeDocEl = {
    getAttribute: (k: string) => attrs.get(k) ?? null,
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    removeAttribute: (k: string) => attrs.delete(k),
  };
  const winEventMap = new Map<string, Set<() => void>>();
  const fakeProviderWin = {
    addEventListener: (type: string, fn: () => void) => {
      if (!winEventMap.has(type)) winEventMap.set(type, new Set());
      winEventMap.get(type)?.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      winEventMap.get(type)?.delete(fn);
    },
    dispatchEvent: (ev: { type: string }) => {
      for (const fn of winEventMap.get(ev.type) ?? []) fn();
      return true;
    },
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

  let hookedForMainProvider = true;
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
            if (!hookedForMainProvider) {
              return React.useState(init);
            }
            const idx = stateCursor++;
            if (idx >= providerStates.length) {
              providerStates[idx] = typeof init === 'function' ? (init as () => unknown)() : init;
            }
            const setState = (updater: unknown) => {
              providerStates[idx] =
                typeof updater === 'function'
                  ? (updater as (prev: unknown) => unknown)(providerStates[idx])
                  : updater;
            };
            return [providerStates[idx], setState];
          },
          useEffect(effect: () => (() => void) | void) {
            if (!hookedForMainProvider) {
              return React.useEffect(effect);
            }
            if (!pendingEffect) pendingEffect = effect;
          },
          useCallback<T>(fn: T, deps?: unknown[]): T {
            if (!hookedForMainProvider) {
              return React.useCallback(fn as unknown as (...args: never[]) => unknown, deps ?? []) as unknown as T;
            }
            return fn;
          },
          useMemo(factory: () => unknown, deps?: unknown[]) {
            if (!hookedForMainProvider) {
              return React.useMemo(factory, deps ?? []);
            }
            return factory();
          },
          useSyncExternalStore<T>(subscribe: (listener: () => void) => () => void, getSnapshot: () => T, getServerSnapshot: () => T) {
            return hookedForMainProvider ? getSnapshot() : React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
          },
        };
      }
      if (req === 'antd') return { ConfigProvider: FakeInnerConfigProvider };
      if (req === 'motion/react') return { MotionConfig: FakeMotionConfig };
      if (req === 'src/common/providers/theme/AntdConfigProvider') return { __esModule: true, default: FakeAntdConfigProvider };
      if (req === 'src/common/theme/antdThemeResolver') return { AntdThemeResolverContext };
      if (req === 'src/common/theme/appearancePanelSlot') {
        return { AppearancePanelBridgeContext, UserDrawerThemeExtraContext };
      }
      if (req === 'src/common/theme/tableDensityContext') return { TableDimensionAdapterContext };
      if (req === 'src/common/theme/standaloneRootHost') return standaloneHost;
      if (req === 'src/common/theme/applyThemeVars') {
        return {
          currentThemeMode: () => (attrs.get('data-theme') === 'dark' ? 'dark' : 'light'),
          currentThemeSeed: () => currentGlobalSeed,
          getThemeSnapshot: () => ({ seed: currentGlobalSeed, mode: attrs.get('data-theme') === 'dark' ? 'dark' : 'light' }),
          subscribeThemeSnapshot: () => () => {},
        };
      }
      if (req === 'src/common/theme/palette') {
        return { antdTheme, buildThemeVars, PLATFORM_PRIMARY };
      }
      if (req === 'src/ming-ui/components/IconRendererContext') return { IconRendererContext };
      if (req === './antdBridge') return { buildDesktopAntdTheme };
      if (req === './skins') return { buildDesktopSkinVars, resolveCuratedSkinAccent };
      if (req === './AppearancePanel') {
        return {
          APPEARANCE_PANEL_OPEN_EVENT: OPEN_EVENT,
          AppearancePanelDrawer: FakeAppearanceDrawer,
          AppearanceTriggerItem: FakeAppearanceTrigger,
        };
      }
      if (req === './lucideIconMap') return { renderDesktopLucideIcon: fakeLucideRenderer };
      if (req === './preferences') return prefsMod;
      if (req === './tableDensity') return tableDensityMod;
      if (req === './skinRuntime') return { resolveCurrentPrefsScope: () => ({}) };
      if (req === 'src/common/mdcss/fonts.css') return {};
      return require(req);
    });
    assert.ok(mod.exports.default, 'DesktopModernProvider 默认导出缺失');
    return mod.exports.default;
  };

  const DesktopModernProvider = loadProvider();
  const renderProvider = (children: React.ReactNode) => {
    hookedForMainProvider = true;
    stateCursor = 0;
    return DesktopModernProvider({ children });
  };
  const routerSubtree = React.createElement('section', { id: 'router-subtree-sentinel' }, 'Router');

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  const prevDocument = g['document'];
  const prevMutationObserver = g['MutationObserver'];
  const prevLocalStorage = g['localStorage'];
  const prevSessionStorage = g['sessionStorage'];
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();

  try {
    g['window'] = fakeProviderWin;
    g['document'] = { documentElement: fakeDocEl };
    g['MutationObserver'] = FakeProviderObserver;
    g['localStorage'] = {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => localMap.set(k, v),
      removeItem: (k: string) => localMap.delete(k),
    };
    g['sessionStorage'] = {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => sessionMap.set(k, v),
      removeItem: (k: string) => sessionMap.delete(k),
    };

    const inspectTree = (tree: React.ReactElement<Record<string, unknown>>) => {
      assert.strictEqual(tree.type, FakeMotionConfig, '第 1 层必须恒为 MotionConfig');
      const iconLayer = tree.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(iconLayer.type, IconRendererContext.Provider, '第 2 层必须恒为 IconRendererContext.Provider');
      const resolverLayer = iconLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(
        resolverLayer.type,
        AntdThemeResolverContext.Provider,
        '第 3 层必须恒为 AntdThemeResolverContext.Provider',
      );
      const drawerExtraLayer = resolverLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(
        drawerExtraLayer.type,
        UserDrawerThemeExtraContext.Provider,
        '第 4 层必须恒为 UserDrawerThemeExtraContext.Provider',
      );
      const bridgeLayer = drawerExtraLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(
        bridgeLayer.type,
        AppearancePanelBridgeContext.Provider,
        '第 5 层必须恒为 AppearancePanelBridgeContext.Provider',
      );
      const tableDensityLayer = bridgeLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(
        tableDensityLayer.type,
        TableDimensionAdapterContext.Provider,
        '第 6 层必须恒为 TableDimensionAdapterContext.Provider',
      );
      const antdLayer = tableDensityLayer.props['children'] as React.ReactElement<Record<string, unknown>>;
      assert.strictEqual(antdLayer.type, FakeAntdConfigProvider, '第 7 层必须恒为 AntdConfigProvider');
      const themeProp = antdLayer.props['theme'] as Record<string, unknown> | undefined;
      assert.ok(themeProp && typeof themeProp === 'object', 'AntdConfigProvider 的 theme 必须始终为非空 ThemeConfig');
      const antdChildren = antdLayer.props['children'] as React.ReactElement<Record<string, unknown>>[];
      assert.strictEqual(Array.isArray(antdChildren), true);
      assert.strictEqual(antdChildren[0], routerSubtree, 'Router 子树必须始终位于索引 0 且引用不变');
      assert.strictEqual(antdChildren[1].type, FakeAppearanceDrawer, '索引 1 必须恒为 AppearancePanelDrawer');
      return {
        reducedMotion: tree.props['reducedMotion'],
        iconRenderer: iconLayer.props['value'],
        resolveAntdTheme: resolverLayer.props['value'] as (seed?: string | null) => Record<string, unknown>,
        userDrawerExtra: drawerExtraLayer.props['value'],
        appearancePanelBridge: bridgeLayer.props['value'] as { open: () => void } | null,
        tableDensityAdapter: tableDensityLayer.props['value'] as {
          densityKey: string;
          resolveRowHeight: (base: number, rowHeightEnum?: number) => number;
          resolveHeadHeight?: (base: number) => number;
        } | null,
        drawerOpen: Boolean(antdChildren[1].props['open']),
        outerTheme: themeProp,
      };
    };

    // 9b. 初始激活（浅色 + 暗色）：桌面模式统一锁定当前皮肤精选和谐色，不受旧粉色/亮橙应用色冲坏
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    const initial = inspectTree(renderProvider(routerSubtree));
    effectCleanup = pendingEffect?.();
    assert.strictEqual(initial.iconRenderer, fakeLucideRenderer);
    assert.strictEqual(typeof initial.userDrawerExtra, 'function', '激活态 UserDrawerThemeExtraContext 必须非空');
    assert.strictEqual(typeof initial.appearancePanelBridge?.open, 'function', '激活态 AppearancePanelBridgeContext 必须暴露 open()');
    assert.strictEqual(initial.drawerOpen, false);
    assert.strictEqual(standaloneHost.hasStandaloneRootWrapper(), true, '挂载后必须注册独立 Root 宿主适配器');

    for (const mode of ['light', 'dark'] as const) {
      if (mode === 'dark') attrs.set('data-theme', 'dark');
      else attrs.delete('data-theme');
      observerCb?.();

      const observed = inspectTree(renderProvider(routerSubtree));
      const expectedSkinId = prefsMod.resolveEffectiveDesktopSkin(mode, 'auto');
      const expectedCuratedSeed = resolveCuratedSkinAccent(expectedSkinId, mode);
      const expectedSkin = buildDesktopSkinVars(mode, expectedCuratedSeed);

      for (const appSeed of ['#ff9800', '#eb2f96']) {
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
        const expectedDesktop = buildDesktopAntdTheme(mode, expectedCuratedSeed);
        assert.deepStrictEqual(
          nestedTheme,
          expectedDesktop,
          `${mode}/${appSeed} 桌面模式内层必须统一锁定皮肤精选色 ${expectedCuratedSeed}`,
        );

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

    // 9c. 通过 AppearancePanelBridgeContext.open() 与事件均可打开外观面板 + 切换三档密度（32/38/44px）与 prefs + 连续切换 data-pd-desktop：7 层拓扑零变化
    attrs.delete('data-theme');
    observerCb?.();
    inspectTree(renderProvider(routerSubtree)).appearancePanelBridge?.open();
    const withBridgeOpen = inspectTree(renderProvider(routerSubtree));
    assert.strictEqual(withBridgeOpen.drawerOpen, true, 'AppearancePanelBridgeContext.open() 必须打开外观偏好抽屉');
    fakeProviderWin.dispatchEvent({ type: OPEN_EVENT });
    const withDrawerOpen = inspectTree(renderProvider(routerSubtree));
    assert.strictEqual(withDrawerOpen.drawerOpen, true);

    for (const [density, expectedRowHeight] of [
      ['compact', 32],
      ['default', 38],
      ['comfortable', 44],
    ] as const) {
      prefsMod.writeDesktopPrefs({ ...prefsMod.DEFAULT_DESKTOP_PREFS, density });
      const densityObserved = inspectTree(renderProvider(routerSubtree));
      assert.ok(densityObserved.tableDensityAdapter, `激活态 ${density} 必须注入 TableDimensionAdapter`);
      assert.strictEqual(densityObserved.tableDensityAdapter?.densityKey, density);
      assert.strictEqual(densityObserved.tableDensityAdapter?.resolveRowHeight(34, 0), expectedRowHeight);
    }

    prefsMod.writeDesktopPrefs({ ...prefsMod.DEFAULT_DESKTOP_PREFS, motion: 'reduced', radius: 'rounded' });
    const withReducedMotion = inspectTree(renderProvider(routerSubtree));
    assert.strictEqual(withReducedMotion.reducedMotion, 'always');

    const transitions = [false, true, false];
    for (const active of transitions) {
      if (active) attrs.set(DESKTOP_MODERN_ATTR, '1');
      else attrs.delete(DESKTOP_MODERN_ATTR);
      observerCb?.();
      const observed = inspectTree(renderProvider(routerSubtree));
      assert.strictEqual(observed.iconRenderer, active ? fakeLucideRenderer : null);
      assert.strictEqual(
        observed.userDrawerExtra === null,
        !active,
        active ? '激活态 UserDrawerThemeExtraContext 不得为 null' : '退出态 UserDrawerThemeExtraContext 必须为 null',
      );
      assert.strictEqual(
        observed.appearancePanelBridge === null,
        !active,
        active ? '激活态 AppearancePanelBridgeContext 不得为 null' : '退出态 AppearancePanelBridgeContext 必须为 null',
      );
      if (active) {
        assert.strictEqual(observed.tableDensityAdapter?.resolveRowHeight(34, 0), 38);
      } else {
        assert.strictEqual(observed.tableDensityAdapter, null, '退出桌面作用域时 TableDimensionAdapterContext 必须回退 null');
      }
      const resolvedApp = observed.resolveAntdTheme('#ff9800');
      assert.deepStrictEqual(
        resolvedApp,
        active
          ? buildDesktopAntdTheme('light', resolveCuratedSkinAccent('translucent-frost', 'light'), {
              ...prefsMod.DEFAULT_DESKTOP_PREFS,
              motion: 'reduced',
              radius: 'rounded',
            })
          : antdTheme('#ff9800'),
        active ? '重入激活态内层必须恢复桌面主题精选色' : '退出态内层必须切回经典 antdTheme',
      );
    }

    // 9d. 独立 Root 适配器联测：桌面激活态统一锁定皮肤精选色与表格密度，退出桌面作用域回落经典应用色
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    attrs.delete('data-theme');
    prefsMod.writeDesktopPrefs({ ...prefsMod.DEFAULT_DESKTOP_PREFS, density: 'comfortable' });
    currentGlobalSeed = '#ff9800';
    const frostCuratedSeed = resolveCuratedSkinAccent('translucent-frost', 'light');
    assert.strictEqual(standaloneHost.hasStandaloneRootWrapper(), true);
    assert.deepStrictEqual(
      standaloneHost.resolveStandaloneAntdTheme('#ff9800'),
      buildDesktopAntdTheme('light', frostCuratedSeed, { ...prefsMod.DEFAULT_DESKTOP_PREFS, density: 'comfortable' }),
    );

    const standaloneProbe = () => {
      const resolve = React.useContext(AntdThemeResolverContext);
      const iconFn = React.useContext(IconRendererContext);
      const cssVars = React.useContext(standaloneHost.StandaloneCssVarsContext);
      const tableAdapter = React.useContext(TableDimensionAdapterContext);
      const resolved = resolve();
      const btn = (resolved['components'] as Record<string, Record<string, string>>)['Button'];
      return React.createElement('div', {
        'data-btn-primary': btn['colorPrimary'],
        'data-has-icon-renderer': String(Boolean(iconFn)),
        'data-ctx-color-primary': cssVars?.['--color-primary'] ?? '',
        'data-ctx-accent-solid': cssVars?.['--pd-accent-solid'] ?? '',
        'data-table-row-height': tableAdapter ? String(tableAdapter.resolveRowHeight(34, 0)) : 'classic',
      });
    };

    hookedForMainProvider = false;
    const wrappedForAppA = standaloneHost.wrapStandaloneRootTree(React.createElement(standaloneProbe), '#ff9800');
    currentGlobalSeed = '#00bcd4';
    const comfortablePrefs = { ...prefsMod.DEFAULT_DESKTOP_PREFS, density: 'comfortable' };
    const curatedExpectedBtn = (
      buildDesktopAntdTheme('light', frostCuratedSeed, comfortablePrefs)['components'] as Record<
        string,
        Record<string, string>
      >
    )['Button']['colorPrimary'];
    const curatedExpectedThemeVars = buildThemeVars(frostCuratedSeed, 'light');
    const curatedExpectedSkinVars = buildDesktopSkinVars('light', frostCuratedSeed, comfortablePrefs);
    innerConfigProviderProps.length = 0;
    const standaloneActiveHtml = renderToStaticMarkup(wrappedForAppA as React.ReactElement);
    assert.strictEqual(innerConfigProviderProps.length, 1, '独立 Root 必须渲染内层 Antd ConfigProvider');
    const standaloneOverlayConfig = innerConfigProviderProps[0];
    assert.deepStrictEqual(
      (standaloneOverlayConfig['modal'] as Record<string, unknown>)?.['focusable'],
      { trap: false },
      '独立 Root 内层 ConfigProvider 必须为 modal 补齐 focusable: { trap: false }',
    );
    assert.deepStrictEqual(
      (standaloneOverlayConfig['drawer'] as Record<string, unknown>)?.['focusable'],
      { trap: false },
      '独立 Root 内层 ConfigProvider 必须为 drawer 补齐 focusable: { trap: false }',
    );
    assert.deepStrictEqual(
      (standaloneOverlayConfig['modal'] as Record<string, unknown>)?.['mask'],
      { blur: true },
      '独立 Root 内层 ConfigProvider 默认启用 modal 遮罩模糊',
    );
    assert.deepStrictEqual(
      (standaloneOverlayConfig['drawer'] as Record<string, unknown>)?.['mask'],
      { blur: true },
      '独立 Root 内层 ConfigProvider 默认启用 drawer 遮罩模糊',
    );
    assert.ok(standaloneActiveHtml.includes('data-pd-snapshot-root="1"'), '独立 Root 必须渲染 data-pd-snapshot-root="1"');
    assert.ok(
      standaloneActiveHtml.includes('data-table-row-height="44"'),
      '独立 Root 必须向子表透传当前桌面密度适配器（comfortable -> 44px）',
    );
    assert.ok(
      standaloneActiveHtml.includes(`--color-primary:${curatedExpectedThemeVars['--color-primary']}`),
      '独立 Root 内联 style 必须锁定当前皮肤精选 --color-primary',
    );
    assert.ok(
      standaloneActiveHtml.includes(`--pd-accent-solid:${curatedExpectedSkinVars['--pd-accent-solid']}`),
      '独立 Root 内联 style 必须锁定当前皮肤精选 --pd-accent-solid',
    );
    assert.ok(
      standaloneActiveHtml.includes(`data-ctx-color-primary="${curatedExpectedThemeVars['--color-primary']}"`),
      'StandaloneCssVarsContext 必须透传当前皮肤精选 --color-primary',
    );
    assert.ok(
      standaloneActiveHtml.includes(`data-ctx-accent-solid="${curatedExpectedSkinVars['--pd-accent-solid']}"`),
      'StandaloneCssVarsContext 必须透传当前皮肤精选 --pd-accent-solid',
    );
    assert.ok(
      standaloneActiveHtml.includes(`data-btn-primary="${curatedExpectedBtn}"`),
      `独立 Root 必须锁定当前皮肤精选主按钮色 ${curatedExpectedBtn}`,
    );
    assert.ok(standaloneActiveHtml.includes('data-has-icon-renderer="true"'));

    // 退出桌面作用域：hasStandaloneRootWrapper() 立即返回 false，且解析器与包装器回落纯经典路径（TableDimensionAdapterContext = null）
    attrs.delete(DESKTOP_MODERN_ATTR);
    assert.strictEqual(standaloneHost.hasStandaloneRootWrapper(), false, '退出桌面作用域后 hasStandaloneRootWrapper 必须立即为 false');
    assert.deepStrictEqual(standaloneHost.resolveStandaloneAntdTheme('#ff9800'), antdTheme('#ff9800'));
    const rawNode = React.createElement('span', null, 'classic-passthrough');
    assert.strictEqual(standaloneHost.wrapStandaloneRootTree(rawNode, '#ff9800'), rawNode, '退出桌面作用域后不得再包裹独立 Root');
    const classicAppABtn = (antdTheme('#ff9800')['components'] as Record<string, Record<string, string>>)['Button'][
      'colorPrimary'
    ];
    const standaloneClassicHtml = renderToStaticMarkup(wrappedForAppA as React.ReactElement);
    assert.ok(standaloneClassicHtml.includes(`data-btn-primary="${classicAppABtn}"`));
    assert.ok(standaloneClassicHtml.includes('data-has-icon-renderer="false"'));
    assert.ok(standaloneClassicHtml.includes('data-table-row-height="classic"'), '退出桌面作用域后独立 Root 表格密度必须回退 null');

    if (typeof effectCleanup === 'function') effectCleanup();
    assert.strictEqual(standaloneHost.hasStandaloneRootWrapper(), false, '卸载 Provider 后必须注销独立 Root 适配器');
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
    if (prevMutationObserver === undefined) delete g['MutationObserver'];
    else g['MutationObserver'] = prevMutationObserver;
    if (prevLocalStorage === undefined) delete g['localStorage'];
    else g['localStorage'] = prevLocalStorage;
    if (prevSessionStorage === undefined) delete g['sessionStorage'];
    else g['sessionStorage'] = prevSessionStorage;
  }
}

// 10. 样式回归护栏：全量 Phase 2 样式 0 处 transition: all / 0 处表格 .cell 过渡 / frost @supports + print / 零通配 * / 左侧导航与单行单元格回归
{
  const styleFiles = [
    'shell.less',
    'dashboard.less',
    'primitives.less',
    'tokens.less',
    'frost.less',
    'worksheet.less',
    'customPage.less',
    'workflow.less',
    'admin.less',
    'appearancePanel.less',
  ];
  const styleContents: Record<string, string> = {};
  for (const file of styleFiles) {
    const content = fs.readFileSync(path.join(__dirname, 'styles', file), 'utf8');
    styleContents[file] = content;
    assert.strictEqual(/\btransition\s*:\s*all\b/i.test(content), false, `${file} 禁止出现 transition: all`);
    assert.strictEqual(
      /\.(?:WorksheetTable|FixedTable|sheetViewTable)[^{]*\.cell\b/.test(content),
      false,
      `${file} 禁止对 WorksheetTable/FixedTable .cell 挂载样式或过渡`,
    );
  }

  const shellLess = styleContents['shell.less'];
  const worksheetLess = styleContents['worksheet.less'];
  const customPageLess = styleContents['customPage.less'];
  const workflowLess = styleContents['workflow.less'];
  const adminLess = styleContents['admin.less'];
  const primitivesLess = styleContents['primitives.less'];
  const tokensLess = styleContents['tokens.less'];
  const frostLess = styleContents['frost.less'];
  const collabAndControlsLess = fs.readFileSync(path.join(__dirname, 'styles', 'collabAndControls.less'), 'utf8');
  const indexLess = fs.readFileSync(path.join(__dirname, 'index.less'), 'utf8');

  // shell.less：左侧导航栏不得被压成 48px；.LeftAppGroupWrap .workSheetLeft 透明去边框且不得覆盖树形缩进 padding-left
  const extractBraceBlock = (src: string, anchor: RegExp, label: string): string => {
    const m = anchor.exec(src);
    assert.ok(m, `缺少样式块：${label}`);
    const openIdx = src.indexOf('{', m.index);
    assert.ok(openIdx >= 0, `样式块缺少左大括号：${label}`);
    let depth = 0;
    for (let i = openIdx; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) return src.slice(openIdx + 1, i);
      }
    }
    throw new Error(`样式块未闭合：${label}`);
  };
  const topLevelDecls = (block: string): string => {
    let depth = 0;
    let out = '';
    for (let i = 0; i < block.length; i++) {
      const ch = block[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (depth === 0) out += ch;
    }
    return out;
  };

  const pkgHeaderBlock = extractBraceBlock(shellLess, /\n\s*\.appPkgHeaderWrap\s*\{/, 'shell.less .appPkgHeaderWrap');
  assert.strictEqual(
    /\bheight\s*:\s*48px\b/.test(topLevelDecls(pkgHeaderBlock)),
    false,
    'shell.less .appPkgHeaderWrap 禁止无条件设置 height: 48px，否则会压塌 body.leftNavigationStyleWrap 左侧导航栏',
  );
  const topNavHeaderBlock = extractBraceBlock(
    shellLess,
    /body:not\(\.leftNavigationStyleWrap\)\s+\.appPkgHeaderWrap\s*\{/,
    'shell.less body:not(.leftNavigationStyleWrap) .appPkgHeaderWrap',
  );
  assert.match(topNavHeaderBlock, /\bheight\s*:\s*48px\s*;/);
  assert.match(topNavHeaderBlock, /\bborder-bottom\s*:\s*1px\s+solid\s+var\(--pd-border-hairline\)\s*;/);

  const leftNavHeaderBlock = extractBraceBlock(
    shellLess,
    /body\.leftNavigationStyleWrap\s+\.appPkgHeaderWrap\s*\{/,
    'shell.less body.leftNavigationStyleWrap .appPkgHeaderWrap',
  );
  assert.match(leftNavHeaderBlock, /\bheight\s*:\s*100%\s*;/);
  assert.match(leftNavHeaderBlock, /\bborder-bottom\s*:\s*none\s*;/);

  const leftAppGroupBlock = extractBraceBlock(pkgHeaderBlock, /\.LeftAppGroupWrap\s*\{/, 'shell.less .LeftAppGroupWrap');
  const leftGroupSheetBlock = extractBraceBlock(
    leftAppGroupBlock,
    /\.workSheetLeft\s*\{/,
    'shell.less .LeftAppGroupWrap .workSheetLeft',
  );
  assert.match(leftGroupSheetBlock, /background-color\s*:\s*transparent\s*!important\s*;/);
  assert.match(leftGroupSheetBlock, /border-right\s*:\s*none\s*!important\s*;/);

  const leftGroupItemBlock = extractBraceBlock(
    leftGroupSheetBlock,
    /\.workSheetItem\s*\{/,
    'shell.less .LeftAppGroupWrap .workSheetLeft .workSheetItem',
  );
  const leftGroupItemDecls = topLevelDecls(leftGroupItemBlock);
  assert.strictEqual(
    /\bpadding(?:-left)?\s*:/.test(leftGroupItemDecls),
    false,
    '.LeftAppGroupWrap .workSheetLeft .workSheetItem 禁止覆盖 padding-left，以保留 46px/62px 树形分组缩进',
  );

  const standaloneWorkSheetLeftBlock = extractBraceBlock(
    shellLess,
    /\n  \.workSheetLeft\s*\{/,
    'shell.less standalone .workSheetLeft',
  );
  const standaloneItemDecls = topLevelDecls(
    extractBraceBlock(standaloneWorkSheetLeftBlock, /\.workSheetItem\s*\{/, 'shell.less .workSheetLeft .workSheetItem'),
  );
  assert.strictEqual(
    /\bpadding(?:-left)?\s*:/.test(standaloneItemDecls),
    false,
    'shell.less 通用 .workSheetLeft .workSheetItem 禁止写 padding / padding-left 覆盖 LeftAppGroup 树形缩进',
  );

  assert.match(leftAppGroupBlock, /color\s*:\s*var\(--pd-text-secondary\)\s*!important\s*;/);
  assert.match(leftAppGroupBlock, /color\s*:\s*var\(--pd-text-tertiary\)\s*!important\s*;/);
  assert.match(leftGroupItemBlock, /color\s*:\s*var\(--pd-text-primary\)\s*!important\s*;/);
  assert.match(leftGroupItemBlock, /background-color\s*:\s*var\(--pd-accent-soft\)\s*!important\s*;/);
  assert.match(leftGroupItemBlock, /color\s*:\s*var\(--pd-accent-text\)\s*!important\s*;/);
  assert.match(
    shellLess,
    /\.LeftAppGroupWrap[\s\S]*\.workSheetLeft\s+\.workSheetItem:not\(\.active\):hover[\s\S]*background-color\s*:\s*var\(--pd-hover-bg\)\s*!important\s*;/,
  );

  // Chrome 103 兼容：shell.less、worksheet.less、customPage.less 与 workflow.less 禁止 CSS4 :not(a b) 或 :not(a, b) 复杂选择器
  for (const [name, css] of [
    ['shell.less', shellLess],
    ['worksheet.less', worksheetLess],
    ['customPage.less', customPageLess],
    ['workflow.less', workflowLess],
    ['admin.less', adminLess],
  ] as const) {
    const notArgs = [...css.matchAll(/:not\(([^)]+)\)/g)].map(m => m[1]);
    for (const arg of notArgs) {
      const stripped = arg.replace(/'[^']*'|"[^"]*"/g, '').trim();
      assert.strictEqual(
        /[\s,]/.test(stripped),
        false,
        `${name} 禁止使用 Chrome 103 不兼容的 CSS4 :not(${arg}) 选择器`,
      );
    }
  }

  // tokens.less：.pd-lucide-icon 必须使用 :where() 零优先级防止压过 display: none，带 min-height: 1lh 避免浮动行高塌陷，
  // 子 <svg> 带 margin: auto 水平兜底居中，且修复 .ming.Item 绝对定位图标垂直居中（min-height: 0 避免 LineHeight40 撑出 4px）
  assert.match(
    tokensLess,
    /:where\(html\[data-pd-desktop='1'\]\s+\.pd-lucide-icon\)\s*\{[^}]*display:\s*inline-flex;[^}]*min-height:\s*1lh;/,
  );
  assert.match(
    tokensLess,
    /:where\(html\[data-pd-desktop='1'\]\s+\.pd-lucide-icon\s*>\s*svg\)\s*\{[^}]*margin:\s*auto;/,
  );
  assert.match(
    tokensLess,
    /\.ming\.Item\s+\.Item-content\s+\.Icon\.pd-lucide-icon\s*\{[\s\S]*top:\s*0;[\s\S]*bottom:\s*0;[\s\S]*height:\s*100%;[\s\S]*min-height:\s*0;/,
  );

  // admin.less：管理后台专属卡片（含 .analysis .content）必须严格限定在 html[data-pd-desktop='1'].AppAdmin 下
  const adminScopedBlock = extractBraceBlock(
    adminLess,
    /html\[data-pd-desktop='1'\]\.AppAdmin\s*\{/,
    'admin.less html[data-pd-desktop=1].AppAdmin',
  );
  assert.match(adminScopedBlock, /#mainContainer\s*\{/);
  assert.match(adminScopedBlock, /\.analysis\s+\.content\s*\{/);
  const adminUnscopedBlock = extractBraceBlock(
    adminLess,
    /\nhtml\[data-pd-desktop='1'\]\s*\{/,
    'admin.less unscoped html[data-pd-desktop=1]',
  );
  assert.strictEqual(
    /\.analysis\s+\.content|\.basicInfo\s+\.infoCard|\.infoWrap\s+\.content|#mainContainer|#menuList/.test(
      adminUnscopedBlock,
    ),
    false,
    'admin.less 管理后台专属选择器不得出现在未带 .AppAdmin 的根块中',
  );

  // customPage.less：被 index.less 引入、严格在 html[data-pd-desktop='1'] 下、零 backdrop-filter、接入 --pd-radius-*
  assert.match(indexLess, /@import\s+['"]\.\/styles\/customPage\.less['"]\s*;/);
  assert.match(customPageLess, /^[\s\S]*?html\[data-pd-desktop='1'\]\s*\{/);
  assert.strictEqual(/backdrop-filter\s*:/i.test(customPageLess), false, 'customPage.less 禁止使用 backdrop-filter');
  assert.match(customPageLess, /\.cardStyleWrap\s*\{[\s\S]*border-radius:\s*var\(--pd-radius-lg,\s*var\(--radius-lg\)\)/);
  assert.match(customPageLess, /\.widgetContent:not\(\.richText\)[\s\S]*border-radius:\s*var\(--pd-radius-(?:lg|md),\s*var\(--radius-(?:lg|md)\)\)/);
  assert.match(shellLess, /\.workSheetItem[\s\S]*\.nameWrap\s*\{[\s\S]*height:\s*var\(--pd-nav-item-height,\s*34px\);/);

  // workflow.less 与 shell.less：工作流编辑器点阵画布/去冰蓝顶栏/悬浮缩放条/零 backdrop-filter + 右侧聊天栏与表单配置顶栏和谐化
  assert.strictEqual(/backdrop-filter\s*:/i.test(workflowLess), false, 'workflow.less 禁止对画布/滚动容器使用 backdrop-filter');
  assert.match(workflowLess, /\.workflowSettingsHeader:not\(\.workflowReleaseHeader\)[\s\S]*background:\s*var\(--pd-surface-bg\);/);
  assert.match(workflowLess, /\.workflowEdit[\s\S]*radial-gradient\(circle,\s*var\(--pd-border-strong\)\s*1px,\s*transparent\s*1px\)/);
  assert.match(workflowLess, /\.workflowEditBtn:not\(\.mobile\)[\s\S]*border-radius:\s*var\(--pd-radius-md,\s*var\(--radius-md\)\);/);
  assert.match(shellLess, /\.ChatList-wrapper\s*\{[\s\S]*background-color:\s*var\(--pd-shell-bg\)\s*!important;/);
  assert.match(shellLess, /\.worksheetConfigHeader[\s\S]*background-color:\s*var\(--pd-surface-bg\)\s*!important;/);

  // worksheet.less：单行数据单元格三档垂直居中与单行文本裁剪，且严守 .cell 零 height / 零 transition / 零 animation
  const sheetTableBlocks = [
    extractBraceBlock(worksheetLess, /\n  \.sheetViewTable\s*\{/, 'worksheet.less default .sheetViewTable'),
    extractBraceBlock(
      worksheetLess,
      /data-pd-density='compact'\]\s*\{[\s\S]*?\.sheetViewTable\s*\{/,
      'worksheet.less compact .sheetViewTable',
    ),
    extractBraceBlock(
      worksheetLess,
      /data-pd-density='comfortable'\]\s*\{[\s\S]*?\.sheetViewTable\s*\{/,
      'worksheet.less comfortable .sheetViewTable',
    ),
  ];
  for (const blk of sheetTableBlocks) {
    assert.strictEqual(/(?:^|[;\s{])height\s*:/m.test(blk), false, 'worksheet.less .sheetViewTable .cell 禁止设 height');
    assert.strictEqual(/\b(?:transition|animation)\s*:/i.test(blk), false, 'worksheet.less .sheetViewTable .cell 禁止设 transition/animation');
  }
  assert.match(sheetTableBlocks[0], /&\.rowHeight-0:not\(\.row-head\):not\(\.row-foot\):not\(\.isediting\)[\s\S]*padding-top:\s*9px;/);
  assert.match(sheetTableBlocks[1], /\.cell\.rowHeight-0:not\(\.row-head\):not\(\.row-foot\):not\(\.isediting\)[\s\S]*padding-top:\s*6px;/);
  assert.match(sheetTableBlocks[2], /\.cell\.rowHeight-0:not\(\.row-head\):not\(\.row-foot\):not\(\.isediting\)[\s\S]*padding-top:\s*var\(--space-3\);/);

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
  assert.match(primitivesLess, /\.ant-btn\.saveAndContinueBtn\s*\{/);
  assert.strictEqual(
    /\.ming\.(?:Button|Input|Textarea|Dropdown|Checkbox|Radio|Switch)\b/.test(primitivesLess),
    false,
    'primitives.less 已退役的 .ming.* 表单原语老样式必须全部清理（由 Antd 6 原生组件与 antdBridge Token 接管）',
  );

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
  assert.match(tokensLess, /html\[data-pd-desktop='1'\]\[data-pd-motion='reduced'\]/);
  assert.match(tokensLess, /html\[data-pd-desktop='1'\]\[data-pd-skin-switching='1'\]/);
  assert.match(
    tokensLess,
    /\.numberControlBox,\s*\.ant-input-number,\s*\.ant-input-number-input,[\s\S]*?font-variant-numeric:\s*tabular-nums lining-nums;/,
    'tokens.less 必须将 .ant-input-number 与 .ant-input-number-input 纳入 tabular-nums 等宽数字规则',
  );

  // 回归锁：tokens.less 减弱动效规则块严禁对 .ant-modal / .ant-modal-mask 设 animation: none
  // （会吞掉 Antd 6 CSSMotion 的 animationend 事件，导致弹窗透明假死、遮罩锁死整页）
  const tokensLessNoComments = tokensLess.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const attrReducedBlock =
    /html\[data-pd-desktop='1'\]\[data-pd-motion='reduced'\]\s*\{([\s\S]*?)\n\}/.exec(tokensLessNoComments)?.[1] ?? '';
  const mediaReducedBlock =
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)$/.exec(tokensLessNoComments)?.[1] ?? '';
  assert.ok(attrReducedBlock.length > 0, 'tokens.less 必须包含 data-pd-motion="reduced" 规则块');
  assert.ok(mediaReducedBlock.length > 0, 'tokens.less 必须包含 prefers-reduced-motion: reduce 规则块');
  for (const [label, block] of [
    ['data-pd-motion="reduced"', attrReducedBlock],
    ['@media (prefers-reduced-motion: reduce)', mediaReducedBlock],
  ] as const) {
    assert.match(
      block,
      /\.mui-dialog-mask:not\(\.ant-modal-mask\)/,
      `${label} 必须为 .mui-dialog-mask 加上 :not(.ant-modal-mask) 排除 Antd 6 Modal CSSMotion`,
    );
    assert.match(
      block,
      /\.mui-dialog-dialog:not\(\.ant-modal-container\)/,
      `${label} 必须为 .mui-dialog-dialog 加上 :not(.ant-modal-container) 排除 Antd 6 Modal CSSMotion`,
    );
    assert.strictEqual(
      /\.ming\.Switch\b/.test(block),
      false,
      `${label} 不得残留已退役的 .ming.Switch 规则`,
    );
    const animNoneRules = [...block.matchAll(/([^{}]+)\{([^{}]*animation\s*:\s*none[^{}]*)\}/g)];
    assert.ok(animNoneRules.length > 0, `${label} 必须保留非 CSSMotion 元素的 animation: none 规则`);
    for (const [, selectorText] of animNoneRules) {
      assert.strictEqual(
        /(?:^|[\s,>+~])\.ant-modal(?=$|[\s,>+~.{:#[])/.test(selectorText ?? ''),
        false,
        `${label} 的 animation: none 规则严禁包含 .ant-modal`,
      );
      assert.strictEqual(
        /(?:^|[\s,>+~])\.ant-modal-mask(?=$|[\s,>+~.{:#[])/.test(selectorText ?? ''),
        false,
        `${label} 的 animation: none 规则严禁包含 .ant-modal-mask`,
      );
    }
  }

  // frost.less 仅在 @supports (backdrop-filter: 块中启用毛玻璃且必含 @media print 兜底；
  // 弹窗/抽屉毛玻璃必须落在 ::before 伪元素，容器本身设 backdrop-filter: none 避免形成 fixed 包含块
  const beforeSupports = frostLess.split(/@supports\s*\(backdrop-filter:/)[0] ?? '';
  assert.strictEqual(/backdrop-filter\s*:/.test(beforeSupports), false, 'frost.less 毛玻璃必须包裹在 @supports 内');
  assert.match(frostLess, /@supports\s*\(backdrop-filter:/);
  assert.match(
    frostLess,
    /\.mui-dialog-dialog[\s\S]*?backdrop-filter:\s*none;[\s\S]*?&::before\s*\{[\s\S]*?backdrop-filter:\s*saturate\(160%\)\s*blur\(16px\)/,
    'frost.less 必须让 .mui-dialog-dialog 自身 backdrop-filter: none 并将毛玻璃放在 ::before 伪元素',
  );
  assert.match(frostLess, /@media\s+print\s*\{[\s\S]*backdrop-filter:\s*none\s*!important/);

  // frost.less 严禁对原生 position: absolute 浮层 .batchOperateCon / .toolBarWrap 施加 position: relative；
  // 且 5 个原生 position: static 的 ::before 毛玻璃容器必须补齐 position: relative
  const postcss = require('postcss') as typeof import('postcss');
  const frostRoot = postcss.parse(frostLess);
  const blurredMaskPanels = [
    '.ant-modal-mask-blur ~ .ant-modal-wrap .ant-modal-container',
    '.ant-modal-mask-blur ~ .ant-modal-wrap .mui-dialog-dialog',
    '.ant-drawer-mask-blur ~ .ant-drawer-content-wrapper .ant-drawer-section',
    '.ant-drawer-mask-blur ~ .ant-drawer-content-wrapper .pd-appearance-drawer',
    '.mui-dialog-container:not(.ant-modal-root) > .mui-dialog-mask ~ .mui-dialog-scroll-container > .mui-dialog-dialog',
    '.globalSearchWrap .globalSearchPalette',
  ];
  const frostSupports = frostRoot.nodes.find(
    (node): node is import('postcss').AtRule => node.type === 'atrule' && node.name === 'supports',
  );
  assert.ok(frostSupports);
  const isFrostRule = (node: import('postcss').ChildNode | undefined): node is import('postcss').Rule =>
    node?.type === 'rule';
  const frostScope = frostSupports.nodes?.find(isFrostRule);
  const frostDedup = frostScope?.last;
  if (!isFrostRule(frostDedup)) throw new Error('frost.less 缺少遮罩毛玻璃去重规则');
  assert.deepEqual(frostDedup.selectors, blurredMaskPanels);
  for (const prop of ['background', 'background-color']) {
    assert.ok(
      frostDedup.nodes.some(
        node => node.type === 'decl' && node.prop === prop && node.value === 'var(--pd-elevated-bg)' && node.important,
      ),
    );
  }
  assert.ok(frostDedup.nodes.some(node => node.type === 'decl' && node.prop === 'isolation' && node.value === 'auto'));
  const frostDedupLayer = frostDedup.nodes.find(node => isFrostRule(node) && node.selector === '&::before');
  if (!isFrostRule(frostDedupLayer)) throw new Error('frost.less 缺少内层伪元素去重规则');
  for (const prop of ['display', '-webkit-backdrop-filter', 'backdrop-filter']) {
    assert.ok(
      frostDedupLayer.nodes.some(
        node => node.type === 'decl' && node.prop === prop && node.value === 'none' && node.important,
      ),
    );
  }
  const frostRelativeSelectors: string[] = [];
  frostRoot.walkRules(rule => {
    const setsRelative = rule.nodes.some(
      node => node.type === 'decl' && node.prop.toLowerCase() === 'position' && /\brelative\b/i.test(node.value),
    );
    if (!setsRelative) return;
    frostRelativeSelectors.push(rule.selector);
    assert.strictEqual(
      /\.(batchOperateCon|toolBarWrap)(?![\w-])/.test(rule.selector),
      false,
      `frost.less 严禁对 .batchOperateCon 或 .toolBarWrap 施加 position: relative（命中选择器：${rule.selector}）`,
    );
  });
  const frostRelativeJoined = frostRelativeSelectors.join(', ');
  for (const requiredStaticHost of [
    '.ant-popover-container',
    '.ant-drawer-section',
    '.addFilterPopup:not(.inEmpty)',
    '.InboxFilterWrapper',
    '.integrationTaskNodeAct',
  ]) {
    assert.ok(
      frostRelativeJoined.includes(requiredStaticHost),
      `frost.less 必须为原生 position: static 毛玻璃容器 ${requiredStaticHost} 声明 position: relative`,
    );
  }

  // Wave 25.1 P0/P1/P2 防回流：
  // 1) 严禁对非 Portal 下拉/外置关闭叉/名片尖角/日程弹层容器施加 overflow: hidden
  const assertNoOverflowHiddenOn = (lessSrc: string, fileLabel: string, forbiddenSelectorRe: RegExp, label: string) => {
    const root = postcss.parse(lessSrc);
    root.walkRules(rule => {
      const hasOverflowHidden = rule.nodes.some(
        node => node.type === 'decl' && node.prop.toLowerCase() === 'overflow' && /\bhidden\b/i.test(node.value),
      );
      if (!hasOverflowHidden) return;
      assert.strictEqual(
        forbiddenSelectorRe.test(rule.selector),
        false,
        `${fileLabel} 严禁对 ${label} 施加 overflow: hidden（命中选择器：${rule.selector}）`,
      );
    });
  };
  assertNoOverflowHiddenOn(primitivesLess, 'primitives.less', /\.ant-modal-container(?![\w-])/, '.ant-modal-container');
  assertNoOverflowHiddenOn(primitivesLess, 'primitives.less', /\.cardContentBox(?![\w-])/, '.userCardSite .cardContentBox');
  assertNoOverflowHiddenOn(collabAndControlsLess, 'collabAndControls.less', /#kclistContainer\s*>\s*ul/, '#kclistContainer > ul');
  assertNoOverflowHiddenOn(collabAndControlsLess, 'collabAndControls.less', /\.mui-datetimerangepicker(?![\w-])/, '.mui-datetimerangepicker');
  assertNoOverflowHiddenOn(collabAndControlsLess, 'collabAndControls.less', /\.fc-popover(?![\w-])/, '.fc-popover');
  assertNoOverflowHiddenOn(workflowLess, 'workflow.less', /\.workflowHistoryContentWrap(?![\w-])/, '.workflowHistoryContentWrap');

  // 2) .qrHoverPanel 消除外层卡片框/双倍毛玻璃套娃；.addFilterPopup .ming.Menu 透明去重框
  assert.strictEqual(/\.qrHoverPanel(?![\w-])/.test(frostLess), false, 'frost.less 禁止对 .qrHoverPanel 根节点重复挂载毛玻璃');
  assert.strictEqual(/\.qrHoverPanel(?![\w-])/.test(primitivesLess), false, 'primitives.less 禁止对 .qrHoverPanel 根节点重复加边框');
  assert.match(
    worksheetLess,
    /\.qrHoverPanel\.ant-popover\s*\{[\s\S]*?background:\s*transparent\s*!important;[\s\S]*?\.ant-popover-container\s*\{[\s\S]*?width:\s*160px;[\s\S]*?height:\s*180px;/,
    'worksheet.less .qrHoverPanel.ant-popover 必须外层透明无框、由内层 .ant-popover-container 承载尺寸与圆角',
  );
  assert.match(frostLess, /\.addFilterPopup\s+\.ming\.Menu/, 'frost.less 必须将 .addFilterPopup .ming.Menu 纳入透明内层守卫');
  assert.match(primitivesLess, /\.addFilterPopup\s+\.ming\.Menu/, 'primitives.less 必须将 .addFilterPopup .ming.Menu 纳入透明内层守卫');

  // 3) .AppCalendar 挂在 <html> 上，必须用 &.AppCalendar 而非后代选择器；.fc-popover 为滚动容器不得用 ::before
  assert.strictEqual(/(?<!&)\.AppCalendar(?![\w-])/.test(collabAndControlsLess), false, 'collabAndControls.less 必须使用 &.AppCalendar');
  assert.strictEqual(/(?<!&)\.AppCalendar(?![\w-])/.test(frostLess), false, 'frost.less 必须使用 &.AppCalendar');
  assert.strictEqual(/\.fc-popover::before/.test(frostLess), false, 'frost.less 禁止对滚动容器 .fc-popover 挂载 ::before 毛玻璃');
  assert.match(
    frostLess,
    /\.inboxAppFilterWrapper,\s*&\.AppCalendar\s+\.fc-popover\s*\{[\s\S]*?background:\s*var\(--pd-frost-elevated\)\s*!important;/,
    'frost.less 必须将 &.AppCalendar .fc-popover 放在滚动容器微透实色组',
  );

  // 3b) Antd 6 下拉浮层（.ant-select-dropdown / .ant-dropdown-menu）必须使用实色高程表面与单环阴影，
  // 禁止在 frost.less 使用半透明 --pd-frost-elevated 或叠加 1px 强边框，且禁止在 primitives.less 硬覆盖选项圆角或暗色双环边框
  {
    const antdPopupSelectors = ['.ant-select-dropdown', '.ant-dropdown-menu'] as const;
    const frostPopupRule = frostScope?.nodes?.find(
      (node): node is import('postcss').Rule =>
        isFrostRule(node) && antdPopupSelectors.every(sel => node.selectors.includes(sel)),
    );
    assert.ok(frostPopupRule, 'frost.less @supports 内必须包含 .ant-select-dropdown / .ant-dropdown-menu 实色无框规则');
    for (const prop of ['background', 'background-color']) {
      assert.ok(
        frostPopupRule.nodes.some(
          node => node.type === 'decl' && node.prop === prop && node.value === 'var(--pd-elevated-bg)' && node.important,
        ),
        `frost.less 下拉浮层必须显式设置实色 ${prop}: var(--pd-elevated-bg) !important`,
      );
    }
    assert.ok(
      frostPopupRule.nodes.some(
        node => node.type === 'decl' && node.prop === 'border' && node.value === 'none' && node.important,
      ),
      'frost.less 下拉浮层必须设置 border: none !important 避免双层边框',
    );
    frostSupports.walkRules(rule => {
      const hitsAntdPopup = antdPopupSelectors.some(sel => rule.selectors.includes(sel));
      if (!hitsAntdPopup) return;
      assert.strictEqual(
        rule.nodes.some(node => node.type === 'decl' && /--pd-frost-elevated/.test(node.value)),
        false,
        `frost.less 禁止对 Antd 下拉浮层使用无模糊半透明 --pd-frost-elevated（命中：${rule.selector}）`,
      );
      assert.strictEqual(
        rule.nodes.some(node => node.type === 'decl' && /^border(?:-color)?$/i.test(node.prop) && /--pd-frost-border/.test(node.value)),
        false,
        `frost.less 禁止对 Antd 下拉浮层叠加 --pd-frost-border 强边框（命中：${rule.selector}）`,
      );
    });
    const primitivesRoot = postcss.parse(primitivesLess);
    primitivesRoot.walkRules(rule => {
      const setsRadiusXs = rule.nodes.some(
        node => node.type === 'decl' && node.prop === 'border-radius' && /--pd-radius-xs/.test(node.value),
      );
      if (setsRadiusXs) {
        assert.strictEqual(
          /\.ant-select-item-option(?![\w-])|\.ant-dropdown-menu-item(?![\w-])/.test(rule.selector),
          false,
          `primitives.less 禁止对 .ant-select-item-option/.ant-dropdown-menu-item 硬覆盖 --pd-radius-xs（命中：${rule.selector}）`,
        );
      }
      const setsHairlineBorder = rule.nodes.some(
        node => node.type === 'decl' && node.prop === 'border' && /--pd-border-hairline/.test(node.value),
      );
      if (setsHairlineBorder) {
        assert.strictEqual(
          /\.ant-select-dropdown(?![\w-])|\.ant-dropdown-menu(?![\w-])/.test(rule.selector),
          false,
          `primitives.less 禁止对 Antd 下拉浮层追加 border 以免与阴影细描边叠加双环（命中：${rule.selector}）`,
        );
      }
    });
  }

  // 4) 全仓固定盒 Lucide 图标居中护栏
  assert.match(primitivesLess, /\.pd-lucide-icon\.InlineBlock\s*\{\s*display:\s*inline-flex\s*!important;/);
  assert.match(
    worksheetLess,
    /\.hoverGray\.pd-lucide-icon\s*\{[\s\S]*?display:\s*inline-flex;[\s\S]*?align-items:\s*center;[\s\S]*?justify-content:\s*center;[\s\S]*?vertical-align:\s*middle;/,
  );
  assert.match(
    worksheetLess,
    /\.valignWrapper\s*>\s*div\s*>\s*\.allVieListwIcon\s*\{[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*center;[\s\S]*?justify-content:\s*center;[\s\S]*?line-height:\s*1;/,
    'worksheet.less 必须通过块级 display: flex 消除 .allVieListwIcon 裸 <div> 包裹器的基线支柱',
  );
  assert.match(worksheetLess, /\.drawerWorksheetHidden\s+\.manageViewItem:hover\s+\.manageSettingIcon\.pd-lucide-icon\s*\{\s*display:\s*inline-flex;/);
  assert.match(worksheetLess, /\.moreBtn,\s*\[data-event='print'\],\s*\.closeBtn\s*\{[\s\S]*?display:\s*inline-flex;/);
  assert.match(customPageLess, /\.hoverGray\s*\{[\s\S]*?&\.pd-lucide-icon\s*\{[\s\S]*?display:\s*inline-flex;[\s\S]*?align-items:\s*center;[\s\S]*?justify-content:\s*center;/);
  assert.match(collabAndControlsLess, /\.kclist\s+\.pd-lucide-icon\.download,\s*\.kclist\s+\.pd-lucide-icon\.icon-rotate,\s*\.kclist\s+\.pd-lucide-icon\.preview\s*\{\s*display:\s*inline-flex;/);
}

// 11. index.html 4 皮肤 + 4 维属性 + subPath + 账号隔离 + 损坏 JSON 降级 Zero-FOUC 沙箱验证
{
  const runFullHeadSandbox = (opts: {
    pathname?: string;
    themeMode?: string;
    customSubPath?: string;
    accountId?: string;
    localStore?: Record<string, string>;
    sessionStore?: Record<string, string>;
  }) => {
    const attrs = new Map<string, string>([
      ['data-pd-stale', '1'],
      ['data-pd-density', 'stale'],
    ]);
    const docEl = {
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      removeAttribute: (k: string) => attrs.delete(k),
      getAttribute: (k: string) => attrs.get(k) ?? null,
      getAttributeNames: () => [...attrs.keys()],
    };
    const fakeWin: Record<string, unknown> = {
      __customSubPath__: opts.customSubPath ?? '',
      md: { global: { Account: { isPortal: false, accountId: opts.accountId } } },
      matchMedia: () => ({ matches: false }),
    };
    fakeWin['self'] = fakeWin;
    fakeWin['top'] = fakeWin;
    const localMap = opts.localStore ?? {};
    const sessionMap = opts.sessionStore ?? {};
    const fakeLocalStorage = {
      themeMode: opts.themeMode ?? 'light',
      getItem: (k: string) => (Object.prototype.hasOwnProperty.call(localMap, k) ? localMap[k] : null),
    };
    const fakeSessionStorage = {
      getItem: (k: string) => (Object.prototype.hasOwnProperty.call(sessionMap, k) ? sessionMap[k] : null),
    };

    // eslint-disable-next-line no-new-func
    new Function(
      'window',
      'document',
      'location',
      'navigator',
      'localStorage',
      'sessionStorage',
      'URLSearchParams',
      inlineHeadScript,
    )(
      fakeWin,
      { documentElement: docEl },
      { pathname: opts.pathname ?? '/dashboard', search: '', hash: '' },
      { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/128.0.0.0' },
      fakeLocalStorage,
      fakeSessionStorage,
      URLSearchParams,
    );
    return attrs;
  };

  // 11a. v1 温润纸感在首屏迁为微透质感，保留其他偏好（含 subPath 及账号 ID 规范化）
  const migratedAttrs = runFullHeadSandbox({
    pathname: '/HAP/dashboard',
    customSubPath: '/HAP/',
    accountId: 'user/a',
    localStore: {
      'pd_desktop_prefs_v1:/hap:user%2Fa': JSON.stringify({
        version: 1,
        skin: 'warm-paper',
        density: 'compact',
        radius: 'rounded',
        motion: 'reduced',
      }),
    },
  });
  assert.strictEqual(migratedAttrs.get('data-pd-desktop'), '1');
  assert.strictEqual(migratedAttrs.get('data-pd-skin'), 'translucent-frost');
  assert.strictEqual(migratedAttrs.get('data-pd-density'), 'compact');
  assert.strictEqual(migratedAttrs.get('data-pd-radius'), 'rounded');
  assert.strictEqual(migratedAttrs.get('data-pd-motion'), 'reduced');

  // 11b. 首屏对不同版本偏好的解析结果与运行时一致
  const { normalizeDesktopPrefs, resolveEffectiveDesktopSkin } =
    require('./preferences.ts') as typeof import('./preferences');
  for (const mode of ['light', 'dark'] as const) {
    const defaultAttrs = runFullHeadSandbox({ themeMode: mode });
    assert.strictEqual(defaultAttrs.get('data-theme'), mode === 'dark' ? 'dark' : undefined);
    assert.strictEqual(defaultAttrs.get('data-pd-skin'), 'translucent-frost');

    for (const version of [undefined, 1, 2, 3]) {
      for (const skin of ['auto', 'warm-paper', 'pure-minimal', 'deep-space', 'translucent-frost', 'invalid']) {
        const raw = JSON.stringify({ version, skin, density: 'compact', radius: 'rounded', motion: 'reduced' });
        const prefs = normalizeDesktopPrefs(raw);
        const expectedSkin = resolveEffectiveDesktopSkin(mode, prefs.skin);
        const attrs = runFullHeadSandbox({
          themeMode: mode,
          sessionStore: { 'pd_desktop_prefs_session_v1:/': raw },
        });
        assert.strictEqual(attrs.get('data-pd-skin'), expectedSkin, `${mode} v${version} ${skin}`);
        assert.strictEqual(attrs.get('data-pd-density'), prefs.density);
        assert.strictEqual(attrs.get('data-pd-radius'), prefs.radius);
        assert.strictEqual(attrs.get('data-pd-motion'), prefs.motion);
      }
    }
  }

  // 11c. 账号隔离：用户 B 绝不能读到用户 A 的 localStorage 或 sessionStorage hint；
  // 且未知身份（无 accountId）也绝不能读到上一登录用户的 sessionHint
  const userBAttrs = runFullHeadSandbox({
    accountId: 'user-b',
    localStore: {
      'pd_desktop_prefs_v1:/:user-a': JSON.stringify({ version: 1, skin: 'pure-minimal', density: 'compact' }),
    },
    sessionStore: {
      'pd_desktop_prefs_session_v1:/': JSON.stringify({
        version: 1,
        accountId: 'user-a',
        skin: 'pure-minimal',
        density: 'compact',
      }),
    },
  });
  assert.strictEqual(userBAttrs.get('data-pd-skin'), 'translucent-frost');
  assert.strictEqual(userBAttrs.get('data-pd-density'), 'default');

  const unknownIdentityAttrs = runFullHeadSandbox({
    sessionStore: {
      'pd_desktop_prefs_session_v1:/': JSON.stringify({
        version: 1,
        accountId: 'A',
        skin: 'pure-minimal',
        density: 'compact',
        radius: 'rounded',
        motion: 'reduced',
      }),
    },
  });
  assert.strictEqual(unknownIdentityAttrs.get('data-pd-skin'), 'translucent-frost', '未知身份不得泄露上一用户皮肤');
  assert.strictEqual(unknownIdentityAttrs.get('data-pd-density'), 'default', '未知身份不得泄露上一用户密度');
  assert.strictEqual(unknownIdentityAttrs.get('data-pd-radius'), 'default', '未知身份不得泄露上一用户圆角');
  assert.strictEqual(unknownIdentityAttrs.get('data-pd-motion'), 'full', '未知身份不得泄露上一用户动效');

  // 11f. index.html <head><style> 5 个渲染态壳底色与 skins.ts --pd-shell-bg 逐字节对齐
  {
    const { buildDesktopSkinVars } = require('./skins.ts') as {
      buildDesktopSkinVars: (
        mode: 'light' | 'dark',
        seed?: string | null,
        prefs?: Record<string, unknown>,
      ) => Record<string, string>;
    };
    const { DEFAULT_DESKTOP_PREFS } = require('./preferences.ts') as {
      DEFAULT_DESKTOP_PREFS: Record<string, unknown>;
    };
    const headStyleText = $('head style')
      .toArray()
      .map((node: unknown) => $(node).html() || '')
      .join('\n');
    const extractShellBg = (selectorRe: RegExp, label: string): string => {
      const m = selectorRe.exec(headStyleText);
      assert.ok(m && m[1], `index.html <head><style> 缺少 ${label} 背景声明`);
      return m[1];
    };
    const expectedStates: Array<{
      label: string;
      mode: 'light' | 'dark';
      skin: string;
      re: RegExp;
    }> = [
      {
        label: 'pure-minimal',
        mode: 'light',
        skin: 'pure-minimal',
        re: /html\[data-pd-desktop='1'\]\[data-pd-skin='pure-minimal'\]\s*\{[^}]*background-color:\s*(#[0-9a-f]{6})/i,
      },
      {
        label: 'warm-paper',
        mode: 'light',
        skin: 'warm-paper',
        re: /html\[data-pd-desktop='1'\]\[data-pd-skin='warm-paper'\]\s*\{[^}]*background-color:\s*(#[0-9a-f]{6})/i,
      },
      {
        label: 'deep-space',
        mode: 'dark',
        skin: 'deep-space',
        re: /html\[data-pd-desktop='1'\]\[data-pd-skin='deep-space'\]\s*\{[^}]*background-color:\s*(#[0-9a-f]{6})/i,
      },
      {
        label: 'translucent-frost light',
        mode: 'light',
        skin: 'translucent-frost',
        re: /html\[data-pd-desktop='1'\]\[data-pd-skin='translucent-frost'\]\s*\{[^}]*background-color:\s*(#[0-9a-f]{6})/i,
      },
      {
        label: 'translucent-frost dark',
        mode: 'dark',
        skin: 'translucent-frost',
        re: /html\[data-pd-desktop='1'\]\[data-pd-skin='translucent-frost'\]\[data-theme='dark'\]\s*\{[^}]*background-color:\s*(#[0-9a-f]{6})/i,
      },
    ];
    for (const st of expectedStates) {
      const actualBg = extractShellBg(st.re, st.label);
      const expectedBg = buildDesktopSkinVars(st.mode, null, {
        ...DEFAULT_DESKTOP_PREFS,
        skin: st.skin,
      })['--pd-shell-bg'];
      assert.strictEqual(actualBg, expectedBg, `${st.label} 首屏壳底色必须与 skins.ts --pd-shell-bg 逐字节一致`);
    }
  }

  // 11d. 损坏 JSON 与未知版本优雅降级到默认值
  const corruptAttrs = runFullHeadSandbox({
    sessionStore: { 'pd_desktop_prefs_session_v1:/': '{not-valid-json' },
  });
  assert.strictEqual(corruptAttrs.get('data-pd-skin'), 'translucent-frost');
  assert.strictEqual(corruptAttrs.get('data-pd-density'), 'default');
  assert.strictEqual(corruptAttrs.get('data-pd-radius'), 'default');
  assert.strictEqual(corruptAttrs.get('data-pd-motion'), 'full');

  const wrongVerAttrs = runFullHeadSandbox({
    sessionStore: { 'pd_desktop_prefs_session_v1:/': JSON.stringify({ version: 99, skin: 'pure-minimal' }) },
  });
  assert.strictEqual(wrongVerAttrs.get('data-pd-skin'), 'translucent-frost');

  // 11e. 受保护路径清空全部 data-pd-*
  const printAttrs = runFullHeadSandbox({ pathname: '/printForm/1' });
  assert.strictEqual([...printAttrs.keys()].filter(k => k.startsWith('data-pd-')).length, 0);
}

// 12. skinRuntime Phase 2：4 皮肤/4 维属性/快路径防漂移/runWithViewTransition 与退出清理验证
async function runPhase2SkinRuntimeChecks() {
  const {
    DESKTOP_SKIN_ATTR,
    DESKTOP_DENSITY_ATTR,
    DESKTOP_RADIUS_ATTR,
    DESKTOP_MOTION_ATTR,
    DESKTOP_SKIN_SWITCHING_ATTR,
    applyDesktopSkin,
    clearDesktopSkin,
    runWithViewTransition,
  } = require('./skinRuntime.ts') as {
    DESKTOP_SKIN_ATTR: string;
    DESKTOP_DENSITY_ATTR: string;
    DESKTOP_RADIUS_ATTR: string;
    DESKTOP_MOTION_ATTR: string;
    DESKTOP_SKIN_SWITCHING_ATTR: string;
    applyDesktopSkin: (el?: unknown, prefs?: Record<string, unknown>) => void;
    clearDesktopSkin: (el?: unknown) => void;
    runWithViewTransition: (fn: () => void, prefs?: { motion: 'full' | 'reduced' }) => void;
  };
  const { buildDesktopSkinVars, DESKTOP_SKIN_VAR_KEYS } = require('./skins.ts') as {
    buildDesktopSkinVars: (mode: 'light' | 'dark', seed?: string | null, prefs?: Record<string, unknown>) => Record<string, string>;
    DESKTOP_SKIN_VAR_KEYS: readonly string[];
  };

  const attrs = new Map<string, string>();
  const styleProps = new Map<string, string>();
  const fakeDocEl = {
    style: {
      setProperty: (k: string, v: string) => styleProps.set(k, v),
      removeProperty: (k: string) => styleProps.delete(k),
      getPropertyValue: (k: string) => styleProps.get(k) ?? '',
    },
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    removeAttribute: (k: string) => attrs.delete(k),
    getAttribute: (k: string) => attrs.get(k) ?? null,
  };

  let finishVt!: () => void;
  let vtCalls = 0;
  let reducedMedia = false;
  const fakeDoc: Record<string, unknown> = {
    documentElement: fakeDocEl,
    startViewTransition: (cb: () => void) => {
      vtCalls += 1;
      cb();
      return {
        finished: new Promise<void>(resolve => {
          finishVt = resolve;
        }),
      };
    },
  };
  const fakeWin = {
    matchMedia: () => ({ matches: reducedMedia }),
  };

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  const prevDocument = g['document'];

  try {
    g['window'] = fakeWin;
    g['document'] = fakeDoc;

    // 12a. 4 皮肤 + 4 维属性写入与快路径属性篡改恢复
    attrs.set(DESKTOP_MODERN_ATTR, '1');
    const customPrefs = {
      version: 2,
      skin: 'warm-paper',
      density: 'compact',
      radius: 'sharp',
      motion: 'reduced',
    };
    applyDesktopSkin(fakeDocEl, customPrefs);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'warm-paper');
    assert.strictEqual(attrs.get(DESKTOP_DENSITY_ATTR), 'compact');
    assert.strictEqual(attrs.get(DESKTOP_RADIUS_ATTR), 'sharp');
    assert.strictEqual(attrs.get(DESKTOP_MOTION_ATTR), 'reduced');
    assert.strictEqual(
      styleProps.get('--pd-radius-md'),
      buildDesktopSkinVars('light', null, customPrefs)['--pd-radius-md'],
    );

    // 外部篡改 data-pd-density 后必须通过快路径检测立即恢复
    attrs.set(DESKTOP_DENSITY_ATTR, 'tampered');
    applyDesktopSkin(fakeDocEl, customPrefs);
    assert.strictEqual(attrs.get(DESKTOP_DENSITY_ATTR), 'compact');

    // 微透玻璃皮肤写入 --pd-frost-* 变量
    applyDesktopSkin(fakeDocEl, { ...customPrefs, skin: 'translucent-frost', motion: 'full' });
    assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
    assert.ok(styleProps.get('--pd-frost-surface'));
    assert.ok(styleProps.get('--pd-frost-elevated'));

    // 12b. runWithViewTransition 正常挂清与连续重叠 T1/T2 世代令牌保护
    let appliedCount = 0;
    runWithViewTransition(
      () => {
        appliedCount += 1;
        assert.strictEqual(attrs.get(DESKTOP_SKIN_SWITCHING_ATTR), '1', '切肤回调执行期必须挂 data-pd-skin-switching=1');
      },
      { motion: 'full' },
    );
    assert.strictEqual(appliedCount, 1);
    assert.strictEqual(vtCalls, 1);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_SWITCHING_ATTR), '1');
    finishVt();
    await Promise.resolve();
    await Promise.resolve();
    assert.strictEqual(attrs.has(DESKTOP_SKIN_SWITCHING_ATTR), false, 'vt.finished 结束后必须清理 data-pd-skin-switching');

    // 连续两次重叠过渡：T1 先完成时不得提前清掉 T2 的 switching 标记，待 T2 完成后才清理
    const finishers: Array<() => void> = [];
    const origStartVt = fakeDoc['startViewTransition'];
    fakeDoc['startViewTransition'] = (cb: () => void) => {
      vtCalls += 1;
      cb();
      return {
        finished: new Promise<void>(resolve => {
          finishers.push(resolve);
        }),
      };
    };
    runWithViewTransition(() => {}, { motion: 'full' });
    runWithViewTransition(() => {}, { motion: 'full' });
    assert.strictEqual(finishers.length, 2);
    assert.strictEqual(attrs.get(DESKTOP_SKIN_SWITCHING_ATTR), '1');
    finishers[0]();
    await Promise.resolve();
    await Promise.resolve();
    assert.strictEqual(
      attrs.get(DESKTOP_SKIN_SWITCHING_ATTR),
      '1',
      '旧过渡 T1 结束时不得提前移除新过渡 T2 的 data-pd-skin-switching',
    );
    finishers[1]();
    await Promise.resolve();
    await Promise.resolve();
    assert.strictEqual(
      fakeDocEl.getAttribute(DESKTOP_SKIN_SWITCHING_ATTR),
      null,
      '最新过渡 T2 结束后必须清除 data-pd-skin-switching',
    );
    fakeDoc['startViewTransition'] = origStartVt;
    vtCalls = 1;

    // 12c. 减弱动效或系统 reduced-motion 下跳过 startViewTransition 直接同步执行
    runWithViewTransition(() => {
      appliedCount += 1;
    }, { motion: 'reduced' });
    assert.strictEqual(appliedCount, 2);
    assert.strictEqual(vtCalls, 1, 'motion=reduced 不得调用 startViewTransition');
    assert.strictEqual(attrs.has(DESKTOP_SKIN_SWITCHING_ATTR), false);

    reducedMedia = true;
    runWithViewTransition(() => {
      appliedCount += 1;
    }, { motion: 'full' });
    assert.strictEqual(appliedCount, 3);
    assert.strictEqual(vtCalls, 1, '系统 prefers-reduced-motion=reduce 不得调用 startViewTransition');

    // 12d. startViewTransition 抛错与三路 Promise（updateCallbackDone / ready / finished）全拒绝均零 unhandledRejection
    reducedMedia = false;
    const unhandledRejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);
    try {
      fakeDoc['startViewTransition'] = (cb: () => void) => {
        let cbErr: unknown;
        try {
          cb();
        } catch (err) {
          cbErr = err;
        }
        const reason = cbErr ?? new Error('VT aborted');
        return {
          updateCallbackDone: Promise.reject(reason),
          ready: Promise.reject(reason),
          finished: Promise.reject(reason),
        };
      };
      runWithViewTransition(
        () => {
          appliedCount += 1;
          throw new Error('simulated callback failure');
        },
        { motion: 'full' },
      );
      await new Promise(resolve => setImmediate(resolve));
      assert.strictEqual(unhandledRejections.length, 0, 'ViewTransition 三路 Promise 拒绝不得产生 unhandledRejection');
      assert.strictEqual(attrs.has(DESKTOP_SKIN_SWITCHING_ATTR), false, 'ViewTransition 异常中止后必须清除 switching 属性');
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }

    fakeDoc['startViewTransition'] = () => {
      throw new Error('VT unsupported in background tab');
    };
    runWithViewTransition(() => {
      appliedCount += 1;
    }, { motion: 'full' });
    assert.strictEqual(appliedCount, 5);
    assert.strictEqual(attrs.has(DESKTOP_SKIN_SWITCHING_ATTR), false);

    // 12e. 账号元数据晚到（直接赋值 window.md.global.Account 与 notifyThemeAccountContextChanged）即时同步 DOM + subscribeDesktopPrefs
    {
      const { installDesktopSkinSync } = require('./skinRuntime.ts') as { installDesktopSkinSync: () => () => void };
      const { subscribeDesktopPrefs } = require('./preferences.ts') as {
        subscribeDesktopPrefs: (listener: (prefs: Record<string, unknown>) => void) => () => void;
      };
      const { notifyThemeAccountContextChanged } = require('../common/theme/standaloneRootHost.ts') as {
        notifyThemeAccountContextChanged: () => void;
      };

      const lateLocal = new Map<string, string>([
        [
          'pd_desktop_prefs_v1:/:B',
          JSON.stringify({ version: 1, skin: 'pure-minimal', density: 'compact', radius: 'rounded', motion: 'reduced' }),
        ],
        [
          'pd_desktop_prefs_v1:/:C',
          JSON.stringify({ version: 1, skin: 'translucent-frost', density: 'comfortable', radius: 'sharp', motion: 'full' }),
        ],
      ]);
      const lateSession = new Map<string, string>();
      const prevLS = g['localStorage'];
      const prevSS = g['sessionStorage'];
      const prevMO = g['MutationObserver'];
      const lateWin: Record<string, unknown> = {
        matchMedia: () => ({ matches: false }),
        md: { global: {} as Record<string, unknown> },
      };
      const notified: Array<Record<string, unknown>> = [];
      let disposeLate: (() => void) | null = null;
      let unsubPrefs: (() => void) | null = null;

      try {
        g['window'] = lateWin;
        g['localStorage'] = {
          getItem: (k: string) => lateLocal.get(k) ?? null,
          setItem: (k: string, v: string) => lateLocal.set(k, v),
          removeItem: (k: string) => lateLocal.delete(k),
        };
        g['sessionStorage'] = {
          getItem: (k: string) => lateSession.get(k) ?? null,
          setItem: (k: string, v: string) => lateSession.set(k, v),
          removeItem: (k: string) => lateSession.delete(k),
        };
        g['MutationObserver'] = class {
          observe() {}
          takeRecords() {
            return [];
          }
          disconnect() {}
        };

        attrs.set(DESKTOP_MODERN_ATTR, '1');
        attrs.delete('data-theme');
        disposeLate = installDesktopSkinSync();
        assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
        unsubPrefs = subscribeDesktopPrefs(p => notified.push(p));

        // 直接赋值 window.md.global.Account = { accountId: 'B' } 即时刷新 DOM 与广播订阅者
        (lateWin['md'] as { global: Record<string, unknown> }).global['Account'] = { accountId: 'B' };
        assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'pure-minimal', '直接赋值 Account=B 必须即时刷新 DOM 皮肤');
        assert.strictEqual(attrs.get(DESKTOP_DENSITY_ATTR), 'compact', '直接赋值 Account=B 必须即时刷新 DOM 密度');
        assert.strictEqual(notified.length >= 1 && notified[notified.length - 1]['skin'], 'pure-minimal');

        // 通过 notifyThemeAccountContextChanged 切到账号 C 也必须即时刷新 DOM 与广播订阅者
        ((lateWin['md'] as { global: { Account: Record<string, unknown> } }).global.Account)['accountId'] = 'C';
        notifyThemeAccountContextChanged();
        assert.strictEqual(attrs.get(DESKTOP_SKIN_ATTR), 'translucent-frost');
        assert.strictEqual(attrs.get(DESKTOP_DENSITY_ATTR), 'comfortable');
        assert.strictEqual(notified[notified.length - 1]['skin'], 'translucent-frost');

        disposeLate();
        disposeLate = null;
        unsubPrefs();
        unsubPrefs = null;
      } finally {
        unsubPrefs?.();
        disposeLate?.();
        g['window'] = fakeWin;
        if (prevLS === undefined) delete g['localStorage'];
        else g['localStorage'] = prevLS;
        if (prevSS === undefined) delete g['sessionStorage'];
        else g['sessionStorage'] = prevSS;
        if (prevMO === undefined) delete g['MutationObserver'];
        else g['MutationObserver'] = prevMO;
      }
    }

    // 12f. clearDesktopSkin 清空全部 5 个 data-pd-* 属性与全部 --pd-* CSS 变量
    attrs.set(DESKTOP_SKIN_SWITCHING_ATTR, '1');
    clearDesktopSkin(fakeDocEl);
    for (const attr of [
      DESKTOP_SKIN_ATTR,
      DESKTOP_DENSITY_ATTR,
      DESKTOP_RADIUS_ATTR,
      DESKTOP_MOTION_ATTR,
      DESKTOP_SKIN_SWITCHING_ATTR,
    ]) {
      assert.strictEqual(attrs.has(attr), false, `clearDesktopSkin 必须移除 ${attr}`);
    }
    for (const key of DESKTOP_SKIN_VAR_KEYS) {
      if (key.startsWith('--pd-')) {
        assert.strictEqual(styleProps.has(key), false, `clearDesktopSkin 不得残留 ${key}`);
      }
    }
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
    if (prevDocument === undefined) delete g['document'];
    else g['document'] = prevDocument;
  }
}

// 13. 外观面板与个人抽屉只提供现代外观入口
{
  const React = require('react') as typeof import('react');
  const { renderToStaticMarkup } = require('react-dom/server') as typeof import('react-dom/server');
  const prefsMod = require('./preferences.ts') as {
    DEFAULT_DESKTOP_PREFS: Record<string, unknown>;
    resolveEffectiveDesktopSkin: (mode: 'light' | 'dark', skinPref?: string) => string;
    resolvePreferredThemeModeForSkin: (skinPref: string, currentMode: 'light' | 'dark') => 'light' | 'dark';
    writeDesktopPrefs: (prefs: Record<string, unknown>, scope?: unknown) => void;
  };
  const skinsMod = require('./skins.ts') as {
    buildDesktopSkinVars: (
      mode: 'light' | 'dark',
      appSeed?: string | null,
      prefs?: Record<string, unknown>,
    ) => Record<string, string>;
    resolveCuratedSkinAccent: (skinId: string, mode: 'light' | 'dark') => string;
  };

  const loadAppearancePanel = () => {
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const { code } = transformFileSync(path.join(__dirname, 'AppearancePanel.tsx'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', '_l', code)(
      mod,
      mod.exports,
      (req: string) => {
        if (req === 'react') return React;
        if (req === 'antd') {
          return {
            Button: ({ children, className, onClick }: { children?: React.ReactNode; className?: string; onClick?: () => void }) =>
              React.createElement('button', { className, onClick }, children),
            Drawer: ({
              open,
              title,
              extra,
              children,
            }: {
              open?: boolean;
              title?: React.ReactNode;
              extra?: React.ReactNode;
              children?: React.ReactNode;
            }) =>
              open
                ? React.createElement('aside', { 'data-drawer': '1' }, title, extra, children)
                : null,
          };
        }
        if (req === 'ming-ui') {
          return {
            Icon: ({ icon, className }: { icon?: string; className?: string }) =>
              React.createElement('i', { className, 'data-icon': icon }),
          };
        }
        if (req === 'src/utils/common') {
          return { emitter: { emit: () => {} }, getDefaultThemeMode: () => 'light', setBodyThemeMode: () => {} };
        }
        if (req === 'src/utils/platform/theme/themeStorage') {
          return { getStoredThemeMode: () => 'light', setStoredThemeMode: () => {} };
        }
        if (req === './preferences') return prefsMod;
        if (req === './skins') return skinsMod;
        if (req === './skinRuntime') {
          return {
            resolveCurrentPrefsScope: () => ({}),
            runWithViewTransition: (fn: () => void) => fn(),
          };
        }
        return require(req);
      },
      (s: string) => s,
    );
    return mod.exports as {
      AppearanceTriggerItem: (props: { onClose: () => void }) => React.ReactElement;
      AppearancePanelDrawer: (props: {
        open: boolean;
        onClose: () => void;
        mode: 'light' | 'dark';
        seed: string;
        prefs: typeof prefsMod.DEFAULT_DESKTOP_PREFS;
      }) => React.ReactElement;
    };
  };

  const { AppearanceTriggerItem, AppearancePanelDrawer } = loadAppearancePanel();
  const triggerHtml = renderToStaticMarkup(React.createElement(AppearanceTriggerItem, { onClose: () => {} }));
  assert.ok(triggerHtml.includes('外观偏好'), 'AppearanceTriggerItem 必须渲染「外观偏好」');
  assert.doesNotMatch(triggerHtml, /pd-classic|切换经典界面/);

  const drawerHtml = renderToStaticMarkup(
    React.createElement(AppearancePanelDrawer, {
      open: true,
      onClose: () => {},
      mode: 'light',
      seed: '#2196f3',
      prefs: { ...prefsMod.DEFAULT_DESKTOP_PREFS },
    }),
  );
  assert.ok(drawerHtml.includes('明暗模式'), 'AppearancePanelDrawer 必须包含「明暗模式」分区');
  assert.ok(drawerHtml.includes('浅色') && drawerHtml.includes('深色') && drawerHtml.includes('跟随系统'));
  assert.ok(drawerHtml.includes('界面主题'), 'AppearancePanelDrawer 必须包含「界面主题」分区');
  const drawer = cheerio.load(drawerHtml);
  const skinCards = drawer('.pd-skin-card');
  assert.strictEqual(skinCards.first().find('.pd-skin-title').text(), '微透质感');
  assert.strictEqual(skinCards.first().find('.pd-skin-subtitle').text(), '轻透玻璃层次 · 默认');
  assert.strictEqual(skinCards.first().attr('aria-checked'), 'true');
  const warmCard = skinCards.filter(
    (_: number, card: unknown) => drawer(card).find('.pd-skin-title').text() === '温润纸感',
  );
  assert.strictEqual(warmCard.find('.pd-skin-subtitle').text(), '舒缓柔和');
  assert.strictEqual(drawerHtml.includes('主题色'), false, 'AppearancePanelDrawer 不得包含自由选色器');
  assert.ok(drawerHtml.includes('圆角与动效'), 'AppearancePanelDrawer 必须包含「圆角与动效」分区');
  assert.doesNotMatch(drawerHtml, /pd-classic|界面版本|切换经典界面/);

  const userDrawerSrc = fs.readFileSync(
    path.resolve(__dirname, '../pages/chat/containers/UserDrawer/index.tsx'),
    'utf8',
  );
  assert.strictEqual(
    /desktopModern|desktop-modern|__PD_(?:SYNC_)?DESKTOP_[\w-]*|data-pd-desktop/i.test(userDrawerSrc),
    false,
    'UserDrawer/index.tsx 严禁出现任何桌面现代化专属标记或反向导入',
  );
  assert.match(userDrawerSrc, /renderThemeExtra\?\.\(\{ onClose \}\)/);
  assert.doesNotMatch(userDrawerSrc, /themeModeVisible|pd_classic_ui|pd_modern|切换新版界面/);
}

// 14. 独立 Root（StandaloneDesktopRootWrapper）真实 happy-dom + Antd 6 Modal/Drawer 焦点不抢夺验证
async function runStandaloneRootFocusableChecks() {
  const { Window } = require('happy-dom') as typeof import('happy-dom');
  const React = require('react') as typeof import('react');
  const { createRoot } = require('react-dom/client') as typeof import('react-dom/client');
  const Antd = require('antd') as typeof import('antd');
  const Module = require('node:module') as typeof import('node:module');
  const standaloneHost = require('../common/theme/standaloneRootHost.ts') as typeof import('../common/theme/standaloneRootHost');
  const { AntdThemeResolverContext } = require('../common/theme/antdThemeResolver.ts') as typeof import('../common/theme/antdThemeResolver');
  const { AppearancePanelBridgeContext, UserDrawerThemeExtraContext } =
    require('../common/theme/appearancePanelSlot.ts') as typeof import('../common/theme/appearancePanelSlot');
  const { TableDimensionAdapterContext } =
    require('../common/theme/tableDensityContext.ts') as typeof import('../common/theme/tableDensityContext');
  const { IconRendererContext } =
    require('../ming-ui/components/IconRendererContext.ts') as typeof import('../ming-ui/components/IconRendererContext');
  const applyThemeVars = require('../common/theme/applyThemeVars.ts') as unknown;
  const palette = require('../common/theme/palette.ts') as typeof import('../common/theme/palette');
  const antdBridge = require('./antdBridge.ts') as unknown;
  const skins = require('./skins.ts') as unknown;
  const prefsMod = require('./preferences.ts') as unknown;
  const tableDensityMod = require('./tableDensity.ts') as unknown;

  const loadModule = (filename: string, resolveReq: (id: string) => unknown, dynamic = false) => {
    const compiled = transformFileSync(
      filename,
      dynamic
        ? { plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'] }
        : { babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'] },
    );
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, resolveReq);
    return mod.exports;
  };

  const configPath = path.resolve(__dirname, '../common/config/theme/antdConfig.ts');
  const antdProviderPath = path.resolve(__dirname, '../common/providers/theme/AntdConfigProvider.tsx');
  const requireConfig = Module.createRequire(configPath);
  const antdConfigMod = loadModule(
    configPath,
    id => {
      if (id.startsWith('antd/es/locale/')) return require(id.replace('/es/', '/lib/'));
      return requireConfig(id.replace(/^ming-ui\//, 'src/ming-ui/'));
    },
    true,
  );
  const requireAntdProvider = Module.createRequire(antdProviderPath);
  const antdConfigProviderMod = loadModule(antdProviderPath, id =>
    id === 'src/common/config/theme/antdConfig' ? antdConfigMod : requireAntdProvider(id),
  );
  const desktopProviderMod = loadModule(path.join(__dirname, 'DesktopModernProvider.tsx'), req => {
    if (req === 'react') return React;
    if (req === 'antd') return Antd;
    if (req === 'motion/react') {
      return { MotionConfig: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
    }
    if (req === 'src/common/providers/theme/AntdConfigProvider') return antdConfigProviderMod;
    if (req === 'src/common/theme/antdThemeResolver') return { AntdThemeResolverContext };
    if (req === 'src/common/theme/appearancePanelSlot') return { AppearancePanelBridgeContext, UserDrawerThemeExtraContext };
    if (req === 'src/common/theme/tableDensityContext') return { TableDimensionAdapterContext };
    if (req === 'src/common/theme/standaloneRootHost') return standaloneHost;
    if (req === 'src/common/theme/applyThemeVars') return applyThemeVars;
    if (req === 'src/common/theme/palette') return palette;
    if (req === 'src/ming-ui/components/IconRendererContext') return { IconRendererContext };
    if (req === './antdBridge') return antdBridge;
    if (req === './skins') return skins;
    if (req === './AppearancePanel') {
      return {
        APPEARANCE_PANEL_OPEN_EVENT: 'pd:open-appearance-panel',
        AppearancePanelDrawer: () => null,
        AppearanceTriggerItem: () => null,
      };
    }
    if (req === './lucideIconMap') return { renderDesktopLucideIcon: () => null };
    if (req === './preferences') return prefsMod;
    if (req === './tableDensity') return tableDensityMod;
    if (req === './skinRuntime') return { resolveCurrentPrefsScope: () => ({}) };
    if (req === 'src/common/mdcss/fonts.css') return {};
    return require(req);
  });
  const DesktopModernProvider = desktopProviderMod['default'] as React.ComponentType<React.PropsWithChildren>;

  const browser = new Window();
  const { document } = browser;
  document.documentElement.setAttribute(DESKTOP_MODERN_ATTR, '1');
  const globals = {
    window: browser,
    document,
    HTMLElement: browser.HTMLElement,
    Element: browser.Element,
    Node: browser.Node,
    ShadowRoot: browser.ShadowRoot,
    SVGElement: browser.SVGElement,
    MutationObserver: browser.MutationObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);

  const mainHost = document.createElement('div');
  const standaloneContainer = document.createElement('div');
  const externalChat = document.createElement('textarea');
  externalChat.id = 'standalone-chat-input';
  document.body.append(mainHost, standaloneContainer, externalChat);

  const mainRoot = createRoot(mainHost as unknown as Parameters<typeof createRoot>[0]);
  const standaloneRoot = createRoot(standaloneContainer as unknown as Parameters<typeof createRoot>[0]);

  try {
    await React.act(async () => {
      mainRoot.render(React.createElement(DesktopModernProvider, null, React.createElement('div')));
    });
    assert.strictEqual(standaloneHost.hasStandaloneRootWrapper(), true);

    for (const component of ['modal', 'drawer'] as const) {
      for (const trap of [undefined, true] as const) {
        const renderStandalone = async (open: boolean) => {
          const sharedProps = {
            open,
            key: `standalone-${component}-${String(trap)}`,
            closable: false,
            ...(trap && { focusable: { trap } }),
          };
          const innerInput = React.createElement('input', { id: 'standalone-overlay-input' });
          const overlay =
            component === 'modal'
              ? React.createElement(
                  Antd.Modal,
                  {
                    ...sharedProps,
                    title: 'Standalone Modal',
                    footer: null,
                    forceRender: true,
                    styles: { wrapper: { position: 'fixed' } },
                  },
                  innerInput,
                )
              : React.createElement(
                  Antd.Drawer,
                  {
                    ...sharedProps,
                    title: 'Standalone Drawer',
                  },
                  innerInput,
                );
          await React.act(async () => {
            standaloneRoot.render(standaloneHost.wrapStandaloneRootTree(overlay, palette.PLATFORM_PRIMARY));
          });
        };

        if (component === 'modal') await renderStandalone(false);
        await renderStandalone(true);
        await React.act(async () => browser.happyDOM.waitUntilComplete());

        const overlayInput = document.querySelector<import('happy-dom').HTMLInputElement>('#standalone-overlay-input');
        const panel = overlayInput?.closest('[role="dialog"]');
        assert.ok(overlayInput && panel, `独立 Root ${component} 必须渲染对话框与输入框`);
        assert.strictEqual(panel.contains(externalChat), false);
        overlayInput.getBoundingClientRect = () => new browser.DOMRect(0, 0, 120, 24);

        await React.act(async () => {
          overlayInput.focus();
          assert.strictEqual(document.activeElement, overlayInput, `standalone ${component}`);
          externalChat.click();
          externalChat.focus();
        });
        assert.strictEqual(
          document.activeElement?.id,
          trap ? 'standalone-overlay-input' : 'standalone-chat-input',
          `独立 Root ${component}: ${trap ? '显式 trap=true 必须保持焦点锁' : '默认 focusable.trap=false 不得抢夺外部输入焦点'}`,
        );
      }
    }
  } finally {
    await React.act(async () => {
      standaloneRoot.unmount();
      mainRoot.unmount();
    });
    await browser.happyDOM.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

runPhase2SkinRuntimeChecks()
  .then(() => runStandaloneRootFocusableChecks())
  .then(() => {
    console.log(
      `desktopModern/scope.spec: ${parityCases.length} 组首屏等价断言 + 真实 React Router 单监听器/入口规范化/主题存储/Phase2 4皮肤Zero-FOUC/皮肤运行时与VT/5层Provider拓扑与独立Root适配器/样式护栏/Button键盘无障碍联测全部通过`,
    );
  })
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
