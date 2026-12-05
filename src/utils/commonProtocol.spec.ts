const assert = require('node:assert/strict');
const path = require('node:path');
const { transformFileSync } = require('../../scripts/spec-harness.ts');
const dayjs = require('dayjs');
const moment = require('moment');
const lodash = require('lodash');
const queryString = require('query-string').default;
const requests: unknown[] = [];
class FakeEncrypt {
  static encrypted: string | false = 'encrypted';
  setPublicKey(_value: string) {}
  encrypt(value: string) {
    requests.push(JSON.parse(value));
    return FakeEncrypt.encrypted;
  }
}
const window = {
  subPath: '/tenant',
  __customSubPath__: '',
  isDingTalk: false,
  isPublicApp: false,
  getCookie: () => 'session',
  localStorage: { getItem: () => 'session' },
  md: { global: { Account: { isPortal: false }, Config: { WebUrl: 'https://example.test/tenant/' } } },
};
const location = { origin: 'https://example.test', search: '', href: 'https://example.test/tenant/app' };
const navigator = { userAgent: '' };
const sessionStorage = { getItem: (_key: string) => '' };
type RoutePath = string | RoutePath[];
interface Route {
  path: RoutePath;
  title?: string;
  registry?: Record<string, Route>;
}
interface Helpers {
  browserIsMobile(): boolean;
  getRequest(query?: string): Record<string, string | string[] | null>;
  addSubPathOfRoute(route: string | string[]): string | string[];
  addSubPathOfRoutes(routes: Record<string, Route>): Record<string, Route>;
  getPathWithoutSubPath(route: string): string;
  pathCompletion(url: string | null | undefined, options?: { hasDomain?: boolean }): string | null | undefined;
  htmlEncodeReg(value: unknown): string;
  htmlDecodeReg(value: unknown): string;
  getStringBytes(value: string): number;
  cutStringWithHtml(value: string, length: number, rows: number): string;
  calcDate(date: unknown, expression: string): { result?: { valueOf(): number }; error?: unknown };
  formatFileSize(size?: string | number | null, precision?: number, space?: string, units?: string[]): string;
  downloadFile(url: string): string;
  countChar(value: string, expression: string): number;
}
const imports: Record<string, unknown> = {
  dayjs,
  moment,
  lodash,
  events: require('events'),
  'query-string': { __esModule: true, default: queryString },
  'src/api/appManagement': {},
  'src/api/qiniu': {},
  'src/api/webCache': {},
  './enum': { PUBLIC_KEY: 'key' },
  './expression': {},
  './pssId': { getPssId: () => 'session' },
  './tempRecordCache': {},
  './worksheetConfigCache': {},
};
const moduleLike: { exports: unknown } = { exports: {} };
const source = process.env.COMMON_PROTOCOL_SOURCE || path.join(__dirname, 'common.ts');
new Function(
  'module',
  'exports',
  'require',
  'window',
  'location',
  'navigator',
  'sessionStorage',
  'md',
  transformFileSync(source).code,
)(
  moduleLike,
  moduleLike.exports,
  (name: string) => {
    if (name === './commonRequestBoundary' || name === './caretBoundary' || name === './mingoStoreBoundary')
      return require(path.join(__dirname, name + '.ts'));
    if (Object.hasOwn(imports, name)) return imports[name];
    throw new Error('Unstubbed common helper dependency ' + name);
  },
  window,
  location,
  navigator,
  sessionStorage,
  window.md,
);
const helpers = moduleLike.exports as Helpers;
const shared: Route = { path: '/app', title: 'Title' };
const routes = { first: shared, second: shared, nested: { path: ['/app', ['/tenant/app', '/login']] } };
shared.registry = routes;
const prefixed = helpers.addSubPathOfRoutes(routes);
assert.deepEqual(prefixed.first.path, '/tenant/app');
assert.equal(prefixed.first, prefixed.second, 'Aliased route definitions retain their shared identity after cloning');
assert.equal(prefixed.first.registry, prefixed, 'A cloned route dictionary retains cycles back to itself');
assert.notEqual(prefixed.first, shared);
assert.equal(shared.path, '/app', 'Prefixing does not mutate the source route configuration');
assert.deepEqual(prefixed.nested.path, ['/tenant/app', ['/tenant/app', '/tenant/login']]);
assert.equal(helpers.getPathWithoutSubPath('/tenant/app?x=1#tab'), '/app?x=1#tab');
assert.equal(helpers.pathCompletion('/app', { hasDomain: false }), '/tenant/app');
assert.equal(helpers.pathCompletion(null), null);
assert.equal(helpers.pathCompletion(undefined), undefined);
window.subPath = '';
assert.equal(helpers.addSubPathOfRoutes(routes), routes, 'No configured prefix preserves the original dictionary');
window.subPath = '/tenant';
for (const agent of [
  'iPhone OS',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
  'miniprogram',
  'Mingdao Application',
  'mobile HuaweiBrowser',
  'OpenHarmony (Phone;)',
]) {
  navigator.userAgent = agent;
  assert.equal(helpers.browserIsMobile(), true);
}
navigator.userAgent =
  'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
