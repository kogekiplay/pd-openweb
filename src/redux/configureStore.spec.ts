const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const redux: typeof import('redux') = require('redux');
const toolkit: typeof import('@reduxjs/toolkit') = require('@reduxjs/toolkit');
const {
  transformFileSync,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');

function load(file: string, requireStub: (name: string) => unknown, env: string): unknown {
  const code = transformFileSync(path.join(__dirname, file))?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  new Function('module', 'exports', 'require', 'process', code)(moduleLike, moduleLike.exports, requireStub, {
    env: { NODE_ENV: env },
  });
  return moduleLike.exports;
}

let combinations = 0;
const reduce = (state = 0, action: { type: string }) => (action.type === 'count' ? state + 1 : state);
const root = load(
  'reducers.ts',
  name => {
    if (name === 'redux')
      return {
        combineReducers: (...args: Parameters<typeof redux.combineReducers>) => {
          combinations += 1;
          return redux.combineReducers(...args);
        },
      };
    if (name.includes('postDetailReducers') || name.includes('postReducers')) return { two: reduce };
    return reduce;
  },
  'production',
) as { makeRootReducer: () => (state: unknown, action: { type: string }) => { post: { two: number }; sheet: number } };

const reducer = root.makeRootReducer();
const initialized = reducer(undefined, { type: 'init' });
assert.equal(combinations, 3);
assert.strictEqual(reducer(initialized, { type: 'noop' }), initialized);
assert.equal(reducer(initialized, { type: 'count' }).post.two, 1);
assert.equal(combinations, 3);

const devTools: unknown[] = [];
const exemptions: unknown[] = [];
for (const env of ['production', 'development']) {
  const result = load(
    'configureStore.ts',
    name =>
      name === './reducers'
        ? root
        : {
            configureStore: (options: Parameters<typeof toolkit.configureStore>[0]) => {
              devTools.push(options.devTools);
              assert.equal(typeof options.middleware, 'function');
              exemptions.push(Reflect.apply(options.middleware!, undefined, [(config: unknown) => config]));
              return toolkit.configureStore(options);
            },
          },
    env,
  ) as { default: { dispatch: (thunk: () => number) => number } };
  assert.equal(
    result.default.dispatch(() => 42),
    42,
  );
}
assert.deepEqual(devTools, [false, true]);
const statePaths = [
  'kc.params',
  'kc.list',
  'kc.selectedItems',
  'sheet.sheetview.abortController',
  'sheet.gunterView.chartScroll',
  'sheet.gunterView.groupingScroll',
];
for (const options of exemptions) {
  assert.deepEqual(options, {
    serializableCheck: {
      ignoredPaths: statePaths,
      ignoredActions: ['CHANGE_GUNTER_CHART_SCROLL', 'CHANGE_GUNTER_GROUPING_SCROLL'],
    },
    immutableCheck: { ignoredPaths: statePaths },
  });
}
