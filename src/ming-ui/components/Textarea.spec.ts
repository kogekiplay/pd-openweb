import type { HTMLElement as BrowserElement, HTMLTextAreaElement as BrowserTextarea } from 'happy-dom';
import type { ComponentType, FocusEvent } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { after, test }: typeof import('node:test') = require('node:test');
const { createRequire }: typeof import('node:module') = require('node:module');
const { Window }: typeof import('happy-dom') = require('happy-dom');

process.env['NODE_ENV'] = 'development';
const browser = new Window();
Object.assign(globalThis, {
  window: browser,
  document: browser.document,
  HTMLElement: browser.HTMLElement,
  SVGElement: browser.SVGElement,
  ResizeObserver: browser.ResizeObserver,
  getComputedStyle: browser.getComputedStyle.bind(browser),
  IS_REACT_ACT_ENVIRONMENT: true,
  safeParse: JSON.parse,
});

const { resolveSpecTarget, transformFileSync }: import('../../../scripts/spec-harness.ts').SpecHarness = require(
  '../../../scripts/spec-harness.ts',
);
const { act, createElement }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { StyleSheetManager }: typeof import('styled-components') = require('styled-components');
const {
  default: shouldForwardProp,
}: { default: (propName: string, target: unknown) => boolean } = require('../../common/shouldForwardProp');

interface TextareaProps {
  value?: string;
  defaultValue?: string;
  manualRef?: (node: BrowserTextarea | null) => void;
  onChange?: (value: string) => void;
  onFocus?: (event: FocusEvent<BrowserTextarea>) => void;
}

const { default: Textarea }: { default: ComponentType<TextareaProps> } = require('./Textarea.tsx');

function load<Exports>(file: string, dependencies: Record<string, unknown>): Exports {
  const filename = resolveSpecTarget(file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const moduleLike = { exports: {} };
  const localRequire = createRequire(filename);
  new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, (request: string) =>
    Object.hasOwn(dependencies, request) ? dependencies[request] : localRequire(request),
  );
  return moduleLike.exports as Exports;
}

type Widget = ComponentType<Record<string, unknown>>;
const widgetPath = 'src/components/Form/DesktopForm/widgets';
const { default: TextWidget } = load<{ default: Widget }>(`${widgetPath}/Textarea/index.tsx`, {
  'ming-ui': { Textarea },
  'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js': { ADD_EVENT_ENUM: { FOCUS: '4' } },
  'src/pages/widgetConfig/widgetSetting/components/WidgetSecurity/util': {},
  '../../../core/useFormEventManager': { useWidgetEvent: () => undefined },
  '../../../retryableFormWidget': { __esModule: true, default: () => null },
});

const { getCheckAndOther } = load<{ getCheckAndOther: (value?: string) => { checkIds: string[]; otherValue: string } }>(
  'src/components/Form/core/utils.ts',
  {
    'worksheet/constants/enum': {},
    'src/pages/Role/PortalCon/tabCon/util-pure.js': {},
    'src/pages/widgetConfig/config/widget': {},
    'src/pages/widgetConfig/util': {},
    'src/utils/common': {},
    'src/utils/control': {},
    'src/utils/recordRead': {},
    'src/utils/subListStoreTypes': {},
    './config': {},
    './formUtils/valueBoundary': {},
  },
);
const { default: OtherInput } = load<{ default: Widget }>(`${widgetPath}/Checkbox/OtherInput.tsx`, {
  'ming-ui': { Textarea },
  '../../../core/utils': { getCheckAndOther },
});

function mount<Props extends object>(Component: ComponentType<Props>) {
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as Element);

  return {
    container,
    async render(props: Props) {
      await act(() => {
        root.render(createElement(StyleSheetManager, { shouldForwardProp }, createElement(Component, props)));
      });
    },
    field() {
      const textarea = container.querySelector<BrowserTextarea>('textarea');
      assert.ok(textarea);
      return textarea;
    },
    async close() {
      await act(() => root.unmount());
      container.remove();
    },
  };
}

