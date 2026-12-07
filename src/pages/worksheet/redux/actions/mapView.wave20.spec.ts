const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { setImmediate: tick }: typeof import('node:timers/promises') = require('node:timers/promises');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

type Action = { type: string; loading?: boolean; refreshMap?: boolean; data?: string[] };
type View = { worksheetId: string; viewId: string };
type Thunk = (dispatch: (action: Action) => void, getState: () => object) => void;
const view = { worksheetId: 'sheet', viewId: 'map' };
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.ts'))?.code;
assert.ok(compiled);

function fixture() {
  const requests: Array<ReturnType<typeof deferred<{ data: string[] }>> & { aborts: number }> = [];
  const stubs: Record<string, unknown> = {
    'src/api/worksheet': {
      getFilterRows() {
        const request = { ...deferred<{ data: string[] }>(), aborts: 0 };
        requests.push(request);
        return Object.assign(request.promise, { abort: () => (request.aborts += 1) });
      },
    },
    'src/utils/common': { getFilledRequestParams: (params: object) => params },
    'src/utils/filter': { formatQuickFilter: (value: unknown) => value },
    '../util': { getCurrentView: () => view },
  };
  const exports = {} as {
    initMapViewData: (view: View, refresh?: boolean, key?: string) => Thunk;
    mapNavGroupFiltersUpdate: (filters: string[], view: View) => Thunk;
  };
  new Function('require', 'exports', 'window', compiled!)((id: string) => stubs[id] ?? require(id), exports, {
    shareState: {},
  });
  function makeStore() {
    const actions: Action[] = [];
    const getState = () => ({ sheet: { base: { appId: 'app' } } });
    return { actions, run: (thunk: Thunk) => thunk(action => actions.push(action), getState) };
  }
  return { ...exports, requests, makeStore };
}

test('unkeyed map filtering ignores old success after the latest filter resolves', async () => {
  const f = fixture();
  const store = f.makeStore();
  store.run(f.mapNavGroupFiltersUpdate(['old'], view));
  store.run(f.mapNavGroupFiltersUpdate(['new'], view));
  assert.equal(f.requests.length, 2);
  f.requests[1]!.resolve({ data: ['new'] });
  await tick();
  const settled = [...store.actions];
  assert.deepEqual(settled.slice(-3), [
    { type: 'CHANGE_MAP_VIEW_DATA', data: ['new'] },
    { type: 'CHANGE_MAP_VIEW_LOADING', loading: false },
    { type: 'REFRESH_MAP', refreshMap: false },
  ]);
  f.requests[0]!.resolve({ data: ['old'] });
  await tick();
  assert.deepEqual(store.actions, settled);
});

test('keyed refresh and filtering share ownership and an old failure cannot clear the current handle', async () => {
  const f = fixture();
  const store = f.makeStore();
  store.run(f.mapNavGroupFiltersUpdate(['old'], view));
  store.run(f.initMapViewData(view, true, 'key'));
  const pending = [...store.actions];
  f.requests[0]!.reject(new Error('old filter failed'));
  await tick();
  assert.deepEqual(store.actions, pending);
  store.run(f.initMapViewData(view, true, 'key'));
  assert.equal(f.requests[1]!.aborts, 1);
  f.requests[2]!.reject(new Error('current refresh failed'));
  await tick();
  const settled = [...store.actions];
  assert.deepEqual(settled.slice(-2), [
    { type: 'CHANGE_MAP_VIEW_LOADING', loading: false },
    { type: 'REFRESH_MAP', refreshMap: false },
  ]);
  f.requests[1]!.resolve({ data: ['stale'] });
  await tick();
  assert.deepEqual(store.actions, settled);
});

test('two stores using the same refresh key have independent handles and results', async () => {
  const f = fixture();
  const left = f.makeStore();
  const right = f.makeStore();
  left.run(f.initMapViewData(view, true, 'shared'));
  right.run(f.initMapViewData(view, true, 'shared'));
  assert.equal(f.requests[0]!.aborts, 0);
  f.requests[1]!.resolve({ data: ['right'] });
  f.requests[0]!.resolve({ data: ['left'] });
  await tick();
  assert.deepEqual(
    left.actions.filter(a => a.type === 'CHANGE_MAP_VIEW_DATA').map(a => a.data),
    [['left']],
  );
  assert.deepEqual(
    right.actions.filter(a => a.type === 'CHANGE_MAP_VIEW_DATA').map(a => a.data),
    [['right']],
  );
});
