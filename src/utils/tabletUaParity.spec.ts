const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const dayjs = require('dayjs');
const lodash = require('lodash');
const moment = require('moment');
const queryString = require('query-string').default;
const { transformFileSync } = require('../../scripts/spec-harness.ts') as {
  transformFileSync: (filename: string, options?: Record<string, unknown>) => { code: string };
};

interface ScopeModule {
  isMobileUserAgent: (userAgent: string) => boolean;
}

interface CommonModule {
  browserIsMobile: () => boolean;
}

interface SsoModule {
  browserIsMobile: () => boolean;
}

class FakeEncrypt {
  setPublicKey(_value: string) {}
  encrypt(_value: string) {
    return 'encrypted';
  }
}

const mockWindow = {
  subPath: '',
  __customSubPath__: '',
  isDingTalk: false,
  isPublicApp: false,
  getCookie: () => '',
  localStorage: { getItem: () => '' },
  md: { global: { Account: { isPortal: false }, Config: { WebUrl: 'https://example.test/' } } },
};
const mockLocation = { origin: 'https://example.test', search: '', href: 'https://example.test/app' };
const mockNavigator = { userAgent: '' };
const sessionValues: Record<string, string> = {};
const mockSessionStorage = {
  getItem: (key: string) => sessionValues[key] || '',
};

function loadScope(): ScopeModule {
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const { code } = transformFileSync(path.resolve(__dirname, '../desktopModern/scope.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (id: string) => {
    if (id === './skinRuntime') {
      return { applyDesktopSkin: () => {}, clearDesktopSkin: () => {} };
    }
    return require(id);
  });
  return mod.exports as unknown as ScopeModule;
}

function loadCommon(): CommonModule {
  const imports: Record<string, unknown> = {
    dayjs,
    moment,
    lodash,
    events: require('events'),
    jsencrypt: { __esModule: true, default: FakeEncrypt },
    'query-string': { __esModule: true, default: queryString },
    'src/api/appManagement': {},
    'src/api/qiniu': {},
    'src/api/webCache': {},
    './enum': { PUBLIC_KEY: 'key' },
    './expression': {},
    './pssId': { getPssId: () => '' },
    './tempRecordCache': {},
    './worksheetConfigCache': {},
  };
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, 'common.ts'));
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', 'window', 'location', 'navigator', 'sessionStorage', 'md', code)(
    mod,
    mod.exports,
    (name: string) => {
      if (name === './commonRequestBoundary' || name === './caretBoundary' || name === './mingoStoreBoundary') {
        return require(path.join(__dirname, name + '.ts'));
      }
      if (Object.hasOwn(imports, name)) return imports[name];
      throw new Error('Unstubbed common dependency ' + name);
    },
    mockWindow,
    mockLocation,
    mockNavigator,
    mockSessionStorage,
    mockWindow.md,
  );
  return mod.exports as unknown as CommonModule;
}

function loadSso(): SsoModule {
  const imports: Record<string, unknown> = {
    'src/common/bootstrapMetadata': { decodeBootstrapReply: (v: unknown) => v },
    'src/utils/common': { pathCompletion: (v: string) => v },
    'src/utils/enum': { PUBLIC_KEY: 'key' },
    'src/utils/pssId': { getPssId: () => '' },
    './ssoTypes': { decodeSsoLoginStatus: (v: unknown) => v, decodeSsoTransport: (v: unknown) => v },
  };
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const { code } = transformFileSync(path.join(__dirname, 'sso.ts'));
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', 'window', 'location', 'navigator', 'md', code)(
    mod,
    mod.exports,
    (name: string) => {
      if (Object.hasOwn(imports, name)) return imports[name];
      throw new Error('Unstubbed sso dependency ' + name);
    },
    mockWindow,
    mockLocation,
    mockNavigator,
    mockWindow.md,
  );
  return mod.exports as unknown as SsoModule;
}

const scope = loadScope();
const common = loadCommon();
const sso = loadSso();

const androidReducedTabletUa =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const samsungTabletUa =
  'Mozilla/5.0 (Linux; Android 13; SM-X900) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const ipadDesktopSafariUa = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Version/17.0 Safari/604.1';
const ipadMobileSafariUa =
  'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const openHarmonyTabletUa = 'Mozilla/5.0 (Tablet; OpenHarmony 5.0) AppleWebKit/537.36 Safari/537.36';
const openHarmonyPcUa = 'Mozilla/5.0 (PC; OpenHarmony 5.0) AppleWebKit/537.36 Safari/537.36';
const desktopChromeUa =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

