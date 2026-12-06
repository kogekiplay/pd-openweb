import type { ComponentType, ReactElement, ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import type { Configuration, Stats } from 'webpack';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const webpack: typeof import('webpack') = require('webpack');
const { transformFileSync }: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
process.env['NODE_ENV'] = 'production';
const makeConfig: (kind: string) => Configuration = require('./webpack.config.ts');

const h = React.createElement;
const noop = () => {};
const pass = ({ children }: { children?: ReactNode }) => children;
const identity = (value: unknown) => value;
const output = (value: string) => h('output', null, value);
const styled = new Proxy(() => () => pass, { get: () => () => pass });
const connect = () => identity;
const globalValues = { _l: (value: string) => value, safeLocalStorageSetItem: noop };

function load<T>(file: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}): T {
  const code = transformFileSync(file, {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const scope = { ...globalValues, ...globals };
  const exports = {};
  new Function('exports', 'require', ...Object.keys(scope), code)(exports, (name: string) => {
    if (Object.hasOwn(mocks, name)) return Reflect.get(mocks, name);
    if (name === 'styled-components') return { __esModule: true, default: styled };
    if (name === 'react-redux') return { connect };
    if (/^(?:\.|src\/|worksheet\/|mobile\/|ming-ui|statistics\/)/.test(name)) return () => null;
    return require(name);
  }, ...Object.values(scope));
  return exports as T;
}

const { default: retryable } = load<{ default: unknown }>('src/utils/retryableComponent.tsx', {});
const lazyMocks = { 'src/utils/retryableComponent': retryable };
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

async function mount(check: (root: Root, host: import('happy-dom').HTMLDivElement) => Promise<void>) {
  const window = new Window();
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const host = window.document.createElement('div');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  try {
    await check(root, host);
  } finally {
    await React.act(async () => root.unmount());
    await window.happyDOM.close();
  }
}

// Preserve import getters when composing the fixture dependency table.
function lazyImports(mocks: Record<string, unknown>, requests: Record<string, () => unknown>) {
  return new Proxy(mocks, {
    getOwnPropertyDescriptor(target, key) {
      if (Object.hasOwn(requests, key)) return { configurable: true, get: Reflect.get(requests, key) };
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
    get(target, key) {
      return Object.hasOwn(requests, key) ? Reflect.get(requests, key)() : Reflect.get(target, key);
    },
  });
}

const sheet = 'src/pages/worksheet/common/Sheet/Sheet.tsx';

test('worksheet only loads configured filters, retries and renders the current view', async () => {
  await mount(async (root, host) => {
    let quick = 0;
    let group = 0;
    let resolveGroup: (component: { default: ComponentType }) => void = noop;
    const pendingGroup = Object.assign(new Promise(resolve => { resolveGroup = resolve; }), { __esModule: true });
    const mocks = lazyImports({
      ...lazyMocks,
      'ming-ui/components/ErrorBoundary': { wrap: identity },
      'worksheet/constants/enum': { VIEW_DISPLAY_TYPE: { sheet: '0' } },
      'worksheet/redux/actions/util.js': { canEditApp: () => false, canEditData: () => false },
      './SheetContext': React.createContext({}),
      'src/utils/app': { getTranslateInfo: () => ({}) },
      'src/utils/common': { emitter: { emit: noop } },
      'src/utils/filter': { needHideViewFilters: () => true },
      'src/pages/worksheet/views/CalendarView/util.js': { setSysWorkflowTimeControlFormat: identity },
    }, {
      './QuickFilter': () => {
        if (++quick === 1) throw new Error('quick-filter chunk');
        return ({ viewId }: { viewId: string }) => output(`quick:${viewId}`);
      },
      './GroupFilter': () => {
        group++;
        return pendingGroup;
      },
    });
    const { default: Sheet } = load<{ default: ComponentType<Record<string, unknown>> }>(sheet, mocks);
    const view = (viewId: string, grouped: boolean) => ({ viewId, viewType: 0, navGroup: grouped ? [{ controlId: 'group' }] : [] });
    const render = (viewId: string, quickEnabled: boolean, grouped: boolean) => React.act(async () => root.render(h(Sheet, {
      viewId, views: [view(viewId, grouped)], quickFilterWithDefault: quickEnabled ? [{ controlId: 'quick' }] : [],
      worksheetInfo: { template: { controls: [{ controlId: 'group' }] } },
      fireWhenViewLoaded: noop, updateGroupFilter: noop, updateQuickFilter: noop,
    })));
    await render('plain', false, false);
    assert.deepEqual([quick, group], [0, 0]);
    await render('quick-only', true, false);
    assert.deepEqual([quick, group], [1, 0]);
    assert.match(host.querySelector('button')?.textContent ?? '', /重试/);
    await React.act(async () => host.querySelector('button')?.click());
    assert.equal(host.querySelector('output')?.textContent, 'quick:quick-only');
    await render('group-only', false, true);
    assert.deepEqual([quick, group], [2, 1]);
    assert.equal(host.querySelector('output'), null);
    await render('plain-again', false, false);
    await React.act(async () => resolveGroup({ default: () => output('group') }));
    assert.equal(host.querySelector('output'), null, 'A late chunk cannot remount a filter from the previous view');
    await render('both', true, true);
    assert.deepEqual([...host.querySelectorAll('output')].map(node => node.textContent).sort(), ['group', 'quick:both']);
    assert.deepEqual([quick, group], [2, 1]);
  });
});

test('H5 home only requests the bulletin for a configured internal project', async () => {
  await mount(async (root, host) => {
    let requests = 0;
    let project = 'external';
    const { default: Home } = load<{ default: new (props: object) => { renderContent(): ReactNode } }>(
      'src/pages/Mobile/AppHome/index.tsx',
      lazyImports({
        ...lazyMocks,
        'ming-ui': { PullToRefreshWrapper: pass },
        'src/pages/AppHomepage/Dashboard/utils': { MODULE_TYPES: {} },
        'src/utils/project': { getCurrentProject: () => ({ projectId: project }) },
      }, { 'src/pages/AppHomepage/Dashboard/BulletinBoard': () => {
        requests++;
        return () => output('bulletin');
      } }),
      { localStorage: { getItem: () => project }, md: { global: { Account: { projects: [] } } } },
    );
    const render = (boardSwitch: boolean, isHomeLoading = false) => React.act(async () => root.render(
      new Home({ platformSetting: { boardSwitch }, isHomeLoading }).renderContent(),
    ));
    await render(true);
    project = 'project';
    await render(false);
    await render(true, true);
    assert.equal(requests, 0);
    await render(true);
    assert.equal(host.querySelector('output')?.textContent, 'bulletin');
    assert.equal(requests, 1);
    await render(false);
    assert.equal(host.querySelector('output'), null);
  });
});

test('app permissions only load the denial surface and preserve loading, allowed and maintenance states', async () => {
  await mount(async (root, host) => {
    let requests = 0;
    let rejectCheck: (reason: unknown) => void = noop;
    const { default: protect } = load<{
      default: (component: ComponentType) => ComponentType<Record<string, unknown>>;
    }>('src/pages/Mobile/components/AppPermissions/index.tsx', lazyImports({
      ...lazyMocks,
      'antd-mobile': { SpinLoading: () => output('loading') },
      'src/pages/Mobile/App/FixedPage': () => output('maintenance'),
      'src/pages/worksheet/constants/enum.js': { APP_ROLE_TYPE: { ADMIN_ROLE: 100 } },
      'src/api/homeApp': { checkApp: () => new Promise((_, reject) => { rejectCheck = reject; }) },
    }, { './AppPermissionsInfo': () => {
      if (++requests === 1) throw new Error('permission chunk');
      return ({ appStatus }: { appStatus: number }) => output(`denied:${appStatus}`);
    } }), { location: { href: 'https://fixture.invalid/mobile/app/app' } });
    const Protected = protect(() => output('allowed'));
    const render = (key: string, detail?: object) => React.act(async () => root.render(h(Protected, {
      key, match: { params: { appId: 'app' }, path: '/mobile/app' }, appDetail: { detail, status: 1 },
    })));
    await render('allow', { id: 'app', appNaviStyle: 2, permissionType: 1 });
    assert.equal(host.querySelector('output')?.textContent, 'allowed');
    await render('fixed', { id: 'app', appNaviStyle: 2, fixed: true, permissionType: 1 });
    assert.equal(host.querySelector('output')?.textContent, 'maintenance');
    await render('request');
    assert.equal(host.querySelector('output')?.textContent, 'loading');
    assert.equal(requests, 0);
    await React.act(async () => rejectCheck({ errorCode: 4 }));
    assert.equal(requests, 1);
    await React.act(async () => host.querySelector('button')?.click());
    assert.equal(host.querySelector('output')?.textContent, 'denied:4');
    assert.equal(requests, 2);
  });
});

test('the linkage subscription requests the button on first use and removes it on clear', async () => {
  await mount(async (root, host) => {
    const redux: typeof import('redux') = require('redux');
    const reactRedux: typeof import('react-redux') = require('react-redux');
    const store = redux.legacy_createStore((state = { mobile: { linkageFiltersGroup: {} } }, action) => {
      if (action.type === 'select') return { mobile: { linkageFiltersGroup: { chart: { reportName: 'chart' } } } };
      if (action.type === 'clear') return { mobile: { linkageFiltersGroup: {} } };
      return state;
    });
    let requests = 0;
    const { default: Linkage } = load<{ default: ComponentType }>('src/pages/Mobile/CustomPage/LinkageBtn.tsx', lazyImports({
      ...lazyMocks, 'react-redux': reactRedux,
    }, { './ActiveLinkageBtn': () => {
      if (++requests === 1) throw new Error('linkage chunk');
      return ({ linkageFiltersGroup }: { linkageFiltersGroup: Record<string, { reportName: string }> }) =>
        output(Object.values(linkageFiltersGroup)[0]?.reportName ?? '');
    } }));
    const Provider = reactRedux.Provider as ComponentType<{ store: typeof store; children?: ReactNode }>;
    await React.act(async () => root.render(h(Provider, { store }, h(Linkage))));
    assert.equal(requests, 0);
    await React.act(async () => { store.dispatch({ type: 'select' }); });
    assert.equal(requests, 1);
    await React.act(async () => host.querySelector('button')?.click());
    assert.equal(host.querySelector('output')?.textContent, 'chart');
    await React.act(async () => { store.dispatch({ type: 'clear' }); });
    assert.equal(host.querySelector('output'), null);
    assert.equal(requests, 2);
  });
});

const publicForm = 'src/pages/PublicWorksheet';

test('public form gates cache imports and handles import, read, write and removal failures', async () => {
  const field = { controlId: 'text', type: 2, value: 'original' };
  const cacheOps: string[] = [];
  let imports = 0;
  let failure = '';
  const cache = {
    getItem: async (key: string) => {
      cacheOps.push(`get:${key}`);
      if (failure === 'read') throw new Error('cache read');
      return [{ ...field, value: 'cached' }];
    },
    setItem: async (key: string) => {
      cacheOps.push(`set:${key}`);
      throw new Error('cache write');
    },
    removeItem: async (key: string) => {
      cacheOps.push(`remove:${key}`);
      throw new Error('cache remove');
    },
  };
  const { FILL_STATUS } = load<{ FILL_STATUS: Record<string, string> }>(`${publicForm}/enum.ts`, {});
  const config = {
    shareId: 'form', originalControls: [field], controls: [field], hidedControlIds: [], abilityExpand: { autoFillField: {} },
  };
  const action = load<{ getFormData(config: object, status: string): Promise<typeof field[]>; loadPublicWorksheetCache(): Promise<typeof cache> }>(
    `${publicForm}/action.ts`, lazyImports({
      './enum': { FILL_STATUS },
      'src/pages/FormExtend/utils': { getDisabledControls: () => [], overridePos: () => [field] },
      'src/utils/common': { browserIsMobile: () => false },
    }, { localforage: () => {
      imports++;
      if (failure === 'import') throw new Error('cache chunk');
      return cache;
    } }),
  );
  assert.equal((await action.getFormData(config, FILL_STATUS['NORMAL']))[0]?.value, 'original');
  assert.equal(imports, 0);
  const draft = { ...config, cacheDraft: true };
  const recent = { ...config, cacheFieldData: { isEnable: true, cacheField: ['text'] } };
  failure = 'import';
  await assert.rejects(action.getFormData(draft, FILL_STATUS['NORMAL']), /cache chunk/);
  failure = 'read';
  await assert.rejects(action.getFormData(draft, FILL_STATUS['NORMAL']), /cache read/);
  failure = '';
  assert.equal((await action.getFormData(draft, FILL_STATUS['NORMAL']))[0]?.value, 'cached');
  assert.equal((await action.getFormData(recent, FILL_STATUS['NORMAL']))[0]?.value, 'cached');
  assert.deepEqual(cacheOps.splice(0), ['get:cacheDraft_form', 'get:cacheDraft_form', 'get:cacheFieldData_form']);

  type Fill = {
    customwidget: { current: object };
    setState: () => void;
    onSave(error: boolean, details: { data: typeof field[] }): void;
    render(): ReactNode;
  };
  const CustomFields = () => null;
  const { default: FillWorksheet } = load<{ default: new (props: object) => Fill }>(`${publicForm}/FillWorksheet.tsx`, {
    'src/components/Form': CustomFields,
    'src/utils/common': { browserIsMobile: () => false, getRequest: () => ({}) },
    './enum': { FILL_STATUS },
    './action': {
      ...action,
      canViewFilledRecords: () => false,
      addWorksheetRow: (_params: unknown, callback: (error: null, result: object) => void) => callback(null, {}),
    },
  }, { window: { platformENV: { isLocal: true }, removeEventListener: noop }, localStorage: { getItem: () => null } });

  function findForm(node: ReactNode): ReactElement<{ onChange: (data: typeof field[]) => void }> | undefined {
    if (Array.isArray(node)) return node.map(findForm).find(Boolean);
    if (!React.isValidElement<{ children?: ReactNode }>(node)) return undefined;
    if (node.type === CustomFields) return node as ReactElement<{ onChange: (data: typeof field[]) => void }>;
    return findForm(node.props.children);
  }
  function fill(info: object) {
    const component = new FillWorksheet({ publicWorksheetInfo: info, formData: [field], onSubmit: noop });
    component.setState = noop;
    component.customwidget.current = {};
    const form = findForm(component.render());
    assert.ok(form);
    form.props.onChange([field]);
    component.onSave(false, { data: [field] });
  }
  const before = imports;
  fill(config);
  await flush();
  assert.equal(imports, before);
  const both = { ...draft, ...recent };
  failure = 'import';
  fill(both);
  await flush();
  assert.deepEqual(cacheOps, []);
  failure = '';
  fill(both);
  await flush();
  assert.deepEqual(cacheOps, ['set:cacheDraft_form', 'set:cacheFieldData_form', 'remove:cacheDraft_form']);
});

test('each embed filter consumer loads a single factory for router and prompt sounds', async () => {
  const root = path.resolve(__dirname, '..');
  const resources = [
    require.resolve('path-to-regexp'),
    path.join(root, 'src/pages/workflow/socket/promptSound.ts'),
    path.join(root, 'staticfiles/images/session_new_message.mp3'),
  ];
  const imports = resources.map((resource, index) => `import * as m${index} from ${JSON.stringify(resource)};`).join('');
  const factories = '[m0,m1,m2]';
  const toUri = (source: string) => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  const child = toUri(`${imports}globalThis.payload=${factories};`);
  const secondaryChild = toUri(`${imports}globalThis.secondary=${factories};`);
  const view = toUri(`globalThis.view = [() => import(/* webpackChunkName: 'worksheet-quick-filter' */ ${JSON.stringify(child)}), () => import(/* webpackChunkName: 'worksheet-group-filter' */ ${JSON.stringify(secondaryChild)})];`);
  const production = makeConfig('singleExtractModules');
  const plugin = production.plugins?.find(candidate => candidate?.constructor.name === 'ShareFactoryChunks');
  assert.ok(plugin);
  const compiler = webpack({
    mode: 'production', context: root,
    entry: {
      'viewembed-dead': toUri(`${imports}globalThis.bootstrap=${factories}; globalThis.open=()=>import(/* webpackChunkName: 'viewembed-desktop-view' */ ${JSON.stringify(view)});`),
      'unrelated': toUri('globalThis.unrelated=1;'),
    },
    module: { rules: [
      { include: resources.slice(0, 2), use: require.resolve('raw-loader') },
      { include: resources.slice(2), type: 'asset/resource' },
    ] },
    plugins: [plugin],
    optimization: { removeAvailableModules: false, splitChunks: false, concatenateModules: false, minimize: false },
  });
  assert.ok(compiler);
  compiler.hooks.shouldEmit.tap('Wave18Fixture', () => false);
  const stats = await new Promise<Stats>((resolve, reject) => compiler.run((error, result) => compiler.close(closeError => {
    if (error || closeError || !result) reject(error ?? closeError ?? new Error('Missing Webpack stats'));
    else resolve(result);
  })));
  assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
  const { chunkGraph, entrypoints, namedChunkGroups } = stats.compilation;
  const groups = ['viewembed-desktop-view', 'worksheet-quick-filter', 'worksheet-group-filter'];
  const entry = entrypoints.get('viewembed-dead');
  assert.ok(entry);
  const chunks = new Set(entry.chunks);
  for (const name of groups) {
    const group = namedChunkGroups.get(name);
    assert.ok(group, name);
    for (const chunk of group.chunks) chunks.add(chunk);
  }
  const counts = new Map<string, number>();
  for (const chunk of chunks) {
    for (const module of chunkGraph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
      const resource = module.nameForCondition();
      if (resource) counts.set(resource, (counts.get(resource) ?? 0) + 1);
    }
  }
  for (const resource of resources) assert.equal(counts.get(resource), 1, resource);
  const unrelated = entrypoints.get('unrelated');
  assert.ok(unrelated);
  assert.ok(unrelated.chunks.every(chunk => ![...chunkGraph.getChunkModulesIterable(chunk)].some(
    module => resources.includes(module.nameForCondition() ?? ''),
  )));
});
