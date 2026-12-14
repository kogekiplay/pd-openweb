import type { ComponentType, ReactNode } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const less: typeof import('less') = require('less');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

const formatL = (text: string, ...args: unknown[]) =>
  text.replace(/%(\d+)/g, (_, index: string) => String(args[Number(index)] ?? ''));

function loadModule<T extends Record<string, unknown>>(
  file: string,
  stubs: Record<string, unknown> = {},
  globals: Record<string, unknown> = {},
): T {
  const filename = resolve(__dirname, '../../../../../src', file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture: { exports: T } = { exports: {} as T };
  const localRequire = createRequire(filename);
  const overrides = { _l: formatL, alert: () => {}, ...globals };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (name in stubs ? stubs[name] : name.endsWith('.less') ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports;
}

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  return loadModule<{ default: unknown }>(file, stubs, globals).default;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('operation logs do not commit stale records, filters, archive, or legacy pages', async t => {
  const { browser, host, root } = mount(t);
  Object.assign(browser, { platformENV: { isLocal: true } });
  const modern: Array<
    { params: Record<string, unknown> } & ReturnType<typeof deferred<{ logs: NewEntry[]; lastMark: string }>>
  > = [];
  const legacy: Array<{ params: Record<string, unknown> } & ReturnType<typeof deferred<OldEntry[]>>> = [];
  type NewEntry = { operatContent: { uniqueId: string; logData: unknown[]; type: number; createTime: string } };
  type OldEntry = { id: string; createTime: string; accountName: string; message: string; accountId: string };
  const newEntry = (uniqueId: string) => ({ operatContent: { uniqueId, logData: [], type: 2, createTime: 'today' } });
  const oldEntry = (id: string) => ({
    id,
    createTime: 'yesterday',
    accountName: 'Old name',
    message: id,
    accountId: 'user',
  });
  type LogRef = { reload(): void; handleScroll(): void };
  const ref = React.createRef<LogRef>();
  const Log = load(relative('WorksheetRocordLog.tsx'), {
    'ming-ui': {
      Icon: ({ icon, onClick }: { icon: string; onClick?: () => void }) => h('button', { 'data-icon': icon, onClick }),
      LoadDiv: () => h('span', { 'data-loading': '' }),
      PreferenceTime: () => null,
      UserHead: () => null,
      PullToRefreshWrapper: ({ children, onRefresh }: { children: ReactNode; onRefresh(): void }) =>
        h('div', null, h('button', { id: 'refresh', onClick: onRefresh }), children),
      ScrollView: ({ children, onScrollEnd }: { children: ReactNode; onScrollEnd(): void }) =>
        h('div', null, h('button', { id: 'scroll', onClick: onScrollEnd }), children),
    },
    'ming-ui/antd-components': { Tooltip: ({ children }: { children: ReactNode }) => children },
    [source('api/worksheet')]: {
      getWorksheetOperationLogs: (params: Record<string, unknown>) => {
        const task = deferred<{ logs: NewEntry[]; lastMark: string }>();
        modern.push({ params, ...task });
        return task.promise;
      },
      getLogs: (params: Record<string, unknown>) => {
        const task = deferred<OldEntry[]>();
        legacy.push({ params, ...task });
        return task.promise;
      },
    },
    [source('components/ArchivedList')]: ({ onChange }: { onChange(item: object): void }) =>
      h('button', { id: 'archive', onClick: () => onChange({ id: 'archive-1' }) }),
    [source('pages/widgetConfig/util')]: { filterOnlyShowField: (value: unknown) => value },
    [source('utils/common')]: { browserIsMobile: () => false },
    [source('utils/copyToClipboard')]: () => {},
    [source('utils/createLinksForMessage')]: ({ message }: OldEntry) => message,
    [source('utils/enum')]: { VersionProductType: {} },
    [source('utils/project')]: { getFeatureStatus: () => false },
    '@rc-component/trigger': ({ children }: { children: ReactNode }) => children,
    '../../common/WorkSheetFilter/components/AddCondition': ({ onAdd }: { onAdd(control: object): void }) =>
      h(
        'div',
        null,
        ...['a', 'b'].map(controlId =>
          h('button', { key: controlId, id: controlId, onClick: () => onAdd({ controlId }) }),
        ),
      ),
    '../DatePickerSelect': () => null,
    './component/TriggerSelect': ({ children }: { children: ReactNode }) => children,
    './component/ExportTrigger': () => null,
    './component/OperatePicker': () => null,
    './component/UserPicker': () => null,
    './component/WorksheetRecordLogItem': ({
      childData,
      extendParam,
    }: {
      childData: NewEntry;
      extendParam: { lastMark: boolean };
    }) => h('span', { 'data-cursor': String(extendParam.lastMark) }, childData.operatContent.uniqueId),
    './enum.js': { EDIT_TYPE_TEXT: {}, GET_SYSTEM_USER: () => ({}), SUBLIST_FILE_EDIT_TYPE: [] },
    './util': {
      assembleListData: (items: OldEntry[]) => items.map(item => ({ ...item, time: item.createTime, child: [item] })),
      assembleNewLogListData: (items: NewEntry[]) =>
        items.map(item => ({ time: item.operatContent.createTime, child: [item] })),
      getExtendParams: () => undefined,
      hasHiddenControl: () => false,
      hasVisibleLogContent: () => true,
      isPublicFileDownload: () => false,
      isUser: () => false,
      renderTitleAvatar: () => null,
      renderTitleName: () => null,
      renderTitleText: () => null,
    },
  }) as ComponentType<{
    ref: typeof ref;
    rowId: string;
    worksheetId: string;
    controls: [];
    appId: string;
    allowExport: boolean;
    showOperatorFilter: boolean;
    showRequestTypeFilter: boolean;
    pageSize: number;
  }>;
  const render = (rowId: string, worksheetId = 'sheet') =>
    act(() =>
      root.render(
        h(Log, {
          ref,
          rowId,
          worksheetId,
          controls: [],
          appId: 'app',
          allowExport: false,
          showOperatorFilter: false,
          showRequestTypeFilter: false,
          pageSize: 2,
        }),
      ),
    );
  const click = (selector: string) =>
    act(() => {
      const node = host.querySelector<typeof host>(selector);
      assert.ok(node, selector);
      node.click();
    });
  const fulfill = (index: number, title: string, lastMark: string) =>
    act(() => modern[index]!.resolve({ logs: [newEntry(title)], lastMark }));
  const scroll = async () => {
    await click('#scroll');
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 520)));
  };

  await render('A');
  await render('B');
  await fulfill(1, 'Current-B', 'cursor-B');
  await fulfill(0, 'Stale-A', 'cursor-A');
  assert.match(host.textContent, /Current-B/);
  assert.doesNotMatch(host.textContent, /Stale-A/);
  await scroll();
  assert.equal(legacy[0]?.params['rowId'], 'B');

  await click('#a');
  assert.equal(host.querySelector('[data-cursor]'), null);
  await click('#b');
  await act(() => legacy[0]!.resolve([oldEntry('Stale-legacy')]));
  await act(() =>
    modern[3]!.resolve({
      logs: [newEntry('Current-filter-1'), newEntry('Current-filter-2')],
      lastMark: 'cursor-filter',
    }),
  );
  await act(() => modern[2]!.reject(new Error('Stale filter')));
  assert.deepEqual(modern[3]?.params['controlIds'], ['b']);
  assert.equal(host.querySelector('[data-loading]'), null);
  assert.doesNotMatch(host.textContent, /Stale/);
  await scroll();
  assert.equal(modern[4]?.params['lastMark'], 'cursor-filter');
  await click('#archive');
  assert.equal(modern[5]?.params['archiveId'], 'archive-1');
  assert.equal(modern[5]?.params['lastMark'], undefined);
  await fulfill(5, 'Current-archive', 'cursor-archive');
  await fulfill(4, 'Stale-filter-page', 'wrong-cursor');
  assert.match(host.textContent, /Current-archive/);
  assert.doesNotMatch(host.textContent, /Stale/);

  await render('B', 'second-sheet');
  assert.equal(modern[6]?.params['worksheetId'], 'second-sheet');
  assert.equal(modern[6]?.params['archiveId'], undefined);
  await click('#refresh');
  assert.equal(modern[7]?.params['lastMark'], undefined);
  await act(() => ref.current!.handleScroll());
  await act(() => root.render(null));
  await fulfill(7, 'AfterUnmount', 'late');
  await act(() => new Promise<void>(resolve => setTimeout(resolve, 520)));
  assert.equal(modern.length, 8);
  assert.equal(host.textContent, '');
});

