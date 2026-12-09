const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');

process.env['NODE_ENV'] = 'development';
const browser = new Window();
Object.assign(globalThis, {
  window: browser,
  document: browser.document,
  HTMLElement: browser.HTMLElement,
  getComputedStyle: browser.getComputedStyle.bind(browser),
  IS_REACT_ACT_ENVIRONMENT: true,
});
require.extensions['.less'] = () => {};
require('../../../scripts/spec-harness.ts');
const { act, createElement }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const {
  default: Switch,
}: { default: import('react').ComponentType<Record<string, unknown>> } = require('./Switch.tsx');

test('Switch keyboard and pointer activation share the historical callback contract', async () => {
  const root = createRoot(document.body);
  const value = { id: 'switch' };
  const calls: unknown[][] = [];
  const onClick = (...args: unknown[]) => calls.push(args);
  const render = (props: Record<string, unknown> = {}) =>
    act(() => {
      root.render(createElement(Switch, { value, onClick, text: 'Toggle', ...props }));
    });
  const label = () => {
    const node = browser.document.querySelector<import('happy-dom').HTMLButtonElement>('button[role="switch"]');
    assert.ok(node);
    return node;
  };
  const keyDown = async (key: string, { repeat = false, descendant = false } = {}) => {
    const target = descendant ? label().querySelector('.ant-switch-inner') : label();
    assert.ok(target);
    const event = new browser.KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true });
    await act(() => {
      target.dispatchEvent(event);
    });
    return event.defaultPrevented;
  };

  try {
    await render({ defaultChecked: true });
    assert.equal(label().getAttribute('role'), 'switch');
    assert.equal(label().getAttribute('aria-checked'), 'true');
    assert.equal(label().getAttribute('aria-disabled'), null);
    assert.equal(label().tabIndex, 0);
    assert.equal(await keyDown('Tab'), false);
    assert.equal(await keyDown('Enter', { descendant: true }), false);
    assert.deepEqual(calls, []);
    assert.equal(await keyDown(' '), true);
    assert.deepEqual(calls, [[false, value]]);
    assert.equal(label().getAttribute('aria-checked'), 'false');
    assert.equal(await keyDown(' ', { repeat: true }), true);
    assert.equal(calls.length, 1);
    assert.equal(await keyDown('Enter'), true);
    assert.deepEqual(calls[1], [true, value]);
    assert.equal(label().getAttribute('aria-checked'), 'true');

    await render({ checked: false });
    assert.equal(await keyDown('Enter'), true);
    assert.deepEqual(calls[2], [false, value]);
    assert.equal(label().getAttribute('aria-checked'), 'false');
    await render({ checked: true });
    await act(() => label().click());
    assert.deepEqual(calls[3], [true, value]);
    assert.equal(label().getAttribute('aria-checked'), 'true');

    await render({ checked: true, disabled: true });
    assert.equal(label().getAttribute('aria-disabled'), 'true');
    assert.equal(label().tabIndex, -1);
    assert.equal(await keyDown(' '), false);
    assert.equal(await keyDown('Enter'), false);
    await act(() => label().click());
    assert.equal(calls.length, 4);
    assert.equal(label().getAttribute('aria-checked'), 'true');
  } finally {
    await act(async () => {
      root.unmount();
    });
    await browser.happyDOM.close();
  }
});
