import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function load<T>(stubs: Record<string, unknown>): T {
  const target = { exports: {} };
  new Function('require', 'module', 'exports', '_l', code!)(
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : require(request)),
    target,
    target.exports,
    (text: string) => text,
  );
  return (target.exports as { default: T }).default;
}

type Props = { match: { params: { apkId: string } } };
type App = { name: string };
type State = { name?: string; data?: App | null };
type Instance = {
  props: Props;
  state: State;
  componentDidMount(): void;
  componentDidUpdate(prev: Props): void;
  componentWillUnmount(): void;
};

test('switching apps loads the new title and ignores older responses', async () => {
  const calls: { appId: string; response: ReturnType<typeof deferred<App>> }[] = [];
  const Header = load<new (props: Props) => Instance>({
    'api/homeApp': {
      getApp({ appId }: { appId: string }) {
        const response = deferred<App>();
        calls.push({ appId, response });
        return response.promise;
      },
    },
    'ming-ui': {},
    '../../../router/navigateTo': {},
    './index.less': {},
  });
  const props = (apkId: string): Props => ({ match: { params: { apkId } } });
  const header = new Header(props('A'));
  Object.assign(header, {
    setState(state: State) {
      Object.assign(header.state, state);
    },
  });
  header.componentDidMount();
  const select = (id: string) => {
    const previous = header.props;
    Object.assign(header, { props: props(id) });
    header.componentDidUpdate(previous);
  };
  select('B');
  assert.deepEqual(
    calls.map(call => call.appId),
    ['A', 'B'],
  );
  calls[1]!.response.resolve({ name: 'title B' });
  await calls[1]!.response.promise;
  calls[0]!.response.resolve({ name: 'title A' });
  await calls[0]!.response.promise;
  assert.equal(header.state.name, 'title B');

  select('C');
  assert.equal(header.state.data, null);
  assert.equal(header.state.name, '');
  header.componentWillUnmount();
  calls[2]!.response.resolve({ name: 'title C' });
  await calls[2]!.response.promise;
  assert.equal(header.state.data, null);
});
