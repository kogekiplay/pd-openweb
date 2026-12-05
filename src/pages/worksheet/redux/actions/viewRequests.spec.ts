const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const scopes: unknown = require('./viewRequests.ts');

type Action = { type: string; [key: string]: unknown };
type Dispatch = (action: Action | Thunk) => unknown;
type Thunk = (dispatch: Dispatch, getState: () => ReturnType<typeof fixture>['state']) => Promise<unknown> | undefined;
function makeRequest(args: Record<string, unknown>, options?: { abortController?: AbortController }) {
  const response = deferred<unknown>();
  let aborted = false;
  return {
    ...response,
    args,
    controller: options?.abortController,
    promise: Object.assign(response.promise, {
      abort: () => {
        aborted = true;
      },
    }),
    aborted: () => aborted || options?.abortController?.signal.aborted === true,
  };
}
const rows: ReturnType<typeof makeRequest>[] = [];
const counts: typeof rows = [];
const api = {
  getFilterRows(...args: Parameters<typeof makeRequest>) {
    const request = makeRequest(...args);
    rows.push(request);
    return request.promise;
  },
  getFilterRowsTotalNum(...args: Parameters<typeof makeRequest>) {
    const request = makeRequest(...args);
    counts.push(request);
    return request.promise;
  },
};
const identity = (value: unknown) => value;
const stubs: Record<string, unknown> = {
  'src/api/worksheet': { __esModule: true, default: api },
  './viewRequests': scopes,
  '../reducers/boardViewApi': require('../reducers/boardViewApi.ts'),
  '../util': {
    getCurrentView: (sheet: ReturnType<typeof fixture>['state']['sheet']) =>
      sheet.views.find(v => v.viewId === sheet.base.viewId),
  },
  './util': { sortDataByCustomItems: identity },
  'src/utils/app': { getTranslateInfo: () => ({}) },
  'src/utils/common': { getFilledRequestParams: identity, getLRUWorksheetConfig: () => '{}' },
  'src/utils/control': { isTimeStyle: () => false },
  'src/utils/filter': { formatQuickFilter: identity },
  'src/utils/worksheet': { getGroupControlId: () => undefined },
  'src/pages/worksheet/views/CalendarView/util': {
    getCurrentView: () => ({}),
    setDataFormat: () => [],
  },
  'src/pages/worksheet/views/GunterView/config': { PERIOD_TYPE: { day: 1 } },
  'src/pages/worksheet/views/GunterView/util': {
    sortGrouping: identity,
    groupingTimeBlock: identity,
    fillRecordsTimeBlockColor: identity,
    getRowsTime: () => ({}),
  },
  'src/pages/worksheet/views/GunterView/scrollState': require('../../views/GunterView/scrollState.ts'),
  'worksheet/common/Sheet/QuickFilter/utils': { handleConditionsDefault: () => [] },
};
const timers = new Map<number, () => void>();
let lastTimer = 0;
function load(file: string) {
  const code = transformFileSync(`${__dirname}/${file}`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function(
    'module',
    'exports',
    'require',
    'window',
    'location',
    'localStorage',
    'alert',
    '_l',
    'safeParse',
    'setTimeout',
    'clearTimeout',
    code,
  )(
    module,
    module.exports,
    (name: string) =>
      ['lodash', 'moment', 'lodash/array', 'immutability-helper'].includes(name) ? require(name) : stubs[name] || {},
    { shareState: {} },
    { href: 'https://example.com' },
    { getItem: () => null },
    () => {},
    identity,
    (value: string) => JSON.parse(value),
    (callback: () => void) => {
      timers.set(++lastTimer, callback);
      return lastTimer;
    },
    (id: number) => timers.delete(id),
  );
  return module.exports;
}
const calendar = load('calendarview.ts') as { fetch: (args: object) => Thunk; getEventList: (args: object) => Thunk };
const board = load('boardView.ts') as {
  initBoardViewData: () => Thunk;
  getBoardViewPageData: (options: object) => Thunk;
};
const gantt = load('gunterview.ts') as { fetchRows: (callback?: () => void) => Thunk; destroyGunterView: () => Thunk };
const sheet = load('sheetview.ts') as { fetchRows: () => Thunk; abortRequest: () => Thunk };

function fixture(worksheetId = 'sheet') {
  const state = {
    sheet: {
      base: { worksheetId, viewId: 'A', appId: 'app' },
      filters: {},
      controls: [],
      quickFilter: [],
      navGroupFilters: [],
      views: ['A', 'B'].map(viewId => ({
        viewId,
        worksheetId,
        viewType: 0,
        viewControl: 'status',
        advancedSetting: {},
      })),
      boardView: { boardViewState: { hasMoreData: true, kanbanIndex: 1 }, boardData: [], boardViewRecordCount: {} },
      calendarview: { calendar: [], calendarData: {}, calenderEventList: {} },
      gunterView: { viewConfig: {}, grouping: [], periodList: [] },
      sheetview: {
        sheetViewConfig: { columnStyles: {} },
        sheetFetchParams: { pageIndex: 1, sortControls: [] },
        sheetViewData: { rowsSummary: { types: {} }, rows: [{ rowid: 'old' }] },
      },
    },
    mobile: {},
  };
  const actions: Action[] = [];
  const dispatch: Dispatch = action =>
    typeof action === 'function' ? action(dispatch, () => state) : actions.push(action);
  return { state, actions, dispatch };
}
function lastRequest(queue = rows) {
  const request = queue.at(-1);
  assert.ok(request);
  return request;
}
const group = (key: string) => ({ key, name: key, rows: [], totalNum: 0 });

test('calendar ignores reordered range responses while preserving range and sidebar page sizes', async () => {
  const { dispatch, state, actions } = fixture();
  const first = dispatch(calendar.fetch({ beginTime: '2026-11-01 00:00', endTime: '2026-11-30 23:59' }));
  const rangeA = lastRequest();
  const sidebar = dispatch(calendar.getEventList({ keyWords: 'name' }));
  const events = lastRequest();
  assert.equal(rangeA.aborted(), false, 'Sidebar must not cancel the main range');
  assert.equal(rangeA.args['pageSize'], 10_000_000);
  assert.equal(rangeA.args['beginTime'], '2026-10-31 00:00');
  assert.equal(rangeA.args['endTime'], '2026-12-01 23:59');
  assert.equal(events.args['pageSize'], 10_000);
  events.reject(new Error('sidebar failed'));
  await sidebar;
  assert.ok(actions.some(action => action.type === 'CHANGE_CALENDAR_LOADING' && action.data === false));
  state.sheet.base.viewId = 'B';
  const second = dispatch(calendar.fetch({}));
  const rangeB = lastRequest();
  assert.equal(rangeA.aborted(), true);
  rangeB.resolve({ data: [{ rowid: 'B' }], resultCode: 1 });
  await second;
  rangeA.resolve({ data: [{ rowid: 'A' }], resultCode: 1 });
  await first;
  assert.deepEqual(
    actions.filter(action => action.type === 'CHANGE_CALENDARLIST').map(action => action.data),
    [[{ rowid: 'B' }]],
  );
  const failed = dispatch(calendar.fetch({}));
  lastRequest().reject(new Error('network'));
  await failed;
  assert.deepEqual(actions.at(-1), { type: 'WORKSHEET_VIEW_UPDATE_ROWS_LOADING', value: false });
});

test('board isolates concurrent stores, late writes and pagination failures', async () => {
  const a = fixture();
  const b = fixture();
  const first = a.dispatch(board.initBoardViewData());
  const requestA = lastRequest();
  const other = b.dispatch(board.initBoardViewData());
  const requestOther = lastRequest();
  assert.equal(requestA.aborted(), false);
  a.state.sheet.base.viewId = 'B';
  const second = a.dispatch(board.initBoardViewData());
  const requestB = lastRequest();
  assert.equal(requestA.aborted(), true);
  assert.equal(requestOther.aborted(), false);
  requestB.resolve({ data: [group('B')], resultCode: 1 });
  await second;
  requestA.resolve({ data: [group('A')], resultCode: 1 });
  requestOther.resolve({ data: [group('other')], resultCode: 1 });
  await Promise.all([first, other]);
  assert.deepEqual(
    a.actions.filter(action => action.type === 'CHANGE_BOARD_VIEW_DATA').map(action => action.data),
    [[group('B')]],
  );
  assert.deepEqual(
    b.actions.filter(action => action.type === 'CHANGE_BOARD_VIEW_DATA').map(action => action.data),
    [[group('other')]],
  );
  let paginationFinished = 0;
  const page = a.dispatch(board.getBoardViewPageData({ alwaysCallback: () => paginationFinished++ }));
  lastRequest().reject(new Error('network'));
  await page;
  assert.equal(paginationFinished, 1);
  const failure = a.dispatch(board.initBoardViewData());
  lastRequest().reject(new Error('network'));
  await failure;
  assert.deepEqual(a.actions.at(-1), { type: 'CHANGE_BOARD_VIEW_LOADING', loading: false });
});

test('sheet guards rows and totals independently and aborts only the selected store', async () => {
  const a = fixture();
  const b = fixture();
  const old = a.dispatch(sheet.fetchRows());
  const oldRows = lastRequest();
  const oldCount = lastRequest(counts);
  const other = b.dispatch(sheet.fetchRows());
  const otherRows = lastRequest();
  const otherCount = lastRequest(counts);
  const fresh = a.dispatch(sheet.fetchRows());
  const newRows = lastRequest();
  const newCount = lastRequest(counts);
  assert.notEqual(newRows.controller, newCount.controller);
  assert.equal(oldRows.aborted(), true);
  assert.equal(oldCount.aborted(), true);
  assert.equal(otherRows.aborted(), false);
  newRows.resolve({ data: [{ rowid: 'new' }], resultCode: 1 });
  newCount.resolve(0);
  await fresh;
  oldRows.resolve({ data: [{ rowid: 'stale' }], resultCode: 1 });
  oldCount.resolve(100);
  await old;
  assert.deepEqual(
    a.actions.filter(action => action.type === 'WORKSHEET_SHEETVIEW_FETCH_ROWS').map(action => action.rows),
    [[{ rowid: 'new' }]],
  );
  assert.deepEqual(
    a.actions.filter(action => action.type === 'WORKSHEET_SHEETVIEW_UPDATE_COUNT').map(action => action.count),
    [0],
  );
  b.dispatch(sheet.abortRequest());
  assert.equal(otherRows.aborted(), true);
  assert.equal(otherCount.aborted(), true);
  otherRows.reject(new Error('cancelled'));
  otherCount.resolve(33);
  await other;
  assert.ok(
    !b.actions.some(
      action => action.type === 'WORKSHEET_SHEETVIEW_FETCH_ROWS' || action.type === 'WORKSHEET_SHEETVIEW_UPDATE_COUNT',
    ),
  );
  const failure = a.dispatch(sheet.fetchRows());
  lastRequest().reject(new Error('network'));
  lastRequest(counts).reject(new Error('network'));
  await failure;
  assert.ok(a.actions.some(action => action.type === 'WORKSHEET_SHEETVIEW_UPDATE_COUNT_ABNORMAL'));
  assert.ok(a.actions.some(action => action.type === 'WORKSHEET_VIEW_UPDATE_ROWS_LOADING' && action.value === false));
});

test('gantt cancels deferred processing on exit and releases loading on rejection', async () => {
  const { dispatch, actions } = fixture();
  let callbacks = 0;
  const pending = dispatch(gantt.fetchRows(() => callbacks++));
  lastRequest().resolve({ data: [group('stale')], resultCode: 1 });
  await Promise.resolve();
  assert.equal(timers.size, 1);
  dispatch(gantt.destroyGunterView());
  assert.equal(timers.size, 0);
  await pending;
  assert.equal(callbacks, 0);
  const failure = dispatch(gantt.fetchRows());
  lastRequest().reject(new Error('network'));
  await failure;
  assert.deepEqual(actions.at(-1), { type: 'CHANGE_GUNTER_LOADINNG', data: false });
});
