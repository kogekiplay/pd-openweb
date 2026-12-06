import type { Deferred } from '../../../../../../scripts/spec-fixtures/deferred';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../../scripts/spec-fixtures/deferred.ts');

const filename = join(__dirname, 'CreateJxqfMerchant.tsx');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript', ['@babel/preset-react', { development: false }]],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
})!;

test('a late getMerchant response cannot write state or start polling after unmount', async t => {
  type Merchant = { id: string; merchantNo: string; status: number };
  const { promise, resolve } = deferred<Merchant>();
  const abort = t.mock.fn();
  const refresh = t.mock.fn();
  const startPoll = t.mock.fn();
  const writes = t.mock.fn();
  const sourceExports = {} as {
    default: new (props: object) => {
      componentDidMount: () => void;
      componentWillUnmount: () => void;
    };
  };
  class Component {
    readonly props: object;
    constructor(props: object) {
      this.props = props;
    }
    setState = writes;
  }
  const localRequire = (id: string) => {
    if (id === 'react') return { Component };
    if (id === 'lodash') return require(id);
    if (id === 'styled-components') return { div: () => null };
    if (id === 'src/api/payment') return { getMerchant: () => Object.assign(promise, { abort }) };
    return {};
  };
  new Function('require', 'exports', 'setInterval', 'clearInterval', code!)(
    localRequire,
    sourceExports,
    startPoll,
    () => {},
  );
  const merchant = new sourceExports.default({
    currentMerchantInfo: { id: 'merchant', status: 0 },
    getDataList: refresh,
  });
  merchant.componentDidMount();
  assert.equal(writes.mock.callCount(), 1);
  merchant.componentWillUnmount();
  writes.mock.resetCalls();
  resolve({ id: 'merchant', merchantNo: 'number', status: 0 });
  await promise;

  assert.deepEqual(
    {
      lateWrites: writes.mock.callCount(),
      newPolls: startPoll.mock.callCount(),
      aborts: abort.mock.callCount(),
      refreshes: refresh.mock.callCount(),
    },
    { lateWrites: 0, newPolls: 0, aborts: 1, refreshes: 1 },
  );
});
