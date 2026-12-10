import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { act, createElement: h } = React;
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync }: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');

const source = (name: string) => ['src', name].join('/');
const relative = (file: string) => resolve(__dirname, file);

function load(file: string, stubs: Record<string, unknown> = {}, globals: Record<string, unknown> = {}) {
  const filename = resolve(__dirname, '../../../../../../../src', file);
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
    Image: browser.Image,
    Element: browser.Element,
    HTMLElement: browser.HTMLElement,
    SVGElement: browser.SVGElement,
    ShadowRoot: browser.ShadowRoot,
    MutationObserver: browser.MutationObserver,
    ResizeObserver: browser.ResizeObserver,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('reused and reordered plugin inputs commit only real edits', async t => {
  const { browser, host, root } = mount(t);
  const Input = load('ming-ui/components/Input.tsx', { [source('utils/control')]: { formatNumberFromInput: String } });
  const SortableList = load('ming-ui/components/SortableList/index.tsx');
  const SettingList = load(relative('SettingList.tsx'), {
    'ming-ui': { Input, Icon: () => null, SortableList },
    'ming-ui/components/ErrorBoundary': { wrap: (component: unknown) => component },
    './config': { PARAM_TYPES: [{ type: 2, paramName: 'String' }] },
  }) as ComponentType<{ items: Item[]; onEdit(patch: Partial<Item>, index: number): void }>;
  type Item = { controlName: string; fieldId: string; type: number };
  const rowA = { controlName: 'A', fieldId: 'a', type: 2 };
  const rowB = { controlName: 'B', fieldId: 'b', type: 2 };
  const edits: Array<[Partial<Item>, number]> = [];
  const render = (items: Item[]) =>
    act(() =>
      root.render(
        h(SettingList, {
          items,
          onEdit: (patch, index) => edits.push([patch, index]),
        }),
      ),
    );
  const fields = () => [...host.querySelectorAll('input')];
  const type = async (index: number, value: string) => {
    const input = fields()[index]!;
    await act(() => {
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, value);
      input.dispatchEvent(new browser.InputEvent('input', { bubbles: true }));
    });
    assert.equal(input.value, value);
    await act(() => input.blur());
  };

  await render([rowA, rowB]);
  await act(() => new Promise<void>(resolve => setTimeout(resolve, 220)));
  const firstInput = fields()[0]!;
  await render([rowB, rowA]);
  assert.equal(fields()[0], firstInput);
  assert.deepEqual(
    fields().map(input => input.value),
    ['B', 'b', 'A', 'a'],
  );
  await act(() => firstInput.focus());
  await act(() => firstInput.blur());
  assert.equal(firstInput.value, 'B');
  assert.deepEqual(edits, []);
  await type(1, 'a');
  assert.equal(fields()[1]!.value, 'b');
  await type(1, ' ');
  assert.equal(fields()[1]!.value, 'b');
  assert.deepEqual(edits, []);
  await type(1, 'new-id');
  await type(0, ' B updated ');
  assert.deepEqual(edits, [
    [{ fieldId: 'new-id' }, 0],
    [{ controlName: 'B updated' }, 0],
  ]);
  await render([{ ...rowB, controlName: 'B updated', fieldId: 'new-id' }, rowA]);
  await act(() => fields()[1]!.focus());
  await act(() => fields()[1]!.blur());
  assert.equal(edits.length, 2);
});