const nonMobileCases: Array<[string, string]> = [
  ['Android Chrome 降噪平板 UA (Android 10; K)', androidReducedTabletUa],
  ['Samsung Android 平板 SM-X900', samsungTabletUa],
  ['iPad Safari', ipadDesktopSafariUa],
  ['iPad Mobile Safari', ipadMobileSafariUa],
  ['OpenHarmony 平板', openHarmonyTabletUa],
  ['OpenHarmony PC', openHarmonyPcUa],
  ['通用 Tablet Mobile 浏览器', 'Mozilla/5.0 (Tablet) Mobile Safari/537.36'],
  ['桌面 Chrome', desktopChromeUa],
  ['非精确 rv:1a2b3c4 负向防回归', 'Mozilla/5.0 rv:1a2b3c4'],
];

const mobileCases: Array<[string, string]> = [
  ['Android 手机 (Pixel 7 + Mobile)', 'Mozilla/5.0 (Linux; Android 13; Pixel 7) Chrome/116.0.0.0 Mobile Safari/537.36'],
  ['Android 手机含 Tablet 字样但带 Mobile', 'Mozilla/5.0 (Linux; Android 13; Tablet) Mobile Safari/537.36'],
  ['iPhone Safari', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1'],
  ['iPod Safari', 'Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X) Mobile/15E148 Safari/604.1'],
  ['OpenHarmony 手机', 'Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 Mobile Safari/537.36'],
  ['平板内明道 App', `${androidReducedTabletUa} Mingdao Application`],
  ['iPad 内小程序', `${ipadMobileSafariUa} MiniProgram`],
  ['平板内飞书 TTWebView', `${samsungTabletUa} Feishu TTWebView`],
  ['Mobile HuaweiBrowser', 'Mozilla/5.0 (Linux; HarmonyOS) Mobile HuaweiBrowser/14.0'],
  ['Windows Mobile', 'Mozilla/5.0 (Windows Mobile 10; Android 4.2.1)'],
  ['UCWEB', 'Mozilla/5.0 (Linux) UCWEB/2.0'],
  ['rv:1.2.3.4', 'Mozilla/5.0 (Tablet) rv:1.2.3.4'],
];

for (const [label, ua] of nonMobileCases) {
  mockNavigator.userAgent = ua;
  mockLocation.search = '';
  delete sessionValues['dingtalk_pc_slide'];
  assert.equal(scope.isMobileUserAgent(ua), false, `scope.isMobileUserAgent 应放行桌面/平板: ${label}`);
  assert.equal(common.browserIsMobile(), false, `common.browserIsMobile 应与 scope 同源返回 false: ${label}`);
  assert.equal(sso.browserIsMobile(), false, `sso.browserIsMobile 应与 scope 同源返回 false: ${label}`);
}

for (const [label, ua] of mobileCases) {
  mockNavigator.userAgent = ua;
  mockLocation.search = '';
  delete sessionValues['dingtalk_pc_slide'];
  assert.equal(scope.isMobileUserAgent(ua), true, `scope.isMobileUserAgent 应判为移动端: ${label}`);
  assert.equal(common.browserIsMobile(), true, `common.browserIsMobile 应与 scope 同源返回 true: ${label}`);
  assert.equal(sso.browserIsMobile(), true, `sso.browserIsMobile 应与 scope 同源返回 true: ${label}`);
}

// 钉钉 / 企微 / 飞书桌面端侧边栏 pc_slide 仍判定为移动端，非侧边栏桌面仍返回 false
for (const container of ['DingTalk', 'wxwork', 'Feishu']) {
  mockNavigator.userAgent = `${desktopChromeUa} ${container}/7.0`;
  mockLocation.search = '';
  delete sessionValues['dingtalk_pc_slide'];
  assert.equal(common.browserIsMobile(), false, `${container} 桌面主窗应返回 false`);

  mockLocation.search = '?pc_slide=true';
  assert.equal(common.browserIsMobile(), true, `${container} 桌面侧边栏 pc_slide=true 应返回 true`);

  mockLocation.search = '';
  sessionValues['dingtalk_pc_slide'] = 'true';
  assert.equal(common.browserIsMobile(), true, `${container} sessionStorage dingtalk_pc_slide 应返回 true`);
}

console.log(
  `tabletUaParity.spec: ${nonMobileCases.length} 个平板/桌面 UA + ${mobileCases.length} 个移动端 UA + 3 宿主 pc_slide 同源回归全部通过`,
);
