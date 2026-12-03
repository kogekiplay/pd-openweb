import _ from 'lodash';
import type { AppDispatch, GetState } from 'src/redux/types';
import { getThemeColors } from 'src/utils/project';

export const updateExcelDetailData = data => dispatch => {
  const excelDetailData = data.map(item => ({
    ...item,
    selectCells: _.isUndefined(item.selectCells)
      ? item.rows.length
        ? item.rows[0].cells.map(it => it.columnNumber)
        : []
      : item.selectCells,
  }));
  dispatch({ type: 'UPDATE_EXCEL_DETAIL_DATA', data: excelDetailData });
};

export const updateCurrentSheetInfo = data => (dispatch: AppDispatch, getState: GetState) => {
  const { excelDetailData = {} } = getState().sheet.excelCreateAppAndSheet || {};

  dispatch({ type: 'UPDATE_CURRENT_SHEET_INFO', data });
  if (!_.isEmpty(excelDetailData)) {
    const newData = excelDetailData.map(item => {
      if (item.sheetId === data.sheetId) {
        return data;
      }

      return item;
    });
    dispatch(updateExcelDetailData(newData));
  }
};

interface ExcelAppInfoUpdate {
  appName?: string | undefined;
  icon?: string | undefined;
  iconColor?: string | undefined;
  userCustomizedVisual?: boolean | undefined;
}

export const updateAppInfo =
  (data: ExcelAppInfoUpdate, projectId?: string) => async (dispatch: AppDispatch, getState: GetState) => {
    const current = getState().sheet.excelCreateAppAndSheet?.appInfo;
    const visualEdited =
      (data.icon !== undefined && data.icon !== current?.icon) ||
      (data.iconColor !== undefined && data.iconColor !== current?.iconColor);
    const customized = data.userCustomizedVisual || current?.userCustomizedVisual || visualEdited;
    const next = customized ? { ...data, userCustomizedVisual: true } : data;
    dispatch({ type: 'UPDATE_APP_INFO', data: next });

    const { appName } = data;
    if (customized || !appName?.trim() || (appName === current?.appName && current?.lightColor)) return;
    try {
      const { recommendAppVisual } = await import('src/utils/domain/app/appIconRecommender');
      // 文件、名称或手工选择可能在加载推荐器期间已经变化。
      if (getState().sheet.excelCreateAppAndSheet?.appInfo !== next) return;
      const { icon, iconColor, lightColor, navColor } = recommendAppVisual(appName, {
        allowedColors: projectId ? getThemeColors(projectId) : undefined,
      });
      const host = typeof md === 'undefined' ? undefined : md?.global?.FileStoreConfig?.pubHost;
      const iconUrl =
        typeof host === 'string' && host.trim()
          ? `${host.trim().replace(/\/+$/, '')}/customIcon/${encodeURIComponent(icon)}.svg`
          : undefined;
      dispatch({ type: 'UPDATE_APP_INFO', data: { ...next, icon, iconColor, lightColor, navColor, iconUrl } });
    } catch {
      // 推荐器不可用时，已有图标与颜色仍可用于提交。
    }
  };

export const updateSelectedImportSheetIds = data => dispatch => {
  dispatch({ type: 'UPDATE_SELECTED_IMPORT_SHEET_IDS', data });
};

export const changeDialogUploadVisible = data => dispatch => {
  dispatch({ type: 'UPDATE_UPLOAD_VISIBLE', data });
};

export const changeSetDataDialogVisible = data => dispatch => {
  dispatch({ type: 'UPDATE_SETDATA_VISIBLE', data });
};

export const changeDialogCreateAppVisible = data => dispatch => {
  dispatch({ type: 'UPDATE_CREATE_APP_VISIBLE', data });
};

export const changeCreateAppLoading = data => dispatch => {
  dispatch({ type: 'UPDATE_CREATE_APP_LOADING', data });
};
