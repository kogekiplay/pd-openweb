const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { test }: typeof import('node:test') = require('node:test');
const { setImmediate: tick }: typeof import('node:timers/promises') = require('node:timers/promises');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

type State = { libraryLoadFailed: boolean };
type Library = {
  state: State;
  setState(patch: Partial<State>): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
  render(): { props: { children: { props: { onClick?: () => void } } } };
};
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code?.replace(
  /\bimport\(/g,
  'loadChunk(',
);
assert.ok(compiled);

function fixture(initialize: (params: object) => void) {
  const requests: Array<ReturnType<typeof deferred<void>>> = [];
  const stubs: Record<string, unknown> = {
    'react-redux': { connect: () => (component: unknown) => component },
    'ming-ui': { LoadDiv: () => null },
    'src/components/upgradeVersion': {},
    'src/pages/chat/redux/actions': {},
    'src/utils/common': { emitter: new EventEmitter() },
  };
  const exports = {} as { default: new (props: object) => Library };
  new Function(
    'require',
    'exports',
    'window',
    'localStorage',
    'document',
    '$',
    '_l',
    '__api_server__',
    'loadChunk',
    compiled!,
  )(
    (id: string) => stubs[id] ?? require(id),
    exports,
    { platformENV: {}, MDLibrary: initialize },
    { getItem: () => 'project' },
    { documentElement: { clientHeight: 100 } },
    () => ({ length: 0, hide: () => {}, removeClass: () => {} }),
    (value: string) => value,
    { main: 'local-api' },
    (path: string) => {
      assert.equal(path, 'src/library/applibrary_v2');
      const request = deferred<void>();
      requests.push(request);
      return request.promise;
    },
  );
  const instance = new exports.default({});
  const writes: Array<Partial<State>> = [];
  instance.setState = patch => {
    writes.push(patch);
    Object.assign(instance.state, patch);
  };
  instance.componentDidMount();
  const retry = () => {
    const handler = instance.render().props.children.props.onClick;
    assert.ok(handler, 'the failed loader renders a retry action');
    handler();
    return handler;
  };
  return { instance, requests, retry, writes };
}

test('chunk failure can be retried, and a successful library is initialized only once', async t => {
  const initialize = t.mock.fn((_param: object) => {});
  const f = fixture(initialize);
  f.requests[0]!.reject(new Error('chunk offline'));
  await tick();
  assert.equal(f.instance.state.libraryLoadFailed, true);
  const retry = f.retry();
  retry();
  assert.equal(f.requests.length, 2);
  f.requests[1]!.resolve();
  await tick();
  retry();
  assert.equal(f.requests.length, 2);
  assert.equal(initialize.mock.callCount(), 1);
  assert.equal(f.instance.state.libraryLoadFailed, false);
  f.instance.componentWillUnmount();
});

test('initialization exceptions are retryable and a late module is ignored after leaving', async t => {
  const initialize = t.mock.fn((_param: object) => {
    throw new Error('init failed');
  });
  const f = fixture(initialize);
  f.requests[0]!.resolve();
  await tick();
  assert.equal(f.instance.state.libraryLoadFailed, true);
  f.retry();
  f.instance.componentWillUnmount();
  const writes = [...f.writes];
  f.requests[1]!.resolve();
  await tick();
  assert.equal(initialize.mock.callCount(), 1);
  assert.deepEqual(f.writes, writes);
});
