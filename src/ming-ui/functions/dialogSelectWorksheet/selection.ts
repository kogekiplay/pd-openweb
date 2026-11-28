export interface SelectableAppInfo {
  appId: string;
  appName?: string | undefined;
  iconColor?: string | undefined;
  iconUrl?: string | undefined;
  [key: string]: unknown;
}

export interface SelectableWorksheetItem {
  workSheetId: string;
  workSheetName?: string | undefined;
  iconUrl?: string | undefined;
  app?: SelectableAppInfo | undefined;
  [key: string]: unknown;
}

export interface AppSelectionState {
  checked: boolean;
  indeterminate: boolean;
}

const getWorksheetIds = (worksheets: SelectableWorksheetItem[]): string[] => worksheets.map(item => item.workSheetId);

/** 未加载子工作表前允许点击触发加载；加载完成为空时禁用父级选择。 */
export const canSelectAppWorksheets = (worksheets: SelectableWorksheetItem[] | undefined): boolean =>
  !Array.isArray(worksheets) || worksheets.length > 0;

/** 根据应用下工作表和当前已选项，派生父级复选框的全选/半选状态。 */
export const getAppSelectionState = (
  worksheets: SelectableWorksheetItem[] = [],
  selectedWorksheets: SelectableWorksheetItem[] = [],
): AppSelectionState => {
  if (!worksheets.length) {
    return { checked: false, indeterminate: false };
  }

  const selectedIds = new Set(selectedWorksheets.map(item => item.workSheetId));
  const selectedCount = worksheets.filter(item => selectedIds.has(item.workSheetId)).length;

  return {
    checked: selectedCount === worksheets.length,
    indeterminate: selectedCount > 0 && selectedCount < worksheets.length,
  };
};

/** 切换应用下所有工作表；全选时取消整组，否则补齐整组选择并按 workSheetId 去重。 */
export const toggleAppWorksheets = ({
  worksheets = [],
  selectedWorksheets = [],
  app,
}: {
  worksheets?: SelectableWorksheetItem[] | undefined;
  selectedWorksheets?: SelectableWorksheetItem[] | undefined;
  app: SelectableAppInfo;
}): SelectableWorksheetItem[] => {
  const worksheetIds = new Set(getWorksheetIds(worksheets));
  const { checked } = getAppSelectionState(worksheets, selectedWorksheets);
  const otherSelected = selectedWorksheets.filter(item => !worksheetIds.has(item.workSheetId));

  return checked ? otherSelected : otherSelected.concat(worksheets.map(item => ({ ...item, app })));
};

/** 切换单个工作表，并在选中数据中保留所属应用信息。 */
export const toggleWorksheet = (
  selectedWorksheets: SelectableWorksheetItem[] = [],
  worksheet: SelectableWorksheetItem,
  app: SelectableAppInfo,
): SelectableWorksheetItem[] => {
  const isSelected = selectedWorksheets.some(item => item.workSheetId === worksheet.workSheetId);

  return isSelected
    ? selectedWorksheets.filter(item => item.workSheetId !== worksheet.workSheetId)
    : selectedWorksheets.concat({ ...worksheet, app });
};
