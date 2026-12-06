import type { PluginItem } from '@babel/core';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const path: typeof import('node:path') = require('node:path');
const babel: typeof import('@babel/core') = require('@babel/core');
const { transformFileSync }: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');
const preprocessor: PluginItem = require('./compactGeneratedApi.ts');
const helper = transformFileSync(path.resolve(__dirname, '../src/common/globalRequestTypes.ts'));
assert.ok(helper?.code);
const helperCode = helper.code;

type Method = (args: object, options?: object | null) => unknown;

function load(source: string, compact: boolean, filename = 'src/api/fixture.ts') {
  const code = babel.transformSync(source, {
    filename: path.resolve(__dirname, '..', filename),
    babelrc: false,
    configFile: false,
    presets: ['@babel/preset-typescript'],
    plugins: [...(compact ? [preprocessor] : []), '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const result = Object.assign(Promise.resolve(12), { abort() {} });
  const calls: unknown[][] = [];
  const request = (...args: unknown[]) => {
    calls.push(args);
    return result;
  };
  const runtimeExports = {};
  new Function('exports', 'mdyAPI', helperCode)(runtimeExports, request);
  const exports = {} as { default: Record<string, Method> };
  new Function('exports', 'require', 'transport', `const mdyAPI = transport; { ${code} }`)(
    exports,
    (id: string) => {
      assert.equal(id, 'src/common/globalRequestTypes');
      return runtimeExports;
    },
    request,
  );
  return { methods: exports.default, calls, code, result };
}

const source = `export default {
  get: function (args: ApiArgs, options: ApiOptions = {}): ApiResult { return mdyAPI('Worksheet', 'Get', args, options); },
  'save': function (args: ApiArgs, options = {}) { return mdyAPI('Worksheet', 'Save', args, options); },
  custom: function (args: ApiArgs, options = {}) { return mdyAPI('Worksheet', 'Custom', { ...args, custom: true }, options); },
  named: function customName(args: ApiArgs, options = {}) { return mdyAPI('Worksheet', 'Named', args, options); },
  altered: function (args: ApiArgs, options = { silent: true }) { return mdyAPI('Worksheet', 'Altered', args, options); },
  foreign: function (args: ApiArgs, options = {}) { return mdyAPI('HomeApp', 'Foreign', args, options); },
  getAlso: function (args: ApiArgs, options = {}) { return mdyAPI('Worksheet', 'GetAlso', args, options); },
  saveAlso: function (args: ApiArgs, options = {}) { return mdyAPI('Worksheet', 'SaveAlso', args, options); },
};`;

test('compacts only generated runs and preserves forwarding semantics', () => {
  const original = load(source, false);
  const optimized = load(source, true);
  assert.match(optimized.code, /createGeneratedApiMethods/);
  assert.equal(optimized.code.match(/\.\.\.\(0, .*?createGeneratedApiMethods\)/g)?.length, 2);
  assert.deepEqual(Object.keys(optimized.methods), Object.keys(original.methods));
  assert.equal(Object.getPrototypeOf(optimized.methods), Object.getPrototypeOf(original.methods));
  const args = { id: 'row' };
  const options = { silent: true };
  for (const key of Object.keys(original.methods)) {
    const before = original.methods[key]!;
    const after = optimized.methods[key]!;
    assert.equal(after.name, before.name, key);
    assert.equal(after.length, before.length, key);
    assert.equal(after(args, options), optimized.result, key);
    assert.equal(before(args, options), original.result, key);
    assert.equal(after(args, null), optimized.result, key);
    assert.equal(before(args, null), original.result, key);
  }
  assert.deepEqual(optimized.calls, original.calls);
  assert.equal(optimized.calls[0]?.[2], args);
  assert.equal(optimized.calls[0]?.[3], options);
  assert.equal(optimized.calls[1]?.[3], null);
  assert.equal(typeof optimized.result.abort, 'function');

  optimized.methods['get']!(args);
  const first = optimized.calls.at(-1)?.[3];
  assert.deepEqual(first, {});
  Object.assign(first as object, { local: true });
  optimized.methods['get']!(args, undefined);
  assert.deepEqual(optimized.calls.at(-1)?.[3], {});
  assert.notEqual(optimized.calls.at(-1)?.[3], first);
});

test('ignores non-API modules and locally bound transports', () => {
  assert.doesNotMatch(load(source, true, 'src/components/fixture.ts').code, /createGeneratedApiMethods/);
  const shadow = 'const mdyAPI = () => "local";\n' + source;
  assert.doesNotMatch(load(shadow, true).code, /createGeneratedApiMethods/);
  const standAlone = load(source.replace("'Worksheet', 'Save'", "'Other', 'Save'"), true);
  assert.match(standAlone.code, /'Worksheet', 'Get', args, options/);
});

test('preserves the worksheet controller method table alongside custom endpoints', () => {
  const fs: typeof import('node:fs') = require('node:fs');
  const worksheet = fs.readFileSync(path.resolve(__dirname, '../src/api/worksheet.ts'), 'utf8');
  const original = load(worksheet, false, 'src/api/worksheet.ts');
  const optimized = load(worksheet, true, 'src/api/worksheet.ts');
  assert.match(optimized.code, /createGeneratedApiMethods/);
  assert.deepEqual(Object.keys(optimized.methods), Object.keys(original.methods));
  for (const key of Object.keys(original.methods)) {
    assert.equal(optimized.methods[key]!.name, original.methods[key]!.name, key);
    assert.equal(optimized.methods[key]!.length, original.methods[key]!.length, key);
  }
  const args = { worksheetId: 'sheet', rowId: 'row' };
  assert.equal(optimized.methods['getRowDetail']!(args), optimized.result);
  assert.equal(original.methods['getRowDetail']!(args), original.result);
  assert.deepEqual(optimized.calls, original.calls);
});
