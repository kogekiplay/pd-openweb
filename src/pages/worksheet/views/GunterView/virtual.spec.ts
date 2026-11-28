(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const path: typeof import('node:path') = require('node:path');
  const test: typeof import('node:test') = require('node:test');
  const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface VirtualModule {
    ensureUngroupedBucket: <TGroup extends { key?: string; rows?: unknown[]; openCount?: number; totalNum?: number; hide?: boolean; subVisible?: boolean }>(
      grouping?: TGroup[],
      viewControl?: unknown,
      targetKey?: string,
    ) => TGroup[];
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

  const {
    ensureUngroupedBucket,
    getGunterRowCount,
    getGunterScrollerHeight,
    getGunterVisibleRange,
    getVisibleGunterGroups,
  } = loadVirtual();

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

  test('gunterview createRecord (quick add) and addNewRecord (form add) initialize ungrouped bucket when grouping is []', () => {
    // 1. Direct helper check
    const ensured = ensureUngroupedBucket([], '', '-1');
    assert.equal(ensured.length, 1);
    assert.equal(ensured[0]?.key, '-1');
    assert.deepEqual(ensured[0]?.rows, []);
    assert.equal(ensured[0]?.openCount, 0);
    assert.equal(ensured[0]?.totalNum, 0);
    assert.equal(ensured[0]?.hide, true);
    assert.equal(ensured[0]?.subVisible, true);
    // Grouped views must NOT synthesize an ungrouped bucket
    assert.deepEqual(ensureUngroupedBucket([], 'group_field_id', '-1'), []);

    // 2. End-to-end Redux action execution using REAL GunterView/util time & width calculation!
    const root = path.resolve(__dirname, '../../../../..');
    const gunterUtilPath = path.join(root, 'src/pages/worksheet/views/GunterView/util.ts');
    const utilCompiled = transformFileSync(gunterUtilPath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const utilMod: { exports: Record<string, unknown> } = { exports: {} };
    const utilRequire = (specifier: string): unknown => {
      if (specifier === 'lodash') return require('lodash');
      if (specifier === 'moment') return require('moment');
      if (specifier === './config' || specifier === 'src/pages/worksheet/views/GunterView/config') {
        return { PERIOD_TYPE: { day: 0, week: 1, month: 2, quarter: 3, year: 4 } };
      }
      if (specifier === 'src/utils/common') return { formatTime: (t: unknown) => t };
      if (specifier === 'src/utils/control') return { isTimeStyle: () => false };
      return {};
    };
    Reflect.set(globalThis, '_l', (s: string) => s);
    new Function('module', 'exports', 'require', utilCompiled.code)(utilMod, utilMod.exports, utilRequire);

    const gunterActionsPath = path.join(root, 'src/pages/worksheet/redux/actions/gunterview.ts');
    const { code } = transformFileSync(gunterActionsPath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const mod: { exports: Record<string, unknown> } = { exports: {} };
    const virtualExports = loadVirtual();
    const localRequire = (specifier: string): unknown => {
      if (specifier === 'lodash') return require('lodash');
      if (specifier === 'moment') return require('moment');
      if (
        specifier === 'worksheet/views/GunterView/virtual' ||
        specifier === 'src/pages/worksheet/views/GunterView/virtual'
      ) {
        return virtualExports;
      }
      if (
        specifier === 'worksheet/views/GunterView/util' ||
        specifier === 'src/pages/worksheet/views/GunterView/util'
      ) {
        return utilMod.exports;
      }
      if (specifier === 'src/pages/worksheet/views/GunterView/config') {
        return { PERIOD_TYPE: { day: 0, week: 1, month: 2, quarter: 3, year: 4 } };
      }
      return {};
    };
    Reflect.set(globalThis, 'safeParse', (v: unknown, type?: string) => {
      if (typeof v !== 'string') return v ?? (type === 'array' ? [] : {});
      try {
        return JSON.parse(v);
      } catch {
        return type === 'array' ? [] : {};
      }
    });
    new Function('module', 'exports', 'require', code)(mod, mod.exports, localRequire);

    const createRecord = mod.exports['createRecord'] as (
      id: string,
      isMilepost?: boolean,
    ) => (dispatch: (a: unknown) => void, getState: () => unknown) => void;
    const addNewRecord = mod.exports['addNewRecord'] as (
      record: Record<string, unknown>,
    ) => (dispatch: (a: unknown) => void, getState: () => unknown) => void;

    const today = require('moment')().format('YYYY-MM-DD');
    const periodStart = require('moment')().subtract(10, 'days').format('YYYY-MM-DD');
    const periodEnd = require('moment')().add(10, 'days').format('YYYY-MM-DD');
    const periodList = Array.from({ length: 21 }, (_, idx) => {
      const time = require('moment')(periodStart).add(idx, 'days').format('YYYY-MM-DD');
      return { time, width: 40, days: [{ time }] };
    });

    const runWithState = (initialGrouping: unknown[]) => {
      const state = {
        sheet: {
          controls: [{ controlId: 'title_cid', attribute: 1, type: 2 }],
          gunterView: {
            grouping: initialGrouping,
            periodList,
            withoutArrangementVisible: true,
            viewConfig: {
              viewControl: '',
              startId: 'start_cid',
              endId: 'end_cid',
              startType: 15,
              endType: 15,
              startFormat: 'YYYY-MM-DD',
              endFormat: 'YYYY-MM-DD',
              endZeroFormat: 'YYYY-MM-DD',
              minDayWidth: 40,
              onlyWorkDay: false,
              periodType: 0,
              dayOff: [],
              colorId: '',
              milepost: '',
            },
          },
        },
      };
      const actions: Array<{ type: string; data: unknown }> = [];
      const dispatch = (action: unknown) => {
        if (typeof action === 'function') {
          (action as (d: typeof dispatch, g: () => typeof state) => void)(dispatch, () => state);
          return;
        }
        const a = action as { type: string; data: unknown };
        actions.push(a);
        if (a.type === 'CHANGE_GUNTER_GROUPING') {
          state.sheet.gunterView.grouping = a.data as unknown[];
        }
      };
      return { state, actions, dispatch };
    };

    // Quick add on empty grouping = [] -> creates editable row inside -1 bucket AND calculates non-zero group/row widths
    const quickCtx = runWithState([]);
    createRecord('-1', false)(quickCtx.dispatch, () => quickCtx.state);
    const editAction = quickCtx.actions.find(a => a.type === 'CHANGE_GUNTER_EDIT_INDEX');
    assert.equal(editAction?.data, 0);
    const quickGroups = quickCtx.state.sheet.gunterView.grouping as Array<{
      key: string;
      openCount: number;
      startTime?: string;
      endTime?: string;
      width?: number;
      rows: Array<{ isEdit?: boolean; groupId?: string; width?: number }>;
    }>;
    assert.equal(quickGroups.length, 1);
    assert.equal(quickGroups[0]?.key, '-1');
    assert.equal(quickGroups[0]?.openCount, 1);
    assert.equal(quickGroups[0]?.startTime, today);
    assert.equal(quickGroups[0]?.endTime, today);
    assert.ok((quickGroups[0]?.width || 0) > 0, 'Quick-add group width must be > 0 for TimeBlock');
    assert.equal(quickGroups[0]?.rows.length, 1);
    assert.equal(quickGroups[0]?.rows[0]?.isEdit, true);
    assert.ok((quickGroups[0]?.rows[0]?.width || 0) > 0, 'Quick-add row width must be > 0 for TimeBlock');

    // Form add on empty grouping = [] -> first record with start/end time renders in BOTH directory AND right-side TimeBlock
    const formCtx = runWithState([]);
    const recStart = require('moment')(periodStart).add(2, 'days').format('YYYY-MM-DD');
    const recEnd = require('moment')(periodStart).add(5, 'days').format('YYYY-MM-DD');
    addNewRecord({
      rowid: 'rec-first',
      title_cid: 'First Task',
      start_cid: recStart,
      end_cid: recEnd,
    })(formCtx.dispatch, () => formCtx.state);
    const formGroups = formCtx.state.sheet.gunterView.grouping as Array<{
      key: string;
      openCount: number;
      totalNum: number;
      startTime?: string;
      endTime?: string;
      width?: number;
      rows: Array<{ rowid?: string; groupId?: string; width?: number; diff?: number }>;
    }>;
    assert.equal(formGroups.length, 1);
    assert.equal(formGroups[0]?.key, '-1');
    assert.equal(formGroups[0]?.openCount, 1);
    assert.equal(formGroups[0]?.totalNum, 1);
    assert.equal(formGroups[0]?.startTime, recStart);
    assert.equal(formGroups[0]?.endTime, recEnd);
    assert.ok((formGroups[0]?.width || 0) > 0, 'Form-add group width must be > 0 so TimeBlock renders it');
    assert.equal(formGroups[0]?.rows.length, 1);
    assert.equal(formGroups[0]?.rows[0]?.rowid, 'rec-first');
    assert.ok((formGroups[0]?.rows[0]?.width || 0) > 0, 'Form-add row time block width must be > 0');
    assert.ok(periodEnd > recEnd);
  });
})();
