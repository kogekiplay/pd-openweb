const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../../scripts/spec-harness.ts');

function loadModule(filename: string): Record<string, unknown> {
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  const transformed = transformFileSync(path.join(__dirname, filename), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(transformed && typeof transformed.code === 'string');
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);
  return mod.exports;
}

const mutationMod = loadModule('eventMutation.ts');
const prefsMod = loadModule('calendarPreferences.ts');

const computeDropResizeRange = mutationMod['computeDropResizeRange'] as (input: {
  start: Date | string | null | undefined;
  end: Date | string | null | undefined;
  oldStartTime?: string | Date | null | undefined;
  oldEndTime?: string | Date | null | undefined;
  isAllDay: boolean;
  isAllCalendar: boolean;
}) => { start: string; end: string; startIso: string; endIso: string };

const createPendingMutationGuard = mutationMod['createPendingMutationGuard'] as () => {
  tryAcquire: (eventKey: string) => (() => void) | null;
  isPending: (eventKey: string) => boolean;
  clear: () => void;
};

// 1. P1-29: All-day exclusive end 2026-11-18 must become inclusive 2026-11-17 (NOT 2026-11-14 from .day(-1)!)
const allDaySingle = computeDropResizeRange({
  start: '2026-11-17T00:00:00',
  end: '2026-11-18T00:00:00',
  isAllDay: true,
  isAllCalendar: false,
});
assert.equal(allDaySingle.start, '2026-11-17');
assert.equal(allDaySingle.end, '2026-11-17');

// Multi-day all-day event (exclusive end 2026-11-20 -> inclusive 2026-11-19)
const allDayMulti = computeDropResizeRange({
  start: '2026-11-17T00:00:00',
  end: '2026-11-20T00:00:00',
  isAllDay: true,
  isAllCalendar: false,
});
assert.equal(allDayMulti.start, '2026-11-17');
assert.equal(allDayMulti.end, '2026-11-19');

// Single-day all-day with null end falls back to start day
const allDayNoEnd = computeDropResizeRange({
  start: '2026-11-17T00:00:00',
  end: null,
  isAllDay: true,
  isAllCalendar: false,
});
assert.equal(allDayNoEnd.start, '2026-11-17');
assert.equal(allDayNoEnd.end, '2026-11-17');

// 2. P1-29: Updating ALL recurring instances preserves backend oldStartTime/oldEndTime untouched
const recurringAll = computeDropResizeRange({
  start: '2026-11-17T00:00:00',
  end: '2026-11-18T00:00:00',
  oldStartTime: '2026-10-01 00:00:00',
  oldEndTime: '2026-10-02 23:59:59',
  isAllDay: true,
  isAllCalendar: true,
});
assert.equal(recurringAll.start, '2026-10-01 00:00:00');
assert.equal(recurringAll.end, '2026-10-02 23:59:59');

// 3. P2-48: Pending mutation guard blocks concurrent drags on same event and releases cleanly
const guard = createPendingMutationGuard();
const releaseA = guard.tryAcquire('cal-1');
assert.ok(releaseA);
assert.equal(guard.isPending('cal-1'), true);
assert.equal(guard.tryAcquire('cal-1'), null, 'Second concurrent mutation on same event is rejected');
assert.ok(guard.tryAcquire('cal-2'), 'Different event is not blocked');
releaseA();
assert.equal(guard.isPending('cal-1'), false);
assert.ok(guard.tryAcquire('cal-1'), 'Event can be mutated again after release');

// 4. P2-49: Calendar display preferences persistence & validation
const loadCalendarSettings = prefsMod['loadCalendarSettings'] as (s: { getItem: (k: string) => string | null }) => {
  weekDays: number;
  firstDay: number;
};
const saveCalendarSettings = prefsMod['saveCalendarSettings'] as (
  next: { weekDays: number; firstDay: number },
  s: { setItem: (k: string, v: string) => void },
) => { weekDays: number; firstDay: number };

const store = new Map<string, string>();
const mockStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    store.set(k, v);
  },
};

assert.deepEqual(loadCalendarSettings(mockStorage), { weekDays: 7, firstDay: 0 });
saveCalendarSettings({ weekDays: 5, firstDay: 1 }, mockStorage);
assert.deepEqual(loadCalendarSettings(mockStorage), { weekDays: 5, firstDay: 1 });

// Corrupted or out-of-range stored values fall back safely
store.set('calendarDisplaySettings', '{"weekDays":3,"firstDay":9}');
assert.deepEqual(loadCalendarSettings(mockStorage), { weekDays: 7, firstDay: 0 });
store.set('calendarDisplaySettings', 'not-json{');
assert.deepEqual(loadCalendarSettings(mockStorage), { weekDays: 7, firstDay: 0 });

console.log('calendar eventMutation & preferences spec passed');
