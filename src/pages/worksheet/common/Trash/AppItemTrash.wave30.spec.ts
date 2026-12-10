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

test('trash discards old queries and retries the failed page without duplicate items', async t => {
  const { host, root } = mount(t);
  type Item = { id: string; name: string; type: number };
  type Query = { projectId: string; appId: string; keyword: string; pageIndex: number };
  const calls: Array<{ params: Query } & ReturnType<typeof deferred<Item[]>>> = [];
  const restored: Array<{ id: string; projectId: string; appId: string }> = [];
  const Trash = load(
    relative('AppItemTrash.tsx'),
    {
      'ming-ui': {
        Icon: ({ icon, onClick }: { icon: string; onClick?: () => void }) =>
          h('button', { onClick, 'data-icon': icon }),
        Dialog: {},
        LoadDiv: () => h('span', { 'data-loading': '' }),
        ScrollView: ({
          children,
          className,
          onScrollEnd,
        }: {
          children: ReactNode;
          className: string;
          onScrollEnd(): void;
        }) => h('div', { className }, children, h('button', { id: 'scroll', onClick: onScrollEnd })),
        SvgIcon: () => null,
        UserHead: () => null,
      },
      'ming-ui/antd-components': { Tooltip: ({ children }: { children: ReactNode }) => children },
      [source('api/appManagement')]: {
        getAppItemRecoveryList: (params: Query) => {
          const task = deferred<Item[]>();
          calls.push({ params, ...task });
          return task.promise;
        },
        appItemRecovery: async (payload: (typeof restored)[number]) => (restored.push(payload), true),
      },
      [source('pages/AppSettings/components/AppSettingHeader')]: ({
        handleSearch,
      }: {
        handleSearch(value: string): void;
      }) =>
        h(
          'div',
          null,
          ...['Beta', 'Gamma', 'Delta'].map(value =>
            h('button', { id: value, key: value, onClick: () => handleSearch(value) }),
          ),
        ),
      [source('utils/project')]: { dateConvertToUserZone: () => '' },
    },
    { md: { global: { FileStoreConfig: { pubHost: '' }, SysSettings: {} } }, createTimeSpan: () => '' },
  ) as ComponentType<{
    appId: string;
    projectId: string;
  }>;
  const render = (appId = 'app', projectId = 'project') => act(() => root.render(h(Trash, { appId, projectId })));
  const item = (name: string) => ({ id: name.toLowerCase(), name, type: 0 });
  const click = async (selector: string) => {
    const node = host.querySelector<typeof host>(selector);
    assert.ok(node, selector);
    await act(() => node.click());
  };
  const search = async (value: string) => {
    await click('#' + value);
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 520)));
  };

  await render();
  await search('Beta');
  await act(() => calls[1]!.resolve([item('Beta')]));
  await act(() => calls[0]!.resolve([item('Alpha')]));
  assert.equal(host.querySelectorAll('[data-icon="restart"]').length, 1);
  assert.match(host.querySelector('.mLeft20.ellipsis')?.textContent ?? '', /Beta/);
  assert.doesNotMatch(host.textContent, /Alpha/);
  await click('#scroll');
  await search('Gamma');
  await act(() => calls[2]!.reject(new Error('stale page')));
  assert.ok(host.querySelector('[data-loading]'));
  await act(() => calls[3]!.resolve([item('Gamma')]));
  await click('#scroll');
  await act(() => calls[4]!.reject(new Error('retry page two')));
  assert.equal(host.querySelector('[data-loading]'), null);
  await click('#scroll');
  assert.deepEqual(calls[5]!.params, {
    appId: 'app',
    projectId: 'project',
    keyword: 'Gamma',
    pageIndex: 2,
    pageSize: 14,
  });
  await act(() => calls[5]!.resolve([item('Gamma'), item('Other'), item('Other')]));
  assert.equal(host.querySelectorAll('[data-icon="restart"]').length, 2);
  await click('[data-icon="restart"]');
  assert.deepEqual(restored, [{ id: 'gamma', projectId: 'project', appId: 'app' }]);

  await click('#scroll');
  await render('new-app', 'new-project');
  await act(() => calls[7]!.resolve([item('NewScope')]));
  await act(() => calls[6]!.resolve([item('OldScope')]));
  assert.match(host.textContent, /NewScope/);
  assert.doesNotMatch(host.textContent, /OldScope/);
  await click('#Delta');
  await act(() => root.render(null));
  await act(() => new Promise<void>(resolve => setTimeout(resolve, 520)));
  assert.equal(calls.length, 8);
});
