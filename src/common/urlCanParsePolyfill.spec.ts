const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { installUrlCanParse }: typeof import('./urlCanParsePolyfill') = require('./urlCanParsePolyfill.ts');

class Chrome103URL extends URL {
  static override canParse = undefined as unknown as typeof URL.canParse;
}
installUrlCanParse(Chrome103URL);
assert.equal(Chrome103URL.canParse('https://example.com/a'), true);
assert.equal(Chrome103URL.canParse('/a', 'https://example.com/base'), true);
assert.equal(Chrome103URL.canParse('/a', new URL('https://example.com/base')), true);
assert.equal(Chrome103URL.canParse('/a'), false);
assert.equal(Chrome103URL.canParse('https://['), false);
assert.equal(Chrome103URL.canParse('https://example.com', 'invalid'), false);
assert.equal(Reflect.apply(Chrome103URL.canParse, undefined, [undefined]), false);
assert.equal(Reflect.apply(Chrome103URL.canParse, undefined, [null, 'https://example.com']), true);
assert.throws(() => Reflect.apply(Chrome103URL.canParse, undefined, []), TypeError);
assert.throws(() => Reflect.apply(Chrome103URL.canParse, undefined, [Symbol()]), TypeError);
const conversionError = new Error('conversion failed');
assert.throws(
  () =>
    Reflect.apply(Chrome103URL.canParse, undefined, [
      {
        toString: () => {
          throw conversionError;
        },
      },
    ]),
  error => error === conversionError,
);
const native = URL.canParse;
installUrlCanParse(URL);
assert.equal(URL.canParse, native);
assert.equal(Chrome103URL.canParse.length, 1);
assert.equal(Chrome103URL.canParse.name, 'canParse');
const { sanitizeUrl }: typeof import('@braintree/sanitize-url') = require('@braintree/sanitize-url');
try {
  Reflect.set(globalThis, 'URL', Chrome103URL);
  assert.equal(sanitizeUrl('https://example.com/test'), 'https://example.com/test');
  assert.equal(sanitizeUrl('javascript:alert(1)'), 'about:blank');
} finally {
  Reflect.set(globalThis, 'URL', Object.getPrototypeOf(Chrome103URL));
}

const { readFileSync }: typeof import('node:fs') = require('node:fs');
const {
  transformFileSync,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');
const cookieEntry = transformFileSync(`${__dirname}/cookies.ts`)?.code;
assert.ok(cookieEntry);
Reflect.deleteProperty(Chrome103URL, 'canParse');
Object.defineProperty(Chrome103URL, 'canParse', { value: undefined, configurable: true });
try {
  Reflect.set(globalThis, 'URL', Chrome103URL);
  const entryModule = { exports: {} };
  new Function('window', 'require', 'exports', cookieEntry)({}, require, entryModule.exports);
  assert.equal(sanitizeUrl('https://example.com/after-entry'), 'https://example.com/after-entry');
} finally {
  Reflect.set(globalThis, 'URL', Object.getPrototypeOf(Chrome103URL));
}
const markdownEditor = readFileSync(`${__dirname}/../components/comment/PostMarkdownEditor/index.tsx`, 'utf8');
assert.match(markdownEditor, /const FullScreenModal = styled\(Modal\)`\s*height: 100vh;\s*height: 100dvh;/);
