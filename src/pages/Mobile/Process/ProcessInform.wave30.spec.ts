import type { ComponentType, ReactNode } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const filename = resolve(__dirname, '../../../../src', file);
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

test('mobile inform rejects stale tab/search responses and retries the same page', async t => {
  const { browser, host, root } = mount(t);
  type Query = { pageIndex: number; keyword?: string; complete?: boolean };
  type Item = { workId: string; id: string; title: string };
  const calls: Array<{ params: Query; aborted: boolean } & ReturnType<typeof deferred<Item[]>>> = [];
  let releases = 0;
  const tabs = Object.assign(
    ({ onChange, children }: { onChange(id: string): void; children: ReactNode }) =>
      h(
        'div',
        null,
        React.Children.map(children, node =>
          React.isValidElement(node)
            ? h(
                'button',
                { id: String(node.key), onClick: () => onChange(String(node.key)) },
                (node.props as { title: ReactNode }).title,
              )
            : null,
        ),
      ),
    { Tab: () => null },
  );
  const ProcessInform = load(relative('ProcessInform.tsx'), {
    'antd-mobile': { Tabs: tabs },
    'ming-ui': {
      Icon: ({ icon, onClick }: { icon: string; onClick?: () => void }) => h('i', { 'data-icon': icon, onClick }),
      LoadDiv: () => h('span', { 'data-loading': '' }),
      ScrollView: ({ children, onScrollEnd }: { children: ReactNode; onScrollEnd(): void }) =>
        h('div', null, children, h('button', { id: 'scroll', onClick: onScrollEnd })),
    },
    [source('pages/workflow/api/instanceVersion')]: {
      getTodoList: (params: Query) => {
        const call = { ...deferred<Item[]>(), params, aborted: false };
        calls.push(call);
        return Object.assign(call.promise, {
          abort: () => {
            call.aborted = true;
          },
        });
      },
    },
    [source('pages/workflow/MyProcess/Entry')]: { getTodoCount: async () => ({ waitingExamine: 0 }) },
    'mobile/components/socket/workflowPushSoket': () => () => {
      releases++;
    },
    'mobile/ProcessRecord': () => null,
    '../components/Back': () => null,
    './Card': ({ renderBodyTitle }: { renderBodyTitle(): ReactNode }) =>
      h('span', { 'data-item': '' }, renderBodyTitle()),
    './enum': { processInformTabs: ['all', 'unread', 'already'].map(id => ({ id, name: id })) },
    './Filter': () => null,
    './Sort': () => null,
    './utils': { formatQueryParam: () => ({}) },
  }) as ComponentType<{ match: { params: { tab: string } } }>;
  const item = (title: string) => ({ id: title, workId: title, title });
  const click = (selector: string) =>
    act(() => {
      const node = host.querySelector<typeof host>(selector);
      assert.ok(node, selector);
      node.click();
    });
  await act(() => root.render(h(ProcessInform, { match: { params: { tab: 'all' } } })));
  await click('#unread');
  assert.equal(calls[0]?.aborted, true);
  assert.equal(calls[1]?.params.complete, false);
  const search = host.querySelector('input')!;
  await act(() => {
    search.focus();
    const setValue = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')!.set!;
    setValue.call(search, 'needle');
    search.dispatchEvent(new browser.Event('input', { bubbles: true }));
  });
  await act(() =>
    search.dispatchEvent(new browser.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true })),
  );
  assert.equal(calls[1]!.aborted, true);
  assert.equal(calls[2]!.params.keyword, 'needle');
  await act(() => calls[2]!.resolve(Array.from({ length: 30 }, (_, i) => item('New-' + i))));
  await act(() => calls[0]!.resolve([item('Stale-all')]));
  await act(() => calls[1]!.resolve([item('Stale-unread')]));
  assert.equal(host.querySelectorAll('[data-item]').length, 30);
  assert.doesNotMatch(host.textContent, /Stale/);
  await click('#scroll');
  await act(() => calls[3]!.reject(new Error('page two')));
  assert.equal(host.querySelector('[data-loading]'), null);
  await click('#scroll');
  assert.deepEqual(calls[4]!.params, calls[3]!.params);
  assert.equal(calls[4]!.params.pageIndex, 2);
  await act(() => calls[4]!.resolve([item('Page2')]));
  assert.match(host.textContent, /Page2/);
  await click('#already');
  await act(() => root.render(null));
  assert.equal(calls[5]!.aborted, true);
  assert.equal(releases, 1);
  await act(() => calls[5]!.resolve([item('AfterUnmount')]));
  assert.equal(host.textContent, '');
});
