import type { Component, ComponentClass, ComponentType, ReactElement, ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const harness: {
  transformFileSync: (file: string, options?: Record<string, unknown>) => { code: string | null };
} = require('../../../../../scripts/spec-harness.ts');

interface BoundaryModule {
  loadedRecord(value: unknown): { formData: unknown[] };
  portalDiscussion(value: unknown): Record<string, unknown>;
  recordError(value: unknown): { resultCode?: number; errorCode?: number };
  recordRow(value: unknown): Record<string, unknown>;
  rowEditLock(value: unknown): Record<string, string>;
  recordDictionaryOrEmpty(value: unknown): Record<string, unknown>;
}
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}
function load(): BoundaryModule {
  const source = harness.transformFileSync(path.join(__dirname, 'recordInfoBoundary.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  if (!source.code) throw new TypeError('record boundary transform returned no code');
  const moduleValue: { exports: unknown } = { exports: {} };
  new Function('module', 'exports', 'require', source.code)(moduleValue, moduleValue.exports, require);
  const raw: unknown = moduleValue.exports;
  if (!object(raw)) throw new TypeError('record boundary module is not an object');
  const names: Array<keyof BoundaryModule> = [
    'loadedRecord',
    'portalDiscussion',
    'recordError',
    'recordRow',
    'rowEditLock',
    'recordDictionaryOrEmpty',
  ];
  for (const name of names) if (typeof raw[name] !== 'function') throw new TypeError(`missing boundary ${name}`);
  return raw as unknown as BoundaryModule;
}
const boundary = load();
const controls: unknown[] = [];
const loaded = boundary.loadedRecord({ formData: controls, rules: [] });
assert.strictEqual(loaded.formData, controls, 'canonical formData reference is preserved');
const portal = { allowExAccountDiscuss: true, isEnable: true };
assert.strictEqual(boundary.portalDiscussion(portal), portal, 'portal config identity is preserved');
assert.deepEqual(boundary.recordError({ resultCode: 4, errorCode: 10 }), { resultCode: 4, errorCode: 10 });
const row: Record<string, unknown> = { rowid: 'r1', custom: { opaque: true } };
assert.strictEqual(boundary.recordRow(row), row, 'record row identity is preserved');
assert.deepEqual(boundary.rowEditLock(undefined), {});
assert.deepEqual(boundary.recordDictionaryOrEmpty(undefined), {});
assert.throws(() => boundary.loadedRecord({ formData: {} }), TypeError);
assert.throws(() => boundary.portalDiscussion({ isEnable: 'yes' }), TypeError);
assert.throws(() => boundary.recordRow({ rowid: 7 }), TypeError);
assert.throws(() => boundary.rowEditLock({ expiretime: 7 }), TypeError);

test('record details close from the mask without bypassing selection and unsaved-edit guards', async () => {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  const { document } = browser;
  const globals = {
    window: browser, document, HTMLElement: browser.HTMLElement, Element: browser.Element,
    Node: browser.Node, ShadowRoot: browser.ShadowRoot, SVGElement: browser.SVGElement,
    getComputedStyle: browser.getComputedStyle.bind(browser), IS_REACT_ACT_ENVIRONMENT: true,
  };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  const { act, createContext, createElement: h, createRef, Fragment }: typeof import('react') = require('react');
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');

  function loadComponent(filename: string, dependencies: Record<string, unknown>) {
    const compiled = harness.transformFileSync(filename);
    assert.ok(compiled.code);
    const module = { exports: {} };
    const resolve = (id: string) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
    new Function('module', 'exports', 'require', 'localStorage', compiled.code)(
      module, module.exports, resolve, browser.localStorage,
    );
    return module.exports as { default: unknown };
  }

  type ModalProps = { visible: boolean; onCancel: () => void; maskClosable?: boolean };
  const Modal = loadComponent(path.resolve(__dirname, '../../../../ming-ui/components/Modal.tsx'), {
    'ming-ui': { BgIconButton: { Group: 'div' }, Button: 'button' },
    './ErrorBoundary': { __esModule: true, default: Fragment },
    './Icon': { __esModule: true, default: 'span' },
    './IconRendererContext': { IconRendererContext: createContext(null) },
    './less/Modal.less': {},
  }).default as ComponentType<ModalProps>;
  type RecordHandler = { handleCancel(): void };
  type Props = { visible: boolean; sheetSwitchPermit: object[]; hideRecordInfo(): void };
  type State = { modalRightComp: ReactNode };
  interface Wrapper extends Component<Props, State> {
    recordinfo: { current: RecordHandler | { table: RecordHandler } | null };
    handleCancel(): void;
    render(): ReactElement<ModalProps>;
  }
  const RecordInfoWrapper = loadComponent(path.join(__dirname, 'RecordInfoWrapper.tsx'), {
    'ming-ui': { Modal, LoadDiv: 'div' },
    'ming-ui/components/AutoSize': {},
    'src/api/worksheet': {},
    'worksheet/components/StyledComps': { TextAbsoluteCenter: 'div' },
    'src/utils/common': {},
    'src/utils/retryableComponent': () => () => h('span', { id: 'record-text' }, 'Selectable record content'),
    '../../constants/enum': { RECORD_INFO_FROM: { WORKFLOW: 4 } },
  }).default as ComponentClass<Props, State> & { new(props: Props): Wrapper };
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
  const instance = createRef<Wrapper>();
  const selection = browser.getSelection();
  const calls: string[] = [];
  const clickMask = async () => {
    const wrap = document.querySelector('.ant-modal-wrap');
    assert.ok(wrap);
    await act(async () => {
      for (const type of ['mousedown', 'mouseup', 'click']) {
        wrap.dispatchEvent(new browser.MouseEvent(type, { bubbles: true, button: 0 }));
      }
    });
  };

  try {
    await act(async () => root.render(h(RecordInfoWrapper, {
      ref: instance, visible: true, sheetSwitchPermit: [{}], hideRecordInfo: () => calls.push('hide'),
    })));
    const wrapper = instance.current;
    assert.ok(wrapper);
    assert.equal(wrapper.render().props.maskClosable, true);
    const text = document.querySelector('#record-text');
    assert.ok(text);
    assert.ok(selection);

    await clickMask();
    assert.deepEqual(calls, ['hide']);

    const record = { handleCancel() { calls.push('record'); } };
    wrapper.recordinfo.current = record;
    await clickMask();
    assert.deepEqual(calls, ['hide', 'record'], 'the record keeps ownership of the unsaved-edit flow');

    selection.selectAllChildren(text);
    assert.equal(selection.toString(), 'Selectable record content');
    await clickMask();
    assert.deepEqual(calls, ['hide', 'record'], 'an active text selection protects against a mask click');
    const close = document.querySelector('.ant-modal-close span');
    assert.ok(close);
    wrapper.recordinfo.current = { table: record };
    await act(async () => {
      close.dispatchEvent(new browser.MouseEvent('click', { bubbles: true, button: 0 }));
    });
    assert.deepEqual(calls, ['hide', 'record', 'record'], 'the close button still works with selected text');
    wrapper.handleCancel();
    assert.deepEqual(calls, ['hide', 'record', 'record', 'record'], 'programmatic close may omit the event');

    selection.removeAllRanges();
    await act(async () => wrapper.setState({ modalRightComp: h('aside', null, 'AI') }));
    assert.equal(wrapper.render().props.maskClosable, false);
    assert.equal(document.querySelector('.ant-modal-close'), null);
    await clickMask();
    assert.deepEqual(calls, ['hide', 'record', 'record', 'record'], 'full-screen AI mode ignores mask clicks');

    await act(async () => root.render(h(Modal, { visible: true, onCancel: () => calls.push('default') })));
    await clickMask();
    assert.equal(calls.includes('default'), false, 'other ming-ui modals keep the default non-closable mask');
  } finally {
    await act(async () => root.unmount());
    await browser.happyDOM.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
