const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface Props {
  worksheetId: string;
  rowId: string;
}
interface ChatCount {
  props: Props;
  state: { discussionCount: number };
  setState(patch: Partial<ChatCount['state']>): void;
  componentDidMount(): void;
  componentDidUpdate?(previous: Props): void;
  componentWillUnmount?(): void;
  getDiscussionsCount(): void;
}

const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

test('only the current count request can write after navigation or refresh', async () => {
  const requests: { sourceId: string; response: ReturnType<typeof deferred<{ data: number }>> }[] = [];
  const moduleStub = { exports: {} as { default: new (props: Props) => ChatCount } };
  new Function('exports', 'require', 'md', code)(
    moduleStub.exports,
    (name: string) => {
      if (name === 'styled-components') return { div: () => 'div' };
      if (name === 'ming-ui' || name === 'src/utils/project') return {};
      if (name === 'src/utils/retryableComponent') return () => () => null;
      if (name === 'src/api/discussion') {
        return {
          getDiscussionsCount: ({ sourceId }: { sourceId: string }) => {
            const response = deferred<{ data: number }>();
            requests.push({ sourceId, response });
            return response.promise;
          },
        };
      }
      return require(name);
    },
    { global: { Account: { isPortal: false } } },
  );
  const count = new moduleStub.exports.default({ worksheetId: 'sheet', rowId: 'A' });
  const writes: number[] = [];
  count.setState = patch => {
    if (patch.discussionCount !== undefined) writes.push(patch.discussionCount);
    Object.assign(count.state, patch);
  };
  count.componentDidMount();
  const previous = count.props;
  count.props = { ...previous, rowId: 'B' };
  if (count.componentDidUpdate) count.componentDidUpdate(previous);
  else count.getDiscussionsCount();
  assert.deepEqual(
    requests.map(request => request.sourceId),
    ['sheet|A', 'sheet|B'],
  );
  requests[1]!.response.resolve({ data: 3 });
  await Promise.resolve();
  requests[0]!.response.resolve({ data: 8 });
  await Promise.resolve();
  assert.equal(count.state.discussionCount, 3);
  assert.deepEqual(writes, [3]);

  count.getDiscussionsCount();
  count.componentWillUnmount?.();
  requests[2]!.response.resolve({ data: 5 });
  await Promise.resolve();
  assert.deepEqual(writes, [3]);
});
