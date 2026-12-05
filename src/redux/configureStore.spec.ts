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
for (const env of ['production', 'development']) {
  const result = load(
    'configureStore.ts',
    name =>
      name === './reducers'
        ? root
        : {
            configureStore: (options: Parameters<typeof toolkit.configureStore>[0]) => {
              devTools.push(options.devTools);
              assert.equal(options.middleware, undefined, 'Keep all default Redux middleware checks enabled');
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
type KcAction = import('redux').UnknownAction;
interface KcState {
  params: { keywords: string; skip: number; sortBy: number; sortType: number; limit: number };
  selectAll: boolean;
  selectedItems: KcNode[];
  list: KcNode[];
  currentFolder: KcNode;
  currentRoot: KcNode | number;
}
interface KcNode { id: string; child?: KcNode; name?: string; owner?: { accountId: string } }
type KcStore = Omit<import('@reduxjs/toolkit').EnhancedStore<{ kc: KcState }>, 'dispatch'> & {
  dispatch: import('@reduxjs/toolkit').ThunkDispatch<{ kc: KcState }, unknown, KcAction>;
};
type KcThunk = import('@reduxjs/toolkit').ThunkAction<unknown, { kc: KcState }, unknown, KcAction>;

Reflect.set(globalThis, '_l', (text: string) => text);
const kc = load(
  '../pages/kc/redux/reducers.ts',
  name => {
    if (name === 'redux' || name === 'lodash') return require(name);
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
  interface SelectionActions {
    selectSingleItem(item: KcNode): KcThunk;
    selectItem(item: KcNode): KcThunk;
    selectItems(items: KcNode[]): KcThunk;
    selectAllItems(force: boolean): KcThunk;
    clearSelect(): KcThunk;
  }
  const actions = load('../pages/kc/redux/actions/selectAction.ts', require, 'development') as SelectionActions;
  const enums: { PICK_TYPE: { MY: number; ROOT: number }; NODE_SORT_TYPE: { ASC: number } } =
    require('../pages/kc/constant/enum.ts');
  const requests: Record<string, unknown>[] = [];
  const record = { id: 'file-1', child: { id: 'child', child: { id: 'grandchild' } } };
  const nextRecord = { id: 'file-2', child: { id: 'page-2-child' } };
  const folder = { id: 'folder', name: 'Directory', child: record, owner: { accountId: 'owner' } };
  const rootNode = { id: 'root', name: 'Shared root', child: folder };
  const result = (params: Record<string, unknown>) => {
    requests.push(params);
    return Promise.resolve(JSON.parse(JSON.stringify({ list: [params['skip'] ? nextRecord : record], totalCount: 4 })));
  };
  const service = load('../pages/kc/api/service.ts', name => {
    if (name === 'lodash') return require(name);
    if (name === '../constant/enum') return enums;
    if (name === 'src/api/kc') return {
      getNodes: result, globalSearch: result,
      getRootDetail: () => Promise.resolve(rootNode),
      getNodeDetail: () => Promise.resolve(folder),
    };
    throw new Error(`Unexpected KC service dependency ${name}`);
  }, 'development');
  const batchHelpers = load('../pages/kc/utils/common.ts', name => {
    switch (name) {
      case 'lodash':
      case 'query-string': return require(name);
      case 'src/utils/common': return { downloadFile: (url: string) => url };
      case '../constant/enum': return enums;
      case './index': return { getParentName: () => 'Directory' };
      default: return {};
    }
  }, 'development');
  const kcActions = load(
    '../pages/kc/redux/actions/kcAction.ts',
    name => {
      switch (name) {
        case '../../api/service': return service;
        case '../../constant/enum': return enums;
        case './selectAction': return actions;
        case '../../utils/common': return batchHelpers;
        case '../../utils':
          return {
            getRootByPath: (path: string) => path === 'root'
              ? { type: enums.PICK_TYPE.ROOT, queryPath: 'root' }
              : { type: enums.PICK_TYPE.MY, queryPath: '/folder' },
            getDefaultSortType: () => enums.NODE_SORT_TYPE.ASC,
          };
        case 'lodash': return require(name);
        default: return {};
      }
    },
    'development',
  ) as {
    searchNodes(keywords: string): KcThunk;
    updateRoot(path: string): KcThunk;
    startGlobalSearch(keywords: string): KcThunk;
    loadMoreKcNodes(): KcThunk;
    changeSortBy(sort: number): KcThunk;
    removeNodeItem(ids: string | string[]): KcThunk;
    updateNodeItem(item: KcNode): KcThunk;
    batchDownload(): KcThunk;
  };
  const warnings: unknown[][] = [];
  const realWarn = console.warn;
  const realError = console.error;
  const previousMd = Reflect.get(globalThis, 'md');
  const previousWindow = Reflect.get(globalThis, 'window');
  const downloads: string[] = [];
  Reflect.set(globalThis, 'window', { open: (url: string) => downloads.push(url) });
  console.warn = console.error = (...args) => warnings.push(args);
  Reflect.set(globalThis, 'md', { global: { Account: { accountId: 'owner' }, Config: { AjaxApiUrl: 'https://localhost/' } } });
  try {
    const store = configureStore();
    const otherStore = configureStore();
    const dispatch = store.dispatch;
    const settle = () => new Promise<void>(resolve => setImmediate(resolve));
    dispatch(kcActions.updateRoot('root'));
    dispatch(kcActions.searchNodes('contract'));
    otherStore.dispatch(kcActions.searchNodes('separate'));
    await settle();
    assert.equal(store.getState().kc.params.keywords, 'contract');
    assert.equal(otherStore.getState().kc.params.keywords, 'separate');
    assert.deepEqual(store.getState().kc.currentRoot, rootNode);
    assert.deepEqual(store.getState().kc.currentFolder, folder);
    assert.deepEqual(store.getState().kc.list, [record]);
    assert.equal(Object.getPrototypeOf(store.getState().kc.list[0]?.child), Object.prototype);
    dispatch(actions.selectSingleItem(record));
    assert.equal(store.getState().kc.selectAll, false, 'Searching keeps single selection distinct from select all');
    dispatch(kcActions.startGlobalSearch('all files'));
    await settle();
    dispatch(actions.selectAllItems(true));
    dispatch(actions.selectItem({ ...record }));
    dispatch(kcActions.loadMoreKcNodes());
    await settle();
    assert.equal(requests.at(-1)?.['keywords'], 'all files');
    assert.equal(requests.at(-1)?.['skip'], defaults.limit);
    assert.deepEqual(store.getState().kc.list, [record, nextRecord]);
    assert.deepEqual(store.getState().kc.selectedItems, [nextRecord], 'Only the explicitly excluded ID stays deselected');
    assert.deepEqual(otherStore.getState().kc.selectedItems, []);
    dispatch(kcActions.batchDownload());
    assert.equal(new URL(downloads[0]!).searchParams.get('excludeNodeIds'), record.id);
    dispatch(actions.selectItems([record, { ...record }, nextRecord]));
    assert.deepEqual(store.getState().kc.selectedItems, [record, nextRecord]);
    const updated = { ...record, name: 'Updated name' };
    dispatch(kcActions.updateNodeItem(updated));
    assert.equal(store.getState().kc.selectedItems[0], updated);
    assert.equal(store.getState().kc.list[0], updated);
    const before = store.getState();
    dispatch(kcActions.removeNodeItem('missing'));
    assert.strictEqual(store.getState(), before);
    dispatch(kcActions.removeNodeItem(['missing', record.id]));
    assert.deepEqual(store.getState().kc.list, [nextRecord]);
    assert.deepEqual(store.getState().kc.selectedItems, [nextRecord]);
    dispatch(kcActions.changeSortBy(defaults.sortBy));
    await settle();
    assert.equal(requests.at(-1)?.['sortType'], enums.NODE_SORT_TYPE.ASC);
    assert.equal(requests.at(-1)?.['skip'], 0);
    assert.equal(requests.at(-1)?.['keywords'], '');
    dispatch(actions.selectSingleItem(record));
    assert.equal(store.getState().kc.selectAll, true);
    dispatch(actions.clearSelect());
    assert.equal(store.getState().kc.selectedItems.length, 0);
  } finally {
    console.warn = realWarn;
    console.error = realError;
    Reflect.set(globalThis, 'md', previousMd);
    Reflect.set(globalThis, 'window', previousWindow);
  }
  assert.deepEqual(warnings, [], 'No serializability or immutability warnings from default middleware');
}
void verifyKcActions();