type UtilExports = {
  assembleListData(data: unknown[]): unknown[];
  assembleNewLogListData(
    data: unknown[],
    controls?: Array<{ controlId: string; controlName?: string; controlPermissions?: string }>,
  ): Array<{
    time: string;
    accountId: string;
    accountName: string;
    fullname?: string;
    type: number;
    requestType?: number;
    mergedHiddenWorkflow?: boolean;
    child: Array<{
      operatContent: {
        uniqueId: string;
        createTime: string;
        type: number;
        requestType?: number;
        extendParams?: string[];
        logData: Array<{
          id: string;
          oldValue: string;
          newValue: string;
          oldText?: string;
          newText?: string;
          editType?: number;
        }>;
      };
    }>;
  }>;
  getExtendParams(extendParams: string[] | undefined, name: string): string;
  hasHiddenControl(data: unknown[], controls: unknown[]): boolean;
  hasVisibleLogContent(entry: unknown, controls?: unknown[]): boolean;
  isPublicFileDownload(item: unknown): boolean;
  isUser(item: unknown): boolean;
  isVisibleLogItem(item: unknown, control: unknown): boolean;
  renderTitleAvatar(data: unknown, isMobile: boolean): ReactNode;
  renderTitleName(data: unknown, isMobile: boolean): ReactNode;
  renderTitleText(data: unknown, extendParam: { controls: unknown[] }): ReactNode;
};

