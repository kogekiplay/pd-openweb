const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const lodash: typeof import('lodash') = require('lodash');

interface DataFormatFixture {
  debounceByKey<T>(fn: (value: T) => Promise<T>, wait: number): (key: string, value: T) => Promise<T | null>;
}
const timers: Array<() => unknown> = [];
const debounce = (callback: (...args: unknown[]) => unknown) => {
  let args: unknown[];
  const flush = () => callback(...args);
  timers.push(flush);
  return (...next: unknown[]) => {
    args = next;
  };
};
const compiled = transformFileSync(`${__dirname}/DataFormatBase.ts`);
assert.ok(compiled?.code);
const moduleStub = { exports: {} as { default: new (options: object) => DataFormatFixture } };
new Function('module', 'exports', 'require', compiled.code)(moduleStub, moduleStub.exports, (name: string) => {
  if (name === 'lodash') return { ...lodash, debounce };
  if (name === 'src/utils/common') return { browserIsMobile: () => false };
  if (name === './config') return { FROM: {} };
  return {};
});

async function run() {
  const format = new moduleStub.exports.default({ data: [], requestPool: {}, forceSync: true, ignoreLock: true });
  const requested: number[] = [];
  const writes: number[] = [];
  const response = deferred<number>();
  const query = format.debounceByKey<number>(async value => {
    requested.push(value);
    return response.promise;
  }, 100);
  const apply = (value: number | null) => {
    if (value !== null) writes.push(value);
    return value;
  };
  const oldResult = query('field', 1).then(apply);
  const newResult = query('field', 2).then(apply);
  assert.equal(timers.length, 1);
  const runQuery = timers[0]!();
  assert.deepEqual(requested, [2]);
  response.resolve(2);
  await runQuery;
  const pending = Symbol('pending');
  const settled = await Promise.race([
    Promise.all([oldResult, newResult]),
    new Promise(resolve => setImmediate(() => resolve(pending))),
  ]);
  assert.deepEqual(settled, [null, 2]);
  assert.deepEqual(writes, [2]);

  const oldInFlight = deferred<number>();
  const nextInFlight = deferred<number>();
  const inFlight = format.debounceByKey<number>(value => (value === 3 ? oldInFlight.promise : nextInFlight.promise), 100);
  const superseded = inFlight('field', 3).then(apply);
  const oldRun = timers.at(-1)!();
  const current = inFlight('field', 4).then(apply);
  const currentRun = timers.at(-1)!();
  oldInFlight.resolve(3);
  nextInFlight.resolve(4);
  await Promise.all([oldRun, currentRun]);
  assert.equal(await superseded, null);
  assert.equal(await current, 4);
  assert.deepEqual(writes, [2, 4]);
}
void run();
