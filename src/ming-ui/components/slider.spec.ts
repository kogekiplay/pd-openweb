const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const fs: typeof import('node:fs') = require('node:fs');
const parser: typeof import('@babel/parser') = require('@babel/parser');
const { transformFileSync, transformSync } = require('../../../scripts/spec-harness.ts');

// Extract the actual pure formatter declaration, without loading the unrelated UI/API module graph.
const controlSource = fs.readFileSync(path.join(__dirname, '../../utils/control.ts'), 'utf8');
const controlAst = parser.parse(controlSource, { sourceType: 'module', plugins: ['typescript'] });
const formatterDeclaration = controlAst.program.body.find(
  statement =>
    statement.type === 'ExportNamedDeclaration' &&
    statement.declaration?.type === 'VariableDeclaration' &&
    statement.declaration.declarations.some(
      declaration => declaration.id.type === 'Identifier' && declaration.id.name === 'formatNumberFromInput',
    ),
);
assert.ok(
  formatterDeclaration &&
    typeof formatterDeclaration.start === 'number' &&
    typeof formatterDeclaration.end === 'number',
);
const formatterCode = transformSync(controlSource.slice(formatterDeclaration.start, formatterDeclaration.end), {
  filename: 'actual-slider-formatter.ts',
  plugins: ['@babel/plugin-transform-modules-commonjs'],
}).code;
const formatterModule: { exports: unknown } = { exports: {} };
new Function('module', 'exports', formatterCode)(formatterModule, formatterModule.exports);
const actualFormatter = (formatterModule.exports as { formatNumberFromInput(value: string, flag: boolean): string })
  .formatNumberFromInput;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { test }: typeof import('node:test') = require('node:test');

test('native Slider and InputNumber retain scale, dynamic colors, deferred commits and refs', async () => {
  const browser = new Window();
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    HTMLElement: browser.HTMLElement,
    Element: browser.Element,
    Node: browser.Node,
    SVGElement: browser.SVGElement,
    ResizeObserver: browser.ResizeObserver,
    ShadowRoot: browser.ShadowRoot,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { act, createElement }: typeof import('react') = require('react');
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const { Slider: AntdSlider, InputNumber }: typeof import('antd') = require('antd');
  const compiled = transformFileSync(path.join(__dirname, 'Slider.tsx'))?.code;
  assert.ok(compiled);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', compiled)(module, module.exports, (name: string) => {
    if (name === 'antd') return { Slider: AntdSlider, InputNumber };
    if (name === 'src/utils/common') return { browserIsMobile: () => false };
    if (name === 'src/utils/control') return { formatNumberFromInput: actualFormatter };
    return require(name);
  });
  const { default: Slider } = module.exports as { default: import('react').ComponentType<Record<string, unknown>> };
  const root = createRoot(document.body);
  const changes: unknown[] = [];
  const onChange = (value: unknown) => changes.push(value);
  let registered: { handleFocus(): void; handleBlur(): void } | undefined;
  const registerCell = (handle: NonNullable<typeof registered>) => {
    registered = handle;
  };
  const render = (props: Record<string, unknown>) =>
    act(() => root.render(createElement(Slider, { onChange, registerCell, ...props })));
  const input = () => {
    const node = browser.document.querySelector<import('happy-dom').HTMLInputElement>('.ant-input-number-input');
    assert.ok(node);
    return node;
  };
  const handle = () => {
    const node = browser.document.querySelector<import('happy-dom').HTMLElement>('[role="slider"]');
    assert.ok(node);
    return node;
  };
  async function type(value: string) {
    const setter = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')?.set;
    assert.ok(setter);
    await act(() => {
      Reflect.apply(setter, input(), [value]);
      input().dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
  }
  async function arrow(key: string) {
    for (const name of ['keydown', 'keyup']) {
      await act(() => {
        const event = new browser.KeyboardEvent(name, { key, bubbles: true, cancelable: true });
        Object.defineProperty(event, 'keyCode', { value: key === 'ArrowRight' ? 39 : 37 });
        handle().dispatchEvent(event);
      });
    }
  }
  async function mouse(target: import('happy-dom').EventTarget, name: string, x: number) {
    await act(() => {
      const event = new browser.MouseEvent(name, { clientX: x, bubbles: true, cancelable: true });
      Object.defineProperties(event, { pageX: { value: x }, pageY: { value: 0 } });
      target.dispatchEvent(event);
    });
  }
  try {
    await render({
      value: 0.25,
      min: 0,
      max: 1,
      step: 0.05,
      showAsPercent: true,
      liveUpdate: false,
      itemcolor: {
        type: 2,
        colors: [
          { key: 0.3, value: 'var(--color-success)' },
          { key: 1, value: 'var(--color-primary)' },
        ],
      },
      itemnames: [{ key: 0.3, value: 'Threshold' }],
    });
    assert.equal(input().value, '25');
    assert.equal(handle().getAttribute('aria-valuenow'), '25');
    assert.equal(document.querySelector('.ant-slider-mark')?.textContent, 'Threshold');
    const track = browser.document.querySelector<import('happy-dom').HTMLElement>('.ant-slider-track');
    assert.equal(track?.style.backgroundColor, 'var(--color-success)');
    assert.ok(registered);
    await act(() => registered?.handleFocus());
    assert.equal(browser.document.activeElement, input());
    await type('45');
    assert.deepEqual(changes, []);
    assert.equal(handle().getAttribute('aria-valuenow'), '45');
    await act(() => registered?.handleBlur());
    assert.deepEqual(changes, [0.45]);
    await arrow('ArrowRight');
    assert.equal(changes.at(-1), 0.5);
    await type('');
    assert.equal(changes.at(-1), 0.5);
    await act(() => {
      input().focus();
      registered?.handleBlur();
    });
    assert.equal(changes.at(-1), '');

    await render({ value: 10, step: 5 });
    await arrow('ArrowRight');
    assert.equal(changes.at(-1), '15');
    await type('102');
    assert.equal(changes.at(-1), 100);
    await render({ value: '', itemnames: '', itemcolor: 'var(--color-primary)' });
    assert.equal(input().value, '');
    await render({ value: 20, disabled: true });
    assert.equal(document.querySelector('.ant-input-number-input'), null);
    assert.equal(handle().getAttribute('aria-disabled'), 'true');

    for (const liveUpdate of [true, false]) {
      changes.length = 0;
      const start = liveUpdate ? 25 : 30;
      await render({ value: start, triggerWhenMove: true, liveUpdate });
      const slider = handle().closest('.ant-slider');
      assert.ok(slider);
      slider.getBoundingClientRect = () => new browser.DOMRect(0, 0, 100, 10);
      await mouse(handle(), 'mousedown', start);
      await mouse(browser.document, 'mousemove', 40);
      assert.equal(handle().getAttribute('aria-valuenow'), '40');
      assert.deepEqual(changes, liveUpdate ? ['40'] : []);
      await mouse(browser.document, 'mouseup', 40);
      assert.deepEqual(changes, ['40']);
    }
  } finally {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  }
});
