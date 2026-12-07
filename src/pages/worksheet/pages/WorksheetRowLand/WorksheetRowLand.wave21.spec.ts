import type { SpecHarness } from '../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'WorksheetRowLand.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Params = { worksheetId: string; rowId: string; appId?: string };
type Props = { match: { params: Params }; appPkg: object };
type RowLand = {
  props: Props;
  state: { loading: boolean; appId?: string };
  componentDidMount(): void;
  componentDidUpdate(previous: Props): void;
  componentWillUnmount(): void;
};
const request = () => deferred<{ appId: string }>();
const requests: { worksheetId: string; pending: ReturnType<typeof request> }[] = [];
const navigations: [string, boolean][] = [];
const identity = (value: unknown) => value;
const { default: RowLand } = loadComponent<{ default: new (props: Props) => RowLand }>({
  'react-redux': { connect: () => identity, shallowEqual: Object.is },
  'ming-ui/components/LoadDiv': {},
  'src/api/homeApp': {
    getAppSimpleInfo({ workSheetId }: { workSheetId: string }) {
      const pending = request();
      requests.push({ worksheetId: workSheetId, pending });
      return pending.promise;
    },
  },
  'src/api/worksheet': { getSwitchPermit: () => Promise.resolve([]) },
  'src/components/FixedContent': {},
  'src/pages/worksheet/redux/actions/util': {},
  'src/router/navigateTo': { navigateTo: (url: string, replace: boolean) => navigations.push([url, replace]) },
  '../../../../router/withRouter': identity,
  '../../common/recordInfo/RecordInfoWrapper': {},
});
Reflect.set(globalThis, 'md', { global: { Account: { isPortal: false } } });
Reflect.set(globalThis, 'location', { search: '?source=fixture&keep=1' });
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
function mount(params: Params) {
  const component = new RowLand({ match: { params }, appPkg: {} });
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.componentDidMount();
  return component;
}
function route(component: RowLand, params: Params) {
  const previous = component.props;
  component.props = { ...previous, match: { params } };
  component.componentDidUpdate(previous);
}

async function main() {
  const component = mount({ worksheetId: 'A', rowId: '1' });
  await tick();
  route(component, { worksheetId: 'B', rowId: '2' });
  assert.deepEqual(
    requests.map((item) => item.worksheetId),
    ['A', 'B'],
  );
  requests[1]!.pending.resolve({ appId: 'B' });
  await tick();
  requests[0]!.pending.resolve({ appId: 'A' });
  await tick();
  assert.deepEqual(navigations, [['/app/B/B/row/2?source=fixture&keep=1', true]]);

  const direct = mount({ appId: 'direct', worksheetId: 'C', rowId: '3' });
  await tick();
  assert.equal(direct.state.appId, 'direct');
  assert.equal(direct.state.loading, false);
  assert.equal(requests.length, 2);

  route(component, { worksheetId: 'D', rowId: '2' });
  route(component, { appId: 'explicit', worksheetId: 'D', rowId: '2' });
  requests[2]!.pending.reject(new Error('late app lookup failed'));
  await tick();
  assert.equal(component.state.appId, 'explicit');
  assert.equal(component.state.loading, false);

  route(component, { worksheetId: 'E', rowId: '3' });
  component.componentWillUnmount();
  requests[3]!.pending.resolve({ appId: 'E' });
  await tick();
  assert.equal(navigations.length, 1);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
