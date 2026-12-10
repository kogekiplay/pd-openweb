import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { spawnSync }: typeof import('node:child_process') = require('node:child_process');
const { test }: typeof import('node:test') = require('node:test');
const { MessageChannel }: typeof import('node:worker_threads') = require('node:worker_threads');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../scripts/spec-harness.ts');
const root = path.resolve(__dirname, '../../..');

function publicContracts() {
  const temporary = fs.mkdtempSync(path.join(root, 'node_modules/.cache/hap-dropdown-contract-'));
  const source = `import Dropdown, { type DropdownItem, type DropdownProps } from '${root}/src/ming-ui/components/Dropdown';
import merchantInvoice from '${root}/src/api/merchantInvoice';
import worksheetSetting from '${root}/src/api/worksheetSetting';
// @ts-expect-error API IDs follow the actual string protocol.
merchantInvoice.getTaxInfoForDropdownList({ projectId: 5 });
// @ts-expect-error Untyped results require response validation before use.
merchantInvoice.getSimpleInvoiceProducts({ taxNo: 'tax' }).then(value => value.map(x => x));
// @ts-expect-error Settings are opaque before decoding.
worksheetSetting.getInvoiceSetting({ worksheetId: 'sheet' }).then(value => value.taxNo);
// @ts-expect-error Save scene flags must be booleans.
worksheetSetting.saveInvoiceSetting({ taxNo: 'tax', scenes: { payment: 5 } });
const opaque: DropdownItem = { value: { id: 'opaque' }, text: 'Opaque' };
const defaults: DropdownProps = {
  data: [opaque],
  onChange: value => {
    // @ts-expect-error Unspecified dropdown values are unknown, never any.
    value.id;
  },
};
const typed: DropdownProps<number, { value?: number; text?: string; custom?: boolean }> = {
  data: [{ value: 1, text: 'One', custom: true }],
  onChange: value => {
    const result: number | undefined = value;
    void result;
  },
};
const missing: DropdownProps<number> = {
  // @ts-expect-error Clearing a dropdown can emit undefined.
  onChange: (value: number) => { void value; },
};
export const inferred = <Dropdown data={[{ value: 1, text: 'One', extra: true }]} value={1}
  onChange={value => { const n: number | undefined = value; void n; }}
  renderItem={item => { const extra: boolean = item.extra; void extra; return item.text; }} />;
export const inferredOpaque = <Dropdown data={[{ value: { id: 'opaque' }, text: 'Opaque' }]} value={{ id: 'opaque' }}
  onChange={value => { const id: string | undefined = value?.id; void id; }} />;
export const noModel = <Dropdown onChange={value => {
  // @ts-expect-error An unspecified component value must remain unknown.
  value.id;
}} />;
export const grouped = <Dropdown<number, { value: number; text: string; extra: boolean }>
  data={[[{ value: 1, text: 'One', extra: true }], { value: 2, text: 'Two', extra: false }]}
  onChange={value => { const n: number | undefined = value; void n; }}
  renderItem={item => { const b: boolean = item.extra; void b; return item.text; }} />;
const wrongChildren: DropdownItem<number> = {
  // @ts-expect-error Nested choices follow the same value model.
  children: [{ value: 'wrong' }],
};
void wrongChildren;
void Dropdown; void defaults; void typed; void missing;
`;
  try {
    const file = path.join(temporary, 'contract.tsx');
    fs.writeFileSync(file, source);
    fs.writeFileSync(
      path.join(temporary, 'styles.d.ts'),
      `declare module '*.less';\ndeclare module 'ming-ui' {
  export const Icon: typeof import('${root}/src/ming-ui/components/Icon').default;
}\n`,
    );
    fs.writeFileSync(
      path.join(temporary, 'tsconfig.json'),
      JSON.stringify({
        extends: path.join(root, 'tsconfig.strict.json'),
        compilerOptions: { types: [], rootDir: root, noEmit: true },
        include: [file, path.join(temporary, 'styles.d.ts'), path.join(root, 'types/global.d.ts')],
        exclude: [],
      }),
    );
    const result = spawnSync(
      process.execPath,
      [
        path.join(root, 'node_modules/@typescript/native/bin/tsc'),
        '-p',
        path.join(temporary, 'tsconfig.json'),
        '--pretty',
        'false',
      ],
      { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
    );
    assert.equal(result.signal, null);
    assert.equal(result.error, undefined);
    assert.ok(result.status === 0 || result.status === 1);
    const headers = result.stdout.split('\n').filter(line => /^\S.*error TS\d+:/.test(line));
    assert.ok(result.status === 0 || headers.length > 0, result.stdout + result.stderr);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(headers, [], result.stdout + result.stderr);
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

function loadUI(file: string, dependencies: Record<string, unknown>) {
  const source = harness.transformFileSync(path.join(root, file), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(source?.code);
  const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
  new Function('module', 'exports', 'require', source.code)(
    moduleLike,
    moduleLike.exports,
    (request: string) => dependencies[request] ?? (request.endsWith('.less') ? {} : require(request)),
  );
  return moduleLike.exports;
}

test('public Dropdown generic inference and errors remain strict', publicContracts);

test('Dropdown renders native Select and round-trips original option values', async () => {
  const browser = new Window();
  const { document } = browser;
  const channels: InstanceType<typeof MessageChannel>[] = [];
  const originalMessageChannel: unknown = Reflect.get(globalThis, 'MessageChannel');
  Object.assign(globalThis, {
    window: browser,
    document,
    _l: (text: string) => text,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    ResizeObserver: browser.ResizeObserver,
    // Select schedules popup updates through MessageChannel. Node keeps the ports alive after unmount.
    MessageChannel: class extends MessageChannel {
      constructor() {
        super();
        channels.push(this);
      }
    },
    getComputedStyle: browser.getComputedStyle.bind(browser),
    requestAnimationFrame: browser.requestAnimationFrame.bind(browser),
    cancelAnimationFrame: browser.cancelAnimationFrame.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { act, createElement }: typeof import('react') = require('react');
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const { ConfigProvider }: typeof import('antd') = require('antd');
  const Icon = ({ icon }: { icon: string }) => createElement('i', { 'data-icon': icon });
  const LoadDiv = () => createElement('span', { 'data-loading': true });
  const Select = loadUI('src/ming-ui/antd-components/Select/Select.tsx', { '../../components/Icon': Icon });
  const { default: Dropdown } = loadUI('src/ming-ui/components/Dropdown.tsx', {
    'ming-ui/antd-components/Select': Select,
    './Icon': Icon,
    './LoadDiv': LoadDiv,
  }) as { default: import('react').ComponentType<Record<string, unknown>> };

  const host = document.createElement('div');
  document.body.appendChild(host);
  const reactRoot = createRoot(host as unknown as HTMLElement);
  const theme = { token: { motion: false } };
  const render = (props: Record<string, unknown>, key = 'dropdown') =>
    act(async () =>
      reactRoot.render(createElement(ConfigProvider, { theme }, createElement(Dropdown, { key, ...props }))),
    );

  const popup = () => {
    const current = document.querySelector<import('happy-dom').HTMLElement>(
      '.ant-select-dropdown:not(.ant-select-dropdown-hidden)',
    );
    assert.ok(current);
    return current;
  };
  const option = (label: string) => {
    const current = [...popup().querySelectorAll<import('happy-dom').HTMLElement>('.ant-select-item-option')].find(
      entry => entry.textContent?.trim() === label,
    );
    assert.ok(current, label);
    return current;
  };
  const open = async () => {
    const select = host.querySelector('.ant-select-content');
    assert.ok(select);
    await act(async () => {
      select.dispatchEvent(new browser.MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
    });
  };
  const search = async (text: string) => {
    const input = popup().querySelector<import('happy-dom').HTMLInputElement>('input');
    assert.ok(input);
    const setValue = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')?.set;
    assert.ok(setValue);
    await act(async () => {
      setValue.call(input, text);
      input.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
  };

  try {
    const opaque = { id: 'opaque' };
    const opaqueOption = Object.freeze({
      value: opaque,
      text: createElement('b', null, 'Opaque'),
      searchText: 'alias',
    });
    const data = [
      [
        { value: '', text: 'Empty' },
        { value: false, text: 'False' },
      ],
      [
        { value: 0, text: 'Zero', icon: 'zero', iconAtEnd: true, title: 'Heading' },
        opaqueOption,
        { value: 'hidden', text: 'Hidden' },
        { value: 'tip', text: 'Tip', isTip: true },
        { value: 'disabled', text: 'Disabled', disabled: true },
      ],
    ];
    const emitted: unknown[] = [];
    const onChange = (value: unknown) => emitted.push(value);
    await render({ value: '', data: [{ value: 'a', text: 'Alpha' }], border: true });
    assert.equal(host.querySelector('.ant-select-placeholder')?.textContent, '请选择');
    assert.ok(host.querySelector('.ming.Dropdown.Dropdown--border.ant-select-outlined'));
    for (const [value, text] of [
      [false, 'False'],
      ['', 'Empty'],
      [0, 'Zero'],
      [opaque, 'Opaque'],
    ] as const) {
      await render({ value, data });
      assert.equal(host.querySelector('.Dropdown--border'), null);
      assert.equal(host.querySelector('.ant-select-content')?.textContent, text);
    }
    assert.ok(host.querySelector('.ant-select-content b'));
    await render({
      data,
      value: { ...opaque },
      renderTitle: () => 'Missing title',
      renderError: () => 'Missing error',
    });
    assert.equal(host.querySelector('.ant-select-content')?.textContent, 'Missing error');
    await render({ data, value: 0, renderValue: 'Selected {{value}}' });
    assert.equal(host.querySelector('.ant-select-content')?.textContent, 'Selected Zero');

    const menuProps = {
      data,
      onChange,
      selectClose: false,
      border: true,
      openSearch: true,
      hiddenValue: ['hidden'],
      menuStyle: { width: 260 },
      menuClass: 'custom-menu',
      maxHeight: 180,
      cancelAble: true,
      children: createElement('span', { 'data-extra': true }, 'Additional content'),
      searchNull: () => 'Nothing found',
    };
    await render(menuProps);
    await open();
    assert.equal(host.contains(popup()), false);
    assert.ok(popup().classList.contains('custom-menu'));
    assert.equal(popup().style.width, '260px');
    assert.ok(popup().querySelector('[data-extra]'));
    assert.equal(popup().querySelectorAll('.ant-select-item-option .ant-divider').length, 1);
    assert.equal(option('Heading').getAttribute('aria-disabled'), 'true');
    assert.equal(option('Zero').querySelector('[data-icon]')?.getAttribute('data-icon'), 'zero');
    assert.doesNotMatch(popup().textContent ?? '', /Hidden/);
    for (const label of ['Heading', 'Tip', 'Disabled', 'False', 'Empty']) await act(async () => option(label).click());
    assert.deepEqual(emitted, [false, '']);
    await search('  ALIAS  ');
    assert.equal(option('Opaque').textContent, 'Opaque');
    await act(async () => option('Opaque').click());
    assert.equal(emitted[2], opaque);
    assert.equal(opaqueOption.value, opaque);
    assert.ok(popup().querySelector('input'));
    await search('no-match');
    assert.match(popup().textContent ?? '', /Nothing found/);

    await render({ data, value: 0, cancelAble: true, onChange }, 'clear');
    const clear = host.querySelector<import('happy-dom').HTMLElement>('.ant-select-clear');
    assert.ok(clear);
    await act(async () => {
      clear.click();
    });
    assert.deepEqual(emitted, [false, '', opaque, undefined]);
    assert.equal(
      host.querySelector('.ant-select-content')?.textContent,
      'Zero',
      'controlled value survives a clear request',
    );
    await render({ data, cancelAble: true });
    assert.equal(host.querySelector('.ant-select-placeholder')?.textContent, '请选择');

    const searches: unknown[] = [];
    const visibility: unknown[] = [];
    const remoteProps = {
      data,
      onChange,
      openSearch: true,
      onSearch: (query?: string) => searches.push(query),
      onVisibleChange: (visible: boolean) => visibility.push(visible),
    };
    await render(remoteProps, 'remote');
    await open();
    await search('  server term  ');
    assert.equal(option('Empty').textContent, 'Empty', 'remote results bypass local filtering');
    await act(async () => option('Empty').click());
    assert.deepEqual(searches, ['', 'server term']);
    assert.deepEqual(visibility, [true, false]);
    await render({ popupVisible: true, itemLoading: true }, 'loading');
    assert.ok(popup().querySelector('[data-loading]'));
    await render({ disabled: true, popupVisible: true, data, value: 0, cancelAble: true, onChange }, 'disabled');
    assert.ok(host.querySelector('.Dropdown.disabled'));
    assert.equal(host.querySelector('.ant-select-clear'), null);
  } finally {
    await act(async () => reactRoot.unmount());
    await browser.happyDOM.close();
    for (const { port1, port2 } of channels) {
      port1.close();
      port2.close();
    }
    Reflect.set(globalThis, 'MessageChannel', originalMessageChannel);
  }
});
