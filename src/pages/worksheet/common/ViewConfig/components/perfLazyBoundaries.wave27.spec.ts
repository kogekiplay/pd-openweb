import type { ComponentType, ReactNode } from 'react';
import type { Window as TestWindow } from 'happy-dom';

type BatchSetProps = {
  columns: { controlId: string; controlName: string; type: number }[];
  appId: string;
  worksheetId: string;
  view: { showControls: string[] };
  visible?: boolean;
  onClose: () => void;
  updateCurrentView: (data: { advancedSetting: { liststyle: string } }) => void;
};
type RoleSelectProps = {
  id: string;
  appId: string;
  visible: boolean;
  roleSelectValue: { roleId: string }[];
  handleClose: () => void;
};
type CreateNewProps = {
  type: string;
  hideHeader: boolean;
  onCreate: (type: string | number, args: unknown) => void;
  onCancel: () => void;
  onImportExcel: () => void;
};

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { resolve }: typeof import('node:path') = require('node:path');
const {
  deferred,
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

const src = resolve(__dirname, '../../../../..');
const worksheet = 'pages/worksheet/common';
const batch = `${worksheet}/ViewConfig/components`;
const create = `${worksheet}/WorkSheetLeft`;
const role = 'pages/PageHeader/AppPkgHeader/AppDetail';
const translate = (text: string) => text;
const pass = ({ children }: { children?: ReactNode }) => children;
const styled = new Proxy(() => () => pass, {
  get:
    (_target, name) =>
    () =>
    ({ className, children }: { className?: string; children?: ReactNode }) =>
      h(String(name), { className }, children),
});
const button = ({ onClick, children }: { onClick?: () => void; children?: ReactNode }) =>
  h('button', { onClick }, children);
const icon = ({ onClick, icon: name }: { onClick?: () => void; icon?: string }) =>
  h('span', { onClick, 'data-icon': name });

function load<T>(file: string, mocks: Record<string, unknown> = {}, globals: Record<string, unknown> = {}): T {
  const result = transformFileSync(resolve(src, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(result?.code, file);
  const exports = {};
  const requireMock = (id: string) => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id === 'styled-components') return { __esModule: true, default: styled };
    if (id.endsWith('.less')) return {};
    return require(id);
  };
  new Function('exports', 'require', '_l', ...Object.keys(globals), result.code)(
    exports,
    requireMock,
    translate,
    ...Object.values(globals),
  );
  return exports as T;
}

async function withBrowser(run: (browser: TestWindow, render: (node: ReactNode) => Promise<void>) => Promise<void>) {
  const browser = new Window();
  const globals = {
    window: browser,
    document: browser.document,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ResizeObserver: browser.ResizeObserver,
    ShadowRoot: browser.ShadowRoot,
    Element: browser.Element,
    Node: browser.Node,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  const target = browser.document.createElement('div');
  browser.document.body.appendChild(target);
  const root = createRoot(target as unknown as Parameters<typeof createRoot>[0]);
  try {
    await run(browser, async node => {
      await act(async () => root.render(node));
    });
  } finally {
    await act(async () => {
      browser.dispatchEvent(new browser.Event('popstate'));
      root.unmount();
    });
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
}

function click(browser: TestWindow, selector: string) {
  const element = browser.document.querySelector<import('happy-dom').HTMLElement>(selector);
  assert.ok(element, selector);
  return act(async () => element.click());
}

function delayedImport<T extends object>() {
  const pending = deferred<T>();
  let attempts = 0;
  return {
    get attempts() {
      return attempts;
    },
    load() {
      if (++attempts === 1) throw new Error('temporary chunk failure');
      return Object.assign(pending.promise, { __esModule: true });
    },
    resolve: (module: T) => act(async () => pending.resolve(module)),
  };
}

const retryable = load<{ default: unknown }>('utils/retryableComponent.tsx').default;

function Modal({ open, children, footer }: { open: boolean; children?: ReactNode; footer?: ReactNode }) {
  return open ? h('section', { role: 'dialog' }, children, footer) : null;
}

test('batch column settings retain synchronous commands, ignore late loads and save the original view', () =>
  withBrowser(async (browser, render) => {
    const chunk = delayedImport<{ default: ComponentType<BatchSetProps> }>();
    const options = load(`${batch}/batchSetOptions.ts`);
    const functionWrap = load<{ default: unknown }>('ming-ui/components/FunctionWrap.tsx', {
      'styled-components': { StyleSheetManager: pass },
      'src/common/shouldForwardProp': () => true,
      'src/common/theme/applyThemeVars': { currentThemeSeed: () => null },
      'src/common/theme/createRootWithAntdConfig': createRoot,
      'src/utils/common': { browserIsMobile: () => false },
    }).default;
    const entry = load<{
      default: ComponentType<BatchSetProps>;
      renderBatchSetDialog: (props: BatchSetProps) => void;
      showTypeData: Array<{ value: number }>;
      directionData: Array<{ value: number }>;
    }>(`${batch}/BatchSet.tsx`, {
      'src/utils/retryableComponent': retryable,
      'ming-ui/components/FunctionWrap': functionWrap,
      './batchSetOptions': options,
      get './BatchSetDialog'() {
        return chunk.load();
      },
    });
    const updates: unknown[] = [];
    let closed = 0;
    const props: BatchSetProps = {
      columns: [{ controlId: 'title', controlName: 'Title', type: 2 }],
      appId: 'app',
      worksheetId: 'sheet',
      view: { showControls: ['title'] },
      onClose: () => {
        closed++;
      },
      updateCurrentView: data =>
        updates.push({ ...data, advancedSetting: JSON.parse(data.advancedSetting.liststyle).styles }),
    };
    assert.deepEqual(
      entry.showTypeData.map(item => item.value),
      [0, 1, 3, 2, 7, 4, 5, 6],
    );
    assert.deepEqual(
      entry.directionData.map(item => item.value),
      [0, 1, 2],
    );
    await render(h(entry.default, { ...props, visible: false }));
    assert.equal(chunk.attempts, 0);
    await act(async () => {
      assert.equal(entry.renderBatchSetDialog(props), undefined);
      assert.equal(browser.document.body.childElementCount, 2);
    });
    assert.equal(chunk.attempts, 1);
    await click(browser, '[role="alert"] button');
    await act(async () => browser.dispatchEvent(new browser.Event('popstate')));
    await chunk.resolve(
      load(
        `${batch}/BatchSetDialog.tsx`,
        {
          antd: { Modal, Checkbox: pass, InputNumber: () => null },
          'ming-ui': { Button: button, Dropdown: () => null, Icon: icon },
          'ming-ui/antd-components/Tooltip': pass,
          'src/api/worksheet': {},
          'worksheet/constants/enum': { WORKSHEET_ALLOW_SET_ALIGN_CONTROLS: [] },
          'src/pages/widgetConfig/config/widget.js': { ALL_SYS: [] },
          'src/pages/widgetConfig/util': { getIconByType: () => 'text' },
          'src/pages/worksheet/common/ViewConfig/util.js': { sortControls: (columns: unknown) => columns },
          'src/utils/control': { controlIsNumber: () => false },
          'src/utils/record': { getSummaryInfo: () => ({ list: [] }) },
          './BatchShowtypeDrop': () => null,
          './batchSetOptions': options,
        },
        { safeParse: () => ({}) },
      ),
    );
    assert.equal(browser.document.querySelector('[role="dialog"]'), null);
    await act(async () => entry.renderBatchSetDialog(props));
    const dialog = browser.document.querySelector('[role="dialog"]');
    assert.match(dialog?.textContent || '', /Title/);
    await click(browser, '[role="dialog"] button:last-child');
    assert.deepEqual(updates, [
      { showControls: ['title'], editAttrs: ['advancedSetting'], editAdKeys: ['liststyle'], advancedSetting: [] },
    ]);
    assert.equal(closed, 1);
    assert.equal(chunk.attempts, 2);
    assert.equal(browser.document.querySelector('[role="dialog"]'), null);
  }));

test('debug roles wait for the drawer, retry and submit in the original order', () =>
  withBrowser(async (browser, render) => {
    const chunk = delayedImport<{ default: ComponentType<RoleSelectProps> }>();
    const Entry = load<{ default: ComponentType<RoleSelectProps> }>(`${role}/RoleSelect.tsx`, {
      'ming-ui/components/ClickAway': load<{ default: unknown }>('ming-ui/components/ClickAway.tsx').default,
      'src/utils/retryableComponent': retryable,
      get './RoleSelectPanel'() {
        return chunk.load();
      },
    }).default;
    const order: unknown[] = [];
    let queries = 0;
    let closes = 0;
    const props = {
      id: 'selected-app',
      appId: 'current-app',
      roleSelectValue: [{ roleId: 'role' }],
      handleClose: () => {
        closes++;
      },
    };
    const show = (visible: boolean) => render(h(Entry, { ...props, visible }));
    await show(false);
    assert.equal(chunk.attempts, 0);
    await show(true);
    await click(browser, '[role="alert"] button');
    await show(false);
    await chunk.resolve(
      load(
        `${role}/RoleSelectPanel.tsx`,
        {
          localforage: { clear: () => order.push('clear') },
          'ming-ui': { Icon: icon, Checkbox: () => null, Button: button },
          'src/pages/AppHomepage/AppCenter/components/SearchInput': () => null,
          'src/utils/app': { getTranslateInfo: () => ({ name: 'Translated role' }) },
          '../config': { ICON_ROLE_TYPE: {} },
          'src/api/appManagement': {
            getDebugRoles: async (args: unknown) => {
              assert.deepEqual(args, { appId: 'current-app' });
              queries++;
              return { roles: [{ roleId: 'role', roleType: 0, name: 'Role' }] };
            },
            setDebugRoles: async (args: unknown) => {
              order.push(args);
              return true;
            },
          },
        },
        { localStorage: browser.localStorage, window: { location: { reload: () => order.push('reload') } } },
      ),
    );
    assert.equal(queries, 0);
    await show(true);
    assert.equal(queries, 1);
    assert.match(browser.document.body.textContent, /Translated role/);
    assert.ok(browser.document.querySelector('.roleSelectList .active'));
    await click(browser, '.roleSelectList li');
    assert.deepEqual(order, ['clear', { appId: 'selected-app', roleIds: ['role'] }, 'reload']);
    await click(browser, '[data-icon="clear_bold"]');
    assert.equal(closes, 1);
    assert.equal(chunk.attempts, 2);
    await show(false);
    assert.equal(browser.document.querySelector('.roleSelectList'), null);
  }));

test('create item stays cold, discards an abandoned load and preserves all three create flows', () =>
  withBrowser(async (browser, render) => {
    const chunk = delayedImport<{ default: ComponentType<CreateNewProps> }>();
    const Entry = load<{ default: ComponentType<CreateNewProps> }>(`${create}/CreateNew.tsx`, {
      'src/utils/retryableComponent': retryable,
      get './CreateNewDialog'() {
        return chunk.load();
      },
    }).default;
    const calls: unknown[] = [];
    const requests: unknown[] = [];
    const props = {
      onCreate: (type: string | number, args: unknown) => calls.push([type, args]),
      onCancel: () => calls.push('cancel'),
      onImportExcel: () => calls.push('excel'),
    };
    const show = (type: string, hideHeader = false) => render(h(Entry, { ...props, type, hideHeader }));
    function Dialog({
      title,
      children,
      onOk,
      onCancel,
    }: {
      title: string;
      children: ReactNode;
      onOk: () => void;
      onCancel: () => void;
    }) {
      return h(
        'section',
        { role: 'dialog', 'aria-label': title },
        children,
        h('button', { id: 'create', onClick: onOk }, 'Create'),
        h('button', { id: 'cancel', onClick: onCancel }, 'Close'),
      );
    }
    await render(null);
    assert.equal(chunk.attempts, 0);
    await show('chatbot');
    assert.equal(chunk.attempts, 1);
    await click(browser, '[role="alert"] button');
    await render(null);
    await chunk.resolve(
      load(
        `${create}/CreateNewDialog.tsx`,
        {
          'ming-ui': {
            Dialog,
            Icon: icon,
            LoadDiv: () => null,
            Input: ({ onChange }: { onChange: (value: string) => void }) =>
              h('button', { id: 'set-name', onClick: () => onChange('  Item name  ') }, 'Set name'),
            Textarea: () => null,
          },
          'ming-ui/antd-components': { Tooltip: pass },
          'src/api/agent': {
            agentExecute: async (args: unknown) => {
              requests.push(args);
              return { data: { data: [] } };
            },
          },
          'src/components/Mingo/modules/CreateWorksheetBot/config': {},
          'src/pages/worksheet/components/CreateAIDialog': Dialog,
          'src/utils/agentSession': { genBotSessionId: () => 'session' },
          'src/utils/app': {},
          './ExternalLink': ({ onChange }: { onChange: (value: unknown) => void }) =>
            h(
              'button',
              {
                id: 'set-link',
                onClick: () =>
                  onChange({ configuration: { customPageType: '2' }, urlTemplate: 'https://example.com/' }),
              },
              'Set link',
            ),
        },
        {
          md: { global: { SysSettings: { hideAIBasicFun: true } } },
          window: {
            appInfo: {
              name: 'App',
              shortdesc: 'Description',
              sections: [{ item: [{ type: 0, workSheetName: 'Sheet' }] }],
            },
            getCurrentLang: () => 'en',
          },
        },
      ),
    );
    assert.deepEqual(requests, []);
    assert.equal(browser.document.querySelector('[role="dialog"]'), null);
    await show('worksheet');
    await click(browser, '.importExcelCreate');
    await click(browser, '#set-name');
    await click(browser, '#create');
    await click(browser, '#cancel');
    await render(null);
    await show('customPage');
    await click(browser, '#set-name');
    await click(browser, '#set-link');
    await click(browser, '#create');
    assert.deepEqual(calls, [
      'excel',
      ['worksheet', { name: 'Item name', remark: '' }],
      'cancel',
      [
        'customPage',
        { name: 'Item name', remark: '', configuration: { customPageType: '2' }, urlTemplate: 'https://example.com/' },
      ],
    ]);
    await show('chatbot');
    assert.deepEqual(requests, [
      {
        agentName: 'chatbot-candidates-recommender',
        sessionId: 'session',
        message: '开始',
        forceRefresh: false,
        context: {
          userLanguage: 'en',
          appName: 'App',
          appDescription: 'Description',
          worksheets: '[{"name":"Sheet","description":""}]',
          pages: '[]',
        },
      },
    ]);
    await click(browser, '#create');
    assert.deepEqual(calls.at(-1), ['chatbot', { name: '对话机器人', remark: '' }]);
    assert.equal(chunk.attempts, 2);
  }));

test('column visibility loads only after clicking the eye, retries and saves ghost ids in the original order', () =>
  withBrowser(async (browser, render) => {
    const chunk = delayedImport<{ default: ComponentType }>();
    const Entry = load<{ default: ComponentType }>(`${worksheet}/ChangeColumn/index.ts`, {
      'src/utils/retryableComponent': retryable,
      get './ChangeColumn'() {
        return chunk.load();
      },
    }).default;
    const sorts = ['title', 'status'];
    const save: unknown[] = [];
    const Visibility = load<{ default: ComponentType<Record<string, unknown>> }>(
      'pages/worksheet/views/components/ColumnVisibilityControl.tsx',
      {
        'ming-ui': { Icon: icon },
        'ming-ui/antd-components': {
          Tooltip: ({
            title: _title,
            placement: _placement,
            ...props
          }: React.ComponentProps<'div'> & { placement?: string }) => h('div', props),
        },
        'worksheet/common/ChangeColumn': Entry,
        'src/utils/control': { getAdvanceSetting: () => ({}) },
      },
      { safeParse: JSON.parse },
    ).default;
    await render(
      h(Visibility, {
        columns: sorts.map(controlId => ({ controlId, controlName: controlId })),
        viewId: 'view',
        view: {},
        ghostControlIds: ['ghost'],
        saveView: (...args: unknown[]) => save.push(args),
      }),
    );
    assert.equal(chunk.attempts, 0);
    await click(browser, '[data-icon="table_eye"]');
    assert.equal(chunk.attempts, 1);
    await click(browser, '[role="alert"] button');
    await click(browser, '[data-icon="table_eye"]');
    let mounted = 0;
    await chunk.resolve(
      load(`${worksheet}/ChangeColumn/ChangeColumn.tsx`, {
        'ming-ui': { Icon: icon, Input: () => null },
        'src/utils/control': {
          getControlsSorts: () => sorts,
          sortControlByIds: (columns: { controlId: string }[], ids: string[]) =>
            ids.flatMap(id => columns.filter(column => column.controlId === id)),
        },
        './ChangeByWorksheet': ({ onOk }: { onOk: () => void }) => h('button', { id: 'reset', onClick: onOk }, 'Reset'),
        './SortableColumn': ({
          items,
          handleItemClick,
          handleSortEnd,
        }: {
          items: { controlId: string }[];
          handleItemClick: (item: { controlId: string }) => void;
          handleSortEnd: (items: { controlId: string }[], index: number) => void;
        }) => {
          mounted++;
          return h(
            'div',
            null,
            h('button', { id: 'hide-status', onClick: () => handleItemClick(items[1]!) }, 'Hide status'),
            h(
              'button',
              {
                id: 'sort-status-first',
                onClick: () => handleSortEnd([items[1]!, items[0]!, { controlId: 'hideListCount' }], 0),
              },
              'Move status before title',
            ),
          );
        },
      }),
    );
    assert.equal(mounted, 0);
    await click(browser, '[data-icon="table_eye"]');
    assert.equal(mounted, 1);
    await click(browser, '#hide-status');
    const editAttrs = ['personal_setting', 'advancedSetting', 'controls', 'controlsSorts'];
    assert.deepEqual(save, [
      ['view', { controls: ['status'], controlsSorts: ['ghost', 'title', 'status'], editAttrs }],
    ]);
    await click(browser, '#sort-status-first');
    assert.deepEqual(save.at(-1), [
      'view',
      { controls: [], controlsSorts: ['ghost', 'status', 'title'], editAttrs },
    ]);
    await click(browser, '#reset');
    assert.deepEqual(save.at(-1), ['view', { controls: [], controlsSorts: [], editAttrs }]);
    await click(browser, '[data-icon="table_eye"]');
    assert.equal(browser.document.querySelector('#hide-status'), null);
    assert.equal(chunk.attempts, 2);
  }));
