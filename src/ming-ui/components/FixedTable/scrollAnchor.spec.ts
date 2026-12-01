const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { computeScrollAnchor, computeAnchoredScrollTop, resolveScrollAfterResize } =
  require('./scrollAnchor.ts') as typeof import('./scrollAnchor');

const rowCount = 10_000;
const densities = [32, 38, 44, 38, 32];
const targetRows = [0, 2500, 5000, 9999];
const noScan = () => assert.fail('The uniform path must not call the row height getter');

for (const rowIndex of targetRows) {
  for (const initialOffset of [0, 11, 31]) {
    let scrollTop = rowIndex * densities[0] + initialOffset;
    for (let index = 1; index < densities.length; index++) {
      const previous = densities[index - 1];
      const next = densities[index];
      const anchor = computeScrollAnchor(scrollTop, rowCount, noScan, previous);
      assert.equal(anchor.rowIndex, rowIndex);
      scrollTop = computeAnchoredScrollTop(anchor, rowCount, noScan, 0, next);
      assert.equal(computeScrollAnchor(scrollTop, rowCount, noScan, next).rowIndex, rowIndex);
    }
    assert.ok(Math.abs(scrollTop - rowIndex * densities[0] - initialOffset) <= 1);
  }
}

function mixedHeight(density: number, index: number): number {
  if (index === rowCount - 1) return 26;
  return index % 50 === 0 ? 42 : density;
}

for (const rowIndex of [...targetRows, 5001]) {
  const offset = 17;
  let scrollTop = offset;
  for (let index = 0; index < rowIndex; index++) scrollTop += mixedHeight(densities[0], index);
  const originalTop = scrollTop;
  for (let index = 1; index < densities.length; index++) {
    const previousHeight = (row: number) => mixedHeight(densities[index - 1], row);
    const nextHeight = (row: number) => mixedHeight(densities[index], row);
    const anchor = computeScrollAnchor(scrollTop, rowCount, previousHeight);
    assert.equal(anchor.rowIndex, rowIndex);
    let calls = 0;
    scrollTop = computeAnchoredScrollTop(
      anchor,
      rowCount,
      row => {
        calls++;
        return nextHeight(row);
      },
      0,
    );
    assert.equal(calls, rowCount, 'Variable heights require one linear pass to compute the new bounds');
    assert.equal(computeScrollAnchor(scrollTop, rowCount, nextHeight).rowIndex, rowIndex);
  }
  assert.ok(Math.abs(scrollTop - originalTop) <= 1);
}

const pastEnd = { rowIndex: 9999, offsetInRow: 31, rowHeight: 32 };
assert.deepEqual(computeScrollAnchor(Infinity, rowCount, noScan, 32), pastEnd);
assert.deepEqual(
  computeScrollAnchor(1e6, rowCount, () => 32),
  pastEnd,
);
assert.deepEqual(
  computeScrollAnchor(77, 0, () => 0),
  { rowIndex: 0, offsetInRow: 0, rowHeight: 34 },
);
assert.deepEqual(computeScrollAnchor(-1, 2, noScan, 38), { rowIndex: 0, offsetInRow: 0, rowHeight: 38 });
assert.equal(computeAnchoredScrollTop(pastEnd, rowCount, noScan, 600, 44), 439400);
assert.equal(computeAnchoredScrollTop(pastEnd, rowCount, noScan, 999999, 44), 0);
assert.equal(computeAnchoredScrollTop(pastEnd, 0, noScan, 600), 0);

// 440px table, horizontal spacer, fixed header and 28px summary, with a 1px border.
const comfortableMax = rowCount * 44 + 10 - (440 - 40 - 28 - 1);
const compactMax = rowCount * 32 + 10 - (440 - 32 - 28 - 1);
assert.deepEqual(resolveScrollAfterResize(comfortableMax, comfortableMax, compactMax, noScan), {
  top: compactMax,
  atBottom: true,
});
assert.deepEqual(resolveScrollAfterResize(compactMax - 2, compactMax, comfortableMax, noScan), {
  top: comfortableMax,
  atBottom: true,
});
assert.deepEqual(
  resolveScrollAfterResize(compactMax - 3, compactMax, comfortableMax, () => 440001),
  {
    top: comfortableMax,
    atBottom: false,
  },
);
assert.deepEqual(
  resolveScrollAfterResize(0, 0, comfortableMax, () => 0),
  {
    top: 0,
    atBottom: false,
  },
);
console.log(
  'PASS scroll anchors: 10,000 uniform and mixed rows, real scrollbar bounds, bottom pinning, and O(1)/O(n) getter counts',
);
