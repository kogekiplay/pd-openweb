const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const vm: typeof import('node:vm') = require('node:vm');
const { transformFileSync }: import('../../scripts/spec-harness').SpecHarness = require('../../scripts/spec-harness.ts');

const cookies = transformFileSync(`${__dirname}/cookies.ts`)?.code;
const urlPolyfill = transformFileSync(`${__dirname}/urlCanParsePolyfill.ts`)?.code;
assert.ok(cookies && urlPolyfill);

const runCookies = (constructor: typeof URL) => {
  const realm = vm.createContext({ URL: constructor, window: {}, exports: {} });
  const polyfill = vm.runInContext(`(() => { const exports = {}; ${urlPolyfill}; return exports; })()`, realm);
  Object.assign(realm, {
    require(request: string) {
      return request === './urlCanParsePolyfill' ? polyfill : require(request);
    },
  });
  vm.runInContext(cookies, realm);
};

class LegacyURL extends URL {}
Object.defineProperty(LegacyURL, 'canParse', { value: undefined, configurable: true });
runCookies(LegacyURL);
assert.equal(LegacyURL.canParse('/form', 'https://example.test'), true);
assert.equal(LegacyURL.canParse('/form'), false);

class NativeURL extends URL {}
const nativeCanParse = NativeURL.canParse;
assert.equal(typeof nativeCanParse, 'function');
runCookies(NativeURL);
assert.equal(NativeURL.canParse, nativeCanParse);
assert.ok(!Object.hasOwn(NativeURL, 'canParse'));
