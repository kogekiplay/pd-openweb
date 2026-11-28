const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

interface PrintValueExports {
  isEmptyArrayValue: (value: unknown) => boolean;
  getSheetFieldPersonnelNames: (value: unknown) => string | undefined;
  formatLocationValue: (value: unknown) => string;
  getRelationLocationTitles: (value: unknown) => string | undefined;
}

function loadPrintValue(): PrintValueExports {
  const compiled = transformFileSync(path.join(__dirname, 'printValue.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<PrintValueExports> } = { exports: {} };
  Reflect.set(globalThis, 'safeParse', (v: unknown) => {
    try {
      return typeof v === 'string' ? JSON.parse(v) : v;
    } catch {
      return {};
    }
  });
  Reflect.set(globalThis, '_l', (s: string, ...args: unknown[]) =>
    s.replace(/%(\d+)/g, (_, idx: string) => String(args[Number(idx)] ?? '')),
  );
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as PrintValueExports;
}

const pv = loadPrintValue();

assert.equal(pv.isEmptyArrayValue('[]'), true);
assert.equal(pv.isEmptyArrayValue([]), true);
assert.equal(pv.isEmptyArrayValue('["a"]'), false);
assert.equal(pv.isEmptyArrayValue(''), false);

assert.equal(pv.getSheetFieldPersonnelNames(JSON.stringify([{ fullname: 'Alice' }, { fullname: 'Bob' }])), 'Alice、Bob');
assert.equal(pv.getSheetFieldPersonnelNames(JSON.stringify([{ departmentName: 'R&D' }])), 'R&D');
assert.equal(pv.getSheetFieldPersonnelNames(JSON.stringify([{ organizeName: 'Admin' }])), 'Admin');
assert.equal(pv.getSheetFieldPersonnelNames(JSON.stringify([{ id: '1' }])), undefined);

assert.equal(pv.formatLocationValue(JSON.stringify({ title: 'HQ', address: 'Main St', x: 120.1, y: 30.2 })), 'HQ Main St');
assert.equal(pv.formatLocationValue(JSON.stringify({ x: 120.1, y: 30.2 })), '经度：120.1 纬度：30.2');
assert.equal(pv.formatLocationValue(JSON.stringify({ x: 0, y: 0 })), '经度：0 纬度：0');
assert.equal(pv.formatLocationValue(JSON.stringify({})), '');

assert.equal(
  pv.getRelationLocationTitles(
    JSON.stringify([
      { name: JSON.stringify({ x: 116.4, y: 39.9 }) },
      { name: JSON.stringify({ title: 'Office', address: 'Beijing' }) },
    ]),
  ),
  '经度：116.4 纬度：39.9、Office Beijing',
);

console.log('printValue tests passed');
