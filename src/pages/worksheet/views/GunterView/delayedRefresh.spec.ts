process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const React: typeof import('react') = require('react');
const { test }: typeof import('node:test') = require('node:test');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const scrollState: unknown = require('./scrollState.ts');
const browser = new Window({ url: 'https://example.com' });
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
const passthrough = <T>(data: T) => data;

function load(path: string, name: string) {
  const code = transformFileSync(`${__dirname}/${path}`)?.code;
  assert.ok(code);
  const timers = new Map<number, () => void>();
  let id = 0;
  const module = { exports: {} };
  new Function(
    'module',
    'exports',
    'require',
    'window',
    'document',
    'location',
    'safeParse',
    'localStorage',
    'safeLocalStorageSetItem',
    'setTimeout',
    'clearTimeout',
    `${code}\nmodule.exports.component = ${name};`,
  )(
    module,
    module.exports,
    (request: string) => {
      switch (request) {
        case 'react':
        case 'react/jsx-runtime':
        case 'lodash':
        case 'classnames':
          return require(request);
        case 'react-redux':
          return { connect: () => passthrough, shallowEqual: require('react-redux').shallowEqual };
        case 'styled-components':
          return { __esModule: true, default: { div: () => 'div' } };
        case 'src/utils/control':
          return { getAdvanceSetting: () => ({}) };
        case './util':
          return { getViewSelectFields: () => [] };
        case './scrollContext':
          return { GunterScrollContext: React.createContext(null) };
        case './scrollState':
          return scrollState;
        case 'src/pages/worksheet/views/GunterView/config':
          return { PERIOD_TYPE: { day: 1 } };
        default:
          return { __esModule: true, default: () => null };
      }
    },
    browser,
    browser.document,
    browser.location,
    () => [],
    browser.localStorage,
    () => {},
    (callback: () => void, delay: number) => {
      assert.equal(delay, 200);
      timers.set(++id, callback);
      return id;
    },
    (id: number) => timers.delete(id),
  );
  return { component: (module.exports as { component: unknown }).component, timers };
}
const view = (viewId: string, advancedSetting = {}, showControls: string[] = []) => ({
  viewId,
  advancedSetting,
  showControls,
});

test('board drops the 200ms refresh when the active view changes or unmounts', async () => {
  const { component, timers } = load('../BoardView/index.tsx', 'BoardView');
  const Board = component as React.ComponentType<Record<string, unknown>>;
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  const loaded: string[] = [];
  const props = {
    controls: [],
    pane: {},
    initBoardViewData: (view: { viewId: string }) => loaded.push(view.viewId),
    updateBoardViewSortedOptionKeys: () => {},
    cancelBoardRequests: () => {},
  };
  const render = (id: string, colorid: string) =>
    React.act(() =>
      root.render(
        React.createElement(Board, {
          ...props,
          viewId: id,
          view: view(id, { colorid }),
        }),
      ),
    );
  await render('A', 'one');
  await render('A', 'two');
  assert.deepEqual(loaded, ['A']);
  assert.equal(timers.size, 1);
  await render('B', 'two');
  assert.equal(timers.size, 0);
  assert.deepEqual(loaded, ['A', 'B']);
  await render('B', 'three');
  assert.equal(timers.size, 1);
  await React.act(() => root.unmount());
  assert.equal(timers.size, 0);
  container.remove();
});

test('gantt cancels its delayed display-control refresh on switch and unmount', () => {
  const { component, timers } = load('index.tsx', 'Gunter');
  const Gantt = component as new (props: object) => {
    setState(change: object): void;
    componentDidMount(): void;
    componentDidUpdate(previous: object): void;
    componentWillUnmount(): void;
  };
  let loaded = 0;
  let reset = 0;
  const callbacks = {
    updateViewConfig: () => {},
    resetLoadGunterView: () => reset++,
    fetchRows: () => loaded++,
    updateGroupingVisible: () => {},
    updataPeriodType: () => {},
    noLoadAtDidMount: true,
    bindGunterScroll: () => () => {},
    destroyGunterView: () => {},
  };
  const props = (id: string, showControls: string[]) => ({ ...callbacks, view: view(id, {}, showControls), base: {} });
  const gantt = new Gantt(props('A', []));
  gantt.setState = () => {};
  gantt.componentDidMount();
  Object.assign(gantt, { props: props('A', ['change']) });
  gantt.componentDidUpdate(props('A', []));
  assert.equal(timers.size, 1);
  Object.assign(gantt, { props: props('B', []) });
  gantt.componentDidUpdate(props('A', ['change']));
  assert.equal(reset, 1);
  assert.equal(timers.size, 0);
  Object.assign(gantt, { props: props('B', ['change']) });
  gantt.componentDidUpdate(props('B', []));
  assert.equal(timers.size, 1);
  gantt.componentWillUnmount();
  assert.equal(timers.size, 0);
  assert.equal(loaded, 0);
});
