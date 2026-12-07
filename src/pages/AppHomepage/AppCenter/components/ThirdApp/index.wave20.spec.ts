const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { setImmediate: tick }: typeof import('node:timers/promises') = require('node:timers/promises');
const {
  deferred,
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Apps = { top: object[]; account: { apps: object[] }; projects: object[] };
type State = { data: Apps; isLoading: boolean; hasError: boolean };
type Element = { type: unknown; props: { children?: Element; onClick?: () => void } };
type Subject = {
  state: State;
  setState(patch: Partial<State>): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
  handleSetTopClick(value: boolean, app: object): void;
  render(): Element;
};
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);

function fixture() {
  const list: Array<ReturnType<typeof deferred<{ data: Apps }>>> = [];
  const pin: Array<ReturnType<typeof deferred<boolean>>> = [];
  const empty: Apps = { top: [], account: { apps: [] }, projects: [] };
  const stubs: Record<string, unknown> = {
    'api/application': {
      getAccountApps() {
        const request = deferred<{ data: Apps }>();
        list.push(request);
        return request.promise;
      },
      updateAccountAppTop() {
        const request = deferred<boolean>();
        pin.push(request);
        return request.promise;
      },
    },
    'ming-ui': { LoadDiv: () => null, Icon: () => null, Dialog: () => null },
    './ThirdAppGroup': () => null,
    './index.less': {},
  };
  const exports = {} as { default: new (props: object) => Subject };
  new Function('require', 'exports', '_l', compiled!)((id: string) => stubs[id] ?? require(id), exports, String);
  const instance = new exports.default({});
  const writes: Array<Partial<State>> = [];
  instance.setState = patch => {
    writes.push(patch);
    Object.assign(instance.state, patch);
  };
  instance.componentDidMount();
  const retry = () => {
    const action = instance.render().props.children?.props.children;
    assert.equal(action?.type, 'button');
    const handler = action?.props.onClick;
    assert.ok(handler);
    handler();
  };
  return { instance, list, pin, empty, writes, retry };
}

test('list failure shows a retry, a successful empty list is distinct, and pin refresh can recover', async () => {
  const f = fixture();
  f.list[0]!.reject(new Error('list offline'));
  await tick();
  assert.equal(f.instance.state.isLoading, false);
  assert.equal(f.instance.state.hasError, true);
  f.retry();
  f.list[1]!.resolve({ data: f.empty });
  await tick();
  assert.deepEqual(f.instance.state, { data: f.empty, isLoading: false, hasError: false });
  assert.equal(f.instance.render().props.children?.props.children?.type, 'div');

  f.instance.handleSetTopClick(true, { id: 'app' });
  f.pin[0]!.resolve(true);
  await tick();
  assert.equal(f.list.length, 3);
  f.list[2]!.reject(new Error('pin refresh failed'));
  await tick();
  assert.equal(f.instance.state.hasError, true);
  f.retry();
  const pinned = { ...f.empty, top: [{ id: 'app' }] };
  f.list[3]!.resolve({ data: pinned });
  await tick();
  assert.deepEqual(f.instance.state, { data: pinned, isLoading: false, hasError: false });

  f.instance.handleSetTopClick(true, { id: 'other' });
  f.pin[1]!.reject(new Error('could not pin'));
  await tick();
  assert.equal(f.instance.state.hasError, true);
  assert.equal(f.instance.state.isLoading, false);
  f.instance.componentWillUnmount();
});

test('closing a loading dialog suppresses both late list writes and late pin refreshes', async () => {
  const f = fixture();
  f.instance.handleSetTopClick(true, { id: 'app' });
  f.instance.componentWillUnmount();
  const writes = [...f.writes];
  f.list[0]!.reject(new Error('closed'));
  f.pin[0]!.resolve(true);
  await tick();
  assert.equal(f.list.length, 1);
  assert.deepEqual(f.writes, writes);
});
