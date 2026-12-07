import type { SpecHarness } from '../../../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const loaded = { exports: {} };
Reflect.set(globalThis, '_l', (text: string) => text);

const load = (stubs: Record<string, unknown>) => {
  new Function('require', 'module', 'exports', compiled.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : /\.less$/.test(request) ? {} : require(request),
    loaded,
    loaded.exports,
  );
  return (loaded.exports as { default: Constructor }).default;
};
type User = { accountId: string };
type Input = { props: { onChange(event: { target: { value: string } }): void } };
type Constructor = new (props: { selectedUsersIds: string[] }) => {
  state: { dataList: User[] };
  componentDidMount(): void;
  componentWillUnmount(): void;
  render(): { props: { children: { props: { children: [{ props: { children: [unknown, Input] } }] } } } };
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const request = () => deferred<{ list: User[]; pageIndex: number }>();
const calls: { keywords: string; result: ReturnType<typeof request> }[] = [];
const SelectUser = load({
  'ming-ui': {},
  'ming-ui/components/Checkbox': {},
  'ming-ui/components/FunctionWrap': {},
  'src/api/department': {
    pagedDeptAccountShrotInfos({ keywords }: { keywords: string }) {
      const result = request();
      calls.push({ keywords, result });
      return result.promise;
    },
  },
});
const waitForDebounce = () => new Promise<void>(resolve => setTimeout(resolve, 525));
const users = (id: string) => ({ pageIndex: 1, list: [{ accountId: id }] });

async function main() {
  const component = new SelectUser({ selectedUsersIds: [] });
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.componentDidMount();
  const input = component.render().props.children.props.children[0].props.children[1];
  for (const value of ['a', 'ab', 'abc']) input.props.onChange({ target: { value } });
  calls[0]!.result.resolve(users('old'));
  await tick();
  const earlyList = component.state.dataList;
  await waitForDebounce();
  assert.deepEqual(
    calls.map(call => call.keywords),
    ['', 'abc'],
  );
  assert.deepEqual(earlyList, []);
  calls[1]!.result.resolve(users('current'));
  await tick();
  assert.deepEqual(component.state.dataList, [{ accountId: 'current' }]);
  input.props.onChange({ target: { value: 'in flight' } });
  await waitForDebounce();
  input.props.onChange({ target: { value: 'scheduled' } });
  component.componentWillUnmount();
  calls[2]!.result.resolve(users('unmounted'));
  await waitForDebounce();
  assert.equal(calls.length, 3);
  assert.deepEqual(component.state.dataList, [{ accountId: 'current' }]);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
