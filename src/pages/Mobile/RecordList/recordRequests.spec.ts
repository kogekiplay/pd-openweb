import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

function load(file: string, mocks: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const code = harness.transformFileSync(path.join(__dirname, file))?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', ...Object.keys(globals), code)(
    module, module.exports,
    (name: string) => name in mocks ? mocks[name] : /^(?:src\/|worksheet\/|mobile\/|\.)/.test(name) ? {} : require(name),
    ...Object.values(globals),
  );
  return module.exports;
}

interface Row { rowid: string }
interface Group { key: string; rows: string[]; pageIndex?: number }
interface Result { data: Row[] | Group[]; count: number; resultCode?: number }
interface Action { type: string; data?: unknown; base?: object; sheetView?: object; filters?: unknown; loading?: boolean }
interface Store {
  dispatch: (action: Action | Thunk) => unknown;
  getState: () => { mobile: object };
}
type Thunk = (dispatch: Store['dispatch'], getState: Store['getState']) => unknown;

async function main() {
  const requests: { id: string; page: number; resolve: (result: Result) => void; reject: (error: Error) => void }[] = [];
  type Metadata = { worksheetId: string; views: { viewId: string; viewType: number }[]; template: { controls: [] } };
  type SavedFilter = { id: string };
  const metadataRequests: { id: string; resolve: (result: Metadata) => void }[] = [];
  const filterRequests: { id: string; resolve: (result: SavedFilter[]) => void }[] = [];
  const actions = load('redux/actions.ts', {
    'src/api/worksheet': {
      getFilterRows: ({ viewId, pageIndex }: { viewId: string; pageIndex: number }) =>
        new Promise<Result>((resolve, reject) => requests.push({ id: viewId, page: pageIndex, resolve, reject })),
      getWorksheetInfo: ({ worksheetId }: { worksheetId: string }) =>
        new Promise<Metadata>(resolve => metadataRequests.push({ id: worksheetId, resolve })),
      getWorksheetFilters: ({ worksheetId }: { worksheetId: string }) =>
        new Promise<SavedFilter[]>(resolve => filterRequests.push({ id: worksheetId, resolve })),
    },
    'src/utils/common': { getRequest: () => ({}), getFilledRequestParams: (params: object) => params },
    'src/utils/worksheet': {
      getGroupControlId: () => '', getSheetOperatesButtons: () => [],
      filterButtonBySheetSwitchPermit: () => [], getSheetOperateButtonIds: () => [],
    },
    'src/utils/filter': { formatQuickFilter: () => [], needHideViewFilters: () => true },
    'src/utils/project': { compatibleMDJS: () => {}, addBehaviorLog: () => {} },
    'src/utils/app': { getTranslateInfo: () => ({}) },
    'src/utils/translate': { replaceControlsTranslateInfo: () => [], replaceAdvancedSettingTranslateInfo: () => ({}) },
    'src/pages/worksheet/common/WorkSheetFilter/model': { formatForSave: () => [] },
    'src/pages/worksheet/common/WorkSheetFilter/util': { formatOriginFilterGroupValue: (filter: SavedFilter) => filter },
  }, {
    window: { shareState: {} }, safeParse: JSON.parse,
    localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null, removeItem: () => {} },
    md: { global: { Account: {} } },
  }) as {
    fetchSheetRows: (params?: object) => Thunk;
    updateBase: (base: object) => Thunk;
    loadGroupMore: (key: string) => Thunk;
    loadWorksheet: (noNeedApp: boolean) => Thunk;
    loadSavedFilters: (worksheetId: string) => Thunk;
    changePageIndex: () => Thunk;
  };
  function store(worksheetId: string) {
    const mobile = {
      base: { worksheetId, viewId: 'A', type: 'single' },
      filters: {},
      appDetail: {},
      savedFilters: [] as SavedFilter[],
      worksheetLoading: false,
      sheetView: { pageIndex: 1, isMore: true },
      worksheetInfo: {
        worksheetId,
        views: ['A', 'B'].map(viewId => ({ viewId, controls: [], viewType: 0 })),
        template: { controls: [] },
      },
      sheetRowLoading: false,
      currentSheetRows: [] as Row[],
      groupDataInfo: {
        groupData: [{ key: 'group', rows: ['{"rowid":"original"}'], pageIndex: 1 }] as Group[],
        isGroupLoading: false,
        currentKeyPageIndex: 2,
      },
    };
    const getState = () => ({ mobile, sheet: { filters: {} } });
    const dispatch: Store['dispatch'] = action => {
      if (typeof action === 'function') return action(dispatch, getState);
      switch (action.type) {
        case 'MOBILE_UPDATE_BASE': mobile.base = { ...mobile.base, ...action.base }; break;
        case 'MOBILE_WORK_SHEET_INFO': mobile.worksheetInfo = action.data as typeof mobile.worksheetInfo; break;
        case 'MOBILE_WORK_SHEET_UPDATE_LOADING': mobile.worksheetLoading = !!action.loading; break;
        case 'UPDATE_SAVED_FILTERS': mobile.savedFilters = action.filters as SavedFilter[]; break;
        case 'MOBILE_UPDATE_SHEET_VIEW': Object.assign(mobile.sheetView, action.sheetView); break;
        case 'MOBILE_CHANGE_SHEET_ROWS': mobile.currentSheetRows = action.data as Row[]; break;
        case 'MOBILE_FETCH_SHEETROW_START': mobile.sheetRowLoading = true; break;
        case 'MOBILE_FETCH_SHEETROW_SUCCESS': mobile.sheetRowLoading = false; break;
        case 'UPDATE_GROUP_DATA_INFO': mobile.groupDataInfo = { ...mobile.groupDataInfo, ...action.data as object }; break;
      }
    };
    return { mobile, dispatch };
  }
  const result = (rowid: string) => ({ count: 1, data: [{ rowid }] });
  const first = store('worksheet');
  const second = store('another-worksheet');
  const a = first.dispatch(actions.fetchSheetRows());
  const independent = second.dispatch(actions.fetchSheetRows());
  first.dispatch(actions.updateBase({ viewId: 'B' }));
  const b = first.dispatch(actions.fetchSheetRows());
  assert.deepEqual(requests.map(request => request.id), ['A', 'A', 'B']);
  requests[2]!.resolve(result('current-B'));
  await b;
  requests[0]!.resolve(result('stale-A'));
  requests[1]!.resolve(result('independent-A'));
  await Promise.all([a, independent]);
  assert.deepEqual(first.mobile.currentSheetRows.map(row => row.rowid), ['current-B']);
  assert.deepEqual(second.mobile.currentSheetRows.map(row => row.rowid), ['independent-A']);
  assert.equal(first.mobile.sheetRowLoading, false);

  const failure = first.dispatch(actions.loadGroupMore('group'));
  assert.equal(first.mobile.groupDataInfo.isGroupLoading, true);
  requests.at(-1)!.reject(new Error('group failed'));
  await failure;
  assert.equal(first.mobile.groupDataInfo.isGroupLoading, false);
  assert.equal(first.mobile.groupDataInfo.groupData[0]?.pageIndex, 1);
  const retry = first.dispatch(actions.loadGroupMore('group'));
  requests.at(-1)!.resolve({ count: 2, data: [{ key: 'group', rows: ['{"rowid":"new"}'] }] });
  await retry;
  assert.deepEqual(first.mobile.groupDataInfo.groupData[0]?.rows, ['{"rowid":"original"}', '{"rowid":"new"}']);

  const obsolete = first.dispatch(actions.loadGroupMore('group'));
  first.dispatch(actions.updateBase({ viewId: 'A' }));
  const next = first.dispatch(actions.fetchSheetRows());
  requests.at(-2)!.resolve({ count: 1, data: [{ key: 'group', rows: ['{"rowid":"obsolete"}'] }] });
  await obsolete;
  assert.equal(first.mobile.sheetRowLoading, true);
  requests.at(-1)!.reject(new Error('row load failed'));
  await next;
  assert.equal(first.mobile.sheetRowLoading, false);
  assert.equal(first.mobile.groupDataInfo.isGroupLoading, false);

  const scrolled = store('pagination');
  scrolled.mobile.currentSheetRows = [{ rowid: 'page-one' }];
  const failedPage = scrolled.dispatch(actions.changePageIndex());
  const failedRequest = requests.at(-1)!;
  failedRequest.reject(new Error('page two failed'));
  await failedPage;
  assert.equal(scrolled.mobile.sheetView.pageIndex, 1);
  const retriedPage = scrolled.dispatch(actions.changePageIndex());
  const retriedRequest = requests.at(-1)!;
  assert.deepEqual([failedRequest.page, retriedRequest.page], [2, 2]);
  retriedRequest.resolve({ count: 3, data: [{ rowid: 'page-two' }] });
  await retriedPage;
  assert.equal(scrolled.mobile.sheetView.pageIndex, 2);
  assert.deepEqual(scrolled.mobile.currentSheetRows.map(row => row.rowid), ['page-one', 'page-two']);

  const worksheetInfo = (worksheetId: string, viewId: string): Metadata => ({
    worksheetId, views: [{ viewId, viewType: 0 }], template: { controls: [] },
  });
  const table = store('table-A');
  const anotherTable = store('table-A');
  const tableA = table.dispatch(actions.loadWorksheet(true));
  const savedA = table.dispatch(actions.loadSavedFilters('table-A'));
  const separate = anotherTable.dispatch(actions.loadWorksheet(true));
  table.dispatch(actions.updateBase({ worksheetId: 'table-B', viewId: 'B' }));
  const tableB = table.dispatch(actions.loadWorksheet(true));
  assert.deepEqual(metadataRequests.map(request => request.id), ['table-A', 'table-A', 'table-B']);
  metadataRequests[2]!.resolve(worksheetInfo('table-B', 'B'));
  await tableB;
  filterRequests[1]!.resolve([{ id: 'saved-B' }]);
  metadataRequests[0]!.resolve(worksheetInfo('table-A', 'A'));
  filterRequests[0]!.resolve([{ id: 'stale-saved-A' }]);
  metadataRequests[1]!.resolve(worksheetInfo('table-A', 'A'));
  await Promise.all([tableA, savedA, separate]);
  filterRequests[2]!.resolve([{ id: 'separate-saved-A' }]);
  await Promise.resolve();
  assert.equal(table.mobile.worksheetInfo.worksheetId, 'table-B');
  assert.equal(table.mobile.base.worksheetId, 'table-B');
  assert.equal(table.mobile.worksheetLoading, false);
  assert.deepEqual(table.mobile.savedFilters, [{ id: 'saved-B' }]);
  assert.deepEqual(anotherTable.mobile.savedFilters, [{ id: 'separate-saved-A' }]);
  const oldViewLoad = table.dispatch(actions.loadWorksheet(true));
  const oldViewRequest = metadataRequests.at(-1)!;
  table.dispatch(actions.updateBase({ viewId: 'other-B' }));
  assert.notEqual(metadataRequests.at(-1), oldViewRequest);
  metadataRequests.at(-1)!.resolve(worksheetInfo('table-B', 'other-B'));
  oldViewRequest.resolve(worksheetInfo('table-B', 'B'));
  await oldViewLoad;
  assert.equal(table.mobile.base.viewId, 'other-B');
  assert.equal(table.mobile.worksheetInfo.views[0]?.viewId, 'other-B');

  const modal = () => null;
  const passthrough = () => null;
  const { default: SheetRows } = load('SheetRows/index.tsx', {
    'react-redux': { connect: () => (component: unknown) => component },
    'antd-mobile': {},
    'ming-ui': { ScrollView: passthrough, PullToRefreshWrapper: passthrough },
    'mobile/Record': { RecordInfoModal: modal },
  }, { safeParse: JSON.parse }) as {
    default: new (props: object) => {
      state: { currentGroupKey: string };
      render: () => { props: { children: { type: unknown; props: { currentSheetRows: Row[] } }[] } };
    };
  };
  const rows = new SheetRows({
    previewRecordId: 'current-B', base: { viewId: 'B' }, groupDataInfo: { groupData: [], unfoldedKeys: [] },
    sheetView: {}, view: { advancedSetting: { groupsetting: 'group' } }, currentSheetRows: first.mobile.currentSheetRows,
  });
  rows.state = { ...rows.state, currentGroupKey: 'removed-group' };
  const preview = rows.render().props.children[1];
  assert.equal(preview?.type, modal);
  assert.equal(preview?.props.currentSheetRows, first.mobile.currentSheetRows);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
