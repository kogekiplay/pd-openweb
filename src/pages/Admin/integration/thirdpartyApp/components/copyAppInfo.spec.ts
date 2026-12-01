import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface ThirdPartyAppCopyInfo {
  appKey?: string | null | undefined;
  appSecret?: string | null | undefined;
  callbackUrl?: string | null | undefined;
}

interface CopyAppInfoModule {
  formatThirdPartyAppCopyText: (
    item: ThirdPartyAppCopyInfo | null | undefined,
    callbackLabel?: string | null | undefined,
  ) => string;
}

function loadCopyAppInfo(): CopyAppInfoModule {
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = harness.transformFileSync(path.join(__dirname, 'copyAppInfo.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed?.code);
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);
  return mod.exports as unknown as CopyAppInfoModule;
}

const { formatThirdPartyAppCopyText } = loadCopyAppInfo();

// 1. Normal fields with default callback label
assert.strictEqual(
  formatThirdPartyAppCopyText({
    appKey: 'ak_123456',
    appSecret: 'as_abcdef',
    callbackUrl: 'https://example.com/oauth/callback',
  }),
  ['App Key: ak_123456', 'App Secret: as_abcdef', '回调地址: https://example.com/oauth/callback'].join('\n'),
);

// 2. Custom localized callback label
assert.strictEqual(
  formatThirdPartyAppCopyText(
    {
      appKey: 'ak_999',
      appSecret: 'as_xyz',
      callbackUrl: 'https://app.example.com/cb?foo=1&bar=2',
    },
    'Callback URL',
  ),
  ['App Key: ak_999', 'App Secret: as_xyz', 'Callback URL: https://app.example.com/cb?foo=1&bar=2'].join('\n'),
);

// 3. Empty, null, and undefined fields safely coerce to empty strings
assert.strictEqual(
  formatThirdPartyAppCopyText({
    appKey: null,
    appSecret: undefined,
    callbackUrl: '',
  }),
  ['App Key: ', 'App Secret: ', '回调地址: '].join('\n'),
);

// 4. Empty object, null item, and undefined item
assert.strictEqual(formatThirdPartyAppCopyText({}), ['App Key: ', 'App Secret: ', '回调地址: '].join('\n'));
assert.strictEqual(formatThirdPartyAppCopyText(null), ['App Key: ', 'App Secret: ', '回调地址: '].join('\n'));
assert.strictEqual(formatThirdPartyAppCopyText(undefined), ['App Key: ', 'App Secret: ', '回调地址: '].join('\n'));

// 5. Missing, null, or empty callbackLabel falls back to default label
assert.strictEqual(
  formatThirdPartyAppCopyText({ appKey: 'k', appSecret: 's', callbackUrl: 'u' }, undefined),
  ['App Key: k', 'App Secret: s', '回调地址: u'].join('\n'),
);
assert.strictEqual(
  formatThirdPartyAppCopyText({ appKey: 'k', appSecret: 's', callbackUrl: 'u' }, null),
  ['App Key: k', 'App Secret: s', '回调地址: u'].join('\n'),
);
assert.strictEqual(
  formatThirdPartyAppCopyText({ appKey: 'k', appSecret: 's', callbackUrl: 'u' }, ''),
  ['App Key: k', 'App Secret: s', '回调地址: u'].join('\n'),
);

console.log('copyAppInfo.spec: all assertions passed');
