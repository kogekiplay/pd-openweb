import type { ReactElement, ReactNode } from 'react';
import type { SpecHarness } from '../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { resolve }: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { ROOT, transformFileSync }: SpecHarness = require('../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
type Instance = {
  props: Props;
  state: Props;
  setState(patch: Props, callback?: () => void): void;
  render(): ReactNode;
};
type Constructor<T extends Instance> = new (props: Props) => T;
type SubmitInstance = Instance & { customwidget: { current: unknown } };

const Leaf = () => null;
const identity = (value: unknown) => value;
const dependencies: Props = {
  react: React,
  'react-redux': { connect: () => identity, shallowEqual: (left: Props, right: Props) => left === right },
  'styled-components': { div: () => Leaf },
  'ming-ui': { Button: Leaf, Icon: Leaf, LoadDiv: Leaf, ScrollView: Leaf },
  'ming-ui/antd-components': { Tooltip: Leaf },
  'ming-ui/components/ClickAway': Leaf,
  'src/utils/common': { getRequest: () => ({ hotkey: 'yes' }), browserIsMobile: () => false },
  'src/utils/control': { controlState: () => ({ visible: true }) },
  'src/utils/retryableComponent': () => Leaf,
  '../WorksheetRecordProvider': identity,
  'src/pages/worksheet/common/recordInfo/WorksheetRecordProvider': identity,
  './enum': { FILL_STATUS: { NOT_IN_FILL_TIME: 'not-in-fill-time' } },
  './action': { canViewFilledRecords: () => false },
  '../../utils/constant': { FILE_TRANSFER: { id: 'file-transfer' } },
};
const passthrough = new Set(['classnames', 'immutability-helper', 'lodash', 'moment', 'prop-types', 'react/jsx-runtime']);

function load<T extends Instance>(file: string, modules: Props = {}, globals: Props = {}): Constructor<T> {
  const compiled = transformFileSync(resolve(ROOT, 'src/pages', file));
  assert.ok(compiled?.code);
  const exports = {} as { default: Constructor<T> };
  const environment = { _l: identity, $: () => ({ find: () => ({ length: 0 }) }), ...globals };
  new Function('exports', 'require', ...Object.keys(environment), compiled.code)(
    exports,
    (id: string) => modules[id] ?? dependencies[id] ?? (passthrough.has(id) ? require(id) : Leaf),
    ...Object.values(environment),
  );
  return exports.default;
}

function instantiate<T extends Instance>(Component: Constructor<T>, props: Props, writes: Props[] = []) {
  const instance = new Component(props);
  instance.setState = (patch, callback) => {
    writes.push(patch);
    Object.assign(instance.state, patch);
    callback?.();
  };
  return instance;
}

function findElement(node: ReactNode, match: (element: ReactElement<Props>) => boolean): ReactElement<Props> | undefined {
  if (!React.isValidElement<Props>(node)) return undefined;
  if (match(node)) return node;
  for (const child of React.Children.toArray(node.props['children'] as ReactNode)) {
    const result = findElement(child, match);
    if (result) return result;
  }
  return undefined;
}

test('public fill waits for form readiness and releases the lock on an explicit refusal', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const document = new EventTarget();
  const window = Object.assign(new EventTarget(), { platformENV: { isLocal: true } });
  const Fill = load<SubmitInstance & {
    componentDidMount(): void;
    componentWillUnmount(): void;
  }>('PublicWorksheet/FillWorksheet.tsx', {}, { document, window, HTMLElement: class {} });
  const input = [{ controlId: 'name', value: '保留输入' }];
  const writes: Props[] = [];
  const form = instantiate(Fill, { formData: input }, writes);
  const button = () => findElement(form.render(), element => element.props['className'] === 'submitBtn')!.props;
  const dispatchHotkey = () => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Enter', ctrlKey: true });
    document.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const click = () => (button()['onClick'] as () => void)();
  form.componentDidMount();
  try {
    t.mock.timers.tick(200);
    assert.equal(button()['disabled'], true);
    assert.equal(dispatchHotkey(), false);
    click();
    assert.deepEqual(writes, []);

    const formReady = findElement(form.render(), element => typeof element.props['onFormDataReady'] === 'function');
    assert.ok(formReady);
    (formReady.props['onFormDataReady'] as () => void)();
    assert.equal(button()['disabled'], false);
    click();
    assert.deepEqual(writes, [{ formDataReady: true }], 'a missing ref must leave the lock untouched');

    const submit = t.mock.fn<() => false | void>(() => false);
    form.customwidget.current = { submitFormData: submit };
    assert.equal(dispatchHotkey(), true);
    t.mock.timers.tick(50);
    assert.equal(submit.mock.callCount(), 1);
    assert.deepEqual(writes.slice(-2), [{ submitLoading: true }, { submitLoading: false }]);
    assert.equal(form.state['formData'], input);
    submit.mock.mockImplementation(() => undefined);
    click();
    assert.equal(form.state['submitLoading'], true, 'accepted submissions keep the lock for onSave');
  } finally {
    form.componentWillUnmount();
  }
});

