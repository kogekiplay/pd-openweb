const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface Props {
  session: { id: string; groupMemberCount: number };
}
interface Result {
  groupUsers: { accountId: string }[];
  groupMemberCount: number;
}
interface Panel {
  props: Props;
  state: Result & { members: Result['groupUsers'] };
  setState(patch: Partial<Panel['state']>, callback?: () => void): void;
  componentDidMount(): void;
  componentDidUpdate(previous: Props): void;
  handleDropdownChange(value: number): void;
}

const code = transformFileSync(`${__dirname}/Panel.tsx`)?.code;
assert.ok(code);

test('a late filter or an old session cannot overwrite the active list and member count', async () => {
  const requests: { params: { type: number; groupId: string }; response: ReturnType<typeof deferred<Result>> }[] = [];
  const moduleStub = { exports: {} as { default: new (props: Props) => Panel } };
  new Function('exports', 'require', '_l', code)(
    moduleStub.exports,
    (name: string) => {
      if (name === 'src/api/group') {
        return {
          getGroupUsers: (params: (typeof requests)[number]['params']) => {
            const response = deferred<Result>();
            requests.push({ params, response });
            return response.promise;
          },
        };
      }
      if (name === 'ming-ui' || name.startsWith('ming-ui/') || name === './InviteOrAddUsers') return {};
      return require(name);
    },
    (message: string) => message,
  );
  const panel = new moduleStub.exports.default({ session: { id: 'first', groupMemberCount: 1 } });
  panel.setState = (patch, callback) => {
    Object.assign(panel.state, patch);
    callback?.();
  };
  panel.componentDidMount();
  panel.handleDropdownChange(4);
  assert.deepEqual(
    requests.map(({ params }) => [params.groupId, params.type]),
    [
      ['first', 1],
      ['first', 4],
    ],
  );

  requests[1]!.response.resolve({ groupUsers: [{ accountId: 'B' }], groupMemberCount: 1 });
  await Promise.resolve();
  requests[0]!.response.resolve({ groupUsers: [{ accountId: 'A' }], groupMemberCount: 9 });
  await Promise.resolve();
  assert.deepEqual(panel.state.members, [{ accountId: 'B' }]);
  assert.equal(panel.state.groupMemberCount, 1);

  panel.handleDropdownChange(1);
  const previous = panel.props;
  panel.props = { session: { id: 'second', groupMemberCount: 1 } };
  panel.componentDidUpdate(previous);
  assert.equal(requests[3]?.params.groupId, 'second');
  requests[3]!.response.resolve({ groupUsers: [{ accountId: 'new-session' }], groupMemberCount: 1 });
  requests[2]!.response.resolve({ groupUsers: [{ accountId: 'old-session' }], groupMemberCount: 9 });
  await Promise.resolve();
  assert.deepEqual(panel.state.members, [{ accountId: 'new-session' }]);
  assert.equal(panel.state.groupMemberCount, 1);
});
