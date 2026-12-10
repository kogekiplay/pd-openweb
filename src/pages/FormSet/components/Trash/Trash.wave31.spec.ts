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

test('trash renders missing, ordinary and SVG icons and can restore the missing-icon action', async t => {
  const { root, host } = mount(t);
  const rows = [
    { btnId: 'missing', name: 'No icon', iconUrl: '/unexpected.svg', isAllView: 1 },
    { btnId: 'ordinary', name: 'Ordinary', icon: 'star', iconUrl: '/not-used.svg', isAllView: 1 },
    { btnId: 'svg', name: 'SVG', icon: 'custom_svg', iconUrl: '/actual.svg', isAllView: 1 },
  ];
  const restores: unknown[] = [];
  let changes = 0;
  const passthrough = ({ children }: { children: import('react').ReactNode }) => h('div', null, children);
  const Trash = load('index.tsx', {
    'ming-ui': {
      Dialog: passthrough,
      ScrollView: passthrough,
      LoadDiv: () => null,
      UserHead: () => null,
      Icon: ({ icon, onClick }: { icon: string; onClick?: () => void }) => h('button', { 'data-icon': icon, onClick }),
      SvgIcon: ({ url }: { url: string }) => h('i', { 'data-svg': url }),
    },
    'ming-ui/antd-components': { Tooltip: passthrough },
    'src/pages/workflow/components/Search': () => null,
    'src/api/worksheet': {
      getWorksheetBtns: () => Promise.resolve(rows.filter(row => row.btnId !== 'missing' || !restores.length)),
      optionWorksheetBtn(data: unknown) {
        restores.push(data);
        return Promise.resolve(true);
      },
    },
  });
  await act(async () =>
    root.render(h(Trash, { appId: 'app', worksheetId: 'sheet', views: [], onChange: () => changes++ })),
  );
  const rendered = [...host.querySelectorAll('.trashLi')];
  assert.deepEqual(
    rendered.map(row => row.querySelector('.name')?.textContent),
    ['No icon', 'Ordinary', 'SVG'],
  );
  assert.ok(rendered[0]!.querySelector('[data-icon="custom_actions"]'));
  assert.ok(rendered[1]!.querySelector('[data-icon="star"]'));
  assert.ok(rendered[2]!.querySelector('[data-svg="/actual.svg"]'));
  assert.equal(host.querySelectorAll('[data-icon="reply1"]').length, 3);
  await act(async () =>
    rendered[0]!.querySelector<import('happy-dom').HTMLElement>('button[data-icon="reply1"]')!.click(),
  );
  assert.deepEqual(restores, [{ appId: 'app', worksheetId: 'sheet', btnId: 'missing', viewId: '', optionType: 11 }]);
  assert.equal(changes, 1);
  assert.equal(host.querySelectorAll('.trashLi').length, 2);
});
