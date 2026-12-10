import type { ComponentType } from 'react';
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
const { transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');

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
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('clearing and removing company selections cannot submit empty or null options', async t => {
  const { browser, host, root } = mount(t);
  const NativeMessageChannel = globalThis.MessageChannel;
  const channels = new Set<MessageChannel>();
  // rc-select creates one-shot channels without closing their Node message ports.
  globalThis.MessageChannel = class extends NativeMessageChannel {
    constructor() {
      super();
      channels.add(this);
    }
  };
  t.after(() => {
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
    globalThis.MessageChannel = NativeMessageChannel;
  });
  const Icon = ({ icon, ...props }: { icon: string; className?: string; onClick?: () => void }) =>
    h('i', { ...props, 'data-icon': icon });
  const Select = load('ming-ui/antd-components/Select/Select.tsx', { '../../components/Icon': Icon });
  const Dropdown = load('ming-ui/components/Dropdown.tsx', {
    'ming-ui/antd-components/Select': Select,
    './Icon': Icon,
    './LoadDiv': () => null,
  });
  const Drop = load(relative('companyDrop.tsx'), {
    'ming-ui': { Dropdown, Icon },
    [source('utils/common')]: { browserIsMobile: () => false },
  });
  type ExtraData = Record<string, string | string[]>;
  const submissions: Array<{ extraDatas: string }> = [];
  const Create = load(
    relative('../register/container/create/index.tsx'),
    {
      [source('pages/AuthService/components/companyDrop')]: Drop,
      [source('api/fixedData.js')]: {
        loadExtraDatas: async () => [
          {
            id: 'x',
            name: 'Choice',
            type: 3,
            multiple: 1,
            required: 1,
            options: [
              { id: 'a', name: 'Alpha' },
              { id: 'b', name: 'Beta' },
            ],
          },
          { id: 'keep', name: 'Notes', type: 1, required: 1 },
        ],
        checkSensitive: async () => false,
      },
      [source('api/register')]: {
        createCompany: async (payload: { extraDatas: string }) => {
          submissions.push(payload);
          return { actionResult: 0 };
        },
      },
      [source('pages/AuthService/config.js')]: { ActionResult: { success: 1 } },
      [source('pages/AuthService/util.js')]: { registerSuc: () => {} },
      [source('utils/expression')]: { isEmail: () => false },
      [source('utils/pssId')]: { setPssId: () => {} },
      'ming-ui': { LoadDiv: () => null },
      './SelectCountry': () => null,
      './style': { Wrap: 'div', WrapConDp: 'div' },
    },
    { md: { global: { Config: { DefaultRegion: 'CN' } } }, getCurrentLangCode: () => 'en', location: browser.location },
  ) as ComponentType<{
    company: { companyName: string; extraDatas: ExtraData };
    updateCompany(update: { extraDatas: ExtraData }): void;
  }>;
  let selection: ExtraData = {};
  function Fixture() {
    const [company, setCompany] = React.useState({
      companyName: 'Test company',
      extraDatas: { keep: 'unchanged' } as ExtraData,
    });
    selection = company.extraDatas;
    return h(Create, { company, updateCompany: update => setCompany(current => ({ ...current, ...update })) });
  }
  await act(async () => root.render(h(Fixture)));
  async function click(selector: string) {
    const node = browser.document.querySelector<typeof host>(selector);
    assert.ok(node, selector);
    await act(async () => node.click());
  }
  async function choose(label: string) {
    if (host.querySelector('[role="combobox"]')?.getAttribute('aria-expanded') !== 'true') {
      const trigger = host.querySelector('.ant-select')!;
      await act(async () => trigger.dispatchEvent(new browser.MouseEvent('mousedown', { bubbles: true, button: 0 })));
    }
    const item = [...browser.document.querySelectorAll<typeof host>('.ant-select-item-option-content')].find(
      option => option.textContent === label,
    );
    assert.ok(item, label);
    await act(() => item.click());
  }
  await choose('Alpha');
  await choose('Beta');
  assert.deepEqual(selection, { keep: 'unchanged', x: ['a', 'b'] });
  const clear = browser.document.querySelector('.ant-select-clear');
  assert.ok(clear);
  await click('.ant-select-clear');
  assert.deepEqual(selection, { keep: 'unchanged' });
  await click('.createOrgBtn');
  assert.equal(submissions.length, 0);
  await choose('Alpha');
  await choose('Beta');
  await click('.itemT [data-icon="close"]');
  assert.deepEqual(selection, { keep: 'unchanged', x: ['b'] });
  await choose('Alpha');
  await click('.createOrgBtn');
  assert.equal(submissions.length, 1);
  assert.deepEqual(JSON.parse(submissions[0]!.extraDatas), [
    { id: 'x', value: ['b', 'a'] },
    { id: 'keep', value: 'unchanged' },
  ]);
});
