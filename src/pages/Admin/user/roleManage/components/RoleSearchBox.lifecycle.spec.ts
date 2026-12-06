const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformSync } = require('@babel/core');

const filename = join(__dirname, 'RoleSearchBox.tsx');
const { code } = transformSync(readFileSync(filename, 'utf8'), {
  filename,
  babelrc: false,
  configFile: false,
  presets: ['@babel/preset-typescript', ['@babel/preset-react', { development: false }]],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
})!;

test('clearing and unmounting cancel the same pending search', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const sourceModule = {
    exports: {} as {
      default: new (props: object) => {
        handChange: ((value: string) => void) & { flush: () => void };
        handleClear: () => void;
        componentWillUnmount?: () => void;
      };
    },
  };
  class Component {
    readonly props: object;
    constructor(props: object) {
      this.props = props;
    }
    setState() {}
  }
  new Function('require', 'exports', code!)(
    (id: string) => (id === 'react' ? { Component } : id === 'lodash' ? require(id) : {}),
    sourceModule.exports,
  );
  const values: string[] = [];
  const search = t.mock.fn();
  const box = new sourceModule.exports.default({
    updateSearchValue: (value: string) => values.push(value),
    updateIsRequestList: () => {},
    handleSearch: search,
    handleClear: () => {},
  });

  box.handChange('old');
  box.handleClear();
  box.handChange.flush();
  assert.deepEqual(values, ['']);

  box.handChange('queued before unmount');
  box.componentWillUnmount?.();
  box.handChange.flush();
  assert.deepEqual(values, ['']);
  assert.equal(search.mock.callCount(), 0);
});
