import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'AppLog.tsx'));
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
type Row = { message: string };
type Result = { logs: Row[] };
type State = { keyword: string; list: Row[] | null; loading: boolean };
type Instance = {
  state: State;
  componentDidMount(): void;
  componentWillUnmount(): void;
  updateState(patch: { keyword: string }): void;
  searchDataList: (() => void) & { cancel(): void };
};
const requests: { keyword: string; result: ReturnType<typeof deferred<Result>>; aborted: boolean }[] = [];
const AppLog = load<new (props: object) => Instance>({
  'ming-ui': {},
  'ming-ui/antd-components': {},
  'src/pages/Admin/common/datePickerFilter': {},
  'src/utils/createLinksForMessage': {},
  '../../../config': { projectId: 'P' },
  'src/api/appManagement': {
    getLogs({ keyword }: { keyword: string }) {
      const result = deferred<Result>();
      const request = { keyword, result, aborted: false };
      requests.push(request);
      return Object.assign(result.promise, {
        abort() {
          request.aborted = true;
          result.reject(new Error('cancelled log request'));
        },
      });
    },
  },
});

async function main() {
  const component = new AppLog({});
  Object.assign(component, {
    setState(patch: Partial<State>, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.componentDidMount();
  component.updateState({ keyword: 'new' });
  await tick();
  assert.deepEqual(
    requests.map(request => request.keyword),
    ['', 'new'],
  );
  assert.equal(requests[0]!.aborted, true);
  assert.equal(component.state.loading, true);
  requests[1]!.result.resolve({ logs: [{ message: 'new' }] });
  await tick();
  assert.deepEqual(
    component.state.list?.map(row => row.message),
    ['new'],
  );
  assert.equal(component.state.loading, false);

  component.searchDataList.cancel();
  component.updateState({ keyword: 'in flight' });
  component.updateState({ keyword: 'queued' });
  component.componentWillUnmount();
  await tick();
  assert.equal(requests[2]!.aborted, true);
  assert.equal(component.state.loading, true, 'an unmounted request changed loading');
  await new Promise<void>(resolve => setTimeout(resolve, 225));
  assert.equal(requests.length, 3, 'the trailing search ran after unmount');
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
