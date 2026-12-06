const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

type Formula = { type: number; enumDefault?: number; dataSource: string };
interface Settings {
  getVerifyInfo(data: Formula, context: { controls: { controlId: string }[] }): { isValid: boolean; text?: string };
  isValidConfig(data: Formula): boolean;
}
const modules = new Map<string, unknown>();
function load(file: string): unknown {
  const code = transformFileSync(`${__dirname}/${file}.ts`)?.code;
  assert.ok(code);
  const moduleStub = { exports: {} };
  new Function('module', 'exports', 'require', '_l', code)(
    moduleStub,
    moduleStub.exports,
    (name: string) => {
      if (name === './verifyInfo') return load('verifyInfo');
      if (name === 'hot-formula-parser' || name === 'lodash') return require(name);
      if (name === '.')
        return {
          getControlByControlId: (controls: Array<{ controlId: string }>, id: string) =>
            controls.find(item => item.controlId === id),
        };
      return {};
    },
    (value: string) => value,
  );
  modules.set(file, moduleStub.exports);
  return moduleStub.exports;
}
const { getVerifyInfo, isValidConfig } = load('setting') as Settings;
assert.equal(getVerifyInfo, (modules.get('verifyInfo') as Pick<Settings, 'getVerifyInfo'>).getVerifyInfo);
const context = { controls: [{ controlId: 'amount' }] };
assert.equal(isValidConfig({ type: 31, dataSource: '1+' }), true);
assert.deepEqual(getVerifyInfo({ type: 31, enumDefault: 1, dataSource: 'SUM($amount$,)' }, context), { isValid: true });
assert.deepEqual(getVerifyInfo({ type: 31, enumDefault: 1, dataSource: '1+' }, context), {
  isValid: false,
  text: '自定义公式有语法错误',
});
assert.deepEqual(getVerifyInfo({ type: 31, enumDefault: 1, dataSource: '$missing$+' }, context), {
  isValid: false,
  text: '存在已删除的字段',
});
assert.deepEqual(getVerifyInfo({ type: 31, enumDefault: 0, dataSource: '1+' }, context), { isValid: true });
