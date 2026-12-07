import type { SpecHarness } from '../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'MemberList.tsx'));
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

type Row = { accountId: string };
type MemberList = {
  state: { loading: boolean; list: Row[]; pageIndex: number };
  componentDidMount(): void;
  changePage(page: number): void;
  getGroupsList(): void;
};
const request = () => deferred<{ groupMemberCount: number; groupUsers: Row[] }>();
const requests: { pageIndex: number; pending: ReturnType<typeof request> }[] = [];
const { default: MemberList } = loadComponent<{ default: new (props: object) => MemberList }>({
  antd: { Input: {} },
  'ming-ui': {},
  'ming-ui/components/Dialog/Confirm': {},
  '../../common/TableEmpty': {},
  '../../components/PaginationWrap': {},
  '../../config': { projectId: 'project' },
  'src/api/group': {
    getGroupUsers({ pageIndex }: { pageIndex: number }) {
      const pending = request();
      requests.push({ pageIndex, pending });
      return pending.promise;
    },
  },
});
Reflect.set(globalThis, '_l', (text: string) => text);
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const response = (accountId: string) => ({ groupMemberCount: 5, groupUsers: [{ accountId }] });

async function main() {
  const component = new MemberList({ groupId: 'group' });
  Object.assign(component, {
    setState(patch: Record<string, unknown>, done?: () => void) {
      Object.assign(component.state, patch);
      done?.();
    },
  });
  component.componentDidMount();
  requests[0]!.pending.resolve(response('old'));
  await tick();
  component.getGroupsList();
  requests[1]!.pending.reject(new Error('members unavailable'));
  await tick();
  assert.equal(component.state.loading, false);
  assert.deepEqual(component.state.list, [{ accountId: 'old' }]);

  component.getGroupsList();
  requests[2]!.pending.resolve(response('retry'));
  await tick();
  assert.deepEqual(component.state.list, [{ accountId: 'retry' }]);
  assert.equal(component.state.loading, false);

  component.changePage(2);
  component.changePage(3);
  requests[3]!.pending.reject(new Error('obsolete page failed'));
  await tick();
  assert.equal(component.state.loading, true);
  component.changePage(4);
  requests[5]!.pending.resolve(response('page4'));
  await tick();
  requests[4]!.pending.resolve(response('obsolete page'));
  await tick();
  assert.deepEqual(
    requests.map((item) => item.pageIndex),
    [1, 1, 1, 2, 3, 4],
  );
  assert.deepEqual(component.state.list, [{ accountId: 'page4' }]);
  assert.equal(component.state.loading, false);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