test('record-fill dialogs and mobile drafts allow retry when the form refuses the submission', t => {
  for (const name of ['FillRecordControls', 'MobileFillRecordControls']) {
    const Form = load<SubmitInstance & { handleSave(): void }>(
      `worksheet/common/recordInfo/FillRecordControls/${name}.tsx`, {}, { window: {} },
    );
    const writes: Props[] = [];
    const form = instantiate(Form, { formData: [] }, writes);
    form.handleSave();
    assert.deepEqual(writes, [], name);
    const submit = t.mock.fn(() => false);
    form.customwidget.current = { submitFormData: submit };
    form.handleSave();
    assert.equal(submit.mock.callCount(), 1, name);
    assert.deepEqual(writes, [{ submitLoading: true }, { submitLoading: false }], name);
  }
  const Draft = load<SubmitInstance & { handleTriggerSave(options: { draftType: string }): void }>(
    'Mobile/components/RecordInfo/RecordInfo.tsx',
  );
  const draft = instantiate(Draft, {});
  draft.state['formChanged'] = true;
  draft.handleTriggerSave({ draftType: 'save' });
  assert.equal(draft.state['submitLoading'], false);
  const submit = t.mock.fn(() => false);
  draft.customwidget.current = { submitFormData: submit };
  draft.handleTriggerSave({ draftType: 'save' });
  assert.deepEqual(submit.mock.calls[0]?.arguments, [{ ignoreAlert: true, ignoreError: true, ignoreDialog: true }]);
  assert.equal(draft.state['submitLoading'], false);
  assert.equal(draft.state['formChanged'], true, 'a refused draft stays dirty');
});

test('public query stays disabled with invalid config or an unready form', t => {
  const captcha = t.mock.fn((callback: (result: Props) => void) => callback({ ret: 0, ticket: 'ticket' }));
  const searchFn = t.mock.fn();
  const Query = load('PublicQuery/publicquery.tsx', { 'ming-ui/functions': { captcha } }, {
    document: { documentElement: { clientHeight: 800 } }, md: { global: { getCaptchaType: () => 1 } },
  });
  const query = instantiate(Query, { onRef: () => {}, searchFn });
  const button = () => findElement(query.render(), element => element.type === 'button')!.props;
  const click = () => (button()['onClick'] as () => void)();
  for (const config of [null, { visibleType: 1 }, { viewId: 'deleted', queryControlIds: ['name'] }]) {
    query.props = { ...query.props, publicqueryRes: config };
    assert.equal(button()['disabled'], true);
    click();
  }
  const control = { controlId: 'name', type: 2, value: 'Ada' };
  query.props = { ...query.props, publicqueryRes: {
    viewId: 'view', queryControlIds: ['name'], worksheet: { template: { controls: [control] }, views: [{ viewId: 'view' }] },
  } };
  const form = findElement(query.render(), element => typeof element.props['onFormDataReady'] === 'function')!;
  const setRef = form.props['ref'] as (handle: unknown) => void;
  assert.equal(button()['disabled'], true);
  setRef({ getSubmitData: () => undefined });
  assert.equal(button()['disabled'], true);
  click();
  (form.props['onFormDataReady'] as () => void)();
  click();
  assert.equal(searchFn.mock.callCount(), 0);
  setRef({ getSubmitData: () => ({ data: [control] }) });
  assert.equal(button()['disabled'], false);
  click();
  assert.equal(searchFn.mock.callCount(), 1);
  assert.equal(captcha.mock.callCount(), 1);
  const queuedClick = button()['onClick'] as () => void;
  setRef(null);
  queuedClick();
  assert.equal(searchFn.mock.callCount(), 1);
});

