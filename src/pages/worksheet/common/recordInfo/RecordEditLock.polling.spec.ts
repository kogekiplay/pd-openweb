const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/RecordEditLock.tsx`)?.code;
assert.ok(code);
interface Lock {
  checkAndLock: (() => void) & { cancel(): void };
  lockStatusInterval: number | null;
  destroy(): void;
  pollGetLockStatus(): void;
}
interface LockOptions {
  worksheetId: string;
  recordId: string;
  updateLockedUser(value: unknown): void;
}
const moduleStub = { exports: {} as { default: new (options: LockOptions) => Lock } };
const active = new Map<number, () => void>();
let nextId = 0;
let response = deferred<{ status: number }>();
const locked = { status: 2, lockAccount: { id: 'editor' } };
const api = {
  checkRowEditLock: (_params: unknown, options?: unknown) => (options ? locked : response.promise),
  getRowEditLock: () => locked,
};
new Function('module', 'exports', 'require', 'setInterval', 'clearInterval', '_l', 'alert', code)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (name === 'src/api/worksheet') return api;
    if (['lodash', 'moment'].includes(name)) return require(name);
    return {};
  },
  (fn: () => void) => {
    const id = nextId++;
    active.set(id, fn);
    return id;
  },
  (id: number) => active.delete(id),
  (value: string) => value,
  () => {},
);
async function run() {
  const updates: unknown[] = [];
  const lock = new moduleStub.exports.default({
    worksheetId: 'sheet',
    recordId: 'row',
    updateLockedUser: value => updates.push(value),
  });
  assert.equal(active.size, 1);
  lock.checkAndLock();
  lock.checkAndLock.cancel();
  assert.equal(active.size, 1);
  active.get(0)!();
  lock.destroy();
  assert.equal(active.size, 0);
  assert.equal(lock.lockStatusInterval, null);
  const oldResponse = response;
  response = deferred();
  lock.pollGetLockStatus();
  active.get(1)!();
  oldResponse.resolve({ status: 1 });
  await Promise.resolve();
  assert.deepEqual(updates, [locked.lockAccount]);
  assert.equal(active.size, 1);
  response.resolve({ status: 1 });
  await Promise.resolve();
  assert.deepEqual(updates, [locked.lockAccount, null]);
  assert.equal(active.size, 0);
  assert.equal(lock.lockStatusInterval, null);
}
void run();
