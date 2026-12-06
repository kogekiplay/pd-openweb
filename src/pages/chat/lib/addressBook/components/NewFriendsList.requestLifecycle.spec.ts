const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface FriendsList {
  setState(patch: object): void;
  componentDidMount(): void;
  componentWillUnmount?(): void;
}

const code = transformFileSync(`${__dirname}/NewFriendsList.tsx`)?.code;
assert.ok(code);

test('a new-friends response cannot write parent or local state after unmount', async () => {
  const response = deferred<{ allCount: number; list: { createAccount: { accountId: string } }[] }>();
  let requests = 0;
  let parentWrites = 0;
  let localWrites = 0;
  const moduleStub = {
    exports: {} as { default: new (props: { isLoaded: boolean; update: () => void }) => FriendsList },
  };
  new Function('exports', 'require', code)(moduleStub.exports, (name: string) => {
    if (name === '../api')
      return {
        fetchNewFriends: () => {
          requests++;
          return response.promise;
        },
      };
    if (name.startsWith('ming-ui/') || name === 'src/utils/common') return {};
    return require(name);
  });
  const list = new moduleStub.exports.default({
    isLoaded: false,
    update: () => {
      parentWrites++;
    },
  });
  list.setState = () => {
    localWrites++;
  };
  list.componentDidMount();
  assert.equal(requests, 1);
  assert.equal(localWrites, 1, 'mount sets loading');
  list.componentWillUnmount?.();
  localWrites = 0;
  response.resolve({ allCount: 1, list: [{ createAccount: { accountId: 'friend' } }] });
  await Promise.resolve();
  assert.equal(parentWrites, 0);
  assert.equal(localWrites, 0);
});
