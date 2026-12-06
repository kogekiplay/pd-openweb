const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  transformFileSync,
  deferred,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/print.ts`, {
  plugins: ['@babel/plugin-transform-modules-commonjs', '@babel/plugin-transform-dynamic-import'],
})?.code;
assert.ok(code);
type PrintOptions = { printType?: number };
interface PrintModule {
  default(options: PrintOptions, complete: () => void): Promise<void>;
  QrPdf: new (options?: PrintOptions) => { render(): Promise<unknown> };
}
const moduleStub = { exports: {} as PrintModule };
const importError = new Error('PDF chunk unavailable');
let failImport = true;
new Function('module', 'exports', 'require', code)(moduleStub, moduleStub.exports, (name: string) => {
  if (name === 'jspdf') {
    if (failImport) throw importError;
    return { jsPDF: class {} };
  }
  if (name === './enum') return { PRINT_TYPE: { A4: 2, QR: 1, BAR: 3 }, QR_LAYOUT: { PORTRAIT: 1 } };
  if (name === './genQrDataurl') return { QRErrorCorrectLevel: { H: 1 } };
  return {};
});
async function run() {
  const unhandled: unknown[] = [];
  const capture = (error: unknown) => unhandled.push(error);
  process.on('unhandledRejection', capture);
  try {
    const { QrPdf, default: print } = moduleStub.exports;
    let completed = 0;
    const outcomes = Promise.all([
      assert.rejects(new QrPdf().render(), error => error === importError),
      assert.rejects(
        print({}, () => {
          completed++;
        }),
        error => error === importError,
      ),
    ]);
    const result = await Promise.race([
      outcomes.then(() => 'rejected'),
      new Promise(resolve => setImmediate(() => resolve('pending'))),
    ]);
    assert.equal(result, 'rejected');
    assert.equal(completed, 0);
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.deepEqual(unhandled, []);

    failImport = false;
    await assert.rejects(new QrPdf({ printType: 99 }).render(), /Unknown print type: 99/);
    const render = deferred<void>();
    const pdf = new QrPdf({ printType: 2 });
    Reflect.set(pdf, 'renderA4', () => render.promise);
    const expected = new Error('render failed');
    const rejected = assert.rejects(pdf.render(), error => error === expected);
    render.reject(expected);
    await rejected;
  } finally {
    process.removeListener('unhandledRejection', capture);
  }
}
void run();
