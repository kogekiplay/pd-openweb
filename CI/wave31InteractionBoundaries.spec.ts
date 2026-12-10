import type { PluginObject } from '@babel/core';
import type { ComponentType, ReactNode } from 'react';
import type { Window as Browser } from 'happy-dom';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { join }: typeof import('node:path') = require('node:path');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const react: typeof import('react') = require('react');
const jsx: typeof import('react/jsx-runtime') = require('react/jsx-runtime');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { deferred, transformFileSync }: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');
const t: typeof import('@babel/types') = require('@babel/types');
const { createElement: h, act } = react;
const source = (...parts: string[]) => ['src', ...parts].join('/');
const noop = () => {};

// Keep an import controllable until the test releases it, not just until the next microtask.
const controlImports = (): PluginObject => ({
  visitor: {
    ImportExpression(path) {
      path.replaceWith(t.callExpression(t.identifier('importChunk'), [path.node.source]));
    },
  },
});

function read<T>(
  file: string,
  stubs: Record<string, unknown>,
  importChunk: (name: string) => Promise<unknown>,
  globals: Record<string, unknown>,
): T {
  const code = transformFileSync(join(__dirname, '..', file), {
    plugins: [controlImports, '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const mod = { exports: {} };
  const styledFactory = () => ({ children }: { children?: ReactNode }) => h('div', null, children);
  const styledStub = new Proxy(() => styledFactory, { get: () => styledFactory });
  const load = (name: string) => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    if (name === 'react') return react;
    if (name === 'react/jsx-runtime') return jsx;
    if (name === 'styled-components') return { __esModule: true, default: styledStub };
    if (name === 'lodash' || name === 'classnames') return require(name);
    if (name.startsWith('worksheet/') || name.startsWith('ming-ui/') || name.startsWith('.') || name.startsWith(source('')) || name.endsWith('.less')) return noop;
    throw new Error(`Unstubbed module ${name}`);
  };
  new Function('module', 'exports', 'require', 'importChunk', ...Object.keys(globals), code)(
    mod, mod.exports, load, importChunk, ...Object.values(globals),
  );
  return mod.exports as T;
}

async function withBrowser(run: (browser: Browser, globals: Record<string, unknown>) => Promise<void>) {
  const browser = new Window({ url: 'https://example.test/worksheet' });
  const globals = {
    window: browser,
    document: browser.document,
    Node: browser.Node,
    location: browser.location,
    localStorage: browser.localStorage,
    _l: (s: string) => s,
    alert: noop,
    md: { global: { Account: { accountId: 'me', fullname: 'Me', projects: [] } } },
  };
  const realGlobals = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries({ window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true })) {
    realGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  try {
    await run(browser, globals);
  } finally {
    for (const [key, descriptor] of realGlobals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
}

async function mount(browser: Browser, run: (api: {
  host: import('happy-dom').HTMLElement;
  show: (node: ReactNode) => Promise<void>;
}) => Promise<void>) {
  const host = browser.document.createElement('div');
  browser.document.body.appendChild(host);
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  try {
    await run({ host, show: async node => { await act(async () => root.render(node)); } });
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
}

type Props = Record<string, unknown>;
const form = 'src/components/Form';
const worksheet = 'src/pages/worksheet';
const workSheetLeft = worksheet + '/common/WorkSheetLeft';
const unexpectedImport = async (name: string): Promise<never> => assert.fail(`Unexpected chunk ${name}`);
const passChildren = ({ children }: { children?: ReactNode }) => children;
const button = (host: import('happy-dom').HTMLElement, label: string) => {
  const element = [...host.querySelectorAll('button')].find(item => item.textContent === label);
  assert.ok(element, label);
  return element;
};

test('Form preparation detects nested type 53 and defaultfunc, dedupes retry and ignores obsolete controls', async () => {
  await withBrowser(async (browser, globals) => {
    const execId = 'src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/exec';
    const dynamicLoads: string[] = [];
    let executor = deferred<unknown>();
    const formCore = {
      ...globals,
      safeParse: (value: string) => JSON.parse(value),
      $: () => ({ off: noop }),
    };
    interface Control {
      type: number;
      controlId?: string;
      advancedSetting?: { defaultfunc: string };
      relationControls?: Control[];
      dataSource?: string;
    }
    interface Rule {
      type: number;
      disabled?: boolean;
      ruleItems: { type: number; controls: { type: string }[] }[];
    }
    const rulesWithFunction: Rule[] = [{ type: 0, ruleItems: [{ type: 9, controls: [{ type: '1' }] }] }];
    const utils = read<{
      calcDefaultValueFunction: (options: { formData: Control[]; fnControl: Control; forceSyncRun: boolean }) => string;
    }>(form + '/core/formUtils/index.ts', {
      moment: require('moment'),
      './valueBoundary': read(form + '/core/formUtils/valueBoundary.ts', { moment: require('moment') }, unexpectedImport, formCore),
      'worksheet/constants/enum': {},
      'src/pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: { FORMULA_FUNC: 53, TEXT: 2 } },
    }, name => {
      assert.equal(name, execId);
      dynamicLoads.push(name);
      return executor.promise;
    }, formCore);
    const dataFormat = read<{
      default: unknown;
      needsDataFormatPreparation: (data?: Control[], rules?: Rule[]) => boolean;
      prepareDataFormat: (data?: Control[], rules?: Rule[]) => Promise<void> | undefined;
    }>(form + '/core/DataFormatBase.ts', {
      moment: require('moment'),
      uuid: require('uuid'),
      'worksheet/constants/enum': { SYSTEM_CONTROLS: [], RELATE_RECORD_SHOW_TYPE: {} },
      'worksheet/api/standard': { createRequestPool: () => ({}) },
      'worksheet/common/WorkSheetFilter/util': { getFilter: noop },
      'src/utils/common': { browserIsMobile: () => false },
      './formUtils': utils,
      './config': { FROM: {}, SYSTEM_ENUM: [], TIME_UNIT: {}, FORM_ERROR_TYPE: {} },
    }, async name => {
      assert.equal(name, './formUtils/relatedStores');
      return {};
    }, formCore);
    const warm: Control[] = [{ type: 34, relationControls: [{ type: 53, dataSource: '{"expression":"1"}' }] }];
    const textDefault: Control[] = [{ type: 2, advancedSetting: { defaultfunc: '{"expression":"1"}' } }];
    assert.equal(dataFormat.needsDataFormatPreparation([{ type: 2 }]), false);
    assert.equal(dataFormat.needsDataFormatPreparation([{ ...textDefault[0]!, type: 30 }]), false);
    assert.equal(dataFormat.needsDataFormatPreparation(warm), true);
    assert.equal(dataFormat.needsDataFormatPreparation(textDefault), true);
    assert.equal(dataFormat.needsDataFormatPreparation(undefined, rulesWithFunction), true);
    assert.equal(dataFormat.needsDataFormatPreparation(undefined, [{ ...rulesWithFunction[0]!, disabled: true }]), false);
    const first = dataFormat.prepareDataFormat(warm);
    const concurrent = dataFormat.prepareDataFormat(textDefault);
    assert.equal(dynamicLoads.length, 1);
    executor.reject(new Error('offline'));
    await Promise.all([assert.rejects(first!, /offline/), assert.rejects(concurrent!, /offline/)]);

    const format = class {
      getErrorControls() { return []; }
    };
    const actions = read<{
      getConfigAction: (dispatch: (action: { type: string }) => void, options: {
        props: { worksheetId: string }; getRules: boolean; isCurrent?: () => boolean;
      }) => Promise<void>;
    }>(form + '/store/actions.tsx', {
      'src/api/worksheet': { getControlRules: async () => rulesWithFunction },
      'src/utils/translate': { replaceRulesTranslateInfo: (_app: string, _worksheet: string, rules: Rule[]) => rules },
      '../core/DataFormatBase': dataFormat,
      '../core/formUtils': utils,
    }, unexpectedImport, formCore);
    const tooltip = read<{ default: ComponentType<Props> }>('src/ming-ui/antd-components/Tooltip/index.tsx', {
      antd: { Tooltip: ({ title, children }: { title: ReactNode; children: ReactNode }) => {
        const [hovered, setHovered] = react.useState(false);
        return h('span', { onMouseOver: () => setHovered(true) },
          children, hovered && h('span', { role: 'tooltip' }, title));
      } },
    }, unexpectedImport, formCore).default;
    let confirm: ((node: ReactNode) => void) | undefined;
    function DialogHost() {
      const [description, setDescription] = react.useState<ReactNode>(null);
      confirm = setDescription;
      return description && h('section', { role: 'dialog' }, description);
    }
    const { default: Entrance } = read<{ default: ComponentType<Props> }>(form + '/index.tsx', {
      'src/pages/worksheet/common/recordInfo/RecordInfoContext': react.createContext({}),
      'src/utils/common': { browserIsMobile: () => false },
      'ming-ui': { Icon: () => h('span', { 'data-error-icon': true }) },
      './core/DataFormatBase': { ...dataFormat, default: format, __esModule: true },
      './core/formPropTypes': { commonDefaultProps: {}, commonPropTypes: {} },
      './core/mapUtils': { retainMapLocation: noop, destroyMapLocation: noop },
      './core/useFormEventManager': { useFormEventManager: () => ({}) },
      'src/utils/platform/browser/formIntegrationSdk': { loadFormIntegrationSdk: noop },
      './retryableFormWidget': () => ({ recordId }: { recordId: string }) => h('output', null, recordId),
      './store/reducers': { initialState: { loadingItems: {} }, reducer: (state: unknown) => state },
      './store/actions': new Proxy({
        getSubmitDataAction: (_dispatch: unknown, args: { newErrorDialog: (errors: object[]) => void }) => {
          args.newErrorDialog([{ controlId: 'error', errorMessage: 'Invalid value' }]);
        },
      }, { get: (target, key) => Reflect.get(target, key) ?? noop }),
    }, async name => {
      if (name === 'ming-ui/components/Dialog') {
        return { default: { confirm: (args: { description: ReactNode }) => confirm!(args.description) } };
      }
      if (name === 'ming-ui/antd-components/Tooltip') return { default: tooltip };
      return unexpectedImport(name);
    }, formCore);

    await mount(browser, async ({ host, show }) => {
      executor = deferred<unknown>();
      const stable = h('input', { id: 'keep-focus' });
      const formRef = react.createRef<{ getSubmitData(): void }>();
      const entrance = (data: Control[], recordId: string, rules: Rule[] = []) =>
        h(react.Fragment, null, stable, h(Entrance, { key: recordId, ref: formRef, rules, data, recordId }), h(DialogHost));
      await show(entrance(warm, 'old'));
      assert.ok(host.querySelector('[aria-busy="true"]'));
      assert.equal(dynamicLoads.length, 2);
      await act(async () => executor.reject(new Error('offline again')));
      const retry = button(host, '加载失败，点击重试');
      executor = deferred<unknown>();
      await act(async () => { retry.click(); retry.click(); });
      assert.equal(dynamicLoads.length, 3);
      await show(entrance([{ type: 2 }], 'latest', rulesWithFunction));
      assert.ok(host.querySelector('[aria-busy="true"]'));
      assert.equal(dynamicLoads.length, 3, 'switching records shares the pending executor');
      const published: string[] = [];
      let currentConfig = true;
      const loadRules = (worksheetId: string, isCurrent?: () => boolean) => actions.getConfigAction(
        action => { if (action.type === 'SET_RULES') published.push(worksheetId); },
        { props: { worksheetId }, getRules: true, ...(isCurrent ? { isCurrent } : {}) },
      );
      const staleRules = loadRules('old-sheet', () => currentConfig);
      const liveRules = loadRules('latest-sheet');
      await act(async () => {});
      assert.deepEqual(published, [], 'Configuration must not publish rules before the executor is available');
      currentConfig = false;
      const focus = host.querySelector<import('happy-dom').HTMLElement>('#keep-focus')!;
      focus.focus();
      await act(async () => executor.resolve({
        default: (_control: Control, _data: Control[], options: { forceSyncRun: boolean }) =>
          ({ value: options.forceSyncRun ? 'synchronous' : 'asynchronous' }),
      }));
      await Promise.all([staleRules, liveRules]);
      assert.deepEqual(published, ['latest-sheet']);
      assert.equal(host.querySelector('output')?.textContent, 'latest');
      assert.equal(browser.document.activeElement, focus);
      assert.equal(utils.calcDefaultValueFunction({ formData: [], fnControl: textDefault[0]!, forceSyncRun: true }), 'synchronous');
      await act(async () => formRef.current!.getSubmitData());
      const dialog = host.querySelector('[role="dialog"]');
      assert.match(dialog?.textContent ?? '', /Invalid value/);
      assert.equal(dialog?.querySelector('[role="tooltip"]'), null);
      const errorIcon = dialog?.querySelector('[data-error-icon]');
      assert.ok(errorIcon);
      await act(async () => {
        errorIcon.dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true }));
      });
      assert.equal(dialog?.querySelector('[role="tooltip"]')?.textContent, '必须修改正确后才能保存');
    });
  });
});

type View = { viewId: string; viewType: number };
type Base = { worksheetId: string; viewId: string; chartId?: string; showAsSheetView?: boolean };
type FakeStore = ReturnType<typeof createStore>;
type Dispatch = (action: Action | Thunk) => unknown;
type Action = { type: string; base?: Partial<Base> };
type Thunk = (dispatch: Dispatch, getState: FakeStore['getState']) => unknown;
function createStore(base: Base, views: View[]) {
  const state = { sheet: { base, views, activeViewStatus: 1 } };
  const seen: string[] = [];
  const getState = () => state;
  const dispatch: Dispatch = action => {
    if (typeof action === 'function') return action(dispatch, getState);
    if (action.base) state.sheet.base = { ...state.sheet.base, ...action.base };
    seen.push(action.type);
    return action;
  };
  return { dispatch, getState, seen };
}

test('Calendar and resource refresh cancel stale generations and isolate independent stores', async () => {
  const first = { viewId: 'A', viewType: 4 };
  const second = { viewId: 'B', viewType: 7 };
  const make = () => createStore({ worksheetId: 'sheet', viewId: 'A' }, [first, second]);
  const one = make();
  const two = make();
  const alerts: string[] = [];
  const wanted: string[] = [];
  const imports = new Map<string, ReturnType<typeof deferred<unknown>>>();
  const globals = { _l: (text: string) => text, alert: (message: string) => alerts.push(message) };
  const viewRequests = read<{ cancelViewRequests: (dispatch: Dispatch, prefix: string) => void }>(
    worksheet + '/redux/actions/viewRequests.ts', {}, unexpectedImport, globals,
  );
  const actions = read<{
    refreshSheet: (view: View) => Thunk;
    addNewRecord: (data: object, view: View) => Thunk;
    updateBase: (base: Partial<Base>) => Thunk;
    cancelResourceViewRefresh: () => Thunk;
  }>(worksheet + '/redux/actions/index.ts', {
    'immutability-helper': noop,
    'worksheet/constants/enum': { VIEW_DISPLAY_TYPE: { sheet: '0', board: '1', structure: '2', calendar: '4', resource: '7' } },
    'src/pages/FormSet/config.js': { permitList: {} },
    'src/utils/filter': { needHideViewFilters: () => false },
    './viewRequests': viewRequests,
  }, name => {
    wanted.push(name);
    const pending = imports.get(name) ?? deferred<unknown>();
    imports.set(name, pending);
    return pending.promise;
  }, globals);

  const calendar = './calendarview';
  const resource = './resourceview';
  const loaded = (type: string) => ({ refresh: () => (dispatch: Dispatch) => dispatch({ type }) });
  const a1 = one.dispatch(actions.refreshSheet(first));
  const a2 = one.dispatch(actions.addNewRecord({}, first));
  const b1 = two.dispatch(actions.refreshSheet(first));
  assert.deepEqual(wanted, [calendar, calendar, calendar]);
  one.dispatch(actions.updateBase({ viewId: 'B' }));
  one.dispatch(actions.updateBase({ viewId: 'A' }));
  const a3 = one.dispatch(actions.refreshSheet(first));
  imports.get(calendar)!.resolve(loaded('CALENDAR_REFRESH'));
  await Promise.all([a1, a2, b1, a3]);
  assert.equal(one.seen.filter(type => type === 'CALENDAR_REFRESH').length, 1);
  assert.deepEqual(two.seen, ['CALENDAR_REFRESH']);

  one.dispatch(actions.updateBase({ viewId: 'B' }));
  const dropped = one.dispatch(actions.refreshSheet(second));
  const latest = one.dispatch(actions.addNewRecord({}, second));
  await withBrowser(async (browser, domGlobals) => {
    const { default: ResourceView } = read<{ default: ComponentType<Props> }>(
      worksheet + '/views/ResourceView/index.tsx',
      {
        'react-redux': { connect: () => (component: ComponentType<Props>) => component },
        redux: {},
        'react-use': { useSetState: react.useState },
        'ming-ui': {},
        'ming-ui/components/AutoSize': (component: ComponentType<Props>) => component,
        'src/pages/worksheet/views/CalendarView/util.js': { setSysWorkflowTimeControlFormat: () => [] },
      }, unexpectedImport, domGlobals,
    );
    await mount(browser, async ({ show }) => {
      await show(h(ResourceView, {
        view: second, viewId: second.viewId, sheetSwitchPermit: [],
        initData: noop, cancelResourceViewRefresh: () => one.dispatch(actions.cancelResourceViewRefresh()),
      }));
      await show(null);
    });
  });
  imports.get(resource)!.reject(new Error('unmounted'));
  await Promise.all([dropped, latest]);
  assert.deepEqual(alerts, []);

  imports.delete(resource);
  const failed = one.dispatch(actions.refreshSheet(second));
  imports.get(resource)!.reject(new Error('offline'));
  await failed;
  assert.deepEqual(alerts, ['加载失败，请重试']);
  imports.delete(resource);
  const retry = one.dispatch(actions.refreshSheet(second));
  const repeated = one.dispatch(actions.refreshSheet(second));
  imports.get(resource)!.resolve(loaded('RESOURCE_REFRESH'));
  await Promise.all([retry, repeated]);
  assert.equal(one.seen.filter(type => type === 'RESOURCE_REFRESH').length, 1);
  assert.deepEqual(two.seen, ['CALENDAR_REFRESH']);

  imports.delete(resource);
  const staleChart = one.dispatch(actions.refreshSheet(second));
  one.dispatch(actions.updateBase({ chartId: 'chart', showAsSheetView: true }));
  assert.equal(one.dispatch(actions.refreshSheet(second)), undefined);
  one.dispatch(actions.updateBase({ showAsSheetView: false }));
  imports.get(resource)!.resolve(loaded('RESOURCE_REFRESH'));
  await staleChart;
  assert.equal(one.seen.filter(type => type === 'RESOURCE_REFRESH').length, 1);

  imports.delete(calendar);
  const unmounted = two.dispatch(actions.refreshSheet(first));
  viewRequests.cancelViewRequests(two.dispatch, 'calendar:');
  imports.get(calendar)!.resolve(loaded('CALENDAR_REFRESH'));
  await unmounted;
  assert.deepEqual(two.seen, ['CALENDAR_REFRESH']);
  two.getState().sheet.activeViewStatus = 403;
  assert.equal(two.dispatch(actions.refreshSheet(first)), undefined);
});

test('The edit intent survives only the current item and creation waits for the first editor report', async () => {
  await withBrowser(async (browser, globals) => {
    const retryable = read<{ default: unknown }>('src/utils/retryableComponent.tsx', {}, unexpectedImport, globals).default;
    let pending = deferred<unknown>();
    let requests = 0;
    const loadEditor = (name: string) => {
      assert.equal(name, './ExternalLink');
      requests++;
      return pending.promise;
    };
    const renderMenuItem = ({ children, onClick, 'data-event': event }: {
      children: ReactNode; onClick?: () => void; 'data-event'?: string;
    }) => h('button', { onClick, 'data-event': event }, children);
    const Trigger = react.forwardRef<unknown, { children: ReactNode; popup: ReactNode }>(
      ({ children, popup }, ref) => {
        const root = react.useRef<unknown>(null);
        react.useImperativeHandle(ref, () => ({ nativeElement: root.current }));
        return h(react.Fragment, null,
          react.isValidElement<Props>(children) ? react.cloneElement(children, { ref: root }) : children, popup);
      },
    );
    const { default: MoreOperation } = read<{ default: ComponentType<Props> }>(workSheetLeft + '/MoreOperation.tsx', {
      '@rc-component/trigger': Trigger,
      'ming-ui': { Menu: passChildren, MenuItem: renderMenuItem, Icon: noop },
      'ming-ui/antd-components': { Tooltip: passChildren },
      'worksheet/redux/actions/util': { canEditApp: (permission: number, locked: boolean) => permission === 1 && !locked, canEditData: () => false },
      'src/utils/retryableComponent': retryable,
    }, loadEditor, globals);

    function Edit({ appItem, onCancel }: { appItem: { workSheetId: string }; onCancel: () => void }) {
      return h('section', { role: 'dialog' }, appItem.workSheetId, h('button', { onClick: onCancel }, 'Close editor'));
    }
    const link = (id: string, isLock = false) => h(MoreOperation, {
      appId: 'app', groupId: 'group', activeSheetId: id,
      appItem: { type: 1, workSheetId: id, urlTemplate: 'https://example.test' },
      appPkg: { permissionType: 1, isLock }, sheetListActions: {},
    }, h('div', { id: 'menu-trigger' }, 'More'));
    const clickEdit = (host: import('happy-dom').HTMLElement) =>
      host.querySelector<import('happy-dom').HTMLElement>('[data-event="editExternalLinkCanvas"]')!.click();

    await mount(browser, async ({ host, show }) => {
      await show(link('A'));
      assert.equal(requests, 0);
      await act(async () => { clickEdit(host); clickEdit(host); });
      assert.equal(requests, 1);
      await show(link('B'));
      await show(link('A'));
      await act(async () => pending.reject(new Error('offline')));
      assert.equal(host.querySelector('[role="alert"]'), null);
      assert.equal(host.querySelector('[role="dialog"]'), null);
      pending = deferred<unknown>();
      await act(async () => clickEdit(host));
      await act(async () => pending.reject(new Error('offline again')));
      pending = deferred<unknown>();
      const retry = button(host, '加载失败，点击重试');
      await act(async () => { retry.click(); retry.click(); });
      assert.equal(requests, 3);
      await show(link('A', true));
      await show(link('A'));
      await act(async () => pending.resolve({ EditExternalLink: Edit }));
      assert.equal(host.querySelector('[role="dialog"]'), null);
      await act(async () => clickEdit(host));
      assert.match(host.querySelector('[role="dialog"]')!.textContent, /^A/);
      await act(async () => button(host, 'Close editor').click());
      assert.equal(host.querySelector('[role="dialog"]'), null);
      assert.equal(browser.document.activeElement?.id, 'menu-trigger');
    });

    type LinkConfig = { configuration: { customPageType: string }; urlTemplate?: string };
    let save: (() => void) | undefined;
    let editConfig: ((data: LinkConfig) => void) | undefined;
    let setName: ((value: string) => void) | undefined;
    const created: unknown[] = [];
    const { default: Create } = read<{ default: ComponentType<Props> }>(workSheetLeft + '/CreateNewDialog.tsx', {
      'prop-types': require('prop-types'),
      'src/utils/retryableComponent': retryable,
      'ming-ui': {
        Dialog: ({ children, onOk, okDisabled }: { children: ReactNode; onOk: () => void; okDisabled: boolean }) => {
          save = onOk;
          return h('section', { role: 'dialog' }, children, h('button', { onClick: onOk, disabled: okDisabled }, '新建'));
        },
        Input: ({ onChange, autoFocus }: { onChange: (value: string) => void; autoFocus: boolean }) => {
          setName = onChange;
          return h('input', { autoFocus });
        },
        Icon: noop, Textarea: noop,
      },
      'ming-ui/antd-components': { Tooltip: passChildren },
    }, loadEditor, { ...globals, md: { global: { SysSettings: { hideAIBasicFun: true } } } });
    pending = deferred<unknown>();
    await mount(browser, async ({ host, show }) => {
      const showDialog = (type: string) => show(h(Create, { type, onCreate: (...values: unknown[]) => created.push(values) }));
      const before = requests;
      await showDialog('worksheet');
      assert.equal(requests, before);
      await showDialog('customPage');
      assert.equal(requests, before + 1);
      assert.equal(browser.document.activeElement, host.querySelector('input'));
      await act(async () => setName!('External page'));
      assert.equal(button(host, '新建').disabled, true);
      await act(async () => save!());
      assert.deepEqual(created, []);
      await act(async () => pending.reject(new Error('offline')));
      assert.equal(button(host, '新建').disabled, true);
      pending = deferred<unknown>();
      await act(async () => button(host, '加载失败，点击重试').click());
      await act(async () => pending.resolve({
        default: ({ onChange }: { onChange: (data: LinkConfig) => void }) => {
          editConfig = onChange;
          return null;
        },
      }));
      assert.equal(button(host, '新建').disabled, true);
      await act(async () => editConfig!({ configuration: { customPageType: '2' }, urlTemplate: 'https://example.test' }));
      await act(async () => button(host, '新建').click());
      assert.deepEqual(created, [['customPage', {
        name: 'External page', remark: '', configuration: { customPageType: '2' }, urlTemplate: 'https://example.test',
      }]]);
    });
  });
});
