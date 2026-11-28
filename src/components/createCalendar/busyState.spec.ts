const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'busyState.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const formatBusyDateRange = mod.exports['formatBusyDateRange'] as (
  start: Date | string,
  end: Date | string,
  allDay: boolean,
) => { start: string; end: string };
const createBusyRequestTracker = mod.exports['createBusyRequestTracker'] as () => {
  nextBatch: () => number;
  startMember: (id: string) => { batchId: number; memberRequestId: number };
  isCurrent: (id: string, batchId: number, memberRequestId: number) => boolean;
  invalidate: () => void;
};

// 1. All-day vs timed range formatting
assert.deepEqual(formatBusyDateRange('2026-11-18 10:30', '2026-11-18 11:30', false), {
  start: '2026-11-18 10:30',
  end: '2026-11-18 11:30',
});
assert.deepEqual(formatBusyDateRange('2026-11-18 10:30', '2026-11-19 11:30', true), {
  start: '2026-11-18 00:00',
  end: '2026-11-19 23:59',
});

// 2. Concurrent sibling members in the same batch remain current
const tracker = createBusyRequestTracker();
tracker.nextBatch();
const reqA1 = tracker.startMember('user-a');
const reqB1 = tracker.startMember('user-b');
assert.equal(tracker.isCurrent('user-a', reqA1.batchId, reqA1.memberRequestId), true);
assert.equal(tracker.isCurrent('user-b', reqB1.batchId, reqB1.memberRequestId), true);

// 3. Date/all-day change advances batch, discarding all stale in-flight responses
tracker.nextBatch();
assert.equal(tracker.isCurrent('user-a', reqA1.batchId, reqA1.memberRequestId), false);
assert.equal(tracker.isCurrent('user-b', reqB1.batchId, reqB1.memberRequestId), false);

const reqA2 = tracker.startMember('user-a');
assert.equal(tracker.isCurrent('user-a', reqA2.batchId, reqA2.memberRequestId), true);

// 4. Dialog close invalidates active requests
tracker.invalidate();
assert.equal(tracker.isCurrent('user-a', reqA2.batchId, reqA2.memberRequestId), false);

console.log('createCalendar busyState spec passed');
