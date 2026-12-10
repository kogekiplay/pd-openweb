const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/RecordEditLock.tsx`, {
  plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
})?.code;
assert.ok(code);
interface Lock {
  checkAndLock: (() => void) & { cancel(): void };
  lockStatusInterval: number | null;
  destroy(): void;
  pollGetLockStatus(): void;
  resetLockTimers(): void;
}
interface LockOptions {
  worksheetId: string;
  recordId: string;
  rowEditLock?: { expiretime: string; countdown: string };
  updateLockedUser?(value: unknown): void;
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
const timers = new Map<number, () => void>();
const wrapped: { name: string; props: Record<string, unknown> }[] = [];
let mobile = true;
let imports = 0;
let failImport = false;
let now = 1_000;
const Clock = class extends Date { static override now() { return now; } };
let hostRecordId = 'row';
const documentStub = {
  querySelectorAll: () => [{ isConnected: true, getAttribute: () => hostRecordId }],
};
const flush = () => new Promise(resolve => setImmediate(resolve));
new Function(
  'module', 'exports', 'require', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', '_l', 'alert', 'Date', 'document', code,
)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (name === 'src/api/worksheet') return api;
    if (name === 'src/utils/common') return { browserIsMobile: () => mobile };
    if (name === 'ming-ui') return {
      FunctionWrap: (component: { name: string }, props: Record<string, unknown>) => wrapped.push({ name: component.name, props }),
    };
    if (name === 'ming-ui/components/Dialog') {
      imports += 1;
      if (failImport) throw new Error('Offline');
      return () => null;
    }
    if (['lodash', 'moment'].includes(name)) return require(name);
    return {};
  },
  (fn: () => void) => {
    const id = nextId++;
    active.set(id, fn);
    return id;
  },
  (id: number) => active.delete(id),
  (fn: () => void) => {
    const id = nextId++;
    timers.set(id, fn);
    return id;
  },
  (id: number) => timers.delete(id),
  (value: string) => value,
  () => {},
  Clock,
  documentStub,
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

  const editing = new moduleStub.exports.default({
    worksheetId: 'sheet',
    recordId: 'row',
    rowEditLock: { expiretime: '2', countdown: '0' },
  });
  const fire = () => {
    const [id, callback] = [...timers.entries()][0];
    timers.delete(id);
    callback();
  };
  editing.resetLockTimers();
  assert.equal(imports, 0, 'Starting edit lock timers must not import a Dialog');
  fire();
  assert.equal(wrapped[0]?.name, 'TimeOutDialog');
  assert.equal(imports, 0, 'Mobile timeout uses MobileConfirmPopup without importing Dialog');
  mobile = false;
  editing.resetLockTimers();
  fire();
  editing.destroy(); // changing record before webpack finishes
  await flush();
  assert.equal(imports, 1);
  assert.equal(wrapped.length, 1, 'Superseded desktop timeout must not open');

  failImport = true;
  editing.resetLockTimers();
  fire();
  await flush();
  assert.equal(wrapped.length, 1);
  failImport = false;
  fire();
  await flush();
  assert.equal(imports, 3);
  assert.equal(wrapped[1]?.name, 'TimeOutDialog');
  assert.equal(typeof wrapped[1]?.props['DesktopDialog'], 'function');
  assert.equal(wrapped[1]?.props['deadline'], 121_000);
  editing.destroy();

  const countdown = new moduleStub.exports.default({
    worksheetId: 'sheet',
    recordId: 'countdown',
    rowEditLock: { expiretime: '2', countdown: '1' },
  });
  countdown.resetLockTimers();
  now = 61_000;
  fire();
  now = 121_000; // A slow chunk must never restart the elapsed countdown.
  await flush();
  assert.equal(imports, 4);
  assert.equal(wrapped[2]?.name, 'TimeOutDialog');
  assert.equal(wrapped[2]?.props['deadline'], 121_000);
  countdown.destroy();

  editing.resetLockTimers();
  fire();
  hostRecordId = 'next-row';
  await flush();
  assert.equal(imports, 5);
  assert.equal(wrapped.length, 3, 'A reused desktop host changes row before the old lock is destroyed');
  editing.destroy();
}
void run();
