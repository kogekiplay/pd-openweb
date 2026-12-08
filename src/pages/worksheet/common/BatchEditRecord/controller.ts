import _ from 'lodash';
import worksheetApi from 'src/api/worksheet';
import { getFilledRequestParams } from 'src/utils/common';
import type { RecordRow } from 'src/utils/controlTypes';

export async function handleBatchUpdateRecords({
  appId,
  viewId,
  worksheetId,
  needUpdateControls,
  selectedRows,
  allWorksheetIsSelected,
  hasAuthRowIds,
  searchArgs,
  quickFilter,
  navGroupFilters,
  filtersGroup,
  reloadWorksheet,
  clearSelect,
  hideEditRecord,
  updateRows,
  getWorksheetSheetViewSummary,
  selectedControls,
  reloadAfterUpdate = false,
  onClose = () => {},
  onUpdate = () => {},
  setIsUpdating = () => {},
}) {
  const args = {
    appId,
    viewId,
    worksheetId,
    rowIds: hasAuthRowIds,
    controls: needUpdateControls,
  };

  if (allWorksheetIsSelected) {
    delete args.rowIds;
    args.isAll = true;
    args.excludeRowIds = selectedRows.map((row: RecordRow) => row.rowid);
    args.filterControls = searchArgs.filterControls;
    args.fastFilters = (_.isArray(quickFilter) ? quickFilter : []).map(f =>
      _.pick(f, [
        'controlId',
        'dataType',
        'spliceType',
        'filterType',
        'dateRange',
        'value',
        'values',
        'minValue',
        'maxValue',
      ]),
    );
    args.navGroupFilters = navGroupFilters;
    args.filtersGroup = filtersGroup;
    args.keyWords = searchArgs.keyWords;
    args.searchType = searchArgs.searchType;
  }

  try {
    const data = await worksheetApi.updateWorksheetRows(getFilledRequestParams(args, _.get(searchArgs, 'requestParams')));
    if (!data.isSuccess) {
      alert(_l('修改失败'), 2);
      return;
    }

    const allSubmittedSucceeded = data.successCount === hasAuthRowIds.length;
    clearSelect();
    hideEditRecord();
    if (!allWorksheetIsSelected && data.successCount === selectedRows.length) {
      alert(_l('修改成功'));
    } else {
      alert(_l('已修改 %0 条记录', data.successCount));
    }

    if (allWorksheetIsSelected || !allSubmittedSucceeded || reloadAfterUpdate) {
      reloadWorksheet();
    } else {
      const changes = {};
      selectedControls.forEach(item => {
        changes[item.id] = item.value;
      });
      updateRows(hasAuthRowIds, changes);
    }

    getWorksheetSheetViewSummary();
    if (allWorksheetIsSelected || allSubmittedSucceeded) onUpdate();
    onClose();
  } catch {
    alert(_l('修改失败'), 2);
  } finally {
    setIsUpdating(false);
  }
}

export function getEditType(control) {
  if (control.type === 14 || control.unique) {
    return 'clear';
  }

  return 'modify';
}

export function getDisabledTabs(control) {
  const { type, controlId, unique, required } = control;

  if (type === 14 || unique) {
    return ['modify'];
  }

  if (required || controlId === 'ownerid') {
    return ['clear'];
  }

  return [];
}
