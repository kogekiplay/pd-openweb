(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs: typeof import('node:fs') = require('node:fs');
  const path: typeof import('node:path') = require('node:path');
  const test: typeof import('node:test') = require('node:test');
  const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
    transformFileSync: (file: string, opts: Record<string, unknown>) => { code: string };
  };

  const ROOT = path.resolve(__dirname, '../../../../..');

  interface RowDragModule {
    createViewModeSortGuard: <T>() => {
      begin: (
        previousRows: T[],
        orderedRows: T[],
      ) => {
        seq: number;
        finish: (err: unknown) => { shouldRollback: boolean; rollbackRows?: T[] };
      };
      reset: () => void;
    };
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

  interface FormatControlModule {
    formatControlToServer: (
      control: Record<string, unknown>,
      options?: { isDraft?: boolean; isNewRecord?: boolean },
    ) => {
      controlId?: string;
      type?: number;
      value?: unknown;
      editType?: number;
      controlItems?: Array<{ key?: string }>;
    };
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

  function loadFormatControlToServer(): FormatControlModule {
    const filePath = path.join(ROOT, 'src/components/Form/core/utils.ts');
    const { code } = transformFileSync(filePath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const moduleLike: { exports: Record<string, unknown> } = { exports: {} };
    const localRequire = (specifier: string): unknown => {
      if (specifier === 'lodash') return require('lodash');
      if (specifier === 'uuid') return { validate: () => true };
      if (specifier === 'src/utils/common') return { formatFormulaDate: () => '' };
      if (specifier === 'src/utils/control') {
        return {
          checkCellIsEmpty: () => false,
          controlState: () => ({ visible: true, editable: true }),
          formatNumberFromInput: (v: unknown) => v,
          getRelateRecordCountFromValue: () => 0,
        };
      }
      if (specifier === 'src/utils/record') {
        return {
          filterEmptyChildTableRows: (rows: Array<{ rowid?: string }>) =>
            (rows || []).filter(r => r && r.rowid && !String(r.rowid).startsWith('empty-')),
        };
      }
      if (specifier === 'src/utils/subListStoreTypes') {
        return {
          isChildTableStore: (store: unknown) => Boolean(store && typeof (store as { getState?: unknown }).getState === 'function'),
          isRelateTableStore: () => false,
        };
      }
      if (specifier === './config' || specifier === './enum') {
        return {
          FROM: { DRAFT: 21, PUBLIC_ADD: 4 },
          RELATE_RECORD_SHOW_TYPE: { TABLE: 2, DROPDOWN: 3, LIST: 5 },
          SUPPORT_HREF: [],
        };
      }
      return {};
    };
    Reflect.set(globalThis, 'window', { shareState: {} });
    Reflect.set(globalThis, 'safeParse', (v: unknown, type?: string) => {
      if (typeof v !== 'string') return v ?? (type === 'array' ? [] : {});
      try {
        return JSON.parse(v);
      } catch {
        return type === 'array' ? [] : {};
      }
    });
    new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, localRequire);
    return moduleLike.exports as unknown as FormatControlModule;
  }

  function loadUpdateRecordAndSorts() {
    const updateRequests: Array<Record<string, unknown>> = [];
    let nextResult: Promise<Record<string, unknown>> = Promise.resolve({ data: { rowid: 'rec-1' } });
    const { formatControlToServer } = loadFormatControlToServer();

    const crtlPath = path.join(ROOT, 'src/pages/worksheet/common/recordInfo/crtl.ts');
    const crtlCode = transformFileSync(crtlPath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    }).code;
    const crtlMod: { exports: Record<string, unknown> } = { exports: {} };
    const crtlRequire = (specifier: string): unknown => {
      if (specifier === 'lodash') return require('lodash');
      if (specifier === 'src/api/worksheet') {
        return {
          updateWorksheetRow: (args: Record<string, unknown>) => {
            updateRequests.push(args);
            return nextResult;
          },
        };
      }
      if (specifier === 'src/api/publicWorksheet') return {};
      if (specifier === 'src/components/Form/core/utils') return { formatControlToServer };
      if (specifier === 'src/pages/worksheet/util') return { handleRecordError: () => {} };
      return {};
    };
    Reflect.set(globalThis, 'md', { global: { Config: { pushUniqueId: 'push-1' } } });
    Reflect.set(globalThis, 'alert', () => {});
    Reflect.set(globalThis, '_l', (s: string) => s);
    new Function('module', 'exports', 'require', crtlCode)(crtlMod, crtlMod.exports, crtlRequire);

    const recordCtrlPath = path.join(ROOT, 'src/pages/worksheet/controllers/record.ts');
    const recordCtrlCode = transformFileSync(recordCtrlPath, {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    }).code;
    const recordCtrlMod: { exports: Record<string, unknown> } = { exports: {} };
    const recordCtrlRequire = (specifier: string): unknown => {
      if (specifier === 'lodash') return require('lodash');
      if (specifier === '../common/recordInfo/crtl' || specifier === 'worksheet/common/recordInfo/crtl') {
        return crtlMod.exports;
      }
      return {};
    };
    new Function('module', 'exports', 'require', recordCtrlCode)(
      recordCtrlMod,
      recordCtrlMod.exports,
      recordCtrlRequire,
    );

    return {
      updateRequests,
      setNextResult: (promise: Promise<Record<string, unknown>>) => {
        nextResult = promise;
      },
      updateRelateRecordSorts: recordCtrlMod.exports['updateRelateRecordSorts'] as (
        args: Record<string, unknown>,
      ) => void,
      formatControlToServer,
    };
  }

  const { canEnableChildTableDragAndInsert, createViewModeSortGuard, reorderRowsById } = loadRowDrag();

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

  test('formal record view-mode drag sort preserves editType 31 and ordered sids end-to-end', async () => {
    const { updateRequests, updateRelateRecordSorts } = loadUpdateRecordAndSorts();
    const orderedSids = JSON.stringify([{ sid: 'r3' }, { sid: 'r1' }, { sid: 'r2' }]);
    const done = new Promise<{ err: unknown; data: unknown }>(resolve => {
      updateRelateRecordSorts({
        worksheetId: 'ws-1',
        recordId: 'rec-1',
        isDraft: false,
        changes: [{ controlId: 'sub-1', type: 34, editType: 31, value: orderedSids }],
        onComplete: (err: unknown, data: unknown) => resolve({ err, data }),
      });
    });

    const result = await done;
    assert.equal(result.err, null);
    assert.equal(updateRequests.length, 1);
    const req = updateRequests[0]!;
    assert.equal(req['rowStatus'], undefined);
    const controls = req['newOldControl'] as Array<{ controlId: string; editType?: number; value?: string }>;
    assert.equal(controls.length, 1);
    assert.equal(controls[0]?.controlId, 'sub-1');
    assert.equal(controls[0]?.editType, 31);
    assert.equal(controls[0]?.value, orderedSids);
  });

  test('draft view-mode drag sort forwards isDraft -> rowStatus 21 with editType 31', async () => {
    const { updateRequests, updateRelateRecordSorts } = loadUpdateRecordAndSorts();
    const orderedSids = JSON.stringify([{ sid: 'r2' }, { sid: 'r1' }]);
    const done = new Promise<{ err: unknown }>(resolve => {
      updateRelateRecordSorts({
        worksheetId: 'ws-1',
        recordId: 'draft-1',
        isDraft: true,
        changes: [{ controlId: 'sub-1', type: 34, editType: 31, value: orderedSids }],
        onComplete: (err: unknown) => resolve({ err }),
      });
    });

    const result = await done;
    assert.equal(result.err, null);
    assert.equal(updateRequests.length, 1);
    const req = updateRequests[0]!;
    assert.equal(req['rowStatus'], 21);
    const controls = req['newOldControl'] as Array<{ editType?: number; value?: string }>;
    assert.equal(controls[0]?.editType, 31);
    assert.equal(controls[0]?.value, orderedSids);
  });

  test('form edit-mode save emits controlItems in store order when changes.orderChanged is true', () => {
    const { formatControlToServer } = loadFormatControlToServer();
    const dispatched: Array<{ type: string }> = [];
    const storeState = {
      base: { controls: [{ controlId: 'f1', type: 2 }] },
      rows: [{ rowid: 'r3', f1: 'c' }, { rowid: 'r1', f1: 'a' }, { rowid: 'r2', f1: 'b' }, { rowid: 'empty-1' }],
      changes: { isDirty: true, orderChanged: true },
    };
    const fakeStore = {
      getState: () => storeState,
      dispatch: (action: { type: string }) => {
        dispatched.push(action);
        if (action.type === 'RESET_CHANGES') {
          storeState.changes = { isDirty: false, orderChanged: false };
        }
      },
    };

    const payload = formatControlToServer({
      controlId: 'sub-1',
      type: 34,
      value: { updated: [], deleted: [] },
      store: fakeStore,
    });

    assert.equal(payload.editType, 9);
    assert.deepEqual(payload.controlItems, [{ key: 'r3' }, { key: 'r1' }, { key: 'r2' }]);
    assert.equal(
      dispatched.some(a => a.type === 'RESET_CHANGES'),
      true,
    );
  });

  test('view-mode sort save failure invokes error callback and ChildTable rolls back previousRows', async () => {
    const { setNextResult, updateRelateRecordSorts } = loadUpdateRecordAndSorts();
    setNextResult(Promise.reject(new Error('network error')));

    const previousRows = [{ rowid: 'r1' }, { rowid: 'r2' }];
    let currentRows = [{ rowid: 'r2' }, { rowid: 'r1' }];

    const done = new Promise<void>(resolve => {
      updateRelateRecordSorts({
        worksheetId: 'ws-1',
        recordId: 'rec-1',
        changes: [{ controlId: 'sub-1', type: 34, editType: 31, value: JSON.stringify([{ sid: 'r2' }, { sid: 'r1' }]) }],
        onComplete: (err: unknown) => {
          if (err) {
            currentRows = previousRows.slice();
          }
          resolve();
        },
      });
    });

    await done;
    assert.deepEqual(
      currentRows.map(r => r.rowid),
      ['r1', 'r2'],
    );

    const childTableSource = fs.readFileSync(
      path.join(ROOT, 'src/pages/worksheet/components/ChildTable/ChildTable.tsx'),
      'utf8',
    );
    assert.match(childTableSource, /viewModeSortGuard\.begin/);
    assert.match(childTableSource, /outcome\.shouldRollback && outcome\.rollbackRows/);
    assert.match(childTableSource, /type:\s*'UPDATE_STATE',\s*state:\s*outcome\.rollbackRows/);
  });

  test('concurrent consecutive drags: stale req1 failing after req2 succeeds must NOT overwrite req2 order', () => {
    const guard = createViewModeSortGuard<{ rowid: string }>();
    const initial = [{ rowid: 'r1' }, { rowid: 'r2' }, { rowid: 'r3' }];
    const afterDrag1 = [{ rowid: 'r3' }, { rowid: 'r1' }, { rowid: 'r2' }];
    const afterDrag2 = [{ rowid: 'r2' }, { rowid: 'r3' }, { rowid: 'r1' }];

    // Two consecutive drags while both requests are in-flight
    const req1 = guard.begin(initial, afterDrag1);
    const req2 = guard.begin(afterDrag1, afterDrag2);
    assert.equal(req1.seq, 1);
    assert.equal(req2.seq, 2);

    // Request 2 completes first and succeeds
    assert.deepEqual(req2.finish(null), { shouldRollback: false });

    // Request 1 completes later and FAILS — stale failure must NOT roll back req2's confirmed order
    const staleOutcome = req1.finish(new Error('req1 timeout'));
    assert.equal(staleOutcome.shouldRollback, false);
    assert.equal(staleOutcome.rollbackRows, undefined);

    // Subsequent drag 3 fails -> must roll back to req2's confirmed order (afterDrag2), not initial!
    const afterDrag3 = [{ rowid: 'r1' }, { rowid: 'r2' }, { rowid: 'r3' }];
    const req3 = guard.begin(afterDrag2, afterDrag3);
    const req3Outcome = req3.finish(new Error('req3 failed'));
    assert.equal(req3Outcome.shouldRollback, true);
    assert.deepEqual(req3Outcome.rollbackRows, afterDrag2);
  });

  test('concurrent consecutive drags: if req1 fails first then req2 fails, rollback restores initial confirmed order', () => {
    const guard = createViewModeSortGuard<{ rowid: string }>();
    const initial = [{ rowid: 'r1' }, { rowid: 'r2' }, { rowid: 'r3' }];
    const afterDrag1 = [{ rowid: 'r3' }, { rowid: 'r1' }, { rowid: 'r2' }];
    const afterDrag2 = [{ rowid: 'r2' }, { rowid: 'r3' }, { rowid: 'r1' }];

    const req1 = guard.begin(initial, afterDrag1);
    const req2 = guard.begin(afterDrag1, afterDrag2);

    // req1 fails while req2 is still latest -> ignored
    assert.equal(req1.finish(new Error('req1 failed')).shouldRollback, false);

    // req2 fails as latest -> rolls back to initial confirmed rows (not unconfirmed afterDrag1)
    const outcome2 = req2.finish(new Error('req2 failed'));
    assert.equal(outcome2.shouldRollback, true);
    assert.deepEqual(outcome2.rollbackRows, initial);
  });
})();
