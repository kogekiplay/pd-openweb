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
const recordInfo = source('pages', 'worksheet', 'common', 'recordInfo');
const dialogChunk = 'ming-ui/components/Dialog';
const flush = () => new Promise<void>(resolve => setImmediate(resolve));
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
    if (name.startsWith('.') || name.startsWith(source('')) || name.endsWith('.less')) return noop;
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

test('P1 owner picker stays cold, cancels stale intent and retries without losing selection settings', async () => {
  await withBrowser(async (browser, globals) => {
    const pickers: { target: unknown; options: Record<string, unknown> }[] = [];
    const writes: object[] = [];
    const alerts: unknown[] = [];
    let requests = 0;
    let chunk = deferred<unknown>();
    const OwnerPanel = read(recordInfo + '/changeOwner.ts', {
      'ming-ui/functions/quickSelectUser': (target: unknown, options: Record<string, unknown>) => pickers.push({ target, options }),
    }, async () => assert.fail('Owner panel should delegate synchronously'), globals);
    const { default: FormHeader } = read<{ default: ComponentType<Record<string, unknown>> }>(
      recordInfo + '/RecordForm/FormHeader.tsx',
      {
        'prop-types': { shape: noop },
        'ming-ui': { UserHead: noop, Icon: noop, UserName: noop },
        'ming-ui/antd-components': { Tooltip: noop },
        'worksheet/constants/enum': { RECORD_INFO_FROM: { DRAFT: 123 } },
        [source('pages', 'FormSet', 'config.js')]: { permitList: {} },
        [source('pages', 'FormSet', 'util.js')]: { isOpenPermit: () => true },
        [source('utils', 'app')]: { getTranslateInfo: () => ({}) },
        [source('utils', 'common')]: { pathCompletion: (url: string) => url },
        [source('utils', 'control')]: { controlState: () => ({ visible: true, editable: true }) },
        '../crtl': {
          updateRecordOwner: async (payload: object) => { writes.push(payload); return { account: {}, record: {} }; },
        },
      },
      name => { assert.equal(name, '../changeOwner'); requests++; return chunk.promise; },
      { ...globals, alert: (message: unknown) => alerts.push(message) },
    );
    await mount(browser, async ({ host, show }) => {
      const header = (recordId: string, allowEdit = true, extra = {}) => show(h(FormHeader, {
        recordbase: { worksheetId: 'sheet', recordId },
        recordinfo: { allowEdit, projectId: 'project', ownerAccount: { accountId: 'owner' }, formData: [{ controlId: 'ownerid' }] },
        updateRecordDialogOwner: noop,
        ...extra,
      }));
      const click = () => act(async () => host.querySelector<import('happy-dom').HTMLElement>('.ownerBlock')!.click());
      await header('A', false);
      await click();
      await header('A', true, { from: 123 });
      await click();
      assert.equal(requests, 0);
      await header('A');
      await click();
      await click();
      assert.equal(requests, 1);
      await header('B');
      await act(async () => chunk.resolve(OwnerPanel));
      assert.equal(pickers.length, 0);

      chunk = deferred();
      await click();
      await header('B', true, { isLock: true });
      await act(async () => chunk.resolve(OwnerPanel));
      assert.equal(pickers.length, 0);
      chunk = deferred();
      await header('B');
      await click();
      await show(null);
      await act(async () => chunk.resolve(OwnerPanel));
      assert.equal(pickers.length, 0);

      chunk = deferred();
      await header('B');
      await click();
      await act(async () => chunk.reject(new Error('Offline')));
      assert.equal(alerts.length, 1);
      chunk = deferred();
      await click();
      await act(async () => chunk.resolve(OwnerPanel));
      assert.equal(pickers.length, 1);
      const { target, options } = pickers[0];
      assert.equal(target, host.querySelector('.ownerBlock'));
      assert.equal(options['zIndex'], 10001);
      assert.equal(options['projectId'], 'project');
      assert.equal(options['tabType'], 3, 'Keep both normal and external portal users');
      assert.deepEqual(options['selectedAccountIds'], ['owner']);
      const select = options['selectCb'] as (users: { accountId: string }[]) => void;
      select([{ accountId: 'user-self' }]);
      select([{ accountId: 'user-self' }]);
      await flush();
      assert.deepEqual(writes, [{ worksheetId: 'sheet', recordId: 'B', accountId: 'me' }]);
    });
  });
});

