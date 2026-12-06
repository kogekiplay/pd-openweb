process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
  deferred: createDeferred,
}: import('../../../scripts/spec-harness.ts').SpecHarness = require('../../../scripts/spec-harness.ts');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const latest: typeof import('../../common/latestRequest') = require('../../common/latestRequest.ts');

const browser = new Window({ url: 'https://example.com' });
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

function deferred() {
  const pending = createDeferred<Record<string, unknown>>();
  let aborted = false;
  return {
    ...pending,
    promise: Object.assign(pending.promise, {
      abort: () => {
        aborted = true;
      },
    }),
    isAborted: () => aborted,
  };
}
const identity = <T>(data: T) => data;
const styledStub = { __esModule: true, default: { div: () => (props: object) => React.createElement('div', props) } };
const mocks: Record<string, unknown> = {
  'styled-components': styledStub,
  'react-redux': { connect: () => identity, shallowEqual: require('react-redux').shallowEqual },
  'src/common/latestRequest': latest,
  'src/utils/common': { getFilledRequestParams: identity },
  'statistics/common/reportConfigUtils': {},
  'statistics/common/reportDataUtils': { fillValueMap: identity },
  '../common/reportDataUtils': { fillValueMap: identity },
  'statistics/Charts/common': { reportTypes: {} },
  'src/pages/customPage/components/editWidget/filter/util': { formatFiltersGroup: () => [] },
  'src/pages/customPage/util': { formatLinkageFiltersGroup: () => ({}) },
  'antd-mobile': {
    Popup: ({ visible, children }: { visible: boolean; children: React.ReactNode }) => (visible ? children : null),
    SpinLoading: () => null,
  },
};
function load(
  file: string,
  bindings: Record<string, unknown>,
  options: { global?: Record<string, unknown>; expose?: string } = {},
) {
  const code = transformFileSync(file)?.code;
  assert.ok(code);
  const module = { exports: {} };
  const globals = {
    window: { shareState: {} },
    document: browser.document,
    location: browser.location,
    _l: identity,
    getCurrentLangCode: () => 'en',
    ...options.global,
  };
  new Function('module', 'exports', 'require', ...Object.keys(globals), `${code}\n${options.expose || ''}`)(
    module,
    module.exports,
    (name: string) =>
      bindings[name] ||
      mocks[name] ||
      (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'react-use'].includes(name) ? require(name) : {}),
    ...Object.values(globals),
  );
  return module.exports;
}

interface ChartProps {
  data: { name?: string; reportId?: string; status?: number };
  loading: boolean;
  onOpenZoomModal: () => void;
  onLoadNextData?: (index: number) => void;
}
const mountPoint = () => {
  const node = browser.document.createElement('div');
  browser.document.body.append(node);
  return createRoot(node as unknown as HTMLElement);
};

