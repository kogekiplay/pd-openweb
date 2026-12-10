import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

function load<T = ComponentType<Record<string, unknown>>>(
  file: string,
  stubs: Record<string, unknown>,
  globals: Record<string, unknown> = {},
) {
  const filename = resolve(__dirname, file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = {
    _l: (text: string, value: unknown) => text.replace('%0', String(value)),
    alert: () => {},
    ...globals,
  };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (Object.hasOwn(stubs, name) ? stubs[name] : /\.(less|css)$/.test(name) ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default as T;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.appendChild(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    location: browser.location,
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('real application Dropdown keeps app and sheet-type requests independent', async t => {
  const { root, host, browser } = mount(t);
  const { document } = browser;
  const { MessageChannel }: typeof import('node:worker_threads') = require('node:worker_threads');
  const channels: InstanceType<typeof MessageChannel>[] = [];
  const previousMessageChannel = Reflect.get(globalThis, 'MessageChannel');
  Object.assign(globalThis, {
    Element: browser.Element,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
    MessageChannel: class extends MessageChannel {
      constructor() {
        super();
        channels.push(this);
      }
    },
  });
  t.after(() => {
    for (const channel of channels) {
      channel.port1.close();
      channel.port2.close();
    }
    Reflect.set(globalThis, 'MessageChannel', previousMessageChannel);
  });
  const { ConfigProvider } = require('antd');
  const Icon = () => h('i');
  const LoadDiv = () => h('span', { 'data-loading': true });
  const Select = load('../../../../../ming-ui/antd-components/Select/Select.tsx', { '../../components/Icon': Icon });
  const Dropdown = load('../../../../../ming-ui/components/Dropdown.tsx', {
    'ming-ui/antd-components/Select': Select,
    './Icon': Icon,
    './LoadDiv': LoadDiv,
  });
  const sheets: Array<
    { appId: string } & ReturnType<typeof deferred<{ workSheetId: string; workSheetName: string }[]>>
  > = [];
  const aggregates: Array<
    { appId: string } & ReturnType<typeof deferred<{ content: { name: string; worksheetId: string }[] }>>
  > = [];
  const changes: unknown[] = [];
  const SheetSelector = load('SelectSearchSheetFromApp.tsx', {
    'ming-ui': { Dropdown, Icon, LoadDiv, SvgIcon: Icon },
    '../../../styled': { DropdownPlaceholder: 'button' },
    '@rc-component/trigger': ({
      children,
      popupVisible,
      popup,
      onPopupVisibleChange,
    }: {
      children: import('react').ReactNode;
      popupVisible: boolean;
      popup(): import('react').ReactNode;
      onPopupVisibleChange(open: boolean): void;
    }) =>
      h(
        'div',
        null,
        h('div', { 'data-sheet-trigger': true, onClick: () => onPopupVisibleChange(!popupVisible) }, children),
        popupVisible && popup(),
      ),
    'src/api/appManagement': {
      getAppForManager: () => Promise.resolve(['A', 'B', 'C'].map(appId => ({ appId, appName: `App ${appId}` }))),
    },
    'src/api/homeApp': {
      getWorksheetsByAppId({ appId }: { appId: string }) {
        const request = deferred<{ workSheetId: string; workSheetName: string }[]>();
        sheets.push({ appId, ...request });
        return request.promise;
      },
    },
    'src/pages/integration/api/syncTask': {
      list({ appId }: { appId: string }) {
        const request = deferred<{ content: { name: string; worksheetId: string }[] }>();
        aggregates.push({ appId, ...request });
        return request.promise;
      },
    },
    'src/utils/common': {},
    'src/utils/enum': { VersionProductType: { aggregation: 1 } },
    'src/utils/project': { getFeatureStatus: () => '0' },
  });
  await act(async () =>
    root.render(
      h(
        ConfigProvider,
        { theme: { token: { motion: false } } },
        h(SheetSelector, {
          globalSheetInfo: { appId: 'A', worksheetId: 'source', projectId: 'project' },
          onChange: (change: unknown) => changes.push(change),
        }),
      ),
    ),
  );
  const selectApp = async (label: string) => {
    const select = host.querySelector('.ant-select-content');
    assert.ok(select);
    await act(async () =>
      select.dispatchEvent(new browser.MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })),
    );
    const options = [
      ...document.querySelectorAll<import('happy-dom').HTMLElement>(
        '.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option',
      ),
    ];
    const option = options.find(element => element.textContent?.includes(label));
    assert.ok(option, label);
    await act(async () => option.click());
  };
  const click = (selector: string) =>
    act(async () => {
      const element = host.querySelector<import('happy-dom').HTMLElement>(selector);
      assert.ok(element, selector);
      element.click();
    });
  const items = () => [...host.querySelectorAll('.sheetItem')].map(item => item.textContent?.trim());
  const sheet = (name: string) => ({ workSheetId: name, workSheetName: name });

  await selectApp('App B');
  assert.deepEqual(
    sheets.map(request => request.appId),
    ['A', 'B'],
  );
  await click('[data-sheet-trigger] button');
  assert.ok(host.querySelector('[data-loading]'));
  await act(async () => sheets[1]!.resolve([sheet('B-SHEET')]));
  await act(async () => sheets[0]!.resolve([sheet('A-SHEET')]));
  assert.deepEqual(items(), ['B-SHEET']);

  await selectApp('App C');
  await click('[data-sheet-trigger] button');
  await click('.navItem:nth-child(2)');
  assert.deepEqual(
    aggregates.map(request => request.appId),
    ['C'],
  );
  await act(async () => sheets[2]!.resolve([sheet('C-SHEET')]));
  assert.ok(host.querySelector('[data-loading]'));
  assert.deepEqual(items(), []);
  await act(async () => aggregates[0]!.resolve({ content: [{ worksheetId: 'agg', name: 'C-AGG' }] }));
  assert.deepEqual(items(), ['C-AGG']);
  await click('.navItem:nth-child(1)');
  assert.deepEqual(items(), ['C-SHEET']);
  await click('.navItem:nth-child(2)');
  assert.deepEqual(items(), ['C-AGG']);
  assert.equal(aggregates.length, 1);
  assert.deepEqual(changes, [
    { appId: 'B', sheetId: '', queryType: '0' },
    { appId: 'C', sheetId: '', queryType: '0' },
  ]);
});
