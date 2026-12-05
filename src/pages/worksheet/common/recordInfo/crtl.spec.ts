const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness =
  require('../../../../../scripts/spec-harness.ts');

test('related cell saves settle on network rejection and rules, then retry successfully', { timeout: 1000 }, async () => {
  const cell = { controlId: 'cell', type: 2, value: 'edited', advancedSetting: {} };
  const updatedRow = { rowid: 'row', cell: 'edited' };
  const networkError = new Error('offline');
  const alerts: unknown[][] = [];
  const requests: unknown[] = [];
  const actions: unknown[] = [];
  const success: unknown[] = [];
  let result: 'network' | 'rule' | 'ok' = 'network';
  const modules: Record<string, unknown> = {
    'src/api/worksheet': {
      async updateWorksheetRow(args: unknown) {
        requests.push(args);
        if (result === 'network') throw networkError;
        return result === 'rule' ? { resultCode: 32, badData: 'rule error' } : { data: updatedRow };
      },
    },
    'src/components/Form/core/formUtils': {
      getRuleErrorInfo: (_rules: unknown, badData: unknown) => [{ errorInfo: [{ errorMessage: badData }] }],
    },
    'src/components/Form/core/DataFormat': class {
      updateDataSource() {}
      getDataSource() { return [cell]; }
      getUpdateControlIds() { return ['cell']; }
    },
    'src/components/Form/core/formUtils/valueBoundary': { runtimeValue: (value: unknown) => value },
    'src/pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: { MULTI_SELECT: 10, DROP_DOWN: 11 } },
    'src/utils/services/request/error': require('../../../../utils/services/request/error.ts'),
  };
  const localAlert = (...args: unknown[]) => alerts.push(args);
  Reflect.set(globalThis, 'alert', localAlert);
  function load(filename: string) {
    const code = transformFileSync(path.resolve(__dirname, filename))?.code;
    assert.ok(code);
    const module = { exports: {} as Record<string, unknown> };
    new Function('module', 'exports', 'require', 'alert', '_l', code)(
      module,
      module.exports,
      (specifier: string) => {
        assert.ok(!specifier.includes('quickSelectUser') && specifier !== 'ming-ui/functions');
        return modules[specifier] ?? (specifier === 'lodash' ? require(specifier) : {});
      },
      localAlert,
      (text: string, value = '') => text.replace('%0', value),
    );
    return module.exports;
  }

  const ctrl = load('crtl.ts');
  const save = ctrl['updateRecordControl'] as (options: { cell: typeof cell }) => Promise<unknown>;
  await assert.rejects(save({ cell }), error => error === networkError);
  assert.deepEqual(requests.shift(), {
    appId: undefined, viewId: undefined, worksheetId: undefined, rowId: undefined, newOldControl: [cell],
  });
  modules['src/pages/worksheet/common/recordInfo/crtl'] = ctrl;
  const { updateCell } = load('../../components/RelateRecordTable/redux/action.ts') as {
    updateCell: (
      input: { cell: typeof cell; row: { rowid: string } },
      options: { updateSuccessCb: (row: unknown) => void },
    ) => (dispatch: (action: unknown) => void, getState: () => unknown) => Promise<void>;
  };
  const getState = () => ({ base: { relateWorksheetInfo: { worksheetId: 'sheet' } }, controls: [cell] });
  // Run the real updateRecord thunk and record the summary thunk without fetching summaries.
  let ranUpdate = false;
  function dispatch(action: unknown) {
    if (typeof action === 'function') {
      if (!ranUpdate) {
        ranUpdate = true;
        action(dispatch, getState);
      }
    } else {
      actions.push(action);
    }
  }
  const update = updateCell({ cell, row: { rowid: 'row' } }, { updateSuccessCb: row => { success.push(row); } });
  const submit = () => update(dispatch, getState);

  await submit();
  assert.deepEqual(alerts.splice(0), [['提交失败，请稍后重试', 2]]);
  assert.deepEqual(actions, []);
  assert.deepEqual(success, []);

  result = 'rule';
  await submit();
  assert.deepEqual(alerts.splice(0), [['编辑失败，rule error', 2]]);
  assert.deepEqual(actions, []);
  assert.deepEqual(success, []);

  result = 'ok';
  await submit();
  assert.deepEqual(alerts, []);
  assert.deepEqual(success, [updatedRow]);
  assert.deepEqual(actions, [
    { type: 'UPDATE_RECORD', newRecord: { ...updatedRow, allowedit: true, allowdelete: true } },
  ]);
  assert.deepEqual(requests, Array.from({ length: 3 }, () => ({
    appId: undefined,
    viewId: undefined,
    worksheetId: 'sheet',
    rowId: 'row',
    newOldControl: [{ controlId: 'cell', type: 2, value: 'edited', editType: undefined }],
  })));
});

test('the record owner selector keeps both selection callbacks and ignores an empty selection', () => {
  type User = { accountId: string; fullname?: string };
  type Select = (users: User[]) => void;
  const code = transformFileSync(path.join(__dirname, 'changeOwner.ts'))?.code;
  assert.ok(code);
  const module = { exports: {} };
  const account = { accountId: 'self', fullname: 'Current user' };
  const changes: [User[], string][] = [];
  const selections: Array<{ selectedAccountIds: string[]; SelectUserSettings: { callback: Select }; selectCb: Select }> = [];
  const anchor = {};
  new Function('module', 'exports', 'require', 'md', code)(
    module,
    module.exports,
    (specifier: string) => {
      assert.equal(specifier, 'ming-ui/functions/quickSelectUser');
      return (target: unknown, options: (typeof selections)[number]) => {
        assert.equal(target, anchor);
        selections.push(options);
      };
    },
    { global: { Account: account } },
  );
  const { handleChangeOwner } = module.exports as {
    handleChangeOwner: (options: {
      target: object;
      ownerAccountId: string;
      changeOwner: (users: User[], id: string) => void;
    }) => void;
  };
  handleChangeOwner({ target: anchor, ownerAccountId: 'old', changeOwner: (...args) => changes.push(args) });
  const selection = selections[0];
  assert.ok(selection);
  assert.deepEqual(selection.selectedAccountIds, ['old']);
  selection.selectCb([]);
  assert.deepEqual(changes, []);
  selection.SelectUserSettings.callback([{ accountId: 'self' }]);
  selection.selectCb([{ accountId: 'other', fullname: 'Other user' }]);
  assert.deepEqual(changes, [[[account], 'self'], [[{ accountId: 'other', fullname: 'Other user' }], 'other']]);
});
