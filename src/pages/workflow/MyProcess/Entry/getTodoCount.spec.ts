const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const test: typeof import('node:test').test = Reflect.get(globalThis, 'test') ?? require('node:test').test;
const { transformFileSync } = require('../../../../../scripts/spec-harness.ts');

const file = 'src/pages/workflow/MyProcess/Entry/index.tsx';
const compiled = transformFileSync(file);
assert.ok(compiled?.code);

type TodoCounts = {
  mySponsor: number;
  waitingWrite: number;
  waitingApproval: number;
  waitingExamine: number;
  waitingDispose: number;
  myProcessCount: number;
};

function loadGetTodoCount(getTodoCount: (params: Record<string, string>) => Promise<number[]>) {
  const target = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(target, target.exports, (id: string) => {
    if (id === 'src/pages/workflow/api/instanceVersion') return { getTodoCount };
    if (id === 'react') return require(id);
    return {};
  });
  return (target.exports as { getTodoCount: (params?: Record<string, string>) => Promise<TodoCounts> }).getTodoCount;
}

test('identical callers share the in-flight request and different archives finish independently', async () => {
  const calls: { params: Record<string, string>; resolve: (value: number[]) => void }[] = [];
  const getTodoCount = loadGetTodoCount(params => new Promise(resolve => calls.push({ params, resolve })));

  const topBar = getTodoCount();
  const dashboard = getTodoCount({});
  const archive = getTodoCount({ archivedId: 'old' });
  assert.equal(dashboard, topBar);
  assert.deepEqual(
    calls.map(call => call.params),
    [{}, { archivedId: 'old' }],
  );

  calls[1]?.resolve([12, 0, 0, 2, 3, 4]);
  assert.deepEqual(await archive, {
    mySponsor: 12,
    waitingWrite: 2,
    waitingApproval: 3,
    waitingExamine: 4,
    waitingDispose: 5,
    myProcessCount: 9,
  });
  calls[0]?.resolve([4, 0, 0, 1, 2, 3]);
  assert.deepEqual(
    await Promise.all([topBar, dashboard]),
    Array(2).fill({
      mySponsor: 4,
      waitingWrite: 1,
      waitingApproval: 2,
      waitingExamine: 3,
      waitingDispose: 3,
      myProcessCount: 6,
    }),
  );

  const refreshed = getTodoCount();
  assert.equal(calls.length, 3);
  calls[2]?.resolve([7]);
  assert.equal((await refreshed).mySponsor, 7);
});

test('API failures settle all consumers and allow a later retry', async () => {
  let calls = 0;
  const getTodoCount = loadGetTodoCount(async () => {
    if (++calls === 1) throw new Error('network failed');
    return [1, 0, 0, 2, 3, 4];
  });
  const oldError = console.error;
  const errors: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    errors.push(args);
  };
  try {
    const counts = await Promise.all([getTodoCount(), getTodoCount()]);
    assert.deepEqual(
      counts,
      Array(2).fill({
        mySponsor: 0,
        waitingWrite: 0,
        waitingApproval: 0,
        waitingExamine: 0,
        waitingDispose: 0,
        myProcessCount: 0,
      }),
    );
    assert.equal(errors.length, 1);
    assert.equal(calls, 1);
    assert.equal((await getTodoCount()).myProcessCount, 9);
    assert.equal(calls, 2);
  } finally {
    console.error = oldError;
  }
});
