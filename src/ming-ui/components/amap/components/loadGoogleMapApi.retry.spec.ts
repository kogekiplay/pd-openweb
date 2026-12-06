const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const ts: typeof import('typescript') = require('typescript');

const { outputText } = ts.transpileModule(readFileSync(`${__dirname}/loadGoogleMapApi.ts`, 'utf8'), {
  fileName: 'loadGoogleMapApi.ts',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: false },
});

test('concurrent map loads share the promise and a rejected load can be retried', async () => {
  const failure = new Error('map chunk failed');
  const api = { GoogleMap: () => null };
  let imports = 0;
  const exports = {} as { default: () => Promise<typeof api> };
  new Function('exports', 'require', outputText)(exports, (id: string) => {
    assert.equal(id, '@react-google-maps/api');
    if (++imports === 1) throw failure;
    return api;
  });
  const load = exports.default;

  const first = load();
  assert.equal(load(), first);
  await assert.rejects(first, error => error === failure);
  assert.equal(imports, 1);

  const retry = load();
  assert.notEqual(retry, first, 'retry must replace the rejected promise');
  assert.equal(load(), retry);
  assert.equal(await retry, api);
  assert.equal(imports, 2);
});