test('countdowns isolate timer expiry, restart on a new deadline and stop on unmount', t => {
  const start = Date.parse('2026-12-08T12:00:00Z');
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: start });
  const CountDown = load<Instance & {
    componentDidMount(): void;
    componentDidUpdate(prev: Props): void;
    componentWillUnmount(): void;
  }>('FormExtend/PublicWorksheetConfig/CountDown.tsx');
  const end = (ms: number) => new Date(start + ms).toISOString();
  const a = instantiate(CountDown, { endTime: end(1500) });
  const writes: Props[] = [];
  const b = instantiate(CountDown, { endTime: end(10000) }, writes);
  a.componentDidMount();
  b.componentDidMount();
  t.mock.timers.tick(2000);
  assert.equal(a.state['isArrive'], true);
  const beforeTick = writes.length;
  t.mock.timers.tick(1000);
  assert.equal(writes.length, beforeTick + 1, 'expiry of the first timer does not stop the second');
  const previous = b.props;
  b.props = { endTime: end(20000) };
  b.componentDidUpdate(previous);
  const restarted = writes.length;
  t.mock.timers.tick(1000);
  assert.equal(writes.length, restarted + 1, 'the original interval was cleared');
  a.componentWillUnmount();
  b.componentWillUnmount();
  const unmounted = writes.length;
  t.mock.timers.tick(2000);
  assert.equal(writes.length, unmounted);
});

test('session menu cancels delayed shows on close and owns one root until unmount', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const popup = { className: '', style: { display: '' }, remove: t.mock.fn() };
  const appendChild = t.mock.fn();
  const render = t.mock.fn();
  const unmount = t.mock.fn();
  const createRoot = t.mock.fn(() => ({ render, unmount }));
  const hide = t.mock.fn();
  const css = t.mock.fn();
  const show = t.mock.fn(() => ({ css }));
  const SessionList = load<Instance & { handleContextMenu(item: Props, event: Props): void; handleClickAway(): void }>(
    'chat/containers/SessionList/index.tsx', { 'react-dom/client': { createRoot } }, {
      location: { href: '/' }, window: { innerWidth: 800, innerHeight: 600 },
      document: { createElement: () => popup, querySelector: () => ({ appendChild }) },
      $: () => ({ show, hide }),
    },
  );
  const session = instantiate(SessionList, { visible: true, socketState: 0, sessionList: [], currentSession: {} });
  const layer = () => findElement(session.render(), element =>
    typeof element.type === 'function' && element.type.name === 'ContextMenu',
  )!;
  const menu = new (layer().type as unknown as Constructor<Instance & {
    componentDidMount(): void;
    componentDidUpdate(prev: Props): void;
    componentWillUnmount(): void;
  }>)(layer().props);
  menu.componentDidMount();
  const update = () => {
    const previous = menu.props;
    menu.props = layer().props;
    menu.componentDidUpdate(previous);
  };
  const open = (clientX: number) => {
    session.handleContextMenu({ value: 'session', type: 1 }, {
      preventDefault: () => {}, nativeEvent: { clientX, clientY: 20 },
    });
    update();
  };
  assert.equal(appendChild.mock.callCount(), 1);
  open(10);
  t.mock.timers.tick(100);
  session.handleClickAway();
  update();
  t.mock.timers.tick(100);
  assert.equal(hide.mock.callCount(), 1);
  assert.equal(show.mock.callCount(), 0);
  open(20);
  t.mock.timers.tick(100);
  open(30);
  t.mock.timers.tick(100);
  assert.equal(show.mock.callCount(), 0, 'the earlier timeout cannot show the menu at stale coordinates');
  t.mock.timers.tick(100);
  assert.deepEqual(css.mock.calls[0]?.arguments, [{ left: 35, top: 25 }]);
  assert.equal(createRoot.mock.callCount(), 1);
  assert.equal(render.mock.callCount(), 3);
  open(40);
  menu.componentWillUnmount();
  t.mock.timers.tick(200);
  await Promise.resolve();
  assert.equal(show.mock.callCount(), 1);
  assert.equal(unmount.mock.callCount(), 1);
  assert.equal(popup.remove.mock.callCount(), 1);
});