function nativeValue(field: BrowserTextarea, value: string) {
  const setter = Object.getOwnPropertyDescriptor(browser.HTMLTextAreaElement.prototype, 'value')?.set;
  assert.ok(setter);
  setter.call(field, value);
}

async function input(field: BrowserTextarea, value: string) {
  await act(() => {
    nativeValue(field, value);
    field.dispatchEvent(new browser.InputEvent('input', { bubbles: true }));
  });
}

after(async () => browser.happyDOM.close());

for (const enumDefault of [2, 1]) {
  test(`DesktopForm text mode ${enumDefault} retains its value on click and focus`, async () => {
    const view = mount(TextWidget);
    const changes: string[] = [];
    const blurs: string[][] = [];
    const events: string[] = [];
    const props = {
      enumDefault,
      controlId: 'backend-name',
      recordId: 'first',
      value: '仙工调度系统-复制',
      onChange: (value: string) => changes.push(value),
      onBlur: (...values: string[]) => blurs.push(values),
      triggerCustomEvent: (event: string) => events.push(event),
    };

    try {
      await view.render(props);
      const field = view.field();
      assert.equal(field.value, props.value);
      const display = view.container.querySelector<BrowserElement>('.customFormTextareaBox');
      assert.ok(display);
      await act(() => display.click());
      assert.equal(browser.document.activeElement, field);
      assert.equal(field.value, props.value);
      assert.deepEqual(events, ['4']);
      await act(() => field.blur());
      assert.deepEqual(changes, []);
      assert.deepEqual(blurs, [[props.value, props.value]]);

      await act(() => field.focus());
      assert.equal(field.value, props.value);
      await input(field, '  新名称  ');
      assert.equal(field.value, '  新名称  ');
      assert.deepEqual(changes, []);
      await act(() => field.blur());
      assert.equal(field.value, '新名称');
      assert.deepEqual(changes, ['新名称']);
      assert.deepEqual(blurs.at(-1), [props.value, '新名称']);

      await act(() => field.focus());
      await input(field, '未保存草稿');
      await view.render({ ...props, recordId: 'second' });
      assert.equal(field.value, props.value, 'A record-only change must discard the previous draft');
      await view.render({ ...props, recordId: 'second', value: '规则更新' });
      assert.equal(field.value, '规则更新');
      await view.render({ ...props, recordId: 'third', value: '首行\n次行' });
      assert.equal(field.value, enumDefault === 2 ? '首行 次行' : '首行\n次行');
      await view.render({ ...props, enumDefault: enumDefault === 2 ? 1 : 2, recordId: 'third', value: '首行\n次行' });
      assert.equal(field.value, enumDefault === 2 ? '首行\n次行' : '首行 次行');

      Object.assign(browser, { isChrome: true });
      await act(() => {
        field.dispatchEvent(new browser.CompositionEvent('compositionstart', { bubbles: true }));
        nativeValue(field, '输入法');
        field.dispatchEvent(new browser.CompositionEvent('compositionend', { bubbles: true }));
      });
      assert.equal(field.value, '输入法');
      assert.deepEqual(changes, ['新名称', '输入法']);
    } finally {
      Object.assign(browser, { isChrome: false });
      await view.close();
    }
  });
}