test('P2 sidebar waits for intent, mounts closed, and ignores Escape, outside click and app changes', async () => {
  await withBrowser(async (browser, globals) => {
    let requests = 0;
    let chunk = deferred<unknown>();
    const renders: boolean[] = [];
    const alerts: unknown[] = [];
    const Side = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
      renders.push(visible);
      const [text, setText] = react.useState('');
      return h('button', { className: 'side', onClick: () => { setText('search'); onClose(); } }, text);
    };
    const appData = { id: 'cached', name: 'App', currentPcNaviStyle: 0, pcNaviStyle: 0, fixed: true };
    const { default: AppDetail } = read<{ default: ComponentType<Record<string, unknown>> }>(
      source('pages', 'PageHeader', 'AppPkgHeader', 'AppDetail', 'index.tsx'),
      {
        'react-redux': { connect: () => (component: unknown) => component, shallowEqual: Object.is },
        '@ant-design/colors': { generate: () => [] },
        antd: { Drawer: noop, Modal: noop },
        'api/homeApp': { getApp: () => new Promise(noop) },
        'prop-types': { oneOf: noop },
        'ming-ui': { Icon: noop },
        'ming-ui/antd-components': { Tooltip: noop },
        'ming-ui/components/DocumentTitle': noop,
        'ming-ui/functions': {},
        'worksheet/common/DragMask': noop,
        'worksheet/redux/actions/sheetList': {},
        [source('pages', 'worksheet', 'constants', 'enum')]: { APP_ROLE_TYPE: {} },
        [source('pages', 'worksheet', 'redux', 'actions', 'util.js')]: {
          canEditApp: () => false, canEditData: () => false, isHaveCharge: () => false,
        },
        [source('utils', 'app')]: { getTranslateInfo: () => ({}) },
        [source('utils', 'common')]: {
          getAppFeaturesVisible: () => ({ s: true }),
          emitter: { addListener: noop, removeListener: noop },
        },
        [source('utils', 'retryableComponent')]: () => noop,
        '../../util': {
          compareProps: (a: { appId: string }, b: { appId: string }) => a.appId !== b.appId,
          getIds: (p: { match: { params: object } }) => p.match.params,
          getAppConfig: () => [],
        },
      },
      name => { assert.equal(name, '../../components/IndexSide/Animated'); requests++; return chunk.promise; },
      { ...globals, safeParse: () => [], safeLocalStorageSetItem: noop, $: () => ({ attr: noop }), alert: (m: unknown) => alerts.push(m) },
    );
    Object.assign(browser, { safeParse: () => appData });
    await mount(browser, async ({ host, show }) => {
      const app = (appId: string) => show(h(AppDetail, {
        match: { params: { appId } }, location: browser.location, syncAppDetail: noop, clearAppDetail: noop,
      }));
      const trigger = () => host.querySelector<import('happy-dom').HTMLElement>('.homepageIconWrap')!;
      const click = () => act(async () => trigger().click());
      const tick = () => new Promise(resolve => setTimeout(resolve, 110));
      await app('A');
      assert.ok(trigger());
      assert.equal(requests, 0);
      await act(async () => {
        trigger().dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true }));
        trigger().dispatchEvent(new browser.MouseEvent('mouseout', { bubbles: true }));
        await tick();
      });
      assert.equal(requests, 0);
      await act(async () => {
        trigger().dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true }));
        assert.equal(requests, 0);
        await tick();
      });
      await click();
      assert.equal(requests, 1);
      browser.document.body.dispatchEvent(new browser.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await act(async () => chunk.resolve({ default: Side }));
      assert.deepEqual(renders, []);

      chunk = deferred();
      await click();
      browser.document.body.click();
      await act(async () => chunk.resolve({ default: Side }));
      assert.deepEqual(renders, []);
      chunk = deferred();
      await click();
      await app('B');
      await act(async () => chunk.resolve({ default: Side }));
      assert.deepEqual(renders, []);
      chunk = deferred();
      await click();
      await act(async () => chunk.reject(new Error('Offline')));
      assert.equal(alerts.length, 1);
      chunk = deferred();
      await click();
      await show(null);
      await act(async () => chunk.resolve({ default: Side }));
      assert.deepEqual(renders, []);
      await app('B');
      chunk = deferred();
      await click();
      await act(async () => chunk.resolve({ default: Side }));
      assert.deepEqual(renders, [false, true], 'First open must animate from the closed mounted state');
      const side = host.querySelector<import('happy-dom').HTMLElement>('.side')!;
      await act(async () => side.click());
      await click();
      assert.equal(renders.at(-1), true);
      assert.equal(side.textContent, 'search', 'Keep sidebar state on close and reopen');
      assert.equal(requests, 6);
    });
  });
});

