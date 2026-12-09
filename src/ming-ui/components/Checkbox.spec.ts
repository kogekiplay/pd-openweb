import type { HTMLElement, HTMLInputElement, HTMLLabelElement } from 'happy-dom';
import type { ComponentType, MouseEvent as ReactMouseEvent } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { execFileSync }: typeof import('node:child_process') = require('node:child_process');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const root = path.resolve(__dirname, '../../..');

function checkPublicContracts() {
  const cache = path.join(root, 'node_modules/.cache');
  fs.mkdirSync(cache, { recursive: true });
  const temporary = fs.mkdtempSync(path.join(cache, 'hap-checkbox-contract-'));
  const source = `import Checkbox, { type CheckboxProps } from '${root}/src/ming-ui/components/Checkbox';
import CheckboxGroup, { type CheckboxGroupProps } from '${root}/src/ming-ui/components/CheckboxGroup';
export const complete = <Checkbox value={{ id: 'account' }} onClick={(checked, value, event) => {
  const status: boolean = checked;
  const id: string | undefined = value?.id;
  const label: HTMLLabelElement = event.currentTarget;
  void status; void id; void label;
}} />;
export const optional = <Checkbox onClick={(_checked, value) => {
  // @ts-expect-error A missing value remains unknown instead of becoming any.
  value.id;
}} />;
export const group = <CheckboxGroup data={[{ value: 'a', text: 'A' }]} checkedValues={['a']} onChange={value => {
  const result: string | undefined = value;
  void result;
}} />;
export const unspecifiedGroup = <CheckboxGroup onChange={value => {
  // @ts-expect-error A group's unspecified value remains unknown.
  value.id;
}} />;
export const defaultCheckboxModel: CheckboxProps = { onClick: (_checked, value) => {
  // @ts-expect-error The public Props default cannot become any.
  value.id;
} };
export const defaultGroupModel: CheckboxGroupProps = { onChange: value => {
  // @ts-expect-error The public group Props default cannot become any.
  value.id;
} };
export const callback: CheckboxProps<string> = {
  // @ts-expect-error Optional Checkbox values can be undefined.
  onClick: (_checked: boolean, value: string) => { void value; },
};
export const malformed: CheckboxGroupProps<number> = {
  // @ts-expect-error Group values must agree with the declared value model.
  data: [{ value: 'text', text: 'Wrong' }],
};
`;
  try {
    const fixture = path.join(temporary, 'contract.tsx');
    fs.writeFileSync(fixture, source);
    const styles = path.join(temporary, 'styles.d.ts');
    fs.writeFileSync(styles, "declare module '*.less';\n");
    const config = path.join(temporary, 'tsconfig.json');
    fs.writeFileSync(
      config,
      JSON.stringify({
        extends: path.join(root, 'tsconfig.strict.json'),
        compilerOptions: { types: [], rootDir: root, noEmit: true },
        include: [fixture, styles],
        exclude: [],
      }),
    );
    const tsc = path.join(root, 'node_modules/@typescript/native/bin/tsc');
    execFileSync(process.execPath, [tsc, '-p', config, '--pretty', 'false'], {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

test('Checkbox and CheckboxGroup retain their public generic contracts', checkPublicContracts);

test('native Checkbox preserves controlled and uncontrolled clicks, label events and group selection', async () => {
  const browser = new Window();
  Object.assign(globalThis, {
    window: browser, document: browser.document, HTMLElement: browser.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true,
    getComputedStyle: browser.getComputedStyle.bind(browser),
  });
  require.extensions['.less'] = () => {};
  require('../../../scripts/spec-harness.ts');
  const { act, createElement }: typeof import('react') = require('react');
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const { default: Checkbox } = require('./Checkbox.tsx') as { default: ComponentType<Record<string, unknown>> };
  const { default: CheckboxGroup } = require('./CheckboxGroup.tsx') as { default: ComponentType<Record<string, unknown>> };
  const app = createRoot(document.body);
  let parentClicks = 0;
  const render = (component: ComponentType<Record<string, unknown>>, props: Record<string, unknown>) =>
    act(() => app.render(createElement('div', { onClick: () => parentClicks++ }, createElement(component, props))));
  const inputs = () => [...browser.document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const label = () => {
    const node = browser.document.querySelector<HTMLLabelElement>('.ming.Checkbox');
    assert.ok(node);
    return node;
  };
  const click = (i = 0) => act(() => inputs()[i]?.click());
  const key = async (value: string, repeat = false) => {
    const event = new browser.KeyboardEvent('keydown', { key: value, repeat, cancelable: true, bubbles: true });
    await act(() => { inputs()[0]?.dispatchEvent(event); });
    return event.defaultPrevented;
  };
  const opaque = { id: 'account' };
  const calls: Array<[boolean, unknown]> = [];
  const onClick = (checked: boolean, value: unknown, event: ReactMouseEvent<HTMLLabelElement>) => {
    assert.equal(event.currentTarget, label());
    assert.equal(event.nativeEvent.type, 'click');
    calls.push([checked, value]);
  };
  try {
    await render(Checkbox, { value: opaque, onClick, text: 'Label', children: ' child' });
    const text = label().querySelector<HTMLElement>('.Checkbox-text');
    assert.equal(text?.textContent, 'Label child');
    assert.ok(label().querySelector('.Checkbox-box'));
    await act(() => text?.click());
    assert.deepEqual(calls, [[true, opaque]]);
    assert.equal(inputs()[0]?.checked, true);
    assert.equal(await key(' '), true);
    assert.deepEqual(calls.at(-1), [false, opaque]);
    assert.equal(await key(' ', true), true);
    assert.equal(calls.length, 2);
    assert.equal(await key('Tab'), false);
    await render(Checkbox, { value: opaque, onClick, checked: true, defaultChecked: false });
    await click();
    assert.deepEqual(calls.at(-1), [true, opaque]);
    assert.equal(inputs()[0]?.checked, true);
    await render(Checkbox, { onClick, checked: false, defaultChecked: true, clearselected: true, size: 'small', text: 'Left', textPosition: 'left', noMargin: true });
    assert.equal(inputs()[0]?.checked, false);
    assert.equal(inputs()[0]?.getAttribute('aria-checked'), 'mixed');
    assert.ok(label().querySelector('.Checkbox-box--small'));
    assert.equal(await key('Enter'), true);
    assert.deepEqual(calls.at(-1), [false, undefined]);
    await render(Checkbox, { onClick, disabled: true, indeterminate: true });
    assert.equal(inputs()[0]?.getAttribute('aria-checked'), 'mixed');
    assert.equal(inputs()[0]?.disabled, true);
    await click();
    assert.equal(await key('Enter'), false);
    assert.equal(calls.length, 4);

    const data = Object.freeze([
      Object.freeze({ value: opaque, text: 'Object' }), Object.freeze({ value: false, text: 'False' }),
    ]);
    const group: unknown[] = [];
    const onChange = (value: unknown) => group.push(value);
    await render(CheckboxGroup, { data, checkedValues: [opaque], onChange });
    assert.deepEqual(inputs().map(input => input.checked), [true, false]);
    await click(1);
    assert.deepEqual(inputs().map(input => input.checked), [true, false]);
    await render(CheckboxGroup, { data, checkedValues: [false], onChange });
    assert.deepEqual(inputs().map(input => input.checked), [false, true]);
    await click(0);
    assert.deepEqual(group, [false, opaque]);
    await render(CheckboxGroup, { data, onChange });
    await click(1);
    assert.deepEqual(inputs().map(input => input.checked), [false, false]);
    await click(0);
    assert.deepEqual(inputs().map(input => input.checked), [true, false]);
    assert.equal(parentClicks, 0);
  } finally {
    await act(() => app.unmount());
    await browser.happyDOM.close();
  }
});
