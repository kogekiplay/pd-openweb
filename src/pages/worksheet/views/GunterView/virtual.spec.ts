(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const path: typeof import('node:path') = require('node:path');
  const test: typeof import('node:test') = require('node:test');
  const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface VirtualModule {
    getGunterRowCount: (grouping?: Array<{ openCount?: number }>, includeAddRow?: boolean) => number;
    getGunterScrollerHeight: (
      grouping?: Array<{ openCount?: number }>,
      wrapperHeight?: number,
      includeAddRow?: boolean,
    ) => number;
    getGunterVisibleRange: (
      scroll?: { y?: number; wrapperHeight?: number } | null,
      grouping?: Array<{ openCount?: number }>,
      overscan?: number,
      includeAddRow?: boolean,
    ) => { startIndex: number; endIndex: number };
    getVisibleGunterGroups: <
      TGroup extends {
        key?: string;
        hide?: boolean;
        groupingIndex?: number;
        openCount?: number;
        subVisible?: boolean;
        rows?: Array<{ rowid?: string; diff?: number }>;
      },
    >(
      grouping?: TGroup[],
      visibleRange?: { startIndex?: number; endIndex?: number },
      withoutArrangementVisible?: boolean,
      includeAddRow?: boolean,
    ) => Array<{
      group: TGroup;
      groupVisible: boolean;
      addRowVisible: boolean;
      rows: Array<{ row: { rowid?: string }; rowIndex: number }>;
    }>;
  }

  function loadVirtual(): VirtualModule {
    const filePath = path.join(__dirname, 'virtual.ts');
    const { code } = transformFileSync(filePath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, require);
    return moduleLike.exports as unknown as VirtualModule;
  }

  const { getGunterRowCount, getGunterScrollerHeight, getGunterVisibleRange, getVisibleGunterGroups } = loadVirtual();

  const sampleGroups = [
    {
      key: 'g1',
      groupingIndex: 0,
      openCount: 3,
      subVisible: true,
      rows: [
        { rowid: 'r1', diff: 1 },
        { rowid: 'r2', diff: 1 },
      ],
    },
    {
      key: 'g2',
      groupingIndex: 3,
      openCount: 7,
      subVisible: true,
      rows: [
        { rowid: 'r3', diff: 1 },
        { rowid: 'r4', diff: 1 },
        { rowid: 'r5', diff: 1 },
      ],
    },
    {
      key: 'g3',
      groupingIndex: 7,
      openCount: 8,
      subVisible: false,
      rows: [{ rowid: 'r6', diff: 1 }],
    },
  ];

  test('getGunterRowCount and getGunterScrollerHeight compute total rows and scroller height with bottom margin', () => {
    assert.equal(getGunterRowCount(sampleGroups), 8);
    assert.equal(getGunterRowCount(sampleGroups, true), 9);
    assert.equal(getGunterScrollerHeight(sampleGroups, 100), 8 * 32 + 80);
    assert.equal(getGunterScrollerHeight(sampleGroups, 400), 400);
  });

  test('getGunterVisibleRange clamps start/end with overscan', () => {
    const bigGroup = [{ key: 'g', groupingIndex: 0, openCount: 100, subVisible: true, rows: [] }];
    const range = getGunterVisibleRange({ y: -320, wrapperHeight: 160 }, bigGroup, 4);

    assert.deepEqual(range, { startIndex: 6, endIndex: 18 });
  });

  test('getVisibleGunterGroups slices rows with aligned rowIndex and renders all when visibleRange is undefined', () => {
    const all = getVisibleGunterGroups(sampleGroups, undefined, true);
    assert.equal(all.length, 3);
    assert.equal(all[0]?.groupVisible, true);
    assert.equal(all[1]?.groupVisible, true);
    assert.equal(all[2]?.groupVisible, true);

    const windowed = getVisibleGunterGroups(sampleGroups, { startIndex: 2, endIndex: 4 }, true);
    assert.equal(windowed.length, 2);
    assert.equal(windowed[0]?.group.key, 'g1');
    assert.equal(windowed[0]?.groupVisible, false);
    assert.deepEqual(
      windowed[0]?.rows.map(item => [item.row.rowid, item.rowIndex]),
      [['r2', 2]],
    );
    assert.equal(windowed[1]?.group.key, 'g2');
    assert.equal(windowed[1]?.groupVisible, true);
    assert.deepEqual(
      windowed[1]?.rows.map(item => [item.row.rowid, item.rowIndex]),
      [['r3', 4]],
    );
  });

  test('empty ungrouped GunterView keeps inline add-record row visible at index 0', () => {
    const emptyUngrouped = [
      {
        key: '-1',
        hide: true,
        groupingIndex: 0,
        openCount: 0,
        subVisible: true,
        rows: [],
      },
    ];

    // Without add-row (chart side): 0 rows -> empty range
    assert.equal(getGunterRowCount(emptyUngrouped, false), 0);
    assert.deepEqual(getGunterVisibleRange({ y: 0, wrapperHeight: 320 }, emptyUngrouped, 3, false), {
      startIndex: 0,
      endIndex: -1,
    });
    assert.deepEqual(
      getVisibleGunterGroups(emptyUngrouped, { startIndex: 0, endIndex: -1 }, true, false),
      [],
    );

    // With add-row (directory ungrouped view, single empty group): virtual row 0 renders the inline add action
    assert.equal(getGunterRowCount(emptyUngrouped, true), 1);
    const range = getGunterVisibleRange({ y: 0, wrapperHeight: 320 }, emptyUngrouped, 3, true);
    assert.deepEqual(range, { startIndex: 0, endIndex: 0 });
    const visible = getVisibleGunterGroups(emptyUngrouped, range, true, true);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.group.key, '-1');
    assert.equal(visible[0]?.groupVisible, false);
    assert.equal(visible[0]?.addRowVisible, true);
    assert.deepEqual(visible[0]?.rows, []);
  });

  test('empty ungrouped GunterView when backend returns data: [] (grouping = []) still renders inline add row', () => {
    const noGroups: Array<{ key?: string; openCount?: number; rows?: Array<{ rowid?: string }> }> = [];

    // Chart side (includeAddRow = false): stays empty
    assert.equal(getGunterRowCount(noGroups, false), 0);
    assert.deepEqual(getGunterVisibleRange({ y: 0, wrapperHeight: 320 }, noGroups, 3, false), {
      startIndex: 0,
      endIndex: -1,
    });
    assert.deepEqual(getVisibleGunterGroups(noGroups, { startIndex: 0, endIndex: -1 }, true, false), []);

    // Directory ungrouped side (includeAddRow = true): independently renders standalone add row at index 0
    assert.equal(getGunterRowCount(noGroups, true), 1);
    const range = getGunterVisibleRange({ y: 0, wrapperHeight: 320 }, noGroups, 3, true);
    assert.deepEqual(range, { startIndex: 0, endIndex: 0 });
    const visible = getVisibleGunterGroups(noGroups, range, true, true);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.group.key, '-1');
    assert.equal(visible[0]?.groupVisible, false);
    assert.equal(visible[0]?.addRowVisible, true);
    assert.deepEqual(visible[0]?.rows, []);
  });
})();