test('P3 direct login and content upgrade stay synchronous; conditional confirm dedupes and retries', async () => {
  await withBrowser(async (browser, globals) => {
    const confirms: Record<string, unknown>[] = [];
    const attempts: string[] = [];
    const timers: (() => void)[] = [];
    let verified = false;
    let chunk = deferred<unknown>();
    const load = (name: string) => { assert.equal(name, dialogChunk); attempts.push(name); return chunk.promise; };
    const Dialog = { confirm: (options: Record<string, unknown>) => confirms.push(options) };
    const { navigateToLogin } = read<{
      navigateToLogin: (options?: { needSecondCheck?: boolean }) => void;
    }>(source('router', 'navigateTo.ts'), {
      [source('api', 'login')]: { checkLogin: async () => verified },
      [source('utils', 'common')]: {
        browserIsMobile: () => false,
        pathCompletion: (url: string) => url,
      },
    }, load, { ...globals, setTimeout: (fn: () => void) => timers.push(fn), $: () => [] });
    const { upgradeVersionDialog } = read<{ upgradeVersionDialog: (options: object) => unknown }>(
      source('components', 'upgradeVersion', 'index.tsx'), {
        [source('utils', 'project')]: { getCurrentProject: () => ({}) },
      }, load, globals,
    );
    Object.assign(browser, { platformENV: {} });
    assert.ok(react.isValidElement(upgradeVersionDialog({ dialogType: 'content' })));
    navigateToLogin();
    assert.match(browser.location.href, /\/network/);
    Object.assign(browser, { isWaiting: false });
    assert.equal(attempts.length, 0);

    const check = async () => {
      navigateToLogin({ needSecondCheck: true });
      const next = timers.shift();
      assert.ok(next);
      next();
      await flush();
    };
    verified = true;
    await check();
    assert.equal(attempts.length, 0);
    verified = false;
    await check();
    await check();
    assert.equal(attempts.length, 1);
    assert.equal(confirms.length, 0);
    chunk.reject(new Error('Offline'));
    await flush();
    chunk = deferred();
    await check();
    chunk.resolve({ default: Dialog });
    await flush();
    assert.equal(confirms[0]?.['className'], 'loginFailDialog');
    assert.equal(upgradeVersionDialog({}), undefined);
    await flush();
    assert.equal(confirms[1]?.['className'], 'upgradeVersionDialogBtn');
    assert.equal(attempts.length, 3);
  });
});

test('P4 search stays cold outside edit, retries, and never commits from a superseded row or column', async () => {
  await withBrowser(async (browser, globals) => {
    let requests = 0;
    let closeCalls = 0;
    let chunk = deferred<unknown>();
    let latest: Record<string, unknown>;
    const updates: unknown[] = [];
    const editor = (props: Record<string, unknown>) => { latest = props; return h('input', { className: 'editor' }); };
    const retryable = read(source('utils', 'retryableComponent.tsx'), {}, async () => assert.fail(), globals);
    const { default: Cell } = read<{ default: ComponentType<Record<string, unknown>> }>(
      source('pages', 'worksheet', 'components', 'CellControls', 'Search.tsx'),
      {
        'prop-types': { shape: noop },
        [source('utils', 'retryableComponent')]: retryable,
      },
      name => {
        assert.equal(name, source('components', 'Form', 'DesktopForm', 'widgets', 'Search'));
        requests++;
        return chunk.promise;
      },
      globals,
    );
    await mount(browser, async ({ host, show }) => {
      const cell = (isediting: boolean, recordId = 'A', controlId = 'field', formData = []) => show(h(Cell, {
        isediting, recordId, worksheetId: 'sheet', cell: { controlId, value: 'original' },
        rowFormData: () => formData,
        updateEditingStatus: (value: boolean) => { assert.equal(value, false); closeCalls++; },
        updateCell: (data: unknown) => updates.push(data),
        updateControlValue: (data: unknown) => updates.push(data),
      }));
      await cell(false);
      assert.equal(host.textContent, 'original');
      assert.equal(requests, 0);
      await cell(true);
      assert.equal(host.textContent, 'original');
      assert.equal(requests, 1);
      await act(async () => chunk.reject(new Error('Offline')));
      assert.ok(host.querySelector('[role="alert"]'));
      const buttons = host.querySelectorAll('button');
      chunk = deferred();
      await act(async () => buttons[0]!.click());
      assert.equal(requests, 2);
      await act(async () => chunk.reject(new Error('Still offline')));
      await act(async () => host.querySelectorAll('button')[1]!.click());
      assert.equal(closeCalls, 1);
      await cell(false);
      chunk = deferred();
      const form = [{ title: 'latest' }];
      await cell(true, 'A', 'field', form);
      await cell(true, 'B', 'field', form);
      await act(async () => chunk.resolve({ default: editor }));
      assert.equal(host.querySelector('.editor'), null);
      await cell(false, 'B');
      await cell(true, 'B', 'field', form);
      assert.ok(host.querySelector('.editor'));
      assert.equal(latest['formData'], form);
      assert.deepEqual(latest['defaultSelectProps'], { open: true, popupMatchSelectWidth: 420 });
      const write = latest['onChange'] as (value: unknown, id?: string) => void;
      await act(async () => write('new'));
      write({ rows: [{ ['a'.repeat(24)]: 'child' }] }, 'child-table');
      await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
      assert.deepEqual(updates, [
        { value: 'new' },
        {
          controlId: 'child-table', editType: 9,
          value: JSON.stringify([
            { editType: 2, rowid: 'all' },
            { editType: 0, newOldControl: [{ controlId: 'a'.repeat(24), value: 'child' }] },
          ]),
        },
      ]);
      write('stale child', 'child-table');
      await cell(true, 'B', 'different-field', form);
      assert.equal(host.querySelector('.editor'), null);
      write('stale parent');
      await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal(updates.length, 2);
      await show(null);
      write('unmounted');
      assert.equal(updates.length, 2);
    });
  });
});