function loadRealUtil(): UtilExports {
  return loadModule<UtilExports>(relative('util.tsx'), {
    'ming-ui': {
      Icon: ({ icon, className }: { icon: string; className?: string }) =>
        h('i', { 'data-icon': icon, className }),
    },
    'ming-ui/antd-components': {
      Tooltip: ({ children, title }: { children: ReactNode; title?: string }) =>
        h('span', { 'data-tooltip': title }, children),
    },
    [source('utils/control')]: { renderText: ({ value }: { value?: string }) => value ?? '' },
    [source('utils/platform/navigation/path')]: { addSubPathOfRoute: (value: string) => value },
    './enum.js': {
      EDIT_TYPE_TEXT: { 12: '编辑了附件', 13: '下载了附件', 22: '下载了', 23: '编辑了' },
      FILTER_FIELD_BY_ATTR: {},
      RETURN_OBJECT_CONTROL_TYPE: [],
      SOURCE_INFO: { 2: '工作流' },
      SUBLIST_FILE_EDIT_TYPE: [22, 23],
      WF_STATUS: {},
      WFSTATUS_OPTIONS: [],
    },
  });
}

test('record log less removes avatar top-crop hack and compiles cleanly', async () => {
  const lessPath = relative('WorksheetRocordLog.less');
  const lessSource = readFileSync(lessPath, 'utf8');
  const avatarBlockMatch = lessSource.match(/\.worksheetRocordLogCardTitleAvatar\s*\{[\s\S]*?\n\s{6}\}/);
  assert.ok(avatarBlockMatch, 'expected .worksheetRocordLogCardTitleAvatar block');
  const avatarBlock = avatarBlockMatch[0];
  assert.doesNotMatch(avatarBlock, /margin-top\s*:\s*-4px/);
  assert.doesNotMatch(avatarBlock, /height\s*:\s*auto\s*!important/);
  assert.match(avatarBlock, /display\s*:\s*inline-flex\s*!important/);
  assert.match(avatarBlock, /height\s*:\s*20px\s*!important/);
  assert.match(avatarBlock, /overflow\s*:\s*hidden/);
  assert.match(avatarBlock, /object-fit\s*:\s*cover/);

  const compiled = await less.render(lessSource, { filename: lessPath });
  assert.match(compiled.css, /\.worksheetRocordLogCardTitleAvatar\s+img\s*\{[^}]*margin-top:\s*0/);
  assert.match(compiled.css, /\.worksheetRocordLogCard\s+\.recordLogActionSummary\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(compiled.css, /\.worksheetRocordLogCard\s+\.recordLogActionPhrase\s*\{[^}]*white-space:\s*nowrap/);
});

test('renderTitleText and renderTitleAvatar wrap action summary and info icon without tearing', async t => {
  const { host, root } = mount(t);
  const util = loadRealUtil();
  const hiddenIdA = 'aaaaaaaaaaaaaaaaaaaaaaaa';
  const hiddenIdB = 'bbbbbbbbbbbbbbbbbbbbbbbb';
  const sublistId = 'cccccccccccccccccccccccc';
  const controls = [
    { controlId: hiddenIdA, controlName: '隐藏字段A', controlPermissions: '000' },
    { controlId: hiddenIdB, controlName: '隐藏字段B', controlPermissions: '000' },
    { controlId: sublistId, controlName: '超长子表附件字段名称用于验证自动换行', controlPermissions: '100' },
  ];

  const singleHiddenGroup = {
    accountId: 'user-luoyan',
    accountName: '罗燕',
    fullname: '罗燕',
    type: 2,
    requestType: 2,
    time: '2026-12-14 10:05:10',
    child: [
      {
        operatContent: {
          uniqueId: 'u1',
          createTime: '2026-12-14 10:05:10',
          type: 2,
          requestType: 2,
          extendParams: ['workflow:付款申请单领导审批'],
          logData: [{ id: hiddenIdA, oldValue: '', newValue: '1', editType: 0 }],
        },
      },
    ],
  };

  await act(() =>
    root.render(
      h(
        'div',
        null,
        util.renderTitleAvatar(singleHiddenGroup, false),
        util.renderTitleText(singleHiddenGroup, { controls }),
      ),
    ),
  );

  const workflowPhrase = host.querySelector('.recordLogActionPhrase');
  assert.ok(workflowPhrase);
  assert.equal(workflowPhrase.textContent, '触发工作流');

  const summary = host.querySelector('.recordLogActionSummary');
  assert.ok(summary);
  assert.match(summary.textContent ?? '', /更新1个字段/);
  assert.ok(summary.querySelector('[data-icon="info_outline"]'), 'info_outline icon must sit inside nowrap summary');

  const sublistGroup = {
    accountId: 'user-luoyan',
    accountName: '罗燕',
    fullname: '罗燕',
    type: 2,
    requestType: 1,
    time: '2026-12-14 10:06:00',
    child: [
      {
        operatContent: {
          uniqueId: 'u-sub',
          createTime: '2026-12-14 10:06:00',
          type: 2,
          requestType: 1,
          extendParams: [],
          logData: [{ id: sublistId, oldValue: '', newValue: 'file.pdf', editType: 22 }],
        },
      },
    ],
  };

  await act(() => root.render(h('div', null, util.renderTitleText(sublistGroup, { controls }))));
  const sublistSummary = host.querySelector('.recordLogActionSummary');
  assert.ok(sublistSummary);
  assert.equal(sublistSummary.textContent, '下载了');
  assert.match(host.textContent ?? '', /超长子表附件字段名称用于验证自动换行/);
});

test('merges consecutive same-minute hidden workflow logs into one compact card while keeping visible and distinct cards separate', async t => {
  const { browser, host, root } = mount(t);
  Object.assign(browser, { platformENV: { isLocal: false, isOverseas: false } });
  const util = loadRealUtil();

  const visibleId = '111111111111111111111111';
  const hiddenIdA = '222222222222222222222222';
  const hiddenIdB = '333333333333333333333333';
  const controls = [
    { controlId: visibleId, controlName: '审批状态', controlPermissions: '100' },
    { controlId: hiddenIdA, controlName: '内部隐藏字段A', controlPermissions: '000' },
    { controlId: hiddenIdB, controlName: '内部隐藏字段B', controlPermissions: '000' },
  ];

  const makeLog = ({
    uniqueId,
    createTime,
    accountId = 'user-luoyan',
    fullname = '罗燕',
    workflow = '付款申请单领导审批',
    logData,
    extendParams,
  }: {
    uniqueId: string;
    createTime: string;
    accountId?: string;
    fullname?: string;
    workflow?: string;
    logData: Array<{ id: string; oldValue: string; newValue: string; editType?: number }>;
    extendParams?: string[];
  }) => ({
    opeartorInfo: { accountId, fullname, avatar: 'https://example.com/a.png' },
    operatContent: {
      uniqueId,
      createTime,
      type: 2,
      requestType: 2,
      extendParams: extendParams ?? (workflow ? [`workflow:${workflow}`] : []),
      logData: logData.map(item => ({ editType: 0, oldText: '', newText: '', ...item })),
    },
  });

  const hiddenSameA = makeLog({
    uniqueId: 'h-a',
    createTime: '2026-12-14 10:05:10',
    logData: [{ id: hiddenIdA, oldValue: '', newValue: 'v1' }],
  });
  const hiddenSameB = makeLog({
    uniqueId: 'h-b',
    createTime: '2026-12-14 10:05:40',
    logData: [{ id: hiddenIdB, oldValue: '', newValue: 'v2' }],
  });
  const hiddenSameFieldAgain = makeLog({
    uniqueId: 'h-a2',
    createTime: '2026-12-14 10:05:45',
    logData: [{ id: hiddenIdA, oldValue: 'v1', newValue: 'v3' }],
  });
  const visibleWorkflow1 = makeLog({
    uniqueId: 'v-1',
    createTime: '2026-12-14 10:05:05',
    logData: [{ id: visibleId, oldValue: '待审批', newValue: '已通过' }],
  });
  const visibleWorkflow2 = makeLog({
    uniqueId: 'v-2',
    createTime: '2026-12-14 10:05:08',
    logData: [{ id: visibleId, oldValue: '已通过', newValue: '归档' }],
  });
  const diffWorkflowHidden = makeLog({
    uniqueId: 'h-diff-wf',
    createTime: '2026-12-14 10:05:50',
    workflow: '财务复核流程',
    logData: [{ id: hiddenIdA, oldValue: '', newValue: 'v1' }],
  });
  const diffOperatorHidden = makeLog({
    uniqueId: 'h-diff-op',
    createTime: '2026-12-14 10:05:55',
    accountId: 'user-zhangsan',
    fullname: '张三',
    logData: [{ id: hiddenIdA, oldValue: '', newValue: 'v1' }],
  });
  const diffMinuteHidden = makeLog({
    uniqueId: 'h-diff-min',
    createTime: '2026-12-14 10:06:05',
    logData: [{ id: hiddenIdA, oldValue: '', newValue: 'v1' }],
  });
  const remarkHidden = makeLog({
    uniqueId: 'h-remark',
    createTime: '2026-12-14 10:05:48',
    extendParams: ['workflow:付款申请单领导审批', 'btnremark:同意放行'],
    logData: [{ id: hiddenIdA, oldValue: '', newValue: 'v1' }],
  });

  // 1. Backward compatibility when controls is omitted
  assert.equal(util.assembleNewLogListData([hiddenSameA, hiddenSameB]).length, 2);

  // 2. Pure grouping rules with controls
  const mergedDistinct = util.assembleNewLogListData([hiddenSameA, hiddenSameB], controls);
  assert.equal(mergedDistinct.length, 1);
  assert.equal(mergedDistinct[0]?.mergedHiddenWorkflow, true);
  assert.equal(mergedDistinct[0]?.child.length, 2);

  const mergedSameField = util.assembleNewLogListData([hiddenSameA, hiddenSameFieldAgain], controls);
  assert.equal(mergedSameField.length, 1);
  assert.equal(mergedSameField[0]?.mergedHiddenWorkflow, true);
  await act(() => root.render(h('div', null, util.renderTitleText(mergedSameField[0], { controls }))));
  assert.match(host.textContent ?? '', /更新1个字段/);

  // Visible workflow logs, different workflows, different operators, different minutes, and remarks stay separate
  assert.equal(util.assembleNewLogListData([visibleWorkflow1, visibleWorkflow2], controls).length, 2);
  assert.equal(util.assembleNewLogListData([hiddenSameA, diffWorkflowHidden], controls).length, 2);
  assert.equal(util.assembleNewLogListData([hiddenSameA, diffOperatorHidden], controls).length, 2);
  assert.equal(util.assembleNewLogListData([hiddenSameA, diffMinuteHidden], controls).length, 2);
  assert.equal(util.assembleNewLogListData([hiddenSameA, remarkHidden], controls).length, 2);

  // 3. End-to-end render with real WorksheetRocordLog + real util
  const request = deferred<{ logs: unknown[]; lastMark: string }>();
  const Log = load(relative('WorksheetRocordLog.tsx'), {
    'ming-ui': {
      Icon: ({ icon, className }: { icon: string; className?: string }) =>
        h('i', { 'data-icon': icon, className }),
      LoadDiv: () => h('span', { 'data-loading': '' }),
      PreferenceTime: ({ value, className }: { value: string; className?: string }) =>
        h('span', { className }, value),
      UserHead: ({ className }: { className?: string }) => h('div', { className }),
      PullToRefreshWrapper: ({ children }: { children: ReactNode }) => h('div', null, children),
      ScrollView: ({ children }: { children: ReactNode }) => h('div', null, children),
    },
    'ming-ui/antd-components': {
      Tooltip: ({ children, title }: { children: ReactNode; title?: string }) =>
        h('span', { 'data-tooltip': title }, children),
    },
    [source('api/worksheet')]: {
      getWorksheetOperationLogs: () => request.promise,
      getLogs: () => Promise.resolve([]),
    },
    [source('components/ArchivedList')]: () => null,
    [source('pages/widgetConfig/util')]: { filterOnlyShowField: (value: unknown) => value },
    [source('utils/common')]: { browserIsMobile: () => false },
    [source('utils/copyToClipboard')]: () => {},
    [source('utils/createLinksForMessage')]: ({ message }: { message: string }) => message,
    [source('utils/enum')]: { VersionProductType: {} },
    [source('utils/project')]: { getFeatureStatus: () => false },
    '@rc-component/trigger': ({ children }: { children: ReactNode }) => children,
    '../../common/WorkSheetFilter/components/AddCondition': () => null,
    '../DatePickerSelect': () => null,
    './component/TriggerSelect': ({ children }: { children: ReactNode }) => children,
    './component/ExportTrigger': () => null,
    './component/OperatePicker': () => null,
    './component/UserPicker': () => null,
    './component/WorksheetRecordLogItem': ({ childData }: { childData: { operatContent: { uniqueId: string } } }) =>
      util.hasVisibleLogContent(childData, controls)
        ? h('div', { 'data-visible-item': childData.operatContent.uniqueId }, childData.operatContent.uniqueId)
        : null,
    './enum.js': {
      EDIT_TYPE_TEXT: { 12: '编辑了附件', 13: '下载了附件', 22: '下载了', 23: '编辑了' },
      GET_SYSTEM_USER: () => ({}),
      SUBLIST_FILE_EDIT_TYPE: [22, 23],
    },
    './util': util,
  }) as ComponentType<{
    rowId: string;
    worksheetId: string;
    controls: typeof controls;
    appId: string;
    allowExport: boolean;
    showOperatorFilter: boolean;
    showRequestTypeFilter: boolean;
    showFilter: boolean;
    pageSize: number;
  }>;

  await act(() =>
    root.render(
      h(Log, {
        rowId: 'row-1',
        worksheetId: 'sheet-1',
        controls,
        appId: 'app-1',
        allowExport: false,
        showOperatorFilter: false,
        showRequestTypeFilter: false,
        showFilter: false,
        pageSize: 20,
      }),
    ),
  );

  await act(() =>
    request.resolve({
      logs: [visibleWorkflow1, hiddenSameA, hiddenSameB, diffWorkflowHidden, diffOperatorHidden],
      lastMark: 'cursor-1',
    }),
  );

  const cards = Array.from(host.querySelectorAll('.worksheetRocordLogCard'));
  assert.equal(cards.length, 4, 'consecutive same-minute same-workflow hidden logs must merge into 1 card');

  const visibleCardTop = cards[0]!.querySelector('.worksheetRocordLogCardTopBox');
  assert.ok(visibleCardTop);
  assert.equal(visibleCardTop.classList.contains('mBottom0'), false);
  assert.ok(cards[0]!.querySelector('[data-visible-item="v-1"]'));

  const mergedCard = cards[1]!;
  const mergedCardTop = mergedCard.querySelector('.worksheetRocordLogCardTopBox');
  assert.ok(mergedCardTop);
  assert.equal(mergedCardTop.classList.contains('mBottom0'), true, 'hidden-only card must remove bottom gap');
  assert.equal(
    mergedCard.querySelectorAll('.worksheetRocordLogCardHrTime').length,
    0,
    'folded hidden workflow items must not render empty HrTime dividers',
  );
  const mergedSummary = mergedCard.querySelector('.recordLogActionSummary');
  assert.ok(mergedSummary);
  assert.match(mergedSummary.textContent ?? '', /更新2个字段/);
  assert.ok(mergedSummary.querySelector('[data-icon="info_outline"]'));
  assert.equal(mergedCard.querySelector('.recordLogActionPhrase')?.textContent, '触发工作流');

  assert.equal(cards[2]!.querySelector('.worksheetRocordLogCardTopBox')?.classList.contains('mBottom0'), true);
  assert.equal(cards[3]!.querySelector('.worksheetRocordLogCardTopBox')?.classList.contains('mBottom0'), true);
});
