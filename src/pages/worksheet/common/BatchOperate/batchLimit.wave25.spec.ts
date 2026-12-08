import type { ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
type Instance = React.Component<Props, Props> & { cell: { current: unknown } };

const worksheet = path.resolve(__dirname, '../..');
const Stub = () => null;
const PassThrough = ({ children }: { children?: ReactNode }) => children;
const tick = () => new Promise(resolve => setImmediate(resolve));

function call(target: Props, key: string, ...args: unknown[]): unknown {
  const callback = target[key];
  assert.equal(typeof callback, 'function', `Missing ${key} callback`);
  return Reflect.apply(callback as (...params: unknown[]) => unknown, target, args);
}

function findProps(node: ReactNode, matches: (props: Props) => boolean): Props | undefined {
  if (!React.isValidElement<Props>(node)) return undefined;
  if (matches(node.props)) return node.props;
  for (const child of React.Children.toArray(node.props['children'] as ReactNode)) {
    const match = findProps(child, matches);
    if (match) return match;
  }
  return findProps(node.props['popup'] as ReactNode, matches);
}

function instanceOf(klass: unknown, props: Props): Instance {
  assert.equal(typeof klass, 'function');
  const instance = Reflect.construct(klass as React.ComponentClass<Props>, [props]) as Instance;
  instance.setState = (changes: unknown) => Object.assign(instance.state, changes);
  return instance;
}

function load(file: string, stubs: Props = {}): Props {
  const code = harness.transformFileSync(path.join(worksheet, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const module = { exports: {} as Props };
  new Function('module', 'exports', 'require', code)(module, module.exports, (request: string) => {
    if (Object.hasOwn(stubs, request)) return stubs[request];
    if (request === 'src/utils/common') {
      return { emitter: { emit() {} }, getFilledRequestParams: (args: Props) => args };
    }
    if (request === 'src/utils/worksheet') return { getGroupControlId: () => undefined };
    if (/^(?:src\/|worksheet\/|ming-ui\/|\.)/.test(request)) return Stub;
    return require(request);
  });
  return module.exports;
}

const rows = Array.from({ length: 2000 }, (_, i) => ({
  rowid: `row-${i}`,
  allowEdit: i !== 0,
  allowDelete: i !== 0,
  sys_lock: i === 1,
}));
const editableIds = rows.slice(2, 1002).map(row => row.rowid);

function toolbarFixture() {
  const confirms: Props[] = [];
  const edits: Props[] = [];
  const requests: Props[] = [];
  const hidden: unknown[] = [];
  let reloads = 0;
  let successCount = 1000;
  const saveRequest = async (args: Props) => {
    requests.push(args);
    return { isSuccess: true, successCount };
  };
  const batch = load('common/BatchOperate/BatchOperate.tsx', {
    'ming-ui': { Icon: Stub, Dialog: { confirm: (config: Props) => confirms.push(config) } },
    'ming-ui/antd-components': { Tooltip: Stub },
    'src/api/worksheet': { deleteWorksheetRows: saveRequest, updateWorksheetRows: saveRequest },
    'src/pages/FormSet/config.js': { permitList: { batchEdit: 'edit', delete: 'delete' } },
    'src/pages/FormSet/util.js': { isOpenPermit: (permit: string) => ['edit', 'delete'].includes(permit) },
    'src/utils/retryableComponent': () => Stub,
    'worksheet/common/BatchEditRecord': { batchEditRecord: (props: Props) => edits.push(props) },
    'worksheet/components/Animations/DropMotion': Stub,
    'worksheet/components/IconText': Stub,
    'worksheet/redux/actions/util': { canEditApp: () => true, canEditData: () => false, isHaveCharge: () => true },
    './PrintList': Stub,
    './SubButton': Stub,
  })['default'];
  const props = {
    worksheetId: 'sheet',
    viewId: 'view',
    view: { name: 'view' },
    filters: {},
    worksheetInfo: { roleType: 2, entityName: '记录' },
    rows,
    pageSize: rows.length,
    selectedRows: rows,
    selectedLength: rows.length,
    permission: { canEdit: true, canRemove: true },
    reload: () => reloads++,
    hideRows: (ids: unknown) => hidden.push(ids),
    clearSelect() {},
    getWorksheetSheetViewSummary() {},
  };
  const open = (instance: Instance, event: string) => {
    const item = findProps(instance.render(), node => node['dataEvent'] === event);
    assert.ok(item);
    call(item, 'onClick');
    const dialog = confirms.pop();
    assert.ok(dialog, `Expected ${event} confirmation`);
    return dialog;
  };
  return {
    batch, props, open, confirms, edits, requests, hidden,
    reloads: () => reloads,
    setSuccessCount: (count: number) => { successCount = count; },
  };
}

async function testToolbar(alerts: unknown[]) {
  const fixture = toolbarFixture();
  const { batch, props, open, edits, requests, hidden, confirms, reloads, setSuccessCount } = fixture;
  const toolbar = instanceOf(batch, props);
  call(open(toolbar, 'delete'), 'onOk');
  await tick();
  assert.deepEqual(requests.at(-1)?.['rowIds'], editableIds, 'Delete filters permissions and locks before capping');
  assert.deepEqual(hidden, [editableIds], 'Only submitted IDs are hidden after complete success');

  setSuccessCount(700);
  call(open(toolbar, 'delete'), 'onOk');
  await tick();
  assert.equal(reloads(), 1);
  assert.equal(hidden.length, 1, 'Partial delete must not hide any speculative IDs');
  assert.equal(alerts.at(-1), '已删除 700 条记录');

  const boundary = instanceOf(batch, { ...props, selectedLength: 1000, selectedRows: rows.slice(0, 1000) });
  assert.equal(open(boundary, 'delete')['onCancel'], undefined, 'Exactly 1000 uses ordinary delete');
  assert.equal(typeof open(toolbar, 'delete')['onCancel'], 'function');

  const menu = findProps(toolbar.render(), node => Array.isArray(node['list']));
  assert.ok(menu);
  const list = menu['list'] as Props[];
  const lock = list.find(item => item['text'] === '锁定');
  const unlock = list.find(item => item['text'] === '解锁');
  assert.ok(lock && unlock);
  for (const action of [lock, unlock]) {
    call(action, 'onClick');
    const dialog = confirms.pop();
    assert.ok(dialog);
    call(dialog, 'onOk');
    await tick();
  }
  assert.deepEqual(requests.slice(-2).map(request => request['rowIds']), [editableIds, ['row-1']]);
  assert.equal(reloads(), 3);

  const allProps = { ...props, allWorksheetIsSelected: true };
  const allToolbar = instanceOf(batch, allProps);
  const edit = () => {
    call(open(allToolbar, 'edit'), 'onOk');
    const form = edits.pop();
    assert.ok(form);
    assert.equal(form['batchLimit'], 1000);
    assert.equal(allToolbar.state['select1000'], false, 'A pending chunk cannot leave a selection marker');
    call(form, 'onOpen');
    assert.equal(allToolbar.state['select1000'], true);
    return form;
  };
  call(edit(), 'onDismiss');
  assert.equal(allToolbar.state['select1000'], false, 'Dismissing the editor resets its marker');
  edit();
  Reflect.set(allToolbar, 'props', { ...allProps, selectedRows: rows.slice().reverse() });
  allToolbar.componentDidUpdate?.(allProps, allToolbar.state);
  assert.equal(allToolbar.state['select1000'], false, 'Selection changes reset the marker even when the count matches');
}

async function testEditor(root: import('react-dom/client').Root, alerts: unknown[]) {
  const requests: Props[] = [];
  let modal: Props = {};
  let field: Props = {};
  let finish: ((count: number) => void) | undefined;
  let fail: ((error: Error) => void) | undefined;
  let reloads = 0;
  let closed = 0;
  const updated: unknown[] = [];
  const backend = {
    updateWorksheetRows: (args: Props) => {
      requests.push(args);
      return new Promise((resolve, reject) => {
        finish = count => resolve({ isSuccess: true, successCount: count });
        fail = reject;
      });
    },
  };
  const controller = load('common/BatchEditRecord/controller.ts', { 'src/api/worksheet': backend });
  const form = load('common/BatchEditRecord/BatchEditRecord.tsx', {
    './controller': controller,
    './EditControlItem': (props: Props) => {
      field = props;
      call(props, 'setRef', { getSubmitData: () => ({ error: false }) });
      return null;
    },
    'ming-ui': {
      Modal: (props: Props) => {
        modal = props;
        return props['children'];
      },
    },
    'src/api/worksheet': backend,
    'src/components/Form/core/utils': { formatControlToServer: (control: Props) => control },
    'src/utils/control': { controlBatchCanEdit: () => true, checkCellIsEmpty: (value: unknown) => !value },
    'src/utils/translate': { replaceControlsTranslateInfo: () => [] },
    'worksheet/hooks/useApi': () => [false, false, { entityName: '记录' }],
  })['default'] as React.ComponentType<Props>;
  const { StyleSheetManager }: typeof import('styled-components') = require('styled-components');
  await React.act(async () => root.render(React.createElement(
    StyleSheetManager,
    { shouldForwardProp: prop => prop !== 'maxHeight' },
    React.createElement(form, {
      view: {},
      selectedRows: rows,
      activeControl: { controlId: 'name', type: 2 },
      searchArgs: {},
      reloadWorksheet: () => reloads++,
      onClose: () => closed++,
      updateRows: (ids: unknown, changes: unknown) => updated.push([ids, changes]),
    }),
  )));
  await React.act(async () => { call(field, 'onChange', { value: 'keep this input' }); });
  await React.act(async () => { call(modal, 'onOk'); });
  assert.equal(modal['okDisabled'], true);
  assert.ok(fail);
  await React.act(async () => fail?.(new Error('offline')));
  assert.equal(alerts.at(-1), '修改失败');
  assert.equal(modal['okDisabled'], false, 'Rejected requests must release the submit button');
  assert.equal(closed, 0);

  for (const count of [700, 1000]) {
    await React.act(async () => { call(modal, 'onOk'); });
    assert.deepEqual(requests.at(-1)?.['rowIds'], editableIds);
    assert.equal((requests.at(-1)?.['controls'] as Props[])[0]?.['value'], 'keep this input');
    assert.ok(finish);
    await React.act(async () => finish?.(count));
    assert.equal(alerts.at(-1), `已修改 ${count} 条记录`);
    assert.equal(reloads, 1);
    assert.equal(updated.length, count === 700 ? 0 : 1);
  }
  assert.deepEqual(updated, [[editableIds, { name: 'keep this input' }]]);
}

async function testTrash(root: import('react-dom/client').Root, alerts: unknown[]) {
  let table: Props = {};
  let restore: Props = {};
  let confirmed: Props | undefined;
  let reloads = 0;
  let fetches = 0;
  let resolveFetch: ((result: { data: typeof rows; count: number }) => void) | undefined;
  const requests: Props[] = [];
  const worksheetApi = {
    getFilterRows: () => {
      fetches++;
      if (fetches === 1) return Promise.resolve({ data: rows, count: rows.length });
      return new Promise(resolve => { resolveFetch = resolve; });
    },
    restoreWorksheetRows: async (args: Props) => {
      requests.push(args);
      return { isSuccess: true, successCount: 602 };
    },
  };
  const trashBar = load('common/WorkSheetTrash/TrashBatchOperate/BatchOperate.tsx', {
    'ming-ui': { Dialog: { confirm: (props: Props) => { confirmed = props; } } },
    'worksheet/components/Animations/DropMotion': PassThrough,
    '../../../components/IconText': (props: Props) => {
      if (props['className'] === 'restore') restore = props;
      return null;
    },
  })['default'];
  const trash = load('common/WorkSheetTrash/WorkSheetTrash.tsx', {
    'ming-ui': { Modal: PassThrough },
    'src/api/worksheet': worksheetApi,
    'src/router/OptionalRouter': PassThrough,
    'worksheet/components/WorksheetTable': (props: Props) => { table = props; return null; },
    'worksheet/components/WorksheetTable/components/': { RowHead: Stub },
    './TrashBatchOperate': trashBar,
  })['default'] as React.ComponentType<Props>;
  await React.act(async () => root.render(React.createElement(trash, { reloadWorksheet: () => reloads++ })));
  const rowHeader = call(table, 'renderRowHead', { rowIndex: 0 });
  assert.ok(React.isValidElement<Props>(rowHeader));
  await React.act(async () => { call(rowHeader.props, 'onSelect', rows.map(row => row.rowid)); });
  call(restore, 'onClick');
  assert.ok(confirmed, 'The user must confirm a 2000-row trash selection');
  await React.act(async () => {
    call(confirmed as Props, 'onOk');
    await new Promise(resolve => setTimeout(resolve, 15));
  });
  assert.deepEqual(requests[0]?.['rowIds'], rows.slice(1, 1001).map(row => row.rowid));
  assert.equal(alerts.at(-1), '已恢复 602 条记录');
  assert.equal(reloads, 1);
  assert.equal(fetches, 2);
  assert.equal((table['data'] as unknown[]).length, 2000, 'Partial restore waits for refreshed data');
  assert.ok(resolveFetch);
  await React.act(async () => resolveFetch?.({ data: rows.slice(602), count: rows.length - 602 }));
  assert.equal((table['data'] as unknown[]).length, 1398);
}

function testColdPickers() {
  const picked: unknown[] = [];
  for (const name of ['Department', 'User', 'OrgRole']) {
    const picker = (target: unknown) => picked.push([name, target]);
    const Cell = load(`components/CellControls/${name}.tsx`, {
      'ming-ui': { Icon: Stub, UserHead: Stub },
      'ming-ui/functions': { quickSelectDept: picker, quickSelectUser: picker, quickSelectRole: picker },
      'src/components/Form/core/utils': { dealUserRange: () => ({}) },
      'src/pages/worksheet/common/WorkSheetFilter/util': { getTabTypeBySelectUser: () => 1 },
    })['default'];
    const props = { projectId: 'project', cell: { value: '[]', enumDefault: 0 }, isediting: true };
    const cold = instanceOf(Cell, props);
    const target = {};
    cold.cell.current = target;
    cold.componentDidMount?.();
    assert.deepEqual(picked.pop(), [name, target], `${name} must open on its first editing commit`);
    cold.componentDidUpdate?.({ ...props, isediting: false }, cold.state);
    assert.deepEqual(picked, [], `${name} must not open a duplicate picker`);
    const warm = instanceOf(Cell, props);
    warm.cell.current = target;
    warm.componentDidUpdate?.({ ...props, isediting: false }, warm.state);
    assert.deepEqual(picked.pop(), [name, target], `${name} still opens on a regular edit transition`);
  }
}

function testPhoneAndOtherOption(browser: import('happy-dom').Window) {
  const Phone = load('components/CellControls/MobilePhone.tsx', {
    'src/utils/retryableComponent': () => Stub,
  })['default'];
  const phone = instanceOf(Phone, { cell: { value: '' }, isediting: true });
  phone.componentDidMount?.();
  assert.equal(Reflect.get(browser, 'cellTextIsBlurring'), true);
  phone.componentWillUnmount?.();
  assert.equal(Reflect.get(browser, 'cellTextIsBlurring'), false);

  const Options = load('components/CellControls/Options.tsx', {
    'ming-ui': { Textarea: Stub },
    'worksheet/constants/enum': { WORKSHEETTABLE_FROM_MODULE: { SUBLIST: 3, RELATE_RECORD: 4 } },
    'src/utils/control': { getSelectedOptions: () => [{ key: 'other', value: '其他' }] },
    'src/utils/retryableComponent': () => Stub,
    './enum': { FROM: { CARD: 4 } },
  })['default'];
  const frozen = browser.document.createElement('div');
  frozen.className = 'main-left';
  frozen.style.overflow = 'hidden';
  const options = instanceOf(Options, {
    cell: { type: 11, value: '["other"]' },
    popupContainer: () => frozen,
    isediting: true,
  });
  const other = findProps(options.render(), props => Object.hasOwn(props, 'otherValue'));
  assert.ok(other);
  assert.equal(call(other, 'getPopupContainer'), browser.document.body);
}

async function testMenu(root: import('react-dom/client').Root) {
  let trigger: Props = {};
  const menu = load('common/BatchOperate/SubButton.tsx', {
    '@rc-component/trigger': (props: Props) => { trigger = props; return null; },
    'ming-ui': { Icon: Stub, Menu: Stub, MenuItem: Stub, VCenterIconText: Stub },
  })['default'] as React.ComponentType<Props>;
  await React.act(async () => root.render(React.createElement(menu, {
    list: [{ icon: 'lock', text: '锁定', onClick() {} }],
  })));
  const icon = findProps(trigger['popup'] as ReactNode, props => props['icon'] === 'lock');
  assert.deepEqual(icon?.['iconStyle'], { position: 'static', height: '1em' });
}

async function testFitColumns(alerts: unknown[]) {
  const imports: string[] = [];
  const moduleFor = (name: string) => {
    imports.push(name);
    return () => React.createElement('span', null, name);
  };
  let locationAvailable = false;
  const cells = load('components/CellControls/index.tsx', {
    '../../common/Sheet/SheetContext': React.createContext({}),
    'worksheet/constants/enum': { ROW_HEIGHT: [34], WORKSHEETTABLE_FROM_MODULE: {} },
    'src/utils/control': {
      checkIsTextControl: () => false,
      getControlStateAndCheckSectionControl: () => ({ visible: true }),
    },
    'src/utils/retryableComponent': () => () => React.createElement('span', null, 'placeholder'),
    get './Department'() { return moduleFor('department'); },
    get './Area'() { return moduleFor('area'); },
    get './Location'() {
      if (!locationAvailable) throw new Error('chunk offline');
      return moduleFor('location');
    },
  });
  const columns = [
    { controlId: 'department', type: 27 },
    { controlId: 'areaLookup', type: 30, sourceControlType: 19 },
    { controlId: 'areaSubtotal', type: 37, enumDefault2: 24 },
    { controlId: 'location', type: 40 },
    { controlId: 'name', type: 2 },
  ];
  const measured: unknown[] = [];
  const saved: unknown[] = [];
  let closed = 0;
  const header = load('components/WorksheetTable/components/ColumnHead/ColumnHead.tsx', {
    'ming-ui': { Icon: Stub, Input: Stub, Menu: Stub, MenuItem: Stub },
    'worksheet/common/Sheet/SheetContext': React.createContext({}),
    'worksheet/common/WorkSheetFilter/enum': { CONTROL_FILTER_WHITELIST: {} },
    'worksheet/common/WorkSheetFilter/util': { redefineComplexControl: (control: Props) => control },
    'worksheet/components/BaseColumnHead/getTableColumnWidth': {
      __esModule: true,
      preloadCellControls: cells['preloadCellControls'],
      default: (_table: unknown, _rows: unknown, control: unknown, style: unknown) => {
        measured.push([control, style]);
        return 150;
      },
    },
    'worksheet/constants/enum': { CONTROL_EDITABLE_WHITELIST: [], WORKSHEET_ALLOW_SET_ALIGN_CONTROLS: [] },
    'src/pages/widgetConfig/util': { isOtherShowFeild: () => false },
    'src/utils/control': { checkIsTextControl: () => false, controlIsNumber: () => false, fieldCanSort: () => false },
    '../../../../../widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: {} },
    '../../../../common/WorkSheetFilter/filterPanelBoundary': { headerContext: () => ({}) },
    'react-redux': { connect: () => (component: unknown) => component },
  })['ColumnHead'];
  const departmentStyle = { width: 75 };
  const instance = instanceOf(header, {
    worksheetId: 'sheet',
    viewId: 'view',
    control: columns[0],
    rows,
    columns,
    columnStyles: { department: departmentStyle },
    style: { width: 75 },
    saveColumnStylesToLocal() {},
    updateColumnStyles() {},
    updateSheetColumnWidths: (changes: unknown) => saved.push(changes),
  });
  const base = instance.render();
  assert.ok(React.isValidElement<Props>(base));
  const popup = call(base.props, 'renderPopup', { closeMenu: () => closed++ });
  assert.ok(React.isValidElement<Props>(popup));
  const fit = findProps(popup, props => props['children'] === '适合内容（所有列）');
  assert.ok(fit);
  const firstAttempt = call(fit, 'onClick');
  assert.deepEqual(measured, []);
  await firstAttempt;
  assert.equal(alerts.at(-1), '加载失败，请重试');
  assert.deepEqual(saved, [], 'Chunk errors must not persist measurements from placeholders');

  locationAvailable = true;
  const retry = call(fit, 'onClick');
  assert.deepEqual(measured, []);
  await retry;
  assert.deepEqual(imports.sort(), ['area', 'department', 'location'], 'Load each relevant chunk once, including lookups');
  assert.deepEqual(measured, columns.map((column, i) => [column, i === 0 ? departmentStyle : {}]));
  assert.deepEqual(saved, [{ changes: Object.fromEntries(columns.map(column => [column.controlId, 150])) }]);
  assert.equal(closed, 2);

  const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
  const warmed = React.createElement(cells['default'] as React.ComponentClass<Props>, {
    cell: columns[0],
    row: rows[0],
  });
  assert.equal(renderToStaticMarkup(warmed), '<span>department</span>', 'Preloaded controls render on the first pass');
}

async function main() {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  const alerts: unknown[] = [];
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    md: { global: { SysSettings: { worktableBatchOperateDataLimitCount: 1000 }, Account: { projects: [{ projectId: 'project' }] } } },
    _l: (text: string, ...values: unknown[]) => text.replace(/%(\d+)/g, (_, index) => String(values[Number(index)])),
    alert: (text: unknown) => alerts.push(text),
    safeParse: JSON.parse,
  });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const root = createRoot(browser.document.createElement('div') as unknown as Parameters<typeof createRoot>[0]);
  try {
    await testToolbar(alerts);
    await testEditor(root, alerts);
    await testTrash(root, alerts);
    testColdPickers();
    testPhoneAndOtherOption(browser);
    await testMenu(root);
    await testFitColumns(alerts);
  } finally {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  }
}

void main();