test('H5 main and zoom requests settle independently and ignore stale filters and zoom replies', async () => {
  const requests: ReturnType<typeof deferred>[] = [];
  const onLoad: string[] = [];
  let main: ChartProps | undefined;
  let zoom: ChartProps | undefined;
  const Chart = (props: ChartProps) => {
    if (props.onLoadNextData) zoom = props;
    else main = props;
    return null;
  };
  const { default: Widget } = load('src/pages/Mobile/CustomPage/ChartContent.tsx', {
    '../components/Chart': { __esModule: true, default: Chart },
    'statistics/api/report': {
      __esModule: true,
      default: {
        getData() {
          const request = deferred();
          requests.push(request);
          return request.promise;
        },
      },
    },
  }) as { default: React.ComponentType<Record<string, unknown>> };
  const props = {
    pageId: 'page',
    reportId: 'main',
    name: 'placeholder',
    pageComponents: [{ value: 'first' }, { value: 'next' }],
    onLoad: ({ name }: { name: string }) => onLoad.push(name),
  };
  const root = mountPoint();
  await React.act(() => root.render(React.createElement(Widget, { ...props, filters: [{ value: 'A' }] })));
  const a = requests[0];
  await React.act(() => root.render(React.createElement(Widget, { ...props, filters: [{ value: 'B' }] })));
  const b = requests[1];
  assert.ok(a && b);
  assert.equal(a.isAborted(), true);
  await React.act(() => {
    b.resolve({ name: 'B' });
  });
  await React.act(() => {
    a.resolve({ name: 'A' });
  });
  assert.deepEqual(onLoad, ['B']);
  assert.equal(main?.data.name, 'B');
  assert.equal(main?.loading, false);
  await React.act(() => main?.onOpenZoomModal());
  assert.equal(zoom?.data.name, 'B');
  await React.act(() => zoom?.onLoadNextData?.(0));
  const firstZoom = requests[2];
  await React.act(() => zoom?.onLoadNextData?.(1));
  const secondZoom = requests[3];
  assert.ok(firstZoom && secondZoom);
  assert.equal(firstZoom.isAborted(), true);
  assert.equal(main?.loading, false);
  assert.equal(zoom?.loading, true);
  await React.act(() => {
    secondZoom.resolve({ name: 'zoom' });
    firstZoom.reject(new Error('stale'));
  });
  assert.equal(zoom?.data.name, 'zoom');
  assert.equal(zoom?.loading, false);
  assert.equal(main?.data.name, 'B');
  await React.act(() => root.render(React.createElement(Widget, { ...props, filters: [{ value: 'C' }] })));
  const c = requests[4];
  assert.ok(c);
  await React.act(() => {
    c.reject(new Error('current main failed'));
  });
  assert.equal(main?.loading, false);
  assert.equal(main?.data.status, 0);
  assert.equal(zoom?.loading, true);
  const zoomOnFilter = requests[5];
  assert.ok(zoomOnFilter);
  await React.act(() => root.unmount());
  assert.equal(zoomOnFilter.isAborted(), true);
});

test('H5 only observes until the widget first intersects its scroll container', async () => {
  const container = browser.document.createElement('div');
  container.id = 'componentsWrap';
  container.innerHTML = '<div class="widgetContent"><div class="analysis-widget"></div></div>';
  browser.document.body.append(container);
  const callbacks: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
  let watched: unknown;
  let disconnections = 0;
  let requests = 0;
  class Observer {
    constructor(callback: (typeof callbacks)[number], config: { root: unknown }) {
      callbacks.push(callback);
      assert.equal(config.root, container);
    }
    observe(target: unknown) {
      watched = target;
    }
    disconnect() {
      disconnections++;
    }
  }
  const { StateChartContent } = load(
    'src/pages/Mobile/CustomPage/ChartContent.tsx',
    {
      '../components/Chart': { __esModule: true, default: () => null },
      'statistics/api/report': {
        __esModule: true,
        default: {
          getData() {
            requests++;
            return Promise.resolve({ name: 'chart' });
          },
        },
      },
    },
    { global: { IntersectionObserver: Observer } },
  ) as { StateChartContent: React.ComponentType<Record<string, unknown>> };
  const root = mountPoint();
  await React.act(() =>
    root.render(
      React.createElement(StateChartContent, {
        widget: { id: 'widget', config: { objectId: 'widget' } },
        filterComponents: [],
        filtersGroup: [],
        linkageFiltersGroup: {},
      }),
    ),
  );
  assert.equal(watched, container.querySelector('.analysis-widget'));
  assert.equal(requests, 0);
  const reportIntersection = callbacks[0];
  assert.ok(reportIntersection);
  await React.act(() => reportIntersection([{ isIntersecting: false }]));
  assert.equal(requests, 0);
  await React.act(() => reportIntersection([{ isIntersecting: true }]));
  assert.equal(disconnections, 1);
  assert.equal(requests, 1);
  await React.act(() => root.unmount());
  container.remove();
});

