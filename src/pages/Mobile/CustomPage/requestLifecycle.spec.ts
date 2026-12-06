const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

type Route = { appId: string; worksheetId: string; groupId: string };
const pageRequests: Array<ReturnType<typeof deferred<ReturnType<typeof page>>>> = [];
const infoRequests: Array<ReturnType<typeof deferred<{ name: string; urlTemplate: string }>>> = [];
const filters: unknown[] = [];
const host: unknown[] = [];
const cache = new Map<string, string>([
  ['currentNavWorksheetId', 'A'],
  ['currentNavWorksheetInfo-A', JSON.stringify(page('A cache'))],
]);
const listeners = new Set<() => void>();
let reloads = 0;
let otherCalls = 0;
const other = () => {
  otherCalls++;
};
const styled = { div: () => () => null };
function page(name: string) {
  return { name, components: [{ id: name, type: 6, value: name, mobile: { visible: true } }] };
}
function queued<T>(requests: Array<ReturnType<typeof deferred<T>>>) {
  const request = deferred<T>();
  requests.push(request);
  return request.promise;
}
type PageProps = ReturnType<typeof props>;
interface CustomPage {
  props: PageProps;
  state: { pageName: string; urlTemplate: string };
  setState(patch: Partial<CustomPage['state']>): void;
  componentDidMount(): void;
  componentDidUpdate(props: PageProps): void;
  componentWillUnmount(): void;
}
const moduleStub = { exports: {} as { default: new (props: PageProps) => CustomPage } };
new Function(
  'module',
  'exports',
  'require',
  'window',
  '$',
  'location',
  'localStorage',
  'safeLocalStorageSetItem',
  code,
)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (['react', 'react-redux', 'lodash'].includes(name)) return require(name);
    if (name === 'styled-components') return styled;
    if (name === '../components/AppPermissions') return (component: unknown) => component;
    if (name === 'statistics/api/custom') return { getPage: () => queued(pageRequests) };
    if (name === 'src/api/homeApp') return { getPageInfo: () => queued(infoRequests) };
    if (name === 'src/common/theme/chartTheme') {
      return { isChartDarkMode: () => false, subscribeChartThemeChange: () => () => {} };
    }
    if (name === 'src/pages/customPage/util')
      return {
        reorderComponents: (value: unknown) => value,
        replaceColor: (value: unknown) => value,
        syncThemeConfig: (value: unknown) => value,
      };
    if (name === 'src/redux/configureStore') return { dispatch: (value: unknown) => filters.push(value) };
    if (name === './redux/actions') return { updateFilterComponents: (value: unknown) => value };
    if (name === 'src/utils/project') return { compatibleMDJS: (_action: string, value: unknown) => host.push(value) };
    return {};
  },
  { isMingDaoApp: true },
  () => ({
    on: (_name: string, fn: () => void) => listeners.add(fn),
    off: (_name: string, fn: () => void) => listeners.delete(fn),
  }),
  {
    reload: () => {
      reloads++;
    },
  },
  { getItem: (key: string) => cache.get(key) ?? null },
  (key: string, value: string) => cache.set(key, value),
);

const props = (appId: string, worksheetId: string, appNaviStyle = 2) => ({
  match: { params: { appId, worksheetId, groupId: 'group' } satisfies Route },
  appNaviStyle,
  appSection: [{ workSheetInfo: [{ workSheetId: worksheetId, status: 1 }] }],
});
const fireOrientationChange = () => listeners.forEach(listener => listener());
function mount(initialProps: PageProps) {
  const instance = new moduleStub.exports.default(initialProps);
  instance.setState = patch => Object.assign(instance.state, patch);
  instance.componentDidMount();
  const navigate = (next: ReturnType<typeof props>) => {
    const previous = instance.props;
    Reflect.set(instance, 'props', next);
    instance.componentDidUpdate(previous);
  };
  return { instance, navigate };
}

test('the current page owns both responses and all derived writes', async () => {
  const { instance, navigate } = mount(props('app-a', 'A', 1));
  navigate(props('app-b', 'B'));
  pageRequests[1]!.resolve(page('B'));
  infoRequests[1]!.resolve({ name: 'B', urlTemplate: 'template-B' });
  await Promise.resolve();
  pageRequests[0]!.resolve(page('A'));
  infoRequests[0]!.resolve({ name: 'A', urlTemplate: 'template-A' });
  await Promise.resolve();
  assert.equal(instance.state.pageName, 'B');
  assert.equal(instance.state.urlTemplate, 'template-B');
  assert.deepEqual(filters, [page('B').components]);
  assert.deepEqual(host, [{ item: page('B') }]);
  assert.equal(cache.get('currentNavWorksheetInfo-B'), JSON.stringify(page('B')));

  navigate(props('app-c', 'B'));
  assert.equal(pageRequests.length, 3, 'an app change starts a new request even when the page ID matches');
  instance.componentWillUnmount();
  pageRequests[2]!.resolve(page('C'));
  infoRequests[2]!.resolve({ name: 'C', urlTemplate: 'template-C' });
  await Promise.resolve();
  assert.equal(instance.state.pageName, 'B');
  assert.deepEqual(host, [{ item: page('B') }]);
});

test('orientation reload is bound once and detaches only this instance', () => {
  listeners.add(other);
  const { instance, navigate } = mount(props('app-a', 'A', 1));
  navigate(props('app-b', 'B'));
  assert.equal(listeners.size, 2);
  fireOrientationChange();
  assert.equal(reloads, 1);
  assert.equal(otherCalls, 1);
  instance.componentWillUnmount();
  assert.equal(listeners.size, 1);
  fireOrientationChange();
  assert.equal(reloads, 1);
  assert.equal(otherCalls, 2);
});
