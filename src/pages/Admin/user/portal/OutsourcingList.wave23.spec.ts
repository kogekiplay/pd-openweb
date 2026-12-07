import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'OutsourcingList.tsx'));
assert.ok(compiled?.code);
Reflect.set(globalThis, '_l', (text: string) => text);

function load<T>(stubs: Record<string, unknown>): T {
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled!.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : request.endsWith('.less') ? {} : require(request),
    module,
    module.exports,
  );
  return (module.exports as { default: T }).default;
}

const tick = () => new Promise<void>(resolve => setImmediate(resolve));
type Row = { accountId: string };
type State = { pageIndex: number; list: Row[]; count: number; loading: boolean };
type Result = { list: Row[]; allCount: number };
type Instance = {
  state: State;
  componentDidMount(): void;
  componentWillUnmount(): void;
  changePage(page: number): void;
};
const requests: { page: number; result: ReturnType<typeof deferred<Result>> }[] = [];
const OutsourcingList = load<new (props: object) => Instance>({
  antd: { Input: { Search: 'Search' } },
  'ming-ui': {},
  'ming-ui/components/Dialog/Confirm': {},
  '../../common/TableEmpty': {},
  '../../components/PaginationWrap': {},
  '../../config': { projectId: 'P' },
  '../groupDept/DetailDialog': {},
  'src/api/transfer': {
    getRelationStatistics({ pageIndex }: { pageIndex: number }) {
      const result = deferred<Result>();
      requests.push({ page: pageIndex, result });
      return result.promise;
    },
  },
});

async function main() {
  const component = new OutsourcingList({});
  Object.assign(component, {
    setState(patch: Partial<State>, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.componentDidMount();
  component.changePage(2);
  requests[1]!.result.resolve({ list: [{ accountId: 'second' }], allCount: 22 });
  await tick();
  requests[0]!.result.resolve({ list: [{ accountId: 'first' }], allCount: 11 });
  await tick();
  const { pageIndex, list, count, loading } = component.state;
  assert.deepEqual([pageIndex, list.map(row => row.accountId), count, loading], [2, ['second'], 22, false]);

  component.changePage(3);
  assert.equal(component.state.loading, true);
  requests[2]!.result.reject(new Error('network unavailable'));
  await tick();
  assert.deepEqual(
    requests.map(request => request.page),
    [1, 2, 3],
  );
  assert.equal(component.state.loading, false);

  component.changePage(4);
  component.componentWillUnmount();
  requests[3]!.result.resolve({ list: [{ accountId: 'unmounted' }], allCount: 44 });
  await tick();
  assert.deepEqual(
    component.state.list.map(row => row.accountId),
    ['second'],
  );
  assert.equal(component.state.count, 22);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
