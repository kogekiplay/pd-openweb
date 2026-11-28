const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'googleMapLanguage.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const getGoogleMapLanguage = mod.exports['getGoogleMapLanguage'] as (env?: {
  href?: string;
  accountAppLang?: string | null;
  currentLang?: string | null;
}) => string;

// 1. app_lang query param takes highest priority
assert.equal(
  getGoogleMapLanguage({
    href: 'https://app.example.com/app/1?app_lang=ja',
    accountAppLang: 'en',
    currentLang: 'zh-Hans',
  }),
  'ja',
);

// 2. app_lang=_base_ explicitly falls back to platform currentLang (ignoring accountAppLang)
assert.equal(
  getGoogleMapLanguage({
    href: 'https://app.example.com/app/1?app_lang=_base_',
    accountAppLang: 'en',
    currentLang: 'zh-Hant',
  }),
  'zh-TW',
);

// 3. accountAppLang used when app_lang is absent
assert.equal(
  getGoogleMapLanguage({
    href: 'https://app.example.com/app/1',
    accountAppLang: 'zh_hant',
    currentLang: 'zh-Hans',
  }),
  'zh-TW',
);

// 4. currentLang used when both app_lang and accountAppLang are absent
assert.equal(
  getGoogleMapLanguage({
    href: 'https://app.example.com/app/1',
    accountAppLang: '',
    currentLang: 'en',
  }),
  'en',
);

// 5. Simplified Chinese variants and unknown language fallback to zh-CN
assert.equal(
  getGoogleMapLanguage({ href: 'https://app.example.com/?app_lang=zh_hans', accountAppLang: '', currentLang: 'en' }),
  'zh-CN',
);
assert.equal(
  getGoogleMapLanguage({ href: 'https://app.example.com/?app_lang=fr', accountAppLang: '', currentLang: 'en' }),
  'zh-CN',
);

console.log('googleMapLanguage spec passed');
