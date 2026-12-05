const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('relation result, permissions and pagination belong to the current record and store', async () => {
  type Action = { type: string; data?: object; base?: { rowId: string } };
  type State = { mobile: { base?: Action['base']; loadParams: { loading?: boolean }; rowInfo: object; relationRows: object[] } };
  type Dispatch = (action: Action | ((dispatch: Dispatch, state: () => State) => unknown)) => unknown;
  interface Page { data: { rowid: string }[]; worksheet: { allowAdd: boolean }; count: number }
  const requests = new Map(['A', 'B', 'failedPage', 'retryPage', 'other'].map(id => [id, { started: deferred<void>(), result: deferred<Page>() }]));
  const template = { controlId: 'control', dataSource: 'related', strDefault: '', advancedSetting: {}, type: 29 };
  const api = {
    async getRowDetail() { return { allowEdit: true, templateControls: [template] }; },
    async getWorksheetInfo() { return { template: { controls: [template] } }; },
    getRowRelationRows({ rowId, pageIndex }: { rowId: string; pageIndex: number }) {
      const id = pageIndex === 2 ? (requests.get('failedPage')!.result.promise === activePage ? 'failedPage' : 'retryPage') : rowId;
      const req = requests.get(id)!;
      req.started.resolve();
      return req.result.promise;
    },
  };
  let activePage = requests.get('failedPage')!.result.promise;
  const compiled = transformFileSync(`${__dirname}/actions.ts`);
  assert.ok(compiled?.code);
  const exports = {} as Record<'loadRow' | 'loadRowRelationRows' | 'updateBase' | 'updatePageIndex' | 'reset', (...args: unknown[]) => Parameters<Dispatch>[0]>;
  new Function('exports', 'require', compiled.code)(exports, (name: string) => {
    if (name === 'src/api/worksheet') return api;
    if (name.endsWith('/ScanQRCode')) return { getIsScanQR: () => false };
    if (name.endsWith('/WorkSheetFilter/util')) return { getFilter: () => [] };
    if (name === 'src/utils/control') return { controlState: () => ({ visible: true, editable: true }) };
    if (name === 'src/utils/translate') return { replaceControlsTranslateInfo: (_app: string, _sheet: string, controls: object[]) => controls };
    return require(name);
  });

  function createStore() {
    const events: Action[] = [];
    const state: State = { mobile: { base: { rowId: '' }, loadParams: { loading: false }, rowInfo: {}, relationRows: [] } };
    const dispatch: Dispatch = action => {
      if (typeof action === 'function') return action(dispatch, () => state);
      events.push(action);
      if (action.type === 'MOBILE_UPDATE_BASE') state.mobile.base = action.base;
      if (action.type === 'MOBILE_RELATION_ROW_INFO') state.mobile.rowInfo = action.data!;
      if (action.type === 'MOBILE_RELATION_LOAD_PARAMS') Object.assign(state.mobile.loadParams, action.data);
      if (action.type === 'MOBILE_RELATION_ROWS') state.mobile.relationRows = action.data as object[];
      return action;
    };
    return { state, events, dispatch, open(id: string) {
      dispatch(exports.updateBase({ rowId: id, worksheetId: 'source', controlId: template.controlId }));
      return dispatch(exports.loadRow(template, 9));
    } };
  }
  const resolve = (name: string, rowid: string, allowAdd: boolean) => requests.get(name)!.result.resolve({ data: [{ rowid }], worksheet: { allowAdd }, count: 1 });
  const store = createStore();
  const other = createStore();
  const a = store.open('A');
  await requests.get('A')!.started.promise;
  const b = store.open('B');
  const independent = other.open('other');
  await Promise.all([requests.get('B')!.started.promise, requests.get('other')!.started.promise]);
  resolve('B', 'B', true);
  await b;
  const eventsAfterB = store.events.length;
  resolve('A', 'A', false);
  resolve('other', 'other', false);
  await Promise.all([a, independent]);
  assert.deepEqual(store.state.mobile.relationRows, [{ rowid: 'B' }]);
  assert.deepEqual(other.state.mobile.relationRows, [{ rowid: 'other' }]);
  assert.equal(store.events.length, eventsAfterB);
  assert.deepEqual(store.state.mobile.loadParams, { loading: false, pageIndex: 1, isMore: false, keywords: '' });
  assert.ok(store.events.some(event => event.type === 'MOBILE_PERMISSION_INFO' && Reflect.get(event.data!, 'isCreate')));

  const failure = store.dispatch(exports.updatePageIndex(2));
  await requests.get('failedPage')!.started.promise;
  requests.get('failedPage')!.result.reject(new Error('offline'));
  await failure;
  assert.deepEqual(store.state.mobile.loadParams, { loading: false, pageIndex: 1, isMore: false, keywords: '' });
  activePage = requests.get('retryPage')!.result.promise;
  const retry = store.dispatch(exports.updatePageIndex(2));
  await requests.get('retryPage')!.started.promise;
  resolve('retryPage', 'B2', true);
  await retry;
  assert.deepEqual(store.state.mobile.relationRows, [{ rowid: 'B' }, { rowid: 'B2' }]);
});
