import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: SpecHarness = require('../scripts/spec-harness.ts');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'production';
const makeConfig: (kind: string) => import('webpack').Configuration = require('./webpack.config.ts');
process.env['NODE_ENV'] = 'development';

const h = React.createElement;
const noop = () => {};
const pass = ({ children }: { children?: ReactNode }) => children;
const styled = new Proxy(() => () => pass, { get: () => () => pass });
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

function load<T>(file: string, mocks: Record<string, unknown> = {}, globals: Record<string, unknown> = {}): T {
  const code = transformFileSync(file, {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const exports = {};
  const scope = { _l: (text: string) => text, ...globals };
  new Function('exports', 'require', ...Object.keys(scope), code)(exports, (id: string) => {
    if (Object.hasOwn(mocks, id)) return Reflect.get(mocks, id);
    if (id === 'styled-components') return { __esModule: true, default: styled };
    if (/^(?:\.|src\/|worksheet\/|ming-ui|api\/)/.test(id)) return {};
    return require(id);
  }, ...Object.values(scope));
  return exports as T;
}

const { default: retryable } = load<{ default: unknown }>('src/utils/retryableComponent.tsx');
const lazyMocks = { 'src/utils/retryableComponent': retryable };

function createDeferred<T>() {
  let resolve: (value: T) => void = noop;
  let reject: (reason: unknown) => void = noop;
  const pending = Object.assign(new Promise<T>((ok, fail) => { resolve = ok; reject = fail; }), { __esModule: true });
  return { pending, resolve, reject };
}

test('bulk controls request first-selection permissions and load buttons for the selected scope', async () => {
  const requests: unknown[] = [];
  const buttons: Array<ReturnType<typeof createDeferred<object[]>>> = [];
  type BulkProps = {
    worksheetId: string;
    viewId: string;
    selectedRows: { rowid: string }[];
    selectedLength: number;
    updateViewPermission: (args: object) => void;
  };
  const { default: Batch } = load<{
    default: new (props: BulkProps) => {
      componentDidMount(): void;
      componentWillUnmount(): void;
      setState: (value: object) => void;
    };
  }>('src/pages/worksheet/common/BatchOperate/BatchOperate.tsx', {
    ...lazyMocks,
    'src/api/worksheet': { getWorksheetBtns(args: object) {
      requests.push(args);
      const next = createDeferred<object[]>();
      buttons.push(next);
      return next.pending;
    } },
    'worksheet/constants/enum': { CUSTOM_BUTTOM_CLICK_TYPE: { IMMEDIATELY: 1, CONFIRM: 2 } },
    'src/utils/translate': { replaceBtnsTranslateInfo: (_app: unknown, items: object[]) => items },
  });
  const shared = { worksheetId: 'sheet', selectedLength: 1, updateViewPermission: (args: object) => requests.push(args) };
  const first = new Batch({ ...shared, viewId: 'first', selectedRows: [{ rowid: 'row' }] });
  const latest = new Batch({ ...shared, viewId: 'second', selectedLength: -1, selectedRows: [] });
  const updates: object[] = [];
  first.setState = latest.setState = update => updates.push(update);
  first.componentDidMount();
  first.componentWillUnmount();
  latest.componentDidMount();
  assert.deepEqual(requests, [
    { appId: undefined, worksheetId: 'sheet', viewId: 'first' },
    { appId: undefined, worksheetId: 'sheet', viewId: 'first', rowId: 'row' },
    { appId: undefined, worksheetId: 'sheet', viewId: 'second' },
    { appId: undefined, worksheetId: 'sheet', viewId: 'second', rowId: undefined },
  ]);
  assert.equal(updates.length, 2);
  buttons[0]?.resolve([{ clickType: 1 }]);
  buttons[1]?.reject(new Error('button query unavailable'));
  await flush();
  assert.deepEqual(updates.slice(2), [{ customButtonLoading: false }]);
});

test('H5 quick search stays visible before the filter chunk and retries after switching views', async () => {
  const browser = new Window();
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const target = browser.document.createElement('div');
  const root = createRoot(target as unknown as HTMLElement);
  let calls = 0;
  const mocks = {
    ...lazyMocks,
    'antd-mobile': { Popup: ({ visible, children }: { visible: boolean; children?: ReactNode }) => (visible ? children : null) },
    'ming-ui': { Icon: () => null },
    'src/utils/worksheet': { getGroupControlId: () => '' },
    './Search': () => h('input', { 'aria-label': 'Search' }),
    get './index'() {
      if (++calls === 1) throw new Error('filter chunk unavailable');
      return ({ view }: { view: { viewId: string } }) => h('output', null, view.viewId);
    },
  };
  const { default: Filter } = load<{ default: ComponentType<Record<string, unknown>> }>(
    'src/pages/Mobile/RecordList/QuickFilter/QuickFilterSearch.tsx', mocks,
  );
  const render = (visible: boolean, viewId: string) => React.act(async () => root.render(h(Filter, {
    filters: { visible }, view: { viewId }, worksheetInfo: {}, sheetControls: [],
  })));
  try {
    await render(false, 'first');
    assert.ok(target.querySelector('input'));
    assert.equal(calls, 0);
    await render(true, 'first');
    assert.equal(calls, 1);
    await render(false, 'second');
    await render(true, 'second');
    assert.equal(calls, 2);
    assert.equal(target.querySelector('output')?.textContent, 'second');
  } finally {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  }
});

test('H5 scanner loads on the gesture, retries a failed chunk, and ignores late results', async () => {
  let imports = 0;
  let cameraStarts = 0;
  const alerts: unknown[] = [];
  const pending = createDeferred<{ default: () => void }>();
  const { default: Scan } = load<{
    default: new (props: object) => {
      handleScanCode(): void;
      componentWillUnmount(): void;
      startJsQRCamera(): void;
    };
  }>('src/components/Form/MobileForm/components/ScanQRCode.tsx', {
    'antd-mobile': {},
    'src/utils/common': { browserIsMobile: () => true },
    'src/utils/project': { compatibleMDJS: (_method: string, _options: object, fallback: () => void) => fallback() },
    get jsqr() {
      if (++imports === 1) throw new Error('scanner unavailable');
      if (imports === 2) return { __esModule: true, default: noop };
      return pending.pending;
    },
  }, { window: {}, alert: (message: unknown) => alerts.push(message) });
  const scan = new Scan({ scantype: '2' });
  scan.startJsQRCamera = () => { cameraStarts++; };
  assert.equal(imports, 0);
  scan.handleScanCode();
  await flush();
  assert.equal(alerts.length, 1);
  assert.equal(cameraStarts, 0);
  scan.handleScanCode();
  await flush();
  assert.equal(cameraStarts, 1);
  const leaving = new Scan({ scantype: '2' });
  leaving.startJsQRCamera = scan.startJsQRCamera;
  leaving.handleScanCode();
  await flush();
  leaving.componentWillUnmount();
  pending.resolve({ default: noop });
  await flush();
  assert.equal(imports, 3);
  assert.equal(cameraStarts, 1);
});

test('H5 scanner uses WeChat, WeCom, and Feishu authentication before falling back to the camera', async () => {
  for (const [flag, bind, bridge] of [
    ['isWeiXin', 'bindWeiXin', 'wx'],
    ['isWxWork', 'bindWxWork', 'wx'],
    ['isFeiShu', 'bindFeishu', 'tt'],
  ] as const) {
    const calls: string[] = [];
    let rejected = false;
    const bindProject = (project: string) => calls.push(`${bind}:${project}`);
    const scanCode = ({ success }: { success: (value: object) => void }) => {
      calls.push(bridge);
      success({ resultStr: 'CODE_39,value', result: 'value' });
    };
    const { default: Scan } = load<{
      default: new (props: object) => { handleScanCode(): void; startJsQRCamera(): void };
    }>('src/components/Form/MobileForm/components/ScanQRCode.tsx', {
      'antd-mobile': {},
      'src/utils/common': { browserIsMobile: () => true },
      'src/utils/project': { compatibleMDJS: (_method: string, _options: object, fallback: () => void) => fallback() },
      get '../../core/authentication'() {
        calls.push('auth');
        return {
          [bind]: bindProject,
          handleTriggerEvent: (open: () => void, _binding: unknown, fallback: (failed: boolean) => void) => {
            if (rejected) fallback(true);
            else open();
          },
        };
      },
      get jsqr() {
        calls.push('jsqr');
        return { __esModule: true, default: noop };
      },
    }, { window: { [flag]: true, [bridge]: { scanCode, scanQRCode: scanCode } } });
    const scan = new Scan({
      scantype: '2',
      projectId: 'project',
      onScanQRCodeResult: (value: string) => calls.push(value),
    });
    scan.startJsQRCamera = () => calls.push('camera');
    assert.deepEqual(calls, []);
    scan.handleScanCode();
    await flush();
    assert.deepEqual(calls, ['auth', `${bind}:project`, bridge, 'value']);
    rejected = true;
    scan.handleScanCode();
    await flush();
    assert.deepEqual(calls.slice(4), ['auth', `${bind}:project`, 'jsqr', 'camera']);
  }
});

test('blur loading settles after a rejected engine, skipped actions, and overlapping work', async () => {
  const events = load<{
    dispatchCustomEvents(props: object, run: () => Promise<void>, owner: object): void;
  }>('src/components/Form/core/customEventTypes.ts', {
    './formUtils/valueBoundary': { valueRecord: (value: unknown) => value && typeof value === 'object' && value },
  }, { window: { shareState: {} }, safeParse: JSON.parse, console: { log: noop } });
  const loading: object[] = [];
  const pending = createDeferred<void>();
  const owner = {};
  const props = (withActions: boolean) => ({
    triggerType: '5',
    advancedSetting: { custom_event: JSON.stringify([{ eventType: '5', eventId: 'blur', eventActions: withActions ? [{}] : [] }]) },
    checkEventComplete: (state: object) => loading.push(state),
  });
  events.dispatchCustomEvents(props(true), () => pending.pending, owner);
  events.dispatchCustomEvents(props(true), async () => { throw new Error('engine unavailable'); }, owner);
  events.dispatchCustomEvents(props(false), async () => assert.fail('skipped events do not load the engine'), owner);
  assert.deepEqual(loading, [{ blur: true }]);
  await flush();
  assert.deepEqual(loading, [{ blur: true }]);
  pending.resolve();
  await flush();
  assert.deepEqual(loading, [{ blur: true }, { blur: false }]);
});

test('initial worksheet and record imports preserve editor and public-share boundaries', () => {
  const read = (name: string) => fs.readFileSync(name, 'utf8');
  const worksheet = 'src/pages/worksheet';
  const header = read(`${worksheet}/common/Sheet/SheetHeader.tsx`);
  assert.match(header, /!!selectedLength && \([\s\S]*?<BatchOperate/);
  assert.match(header, /key=\{`\$\{worksheetId\}:\$\{viewId\}`\}/);
  assert.doesNotMatch(header, /from ['"][^'"]+LeftAppGroup/);
  const cells = `${worksheet}/components/CellControls`;
  assert.match(read(`${cells}/index.tsx`), /case 'Enter':[\s\S]*?this\.handleUpdateEditing\(true\)/);
  for (const editor of ['Date', 'Time', 'Options']) {
    const source = read(`${cells}/${editor}.tsx`);
    assert.match(source, /retryableComponent\(\(\) => import\('src\/components\/Form\/DesktopForm\/widgets\//);
    assert.match(source, /isediting &&/);
  }
  const record = `${worksheet}/common/recordInfo`;
  const recordInfo = read(`${record}/RecordInfo.tsx`);
  assert.match(recordInfo, /const RecordInfoRight = retryableComponent\(\(\) => import\('\.\/RecordInfoRight'\)\)/);
  assert.match(recordInfo, /sideVisible \|\| typeof hideRight !== 'undefined'\) && \(\s*<RecordInfoRight/);
  assert.match(recordInfo, /const SheetWorkflow = retryableComponent\(\(\) => import\(/);
  const recordHeader = read(`${record}/RecordForm/Header.tsx`);
  assert.match(recordHeader, /import PublicAppLangDropdown from 'src\/components\/PublicAppLangDropdown'/);
  assert.match(recordHeader, /import\('\.\/PrintList'\)/);
  assert.match(recordHeader, /!isPublicShare && \(\s*<PrintList/);
  const recordForm = read(`${record}/RecordForm/index.tsx`);
  assert.match(recordForm, /payConfig\?\.isShowPay && \(\s*<RecordPay/);
  const discussion = read(`${worksheet}/components/DiscussLogFile/DiscussLogFile.tsx`);
  assert.match(discussion, /status === -1 && approval/);
  assert.match(discussion, /status === 5 && !configLoading && <PayLog/);
  assert.match(discussion, /status === 1 && !configLoading && \(\s*<div className="talkBox">\s*<WorkSheetComment/);
});

test('keyboard editing waits for nested capabilities and retries without entering a stale row', async () => {
  const capabilities: Array<ReturnType<typeof createDeferred<void>>> = [];
  const inspected: unknown[] = [];
  const alerts: unknown[] = [];
  let prepared = false;
  const fields = [{ controlId: 'subtable', type: 34, relationControls: [{ controlId: 'phone', type: 3 }] }];
  type Props = { worksheetId: string; row: { rowid: string }; cell: { controlId: string; type: number } } & Record<string, unknown>;
  type CellInstance = {
    props: Props;
    editable: boolean;
    state: { isediting: boolean };
    setState: (state: { isediting: boolean }, callback: () => void) => void;
    checkCellFullVisible(): { fullvisible: boolean };
    handleTableKeyDown(event: object, cache: object): void;
  };
  const browser = { hasEditingCell: false };
  const { default: Cell } = load<{ default: new (props: Props) => CellInstance }>(
    'src/pages/worksheet/components/CellControls/index.tsx', {
      ...lazyMocks,
      '../../common/Sheet/SheetContext': React.createContext({}),
      'src/components/Form/core/DataFormatBase': {
        prepareDataFormat: (controls: unknown) => {
          inspected.push(controls);
          if (prepared) return undefined;
          const next = createDeferred<void>();
          capabilities.push(next);
          return next.pending;
        },
      },
      'worksheet/constants/enum': { RELATE_RECORD_SHOW_TYPE: {}, WORKSHEETTABLE_FROM_MODULE: { SUBLIST: 2 } },
    }, { window: browser, alert: (value: unknown) => alerts.push(value), setTimeout: (fn: () => void) => fn() },
  );
  const cache = { hasEditingCell: false };
  const props = {
    tableType: 'classic', cache, worksheetId: 'first', cell: { controlId: 'date', type: 15 },
    row: { rowid: 'row' }, rowFormData: () => fields, setActiveRow: noop,
  };
  const cell = new Cell(props);
  cell.editable = true;
  cell.checkCellFullVisible = () => ({ fullvisible: true });
  cell.setState = (state, callback) => { cell.state = state; callback(); };
  const enter = () => cell.handleTableKeyDown({ key: 'Enter', preventDefault: noop }, cache);
  enter();
  assert.equal(browser.hasEditingCell, false);
  assert.equal(cell.state.isediting, false);
  capabilities[0]?.reject(new Error('phone chunk unavailable'));
  await flush();
  assert.equal(alerts.length, 1);
  enter();
  cell.props = { ...props, worksheetId: 'second', cell: { controlId: 'option', type: 11 } };
  prepared = true;
  capabilities[1]?.resolve();
  await flush();
  assert.equal(cell.state.isediting, false);
  enter();
  assert.equal(cell.state.isediting, true);
  assert.equal(browser.hasEditingCell, true);
  assert.deepEqual(inspected, [fields, fields, fields]);
});

test('H5 organization picker only imports on first open and keeps the current selection', async () => {
  const browser = new Window();
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const target = browser.document.createElement('div');
  const root = createRoot(target as unknown as HTMLElement);
  const projects = [{ projectId: 'a', companyName: 'First' }, { projectId: 'b', companyName: 'Second' }];
  let loads = 0;
  const saved: string[] = [];
  const { default: SelectProject } = load<{ default: ComponentType }>('src/pages/Mobile/components/SelectProject/index.tsx', {
    ...lazyMocks,
    'ming-ui': { Icon: () => null },
    'src/utils/project': { getCurrentProject: () => projects[0] },
    get 'ming-ui/components/PopupWrapper'() {
      loads++;
      return pass;
    },
  }, {
    md: { global: { Account: { projects } } },
    localStorage: { getItem: () => 'a' },
    safeLocalStorageSetItem: (_key: string, value: string) => saved.push(value),
  });
  try {
    await React.act(async () => root.render(h(SelectProject)));
    assert.match(target.textContent, /First/);
    assert.equal(loads, 0);
    await React.act(async () => target.querySelector<import('happy-dom').HTMLElement>('.flexRow')?.click());
    assert.equal(loads, 1);
    await React.act(async () => target.querySelectorAll<import('happy-dom').HTMLElement>('.selectProjectItem')[1]?.click());
    assert.deepEqual(saved, ['b']);
    assert.equal(target.textContent, 'Second');
  } finally {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  }
});

test('workflow push handles immediate alerts and retries lazy notifications', async () => {
  const { EventEmitter }: typeof import('node:events') = require('node:events');
  const socket = new EventEmitter();
  const calls: unknown[] = [];
  let loads = 0;
  const { default: retain } = load<{ default: () => (() => void) | undefined }>(
    'src/pages/Mobile/components/socket/workflowPushSoket.ts', {
      'src/pages/workflow/socket/pushType': require('../src/pages/workflow/socket/pushType.ts'),
      'src/utils/common': { equalToLocalPushUniqueId: (id: string) => id === 'active' },
      'src/utils/project': { compatibleMDJS: (_method: string, _message: object, fallback: () => void) => fallback() },
      './retainSocketEvent': require('../src/pages/Mobile/components/socket/retainSocketEvent.ts'),
      get './modalMessage'() {
        if (++loads === 1) throw new Error('notification chunk unavailable');
        return (message: object) => calls.push(message);
      },
    }, {
      window: { IM: { socket }, isNewTab: () => false },
      md: { global: { Config: { pushUniqueId: 'active' } } },
      alert: (message: object) => calls.push(message), console: { error: noop },
    },
  );
  const release = retain();
  assert.ok(release);
  const push = (type: number, pushUniqueId = 'active') => socket.emit('workflow_push', {
    [type]: { pushUniqueId, content: 'notice', promptType: 4, duration: 1 },
  });
  push(1);
  assert.deepEqual(calls, [{ msg: 'notice', type: 4, duration: 1000, isPcAlert: true }]);
  push(7, 'different');
  await flush();
  assert.equal(loads, 0);
  push(7);
  await flush();
  assert.equal(loads, 1);
  assert.equal(calls.length, 1);
  push(7);
  await flush();
  assert.equal(loads, 2);
  assert.deepEqual(calls[1], { title: undefined, type: 'info', description: 'notice', duration: 1, btnList: [] });
  release();
  push(7);
  await flush();
  assert.equal(loads, 2);
});

test('production uses compact chunk IDs and immutable filenames for CSS', () => {
  for (const kind of ['', 'single', 'singleExtractModules']) {
    const { plugins, optimization } = makeConfig(kind);
    assert.equal(optimization?.moduleIds, 'size');
    assert.equal(optimization?.chunkIds, 'size');
    const css = plugins?.find(plugin => plugin?.constructor.name === 'MiniCssExtractPlugin');
    assert.ok(css);
    const { options } = css as unknown as { options: { filename: string; chunkFilename: string } };
    assert.equal(options.filename, '[id].[contenthash].css');
    assert.equal(options.chunkFilename, '[id].[contenthash].css');
  }
});