test('desktop polling waits for settlement and skips the hidden tab', async () => {
  const requests: ReturnType<typeof deferred>[] = [];
  const timers = new Map<number, () => void>();
  let lastId = 0;
  const document = new EventTarget() as EventTarget & { hidden: boolean };
  document.hidden = false;
  const api = () => {
    const request = deferred();
    requests.push(request);
    return request.promise;
  };
  interface CardFixture {
    state: { reportData: object; loading: boolean };
    setState(change: object): void;
    componentDidMount(): void;
    componentWillUnmount(): void;
    getData(props: object): Promise<void>;
  }
  const { Card } = load(
    'src/pages/Statistics/Card/Card.tsx',
    {
      '../api/report': { __esModule: true, default: { getData: api, refreshData: api } },
      'src/api/login': { __esModule: true, default: { checkLogin: async () => true } },
    },
    {
      expose: 'module.exports.Card = Card;',
      global: {
        document,
        setTimeout: (callback: () => void) => {
          timers.set(++lastId, callback);
          return lastId;
        },
        clearTimeout: (id: number) => timers.delete(id),
      },
    },
  ) as { Card: new (props: object) => CardFixture };
  const props = {
    report: { id: 'report' },
    customPageConfig: { refresh: 1 },
    needTimingRefresh: true,
    onLoad: () => {},
  };
  const card = new Card(props);
  card.setState = change => Object.assign(card.state, change);
  card.componentDidMount();
  assert.equal(requests.length, 1);
  assert.equal(timers.size, 0);
  const tick = () => new Promise<void>(resolve => setImmediate(resolve));
  requests[0]?.resolve({ status: 1 });
  await tick();
  assert.equal(timers.size, 1);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timers.size, 0);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  const timeout = timers.get(lastId);
  assert.ok(timeout);
  timers.delete(lastId);
  timeout();
  assert.equal(requests.length, 2);
  assert.equal(timers.size, 0);
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timers.size, 0);
  assert.equal(requests[1]?.isAborted(), false);
  document.hidden = true;
  requests[1]?.reject(new Error('refresh failed'));
  await tick();
  assert.equal(card.state.loading, false);
  assert.equal(timers.size, 0);
  card.componentWillUnmount();
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(timers.size, 0);
});

test('editor ignores older page data and finally after switching or leaving', async () => {
  const pending = new Map<string, ReturnType<typeof deferred>>();
  const updates: Record<string, unknown>[] = [];
  const loading: boolean[] = [];
  const emitter = new EventEmitter();
  const { default: Editor } = load('src/pages/customPage/index.tsx', {
    'src/utils/common': { emitter },
    'statistics/api/custom.js': {
      __esModule: true,
      default: {
        getPage({ appId }: { appId: string }) {
          const request = deferred();
          pending.set(appId, request);
          return request.promise;
        },
      },
    },
    './util': { updateLayout: identity, fillObjectId: identity, syncThemeConfig: identity, enumWidgetType: {} },
  }) as {
    default: new (props: object) => {
      componentDidMount(): void;
      componentDidUpdate(previous: object): void;
      componentWillUnmount(): void;
    };
  };
  const props = (worksheetId: string) => ({
    ids: { worksheetId },
    updatePageInfo: (info: Record<string, unknown>) => updates.push(info),
    updateLoading: (value: boolean) => loading.push(value),
  });
  const editor = new Editor(props('A'));
  editor.componentDidMount();
  assert.equal(emitter.listenerCount('CHANGE_THEME_MODE'), 1);
  Object.assign(editor, { props: props('B') });
  editor.componentDidUpdate(props('A'));
  assert.equal(pending.get('A')?.isAborted(), true);
  pending.get('A')?.reject(new Error('stale'));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(loading, [true, true]);
  pending.get('B')?.resolve({ components: [] });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(
    updates.flatMap(info => info['pageId'] || []),
    ['B'],
  );
  assert.deepEqual(loading, [true, true, false]);
  Object.assign(editor, { props: props('C') });
  editor.componentDidUpdate(props('B'));
  editor.componentWillUnmount();
  assert.equal(emitter.listenerCount('CHANGE_THEME_MODE'), 0);
  pending.get('C')?.resolve({ components: [] });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pending.get('C')?.isAborted(), true);
  assert.deepEqual(
    updates.flatMap(info => info['pageId'] || []),
    ['B'],
  );
  assert.deepEqual(loading, [true, true, false, true]);
});
