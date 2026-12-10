import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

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

for (const file of ['ChartDisplay', 'ViewDisplay']) {
  for (const wrapper of ['missing', 'adjustScreen', 'normal']) {
    test(`${file} cleans timers and only unregisters its own refresh (${wrapper})`, async t => {
      const { root, host, browser } = mount(t);
      if (wrapper !== 'missing') {
        const wrap = browser.document.createElement('div');
        wrap.id = 'componentsWrap';
        if (wrapper === 'adjustScreen') wrap.className = 'adjustScreen';
        browser.document.body.appendChild(wrap);
      }
      const timerCalls: number[] = [];
      const timers = new Map<number, () => void>();
      const Widget = load(
        `${file}.tsx`,
        {
          'react-redux': { connect: () => (component: unknown) => component },
          'ming-ui': { LoadDiv: () => h('span', { className: 'loading' }) },
          'statistics/Card': () => h('output', null, 'chart'),
          '../editWidget/view/Preview': { View: () => h('output', null, 'view') },
          'src/pages/customPage/components/editWidget/filter/util': { formatFiltersGroup: () => [] },
          'src/pages/customPage/redux/action.js': {},
          'src/pages/customPage/util': {},
        },
        {
          setTimeout(callback: () => void, delay: number) {
            timerCalls.push(delay);
            timers.set(timerCalls.length, callback);
            return timerCalls.length;
          },
          clearTimeout(id: number) {
            timers.delete(id);
          },
        },
      );
      const setting = { id: 'widget', value: 'chart', config: { objectId: 'object' } };
      const props = {
        widget: setting,
        setting,
        filterComponents: [],
        loadFilterComponentCount: 0,
        linkageFiltersGroup: {},
      };
      const render = (...keys: string[]) => act(async () => root.render(keys.map(key => h(Widget, { ...props, key }))));
      const getRefresh = () => Reflect.get(browser, 'refresh-object') as (() => void) | undefined;

      await render('old');
      assert.ok(host.querySelector('output'));
      const oldRefresh = getRefresh();
      assert.ok(oldRefresh);
      await act(async () => oldRefresh());
      assert.deepEqual(timerCalls, [100]);

      await render('old', 'new');
      const newRefresh = getRefresh();
      assert.ok(newRefresh);
      assert.notEqual(newRefresh, oldRefresh);
      await render('new');
      assert.equal(timers.size, 0);
      assert.equal(getRefresh(), newRefresh);
      await act(async () => newRefresh());
      assert.equal(timers.size, 1);
      await render();
      assert.equal(timers.size, 0);
      assert.equal(getRefresh(), undefined);
    });
  }
}
