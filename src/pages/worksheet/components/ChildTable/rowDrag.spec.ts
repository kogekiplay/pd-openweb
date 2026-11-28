(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const test = require('node:test') as typeof import('node:test');
  const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  interface RowDragModule {
    reorderRowsById: <T extends { rowid?: string }>(
      rows: T[],
      fromRowId: string,
      toRowId: string,
      position?: 'before' | 'after',
    ) => T[];
    canEnableChildTableDragAndInsert: (params: {
      layoutDirection: string;
      isMobile: boolean;
      isBatchEditing: boolean;
      isTreeTableView: boolean;
      hasSort: boolean;
      hasFilters: boolean;
      keywords?: string;
      allowDrag: boolean;
      useUserPermission: boolean;
      disabled: boolean;
      allowadd: boolean;
      allowedit: boolean;
      disabledNew: boolean;
      allowAddByLine: boolean;
      isExceed: boolean;
      totalRowCount: number;
      visibleRealRowCount: number;
      maxRowCount?: number;
    }) => { canDragRow: boolean; canInsertRow: boolean };
  }

  function loadRowDrag(): RowDragModule {
    const filePath = path.join(__dirname, 'rowDrag.ts');
    const { code } = transformFileSync(filePath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, require);
    return moduleLike.exports as unknown as RowDragModule;
  }

  const { canEnableChildTableDragAndInsert, reorderRowsById } = loadRowDrag();

  test('reorderRowsById moves row before and after target without mutating input', () => {
    const rows = [{ rowid: 'r1' }, { rowid: 'r2' }, { rowid: 'r3' }, { rowid: 'r4' }];

    const before = reorderRowsById(rows, 'r3', 'r1', 'before');
    assert.deepEqual(
      before.map(r => r.rowid),
      ['r3', 'r1', 'r2', 'r4'],
    );
    assert.deepEqual(
      rows.map(r => r.rowid),
      ['r1', 'r2', 'r3', 'r4'],
    );

    const after = reorderRowsById(rows, 'r1', 'r3', 'after');
    assert.deepEqual(
      after.map(r => r.rowid),
      ['r2', 'r3', 'r1', 'r4'],
    );

    const unchanged = reorderRowsById(rows, 'r2', 'r2', 'before');
    assert.equal(unchanged, rows);
  });

  test('canEnableChildTableDragAndInsert enforces permission, layout, filter, sort, tree and row count guards', () => {
    const base = {
      layoutDirection: 'horizontal',
      isMobile: false,
      isBatchEditing: false,
      isTreeTableView: false,
      hasSort: false,
      hasFilters: false,
      keywords: '',
      allowDrag: true,
      useUserPermission: false,
      disabled: false,
      allowadd: true,
      allowedit: true,
      disabledNew: false,
      allowAddByLine: true,
      isExceed: false,
      totalRowCount: 3,
      visibleRealRowCount: 3,
    };

    assert.deepEqual(canEnableChildTableDragAndInsert(base), { canDragRow: true, canInsertRow: true });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, visibleRealRowCount: 1 }), {
      canDragRow: false,
      canInsertRow: true,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, isExceed: true }), {
      canDragRow: true,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, hasFilters: true }), {
      canDragRow: false,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, hasSort: true }), {
      canDragRow: false,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, isTreeTableView: true }), {
      canDragRow: false,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, layoutDirection: 'vertical' }), {
      canDragRow: false,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, allowDrag: false }), {
      canDragRow: false,
      canInsertRow: false,
    });
    assert.deepEqual(canEnableChildTableDragAndInsert({ ...base, useUserPermission: true }), {
      canDragRow: false,
      canInsertRow: false,
    });
  });

  test('ChildTable reducer and ChildTable wire MOVE_ROW, silent view-mode editType 31, and __HEAD__ insert', () => {
    const reducerSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/worksheet/components/ChildTable/redux/reducer.ts'),
      'utf8',
    );
    const childTableSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/worksheet/components/ChildTable/ChildTable.tsx'),
      'utf8',
    );

    assert.match(reducerSource, /action\.type === 'MOVE_ROW' && action\.silent/);
    assert.match(reducerSource, /orderChanged = true/);
    assert.match(reducerSource, /case 'MOVE_ROW':[\s\S]*?reorderRowsById/);
    assert.match(reducerSource, /action\.insertRowId === '__HEAD__'/);

    assert.match(childTableSource, /updateRelateRecordSorts/);
    assert.match(childTableSource, /editType:\s*31/);
    assert.match(childTableSource, /onCellEnter=\{cellEl => this\.handleSublistRowHover\(cellEl\)\}/);
    assert.match(childTableSource, /onCellLeave=\{scheduleHideRowFloats\}/);
  });
})();
