import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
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

type Props = { processId: string; selectNodeId: string; selectNodeType: number };
type Detail = { name: string; searchMode?: string };
type Vector = {
  props: Props;
  state: { data: Detail };
  cacheResult: Detail;
  componentDidMount(): void;
  componentDidUpdate(previous: Props): void;
  componentWillUnmount(): void;
  getNodeDetail(props: Props): void;
};

test('only the newest A populates both normalized snapshots and unmount invalidates the next load', async () => {
  const calls: { id: string; response: ReturnType<typeof deferred<Detail>> }[] = [];
  const Vector = load<new (props: Props) => Vector>({
    'ming-ui': {},
    '../components': {},
    '../../../api/flowNode': {
      getNodeDetail({ nodeId }: { nodeId: string }) {
        const response = deferred<Detail>();
        calls.push({ id: nodeId, response });
        return response.promise;
      },
    },
  });
  const props = (selectNodeId: string): Props => ({ processId: 'P', selectNodeId, selectNodeType: 34 });
  const vector = new Vector(props('A'));
  const writes: Detail[] = [];
  Object.assign(vector, {
    setState({ data }: { data: Detail }) {
      writes.push(data);
      vector.state.data = data;
    },
  });
  const select = (id: string) => {
    const previous = vector.props;
    Object.assign(vector, { props: props(id) });
    vector.componentDidUpdate(previous);
  };

  vector.componentDidMount();
  select('B');
  select('A');
  assert.deepEqual(
    calls.map(call => call.id),
    ['A', 'B', 'A'],
  );
  calls[2]!.response.resolve({ name: 'fresh-A' });
  await calls[2]!.response.promise;
  calls[1]!.response.resolve({ name: 'stale-B' });
  calls[0]!.response.resolve({ name: 'old-A' });
  await calls[0]!.response.promise;
  assert.deepEqual(vector.state.data, { name: 'fresh-A', searchMode: 'vector' });
  assert.deepEqual(vector.cacheResult, vector.state.data);
  assert.notEqual(vector.cacheResult, vector.state.data);
  assert.equal(writes.length, 1);

  select('C');
  assert.equal(calls[3]?.id, 'C');
  vector.componentWillUnmount();
  calls[3]!.response.resolve({ name: 'after unmount' });
  await calls[3]!.response.promise;
  assert.equal(writes.length, 1);
  assert.equal(vector.cacheResult.name, 'fresh-A');
});