assert.equal(helpers.browserIsMobile(), false, 'Android tablets without a Mobile token keep the desktop route');
navigator.userAgent = 'Mozilla Desktop';
assert.equal(helpers.browserIsMobile(), false);
navigator.userAgent = 'Mozilla/5.0 ( PC ; OpenHarmony)';
assert.equal(helpers.browserIsMobile(), false, 'OpenHarmony desktops keep the desktop route');
navigator.userAgent = 'rv:1a2b3c4';
assert.equal(helpers.browserIsMobile(), false, 'A wildcard regex match still must equal its old literal token');
navigator.userAgent = 'wxwork Desktop';
location.search = '?pc_slide=true';
assert.equal(helpers.browserIsMobile(), true);
location.search = '?pc_slide=true&pc_slide=false';
assert.equal(helpers.browserIsMobile(), true);
location.search = '?pc_slide=trueExtra&pc_slide=false';
assert.equal(helpers.browserIsMobile(), false);
location.search = '';
const query = helpers.getRequest('?a=first&a=second&flag#ignored');
assert.equal(Object.getPrototypeOf(query), null);
assert.deepEqual({ ...query }, { a: ['first', 'second'], flag: null });
assert.equal(helpers.htmlEncodeReg('& < > " \' / &amp;'), '&#38; &lt; &gt; &#34; &#39; &#47; &amp;');
assert.equal(helpers.htmlDecodeReg('&#38; &amp; &#60; &#62; &#34; &#39; &#47;'), '& & < > " \' /');
const textLike = { toString: () => '<actual>', [Symbol.toPrimitive]: () => '<different>' };
assert.equal(
  helpers.htmlEncodeReg(textLike),
  '&lt;actual&gt;',
  'Encoding keeps the original toString receiver protocol',
);
assert.equal(helpers.htmlEncodeReg(0), '');
assert.equal(helpers.getStringBytes('a中'), 3);
assert.equal(
  helpers.cutStringWithHtml('<a>x中</a>abc', 2, 4),
  '<a>x中',
  'The existing truncator counts text after an opening anchor',
);
assert.equal(helpers.countChar('hello', 'z'), 0);
assert.equal(helpers.countChar('hello', 'l'), 2);
assert.equal(helpers.formatFileSize(1536, 1), '1.5 KB');
assert.equal(helpers.formatFileSize('1536', 1), '1.5 KB');
assert.equal(helpers.formatFileSize(0), '0 B');
assert.equal(helpers.formatFileSize('0'), 'NaN undefined', 'String zero preserves its original truthy numeric branch');
const date = moment('2026-01-02T03:04:05');
assert.equal(
  helpers.calcDate(date, '2d-1h').result?.valueOf(),
  dayjs(date.toDate()).add(2, 'd').subtract(1, 'h').valueOf(),
);
assert.equal(helpers.calcDate('2026-01-02', '+1Q').result?.valueOf(), dayjs('2026-01-02').add(1, 'Q').valueOf());
assert.deepEqual(helpers.calcDate(null, '+1d'), { error: true });
const rsa = { exports: { encrypt: (_text: unknown): string | false => false } };
new Function('module', 'exports', 'require', transformFileSync(path.join(__dirname, 'services/security/encryption.ts')).code)(
  rsa,
  rsa.exports,
  (name: string) => {
    if (name === 'jsencrypt') return FakeEncrypt;
    if (name === 'src/utils/enum') return { PUBLIC_KEY: 'key' };
    if (name === 'moment') return moment;
    throw new Error('Unstubbed RSA dependency ' + name);
  },
);
const { encrypt } = rsa.exports;
const before = Date.now();
assert.equal(encrypt({ [Symbol.toPrimitive]: (hint: string) => hint + '&value' }), 'encrypted');
const encrypted = requests.at(-1) as { data: string; expire: number };
assert.equal(encrypted.data, 'string%26value');
assert.ok(encrypted.expire >= before && encrypted.expire <= Date.now());
assert.equal(encrypt('口令?#%'), 'encrypted');
assert.equal((requests.at(-1) as { data: string }).data, encodeURIComponent('口令?#%'));
assert.throws(() => encrypt(Symbol('not text')), /Symbol/);
assert.equal(requests.length, 2);
assert.equal(Object.hasOwn(helpers, 'encrypt'), false);
FakeEncrypt.encrypted = false;
assert.equal(encrypt('oversized'), false, 'The synchronous RSA leaf preserves its native failure result');
window.isDingTalk = true;
assert.equal(
  helpers.downloadFile('https://example.test/file'),
  'https://example.test/file',
  '7.5.2 uses the shared readable-cookie authentication policy in a top-level DingTalk page',
);
assert.equal(
  helpers.downloadFile('https://example.test/file?validation=yes'),
  'https://example.test/file?validation=yes',
);
const originalDingTalk = window.isDingTalk;
const frame = {};
for (const configuration of [
  { dingTalk: true, httpOnly: false, iframe: false, expected: 'https://example.test/file' },
  { dingTalk: false, httpOnly: false, iframe: false, expected: 'https://example.test/file' },
  { dingTalk: true, httpOnly: true, iframe: false, expected: 'https://example.test/file?md_pss_id=session' },
  { dingTalk: false, httpOnly: true, iframe: false, expected: 'https://example.test/file?md_pss_id=session' },
  { dingTalk: true, httpOnly: false, iframe: true, expected: 'https://example.test/file?md_pss_id=session' },
  { dingTalk: false, httpOnly: false, iframe: true, expected: 'https://example.test/file?md_pss_id=session' },
]) {
  window.isDingTalk = configuration.dingTalk;
  Reflect.set(window.md.global.Config, 'HttpOnly', configuration.httpOnly);
  Reflect.set(window, 'self', frame);
  Reflect.set(window, 'top', configuration.iframe ? {} : frame);
  assert.equal(helpers.downloadFile('https://example.test/file'), configuration.expected);
}
window.isDingTalk = originalDingTalk;
Reflect.deleteProperty(window.md.global.Config, 'HttpOnly');
Reflect.deleteProperty(window, 'self');
Reflect.deleteProperty(window, 'top');
console.log('Actual common routing, HTML, user-agent, dates, URI encryption and download protocols passed');
