type ScrollSlot = 'chartScroll' | 'groupingScroll';
interface ScrollFixture {
  x: number;
  y: number;
  scrollTo?(x: number, y: number): void;
  _execEvent?(): void;
}
interface ScrollController {
  chartScrollLocked: boolean;
  groupingScrollLocked: boolean;
  subscribe(listener: () => void): () => void;
  getSnapshot(): Record<ScrollSlot, ScrollFixture | null>;
  syncVertical(slot: ScrollSlot): void;
  install(slot: ScrollSlot, scroll: ScrollFixture): () => void;
}

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  createGunterScrollController,
  getGunterScroll,
  registerGunterScroll,
}: {
  createGunterScrollController: () => ScrollController;
  getGunterScroll: (store: () => void, key: string) => ScrollController | undefined;
  registerGunterScroll: (store: () => void, key: string, controller: ScrollController) => () => void;
} = require('./scrollState.ts');
const storeA = () => {};
const storeB = () => {};
const a = createGunterScrollController();
const b = createGunterScrollController();
const a2 = createGunterScrollController();
const view = 'worksheet:view';
const unbindA = registerGunterScroll(storeA, view, a);
const unbindB = registerGunterScroll(storeB, view, b);
const unbindA2 = registerGunterScroll(storeA, view, a2);
assert.equal(getGunterScroll(storeA, view), a2);
assert.equal(getGunterScroll(storeB, view), b);
unbindA2();
assert.equal(getGunterScroll(storeA, view), a);
assert.equal(getGunterScroll(storeA, 'different-view'), undefined);
let updates = 0;
const unsubscribe = a.subscribe(() => {
  updates++;
});
const first = { x: -35, y: -10 };
const second = { x: -10, y: -120 };
const grouping = { x: -50, y: -10 };
const closeFirst = a.install('chartScroll', first);
const closeGrouping = a.install('groupingScroll', grouping);
const closeSecond = a.install('chartScroll', second);
const closeB = b.install('chartScroll', first);
closeFirst();
assert.deepEqual(a.getSnapshot(), { chartScroll: second, groupingScroll: grouping });
assert.deepEqual(b.getSnapshot(), { chartScroll: first, groupingScroll: null });
assert.equal(updates, 3);
a.chartScrollLocked = true;
assert.equal(b.chartScrollLocked, false);
closeSecond();
closeGrouping();
assert.deepEqual(a.getSnapshot(), { chartScroll: null, groupingScroll: null });
assert.equal(updates, 5);
unsubscribe();
unbindA();
assert.equal(getGunterScroll(storeA, view), undefined);
assert.equal(getGunterScroll(storeB, view), b);
closeB();
unbindB();

function mockScroll(x: number, y: number, notify: () => void) {
  return {
    x,
    y,
    writes: 0,
    scrollTo(x: number, y: number) {
      this.x = x;
      this.y = y;
      this.writes++;
    },
    _execEvent: notify,
  };
}
const left = createGunterScrollController();
const right = createGunterScrollController();
const leftChart = mockScroll(-20, -600, () => left.syncVertical('chartScroll'));
const leftDirectory = mockScroll(-10, 0, () => left.syncVertical('groupingScroll'));
const rightChart = mockScroll(-30, -800, () => right.syncVertical('chartScroll'));
const rightDirectory = mockScroll(0, 0, () => right.syncVertical('groupingScroll'));
left.install('chartScroll', leftChart);
left.install('groupingScroll', leftDirectory);
right.install('chartScroll', rightChart);
right.install('groupingScroll', rightDirectory);
left.syncVertical('chartScroll');
assert.deepEqual([leftDirectory.x, leftDirectory.y], [-10, -600]);
assert.equal(leftChart.writes, 0, 'Programmatic follow-up must not feed back into the source');
assert.equal(rightDirectory.writes, 0);
leftDirectory.y = -300;
left.syncVertical('groupingScroll');
assert.deepEqual([leftChart.x, leftChart.y], [-20, -300]);
assert.equal(rightChart.writes, 0);
right.groupingScrollLocked = true;
right.syncVertical('chartScroll');
assert.equal(rightDirectory.writes, 0);
