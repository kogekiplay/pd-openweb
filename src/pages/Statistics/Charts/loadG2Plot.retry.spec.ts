const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const ts: typeof import('typescript') = require('typescript');

const source = readFileSync(`${__dirname}/loadG2Plot.ts`, 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'loadG2Plot.ts',
  compilerOptions: {
    esModuleInterop: false,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});

test('concurrent chart loads share a promise and a failed chunk can be retried', async () => {
  const failure = new Error('injected chart chunk failure');
  const charts = { Chart: class {} };
  let imports = 0;
  const exports = {} as { default: () => Promise<typeof charts> };
  new Function('exports', 'require', outputText)(exports, (id: string) => {
    assert.equal(id, '@antv/g2plot');
    if (++imports === 1) throw failure;
    return charts;
  });
  const loadG2Plot = exports.default;

  const first = loadG2Plot();
  const concurrent = loadG2Plot();
  assert.strictEqual(concurrent, first);
  await assert.rejects(first, error => error === failure);
  assert.equal(imports, 1);

  const retry = loadG2Plot();
  assert.strictEqual(loadG2Plot(), retry);
  assert.strictEqual(await retry, charts);
  assert.equal(imports, 2);
});
