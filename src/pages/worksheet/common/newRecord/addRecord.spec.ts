const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');

const { setImmediate: nextTurn } = require('node:timers/promises');

const filename = join(__dirname, 'addRecord.ts');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript'],
  plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
})!;

test('chunk rejection is handled at the entry point and the load returns a Promise', async t => {
  const feedback = t.mock.fn();
  const log = t.mock.fn();
  const unhandled = t.mock.fn();
  process.on('unhandledRejection', unhandled);
  t.after(() => {
    process.off('unhandledRejection', unhandled);
  });
  const sourceExports = {} as { default: (props: object) => Promise<void> };
  const offline = new Error('chunk-offline');
  const localRequire = (id: string) => {
    if (id === 'ming-ui/components/FunctionWrap') return () => assert.fail('record editor should not open');
    assert.equal(id, './NewRecord');
    throw offline;
  };
  new Function('require', 'exports', 'alert', '_l', 'console', code!)(
    localRequire,
    sourceExports,
    feedback,
    (text: string) => text,
    { error: log },
  );
  const load = sourceExports.default({});
  assert.ok(load instanceof Promise);
  await load;
  await nextTurn();
  assert.equal(feedback.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], offline);
  assert.equal(unhandled.mock.callCount(), 0);
});
