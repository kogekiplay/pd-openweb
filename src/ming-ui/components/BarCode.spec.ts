const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync }: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'development';
const { act, createElement }: typeof import('react') = require('react');
const JsBarcode: typeof import('jsbarcode') = require('jsbarcode');

test('barcode draws the latest value after loading and skips work after unmounting', async () => {
  const filename = `${__dirname}/BarCode.tsx`;
  const code = transformSync(readFileSync(filename, 'utf8').replace("import('jsbarcode')", 'loadBarcode()'), { filename })?.code;
  assert.ok(code);
  const module = { exports: {} };
  const loads: Array<(value: { default: typeof JsBarcode }) => void> = [];
  const browser = new Window();
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  new Function('module', 'exports', 'require', 'loadBarcode', code)(
    module,
    module.exports,
    (name: string) => {
      assert.notEqual(name, 'jsbarcode');
      return require(name);
    },
    () => new Promise(resolve => loads.push(resolve)),
  );
  const { default: Barcode } = module.exports as {
    default: import('react').ComponentType<{ value: string; format: string; renderWidth: number; displayValue: boolean }>;
  };
  const root = createRoot(browser.document.body as unknown as Parameters<typeof createRoot>[0]);
  const drawCalls: Array<[unknown, unknown]> = [];
  const draw = ((element: Parameters<typeof JsBarcode>[0], value: string, options: JsBarcode.Options) => {
    drawCalls.push([value, options.format]);
    return JsBarcode(element, value, options);
  }) as typeof JsBarcode;

  const barcode = (value: string, format = 'CODE128', key = 'main') =>
    createElement(Barcode, { value, format, key, renderWidth: 0, displayValue: false });
  try {
    await act(() => root.render(barcode('stale')));
    await act(() => root.render(barcode('latest')));
    assert.equal(loads.length, 1);
    assert.deepEqual(drawCalls, []);
    await act(async () => { loads[0]?.({ default: draw }); });
    assert.deepEqual(drawCalls, [['latest', 'CODE128']]);
    assert.ok(browser.document.querySelector('svg rect'));

    await act(() => root.render(barcode('5901234123457', 'EAN13')));
    assert.deepEqual(drawCalls[1], ['5901234123457', 'EAN13']);
    assert.throws(() => JsBarcode({}, 'invalid', { format: 'EAN13' }), /not a valid input/);

    await act(() => root.render(barcode('removed', 'CODE128', 'next')));
    assert.equal(loads.length, 2);
    await act(() => root.render(null));
    await act(async () => { loads[1]?.({ default: draw }); });
    assert.equal(drawCalls.length, 2);
  } finally {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  }
});