test('DesktopForm only adjusts mismatched display heights and keeps the height on focus', async () => {
  const view = mount(TextWidget);
  const props = { enumDefault: 1, controlId: 'backend-name', value: '内容' };

  try {
    await view.render(props);
    const field = view.field();
    const display = view.container.querySelector<BrowserElement>('.customFormTextareaBox');
    assert.ok(display);
    const initialHeight = field.style.height;
    let displayHeight = 92;
    display.getBoundingClientRect = () => new browser.DOMRect(0, 0, 220, displayHeight);
    field.getBoundingClientRect = () => new browser.DOMRect(0, 0, 220, 90);
    const waitForHeightSync = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

    await view.render({ ...props, recordId: 'near-match' });
    await waitForHeightSync();
    assert.equal(field.style.height, initialHeight);

    displayHeight = 108;
    await view.render({ ...props, recordId: 'mismatch' });
    await waitForHeightSync();
    assert.equal(field.style.height, '108px');
    await act(() => display.click());
    assert.equal(browser.document.activeElement, field);
    assert.equal(field.style.height, '108px');
  } finally {
    await view.close();
  }
});

test('Checkbox OtherInput preserves its value on focus and follows external values', async () => {
  const view = mount(OtherInput);
  const changes: string[] = [];
  const values: string[] = [];
  const props = {
    value: '["selected","other:原值"]',
    options: [{ key: 'selected' }, { key: 'other' }],
    onChange: (value: string) => changes.push(value),
    changeValue: (value: string) => values.push(value),
  };

  try {
    await view.render(props);
    const field = view.field();
    await act(() => field.focus());
    assert.equal(browser.document.activeElement, field);
    assert.equal(field.value, '原值');
    assert.deepEqual(changes, []);
    await view.render({ ...props, value: JSON.stringify(['selected', 'other:外部\r\n更新']) });
    assert.equal(field.value, '外部 更新');

    await input(field, '  新选项  ');
    assert.equal(field.value, '  新选项  ');
    assert.deepEqual(changes, ['["selected","other:新选项"]']);
    assert.deepEqual(values, ['新选项']);

    Object.assign(browser, { isChrome: true });
    await act(() => {
      field.dispatchEvent(new browser.CompositionEvent('compositionstart', { bubbles: true }));
    });
    await input(field, '  输入法  ');
    assert.equal(field.value, '  输入法  ');
    assert.equal(changes.length, 1);
    await act(() => {
      field.dispatchEvent(new browser.CompositionEvent('compositionend', { bubbles: true }));
    });
    assert.deepEqual(changes, ['["selected","other:新选项"]', '["selected","other:输入法"]']);
    assert.deepEqual(values, ['新选项', '输入法']);
  } finally {
    Object.assign(browser, { isChrome: false });
    await view.close();
  }
});

test('ming-ui Textarea preserves legacy ref writes on focus and still honors value and defaultValue', async () => {
  const view = mount(Textarea);
  const manualRef = { current: null as BrowserTextarea | null };
  const changes: string[] = [];
  const focusValues: string[] = [];
  const props = {
    manualRef: (node: BrowserTextarea | null) => {
      manualRef.current = node;
    },
    onChange: (value: string) => changes.push(value),
    onFocus: (event: FocusEvent<BrowserTextarea>) => focusValues.push(event.currentTarget.value),
  };

  try {
    await view.render(props);
    const field = view.field();
    const node = manualRef.current;
    assert.ok(node);
    assert.equal(node, field);
    node.value = 'legacy';
    await act(() => field.focus());
    assert.equal(field.value, 'legacy');
    assert.deepEqual(focusValues, ['legacy']);
    assert.deepEqual(changes, []);

    await input(field, 'uncontrolled input');
    assert.equal(field.value, 'uncontrolled input');
    await view.render({ ...props, defaultValue: 'new default' });
    assert.equal(field.value, 'new default');
    await view.render({ ...props, defaultValue: 'another default' });
    assert.equal(field.value, 'another default');

    await view.render({ ...props, value: 'controlled', defaultValue: 'ignored default' });
    assert.equal(field.value, 'controlled');
    await input(field, 'controlled input');
    assert.equal(field.value, 'controlled');
    assert.deepEqual(changes, ['uncontrolled input', 'controlled input']);
    await view.render({ ...props, value: 'updated controlled' });
    assert.equal(field.value, 'updated controlled');
  } finally {
    await view.close();
  }
});
