const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const vm: typeof import('node:vm') = require('node:vm');
const { transformFileSync }: import('../../scripts/spec-harness').SpecHarness = require('../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/cookies.ts`);
assert.ok(compiled?.code);
const realm = vm.createContext({ window: {}, exports: {}, require });
vm.runInContext(`
  globalThis.native = [Object.hasOwn, Array.prototype.at, String.prototype.at];
  delete Object.hasOwn;
  delete Array.prototype.at;
  delete String.prototype.at;
  delete Array.prototype[Symbol.unscopables].at;
`, realm);
vm.runInContext(compiled.code, realm);
assert.equal(vm.runInContext(`
  const bare = Object.create(null);
  const symbol = Symbol();
  bare[symbol] = undefined;
  Object.hasOwn(bare, symbol) && !Object.hasOwn({}, 'toString') && Object.hasOwn('hi', 0) &&
  [1, 2].at(-1.9) === 2 && [1, 2].at(-0.5) === 1 && [1].at(1) === undefined &&
  [1].at(Infinity) === undefined && [1].at(-2) === undefined && Array.prototype.at.call({0: 'a', length: '1'}, -1) === 'a' &&
  'abc'.at(-2) === 'b' && 'abc'.at(3) === undefined && '😀'.at(1).charCodeAt(0) === 0xde00 &&
  Array.prototype[Symbol.unscopables].at === true &&
  [[Object,'hasOwn',2],[Array.prototype,'at',1],[String.prototype,'at',1]].every(([object,key,length]) => {
    const { value, enumerable, configurable, writable } = Object.getOwnPropertyDescriptor(object, key);
    return value.length === length && value.name === key && !enumerable && configurable && writable;
  })
`, realm), true);
for (const expression of ['Object.hasOwn(null, "x")', 'Array.prototype.at.call(null, 0)', 'String.prototype.at.call(Symbol(), 0)', '[1].at(0n)']) {
  assert.throws(() => vm.runInContext(expression, realm), { name: 'TypeError' });
}
assert.equal(vm.runInContext(`
  const installed = [Object.hasOwn, Array.prototype.at, String.prototype.at];
  exports.installWebViewBuiltins();
  installed.every((value, i) => value === [Object.hasOwn, Array.prototype.at, String.prototype.at][i]);
`, realm), true);
assert.equal(vm.runInContext(`
  [Object.hasOwn, Array.prototype.at, String.prototype.at] = native;
  exports.installWebViewBuiltins();
  native.every((value, i) => value === [Object.hasOwn, Array.prototype.at, String.prototype.at][i]);
`, realm), true);
