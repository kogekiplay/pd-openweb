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
const statePaths = ['kc.list', 'kc.selectedItems'];
for (const options of exemptions) {
  assert.deepEqual(options, {
    serializableCheck: { ignoredPaths: statePaths },
    immutableCheck: { ignoredPaths: statePaths },
  });
}

type KcAction = import('redux').UnknownAction;
interface KcState {
  params: { keywords: string; skip: number; sortBy: number; sortType: number; limit: number };
  selectAll: boolean;
  selectedItems: { size: number };
}
type KcStore = import('@reduxjs/toolkit').EnhancedStore<{ kc: KcState }>;
type KcThunk = import('@reduxjs/toolkit').ThunkAction<unknown, { kc: KcState }, unknown, KcAction>;

Reflect.set(globalThis, '_l', (text: string) => text);
const kc = load(
  '../pages/kc/redux/reducers.ts',
  name => {
    if (name === 'redux' || name === 'immutable') return require(name);
    if (name === '../constant/enum') return require('../pages/kc/constant/enum');
    throw new Error(`Unexpected KC dependency: ${name}`);
  },
  'development',
) as { default: import('redux').Reducer<KcState> };
const { configureStore } = load(
  'configureStore.ts',
  name => (name === './reducers' ? { makeRootReducer: () => redux.combineReducers({ kc: kc.default }) } : toolkit),
  'development',
) as { configureStore: () => KcStore };
const first = configureStore();
const second = configureStore();
const defaults = first.getState().kc.params;
assert.deepEqual(defaults, JSON.parse(JSON.stringify(defaults)));
first.dispatch({ type: 'KC_UPDATE_PARAMS', value: { keywords: '预算', sortBy: 1, sortType: 1 } });
first.dispatch({ type: 'KC_UPDATE_PARAMS', value: { skip: 20 } });
assert.deepEqual(first.getState().kc.params, { ...defaults, keywords: '预算', skip: 20, sortBy: 1, sortType: 1 });
assert.deepEqual(second.getState().kc.params, defaults);
first.dispatch({ type: 'KC_CLEAR_KC' });
assert.deepEqual(first.getState().kc.params, defaults);

async function verifyKcActions() {
  const actions: { selectSingleItem(item: { id: string }): KcThunk; clearSelect(): KcThunk } =
    require('../pages/kc/redux/actions/selectAction.ts');
  const enums: { PICK_TYPE: { MY: number }; NODE_SORT_TYPE: { ASC: number } } = require('../pages/kc/constant/enum.ts');
  const requests: Record<string, unknown>[] = [];
  const record = { id: 'file-1' };
  const result = (params: Record<string, unknown>) => {
    requests.push(params);
    return Promise.resolve({ list: [record], totalCount: 1 });
  };
  const kcActions = load(
    '../pages/kc/redux/actions/kcAction.ts',
    name => {
      switch (name) {
        case '../../api/service':
          return { __esModule: true, default: { getNodes: result, globalSearch: result } };
        case '../../constant/enum':
          return enums;
        case './selectAction':
          return actions;
        case '../../utils':
          return {
            getRootByPath: () => ({ type: enums.PICK_TYPE.MY }),
            getDefaultSortType: () => enums.NODE_SORT_TYPE.ASC,
          };
        case 'lodash':
          return require(name);
        default:
          return {};
      }
    },
    'development',
  ) as {
    searchNodes(keywords: string): KcThunk;
    startGlobalSearch(keywords: string): KcThunk;
    loadMoreKcNodes(): KcThunk;
    changeSortBy(sort: number): KcThunk;
  };
  // Exercise the remaining Immutable selection payloads with the real reducer.
  const store = toolkit.configureStore({
    reducer: { kc: kc.default },
    middleware: defaults =>
      defaults({
        serializableCheck: false,
        immutableCheck: { ignoredPaths: statePaths },
      }),
  });
  const dispatch = store.dispatch;
  const settle = () => new Promise<void>(resolve => setImmediate(resolve));
  dispatch(kcActions.searchNodes('contract'));
  await settle();
  assert.equal(requests.at(-1)?.['keywords'], 'contract');
  dispatch(actions.selectSingleItem(record));
  assert.equal(store.getState().kc.selectAll, false, 'Searching keeps single selection distinct from select all');
  dispatch(kcActions.startGlobalSearch('all files'));
  await settle();
  dispatch(kcActions.loadMoreKcNodes());
  await settle();
  assert.equal(requests.at(-1)?.['keywords'], 'all files');
  assert.equal(requests.at(-1)?.['skip'], defaults.limit);
  dispatch(kcActions.changeSortBy(defaults.sortBy));
  await settle();
  assert.equal(requests.at(-1)?.['sortType'], enums.NODE_SORT_TYPE.ASC);
  assert.equal(requests.at(-1)?.['skip'], 0);
  assert.equal(requests.at(-1)?.['keywords'], '');
  dispatch(actions.selectSingleItem(record));
  assert.equal(store.getState().kc.selectAll, true);
  dispatch(actions.clearSelect());
  assert.equal(store.getState().kc.selectedItems.size, 0);
}
void verifyKcActions();
