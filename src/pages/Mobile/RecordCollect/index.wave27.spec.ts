import type { ComponentType, ReactNode } from 'react';
import type { SpecHarness } from '../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');

test('favorites search combines app scope with a case-insensitive literal keyword', async t => {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const favorites = [
    { appId: 'A', title: 'ALPHA one' },
    { appId: 'B', title: 'ALPHA two' },
    { appId: 'A', title: 'report draft' },
    { appId: 'B', title: 'Report final' },
    { appId: 'A', title: 'draft [1]' },
  ].map((item, index) => ({
    ...item,
    appName: `App ${item.appId}`,
    favoriteId: `favorite-${index}`,
    rowId: `row-${index}`,
  }));
  const styled = Object.assign((tag: ComponentType) => () => tag, { div: () => 'div' });
  const stubs: Record<string, unknown> = {
    'styled-components': styled,
    'antd-mobile': { Popup: ({ children }: { children: ReactNode }) => children },
    'ming-ui': { Icon: () => null, LoadDiv: () => null, SvgIcon: () => null },
    'src/api/favorite': { getAllFavorites: async () => favorites },
    'mobile/Record': { RecordInfoModal: () => null },
    'src/utils/project': { addBehaviorLog: () => {} },
    '../components/Back': () => null,
    '../components/SearchResultEmpty': () => h('div', null, '无结果'),
  };
  function load<T>(file: string): T {
    const code = transformFileSync(`${__dirname}/${file}.tsx`)?.code;
    assert.ok(code);
    const exportsObject = {};
    new Function('require', 'exports', '_l', code)(
      (name: string) => stubs[name] ?? require(name),
      exportsObject,
      (text: string) => text,
    );
    return exportsObject as T;
  }
  stubs['./SearchWrap'] = load<{ default: ComponentType }>('SearchWrap').default;
  const { default: RecordCollect } = load<{
    default: ComponentType<{
      match: { params: { projectId: string } };
    }>;
  }>('index');
  const titles = () => [...host.querySelectorAll('.recordTitle')].map(row => row.textContent);
  const chooseApp = async (name: string) => {
    await act(() =>
      host.querySelector('.filterWrap')?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true })),
    );
    await act(() => {
      const app = [...host.querySelectorAll('.appItem')].find(row => row.textContent === name);
      assert.ok(app);
      app.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
  };
  const search = (value: string) =>
    act(() => {
      const input = host.querySelector('input');
      assert.ok(input);
      const setter = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')?.set;
      assert.ok(setter);
      setter.call(input, value);
      input.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });

  await act(async () => root.render(h(RecordCollect, { match: { params: { projectId: 'project' } } })));
  await chooseApp('App A');
  assert.deepEqual(titles(), ['ALPHA one', 'report draft', 'draft [1]']);
  await search('ALPHA');
  assert.deepEqual(titles(), ['ALPHA one']);
  await search('report');
  assert.deepEqual(titles(), ['report draft']);
  await chooseApp('全部');
  assert.deepEqual(titles(), ['report draft', 'Report final']);
  await search('[');
  assert.deepEqual(titles(), ['draft [1]']);
});
