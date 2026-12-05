const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const path: typeof import('node:path') = require('node:path');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

test('the loaded RSA helper retries a chunk failure and rejects failed encryption', async () => {
  const compiled = transformFileSync(path.join(__dirname, 'encryptionLoader.ts'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const module = { exports: {} };
  let loads = 0;
  new Function('module', 'exports', 'require', compiled.code)(module, module.exports, (name: string) => {
    assert.equal(name, './encryption');
    if (++loads === 1) throw new Error('chunk unavailable');
    return { encrypt: (value: unknown) => (value === 'long' ? false : `RSA:${value}`) };
  });
  const { loadEncryption } = module.exports as { loadEncryption: () => Promise<(text: unknown) => string> };
  assert.equal(loads, 0);
  await assert.rejects(loadEncryption(), /chunk unavailable/);
  const encrypt = await loadEncryption();
  assert.equal(encrypt('secret'), 'RSA:secret');
  assert.throws(() => encrypt('long'), /RSA encryption failed/);
  assert.equal(loads, 2);
});
