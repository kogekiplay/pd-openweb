const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const vm: typeof import('node:vm') = require('node:vm');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const { translationText } = require('../src/common/globalClientTypes.ts');
const { pruneLocaleTranslations } = require('./pruneLocaleTranslations.ts');

const globalSource = fs.readFileSync(path.join(__dirname, '../src/common/global.ts'), 'utf8');
const translatorSource = globalSource.match(/^window\._l = function \(key, \.\.\.args\) \{[\s\S]+?^\};/m)?.[0];
assert.ok(translatorSource, 'The browser _l implementation must be present');

function loadLocale(source: string): {
  table: Record<string, unknown>;
  translate: (key: string, ...args: string[]) => string;
} {
  return vm.runInNewContext(`${source}\n${translatorSource}\n({ table: translations, translate: window._l });`, {
    window: {},
    translationText,
  });
}

const original = fs.readFileSync(path.join(__dirname, '../locale/zh_Hans/mdTranslation.js'), 'utf8');
const pruned = pruneLocaleTranslations(original);
const before = loadLocale(original);
const after = loadLocale(pruned);
const keys = Object.keys(before.table);
assert.equal(keys.length, 20642);
assert.match(pruned, /^var translations = \{[\s\S]*\};$/);

for (const key of keys) {
  assert.equal(after.translate(key), before.translate(key), `Without parameters: ${key}`);
  assert.equal(after.translate(key, 'A', 'B', 'C'), before.translate(key, 'A', 'B', 'C'), `With parameters: ${key}`);
}

const beforeGzip = gzipSync(original).length;
const afterGzip = gzipSync(pruned).length;
assert.ok(afterGzip < 20 * 1024, `Pruned locale is ${afterGzip} bytes gzip`);

const edgeCaseSource = `var translations=${JSON.stringify({
  '默认%0': '',
  '路径': '路\\径',
  '语境%12345': '语境',
  '%\\0': '%0',
  toString: '',
  enabled: true,
  count: 0,
  metadata: { source: 'upstream' },
})};`;
const edgeCases = loadLocale(pruneLocaleTranslations(edgeCaseSource));
assert.deepEqual(Object.keys(edgeCases.table), ['语境%12345', '%\\0', 'toString', 'enabled', 'count', 'metadata']);
assert.equal(edgeCases.translate('默认%0', 'A'), '默认A');
assert.equal(edgeCases.translate('路径'), '路径');
assert.equal(edgeCases.translate('语境%12345', 'A', 'B'), '语境');
assert.equal(edgeCases.translate('%\\0', 'A'), 'A');
assert.equal(edgeCases.translate('toString'), 'toString');
assert.equal(edgeCases.translate('count'), 'count');
assert.throws(() => edgeCases.translate('enabled'), /Invalid translation text/);
assert.equal(pruneLocaleTranslations('var translations={x:"x",label:"标签"};'), 'var translations={label:"标签"};');
for (const source of ['var translations={key:"old",key:"key"};', 'var translations={__proto__:{key:"old"},key:"key"};']) {
  assert.equal(pruneLocaleTranslations(source), source);
}

console.log(
  `Matched ${keys.length} keys both with and without arguments. ` +
    `${Buffer.byteLength(original)} → ${Buffer.byteLength(pruned)} bytes, ${beforeGzip} → ${afterGzip} bytes gzip.`,
);
