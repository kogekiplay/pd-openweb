import type { ComponentType, ReactNode } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const filename = resolve(__dirname, '../../../../../src', file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture: { exports: { default: unknown } } = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = { _l: (text: string) => text, alert: () => {}, ...globals };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (name in stubs ? stubs[name] : name.endsWith('.less') ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default;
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
