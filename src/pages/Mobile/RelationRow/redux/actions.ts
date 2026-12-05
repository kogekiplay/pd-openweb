import _ from 'lodash';
import sheetAjax from 'src/api/worksheet';
import { getIsScanQR } from 'src/components/Form/MobileForm/components/ScanQRCode';
import { getFilter } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { controlState } from 'src/utils/control';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import type { AppDispatch, GetState } from 'src/redux/types';
import type { FormControl } from 'src/utils/controlTypes';

const getPermissionInfo = (activeRelateSheetControl, rowInfo, worksheet) => {
  const { allowAdd } = worksheet;
  const { allowEdit } = rowInfo;
  const controlPermission = {
    visible: controlState(activeRelateSheetControl, 3).visible,
    editable: controlState(activeRelateSheetControl, 3).editable && allowEdit,
  };
  const { enumDefault2, strDefault, advancedSetting } = activeRelateSheetControl;
  const [, , onlyRelateByScanCode] = strDefault.split('').map(b => !!+b);
  const isSubList = activeRelateSheetControl.type === 34;
  const allowRemoveRelation =
    typeof advancedSetting.allowcancel === 'undefined' ? true : advancedSetting.allowcancel === '1';
  const allowLink = advancedSetting.allowlink !== '0';
  const isCreate = isSubList
    ? allowEdit && controlPermission.editable && enumDefault2 !== 1 && enumDefault2 !== 11 && !onlyRelateByScanCode
    : allowEdit && controlPermission.editable && allowAdd && enumDefault2 !== 1 && enumDefault2 !== 11;
  const isRelevance =
    !isSubList && controlPermission.editable && enumDefault2 !== 10 && enumDefault2 !== 11 && allowEdit;
  const hasEdit = controlPermission.editable && allowEdit && (allowAdd || isSubList);
  const isScanQR = getIsScanQR();

  return {
    allowRemoveRelation,
    allowLink,
    isCreate,
    isRelevance,
    hasEdit,
    isSubList,
    activeRelateSheetControl,
    controlPermission,
    onlyRelateByScanCode: onlyRelateByScanCode && isScanQR,
  };
};

const activeRequests = new WeakMap<AppDispatch, object>();

function startRequest(dispatch: AppDispatch, getState: GetState) {
  const request = {};
  const { base, loadParams: { pageIndex, keywords } } = getState().mobile;
  activeRequests.set(dispatch, request);
  return () => {
    const { base: currentBase, loadParams } = getState().mobile;
    return activeRequests.get(dispatch) === request && currentBase === base &&
      loadParams.pageIndex === pageIndex && loadParams.keywords === keywords;
  };
}

type RelationBase = ReturnType<GetState>['mobile']['base'];
export const updateBase = (base: RelationBase) => (dispatch: AppDispatch, getState: GetState) => {
  activeRequests.delete(dispatch);
  if (!_.isEqual(getState().mobile.base, base)) dispatch(reset());
  dispatch({
    type: 'MOBILE_UPDATE_BASE',
    base,
  });
};

type RelationControl = FormControl & { formData?: FormControl[] | undefined; coverCid?: string | undefined };
export const loadRow = (control: RelationControl, getType?: number) => async (dispatch: AppDispatch, getState: GetState) => {
  const { base, rowInfo } = getState().mobile;
  const { instanceId, workId, worksheetId, rowId } = base;
  const params: Record<string, any> = {};

  if (instanceId && workId) {
    params.instanceId = instanceId;
    params.workId = workId;
    params.rowId = rowId;
    params.worksheetId = worksheetId;
    params.getType = getType || 9;
    params.getTemplate = true;
  } else {
    const { appId, viewId, controlId } = base;
    params.controlId = controlId;
    params.getType = getType || 1;
    params.checkView = true;
    params.getTemplate = true;
    params.appId = appId;
    params.worksheetId = worksheetId;
    params.viewId = viewId;
    params.rowId = rowId;
  }

  const isCurrent = startRequest(dispatch, getState);
  dispatch({ type: 'MOBILE_RELATION_LOAD_PARAMS', data: { loading: true } });
  try {
    if (_.isEmpty(rowInfo)) {
      const result = await sheetAjax.getRowDetail(params);
      if (!isCurrent()) return;
      dispatch({
        type: 'MOBILE_RELATION_ROW_INFO',
        data: {
          ...result,
          templateControls: (result.templateControls || []).map(v =>
            v.controlId === control.controlId ? { ...v, ...control } : v,
          ),
        },
      });
    }
    if (isCurrent()) await fetchRelationRows(dispatch, getState, isCurrent, control, getType);
  } catch {
    if (isCurrent()) dispatch({ type: 'MOBILE_RELATION_LOAD_PARAMS', data: { loading: false } });
  }
};

async function fetchRelationRows(
  dispatch: AppDispatch,
  getState: GetState,
  isCurrent: () => boolean,
  relationControl?: RelationControl,
  getType?: number,
) {
  const { base, loadParams, relationRows, rowInfo } = getState().mobile;
  const { pageIndex, keywords } = loadParams;
  const { instanceId, workId, rowId, worksheetId, controlId } = base;
  const PAGE_SIZE = 10;
  const params = {
    ...(_.isEmpty(instanceId) ? { appId: base.appId, viewId: base.viewId } : {}),
    controlId,
    rowId,
    worksheetId,
    getType,
    instanceId,
    workId,
    keywords,
  };
  const control: RelationControl = relationControl || _.find(rowInfo.templateControls, { controlId }) || {};

  const resWorksheetInfo = await sheetAjax.getWorksheetInfo({
    worksheetId: control.dataSource,
    getTemplate: true,
    relationWorksheetId: worksheetId,
  });
  if (!isCurrent()) return;
  const relationControls = replaceControlsTranslateInfo(
    base.appId,
    control.dataSource,
    _.get(resWorksheetInfo, 'template.controls') || [],
  );
  const filterControls = getFilter({
    control: { ...control, relationControls, recordId: rowId },
    formData: control.formData || rowInfo.templateControls,
    filterKey: 'resultfilters',
    appId: base.appId,
  });

  if (!filterControls) {
    dispatch({
      type: 'MOBILE_RELATION_ROWS',
      data: [],
    });
    dispatch({
      type: 'MOBILE_RELATION_LOAD_PARAMS',
      data: {
        pageIndex,
        loading: false,
        isMore: false,
      },
    });
    return;
  }

  const result = await sheetAjax.getRowRelationRows({
    ...params,
    filterControls,
    pageIndex,
    pageSize: PAGE_SIZE,
    getWorksheet: pageIndex === 1,
    getRules: pageIndex === 1,
  });
  if (!isCurrent()) return;
  if (!Array.isArray(result.data)) throw new Error('Missing relation rows');

  if (pageIndex === 1) {
    const permission = getPermissionInfo(control, rowInfo, result.worksheet);
    dispatch({
      type: 'MOBILE_RELATION_ROW',
      data: _.pick(result, ['template', 'worksheet', 'count']),
    });
    dispatch({ type: 'MOBILE_PERMISSION_INFO', data: permission });
    dispatch({
      type: 'MOBILE_RELATION_ACTION_PARAMS',
      data: {
        relationControls,
        showControls: control.showControls,
        coverCid: control.coverCid || null,
      },
    });
  }
  dispatch({
    type: 'MOBILE_RELATION_ROWS',
    data: pageIndex === 1 ? result.data : relationRows.concat(result.data),
  });
  dispatch({
    type: 'MOBILE_RELATION_LOAD_PARAMS',
    data: { pageIndex, loading: false, isMore: result.data.length === PAGE_SIZE },
  });
}

export const loadRowRelationRows = (relationControl?: RelationControl, getType?: number, retryFromPage?: number) =>
  async (dispatch: AppDispatch, getState: GetState) => {
    const isCurrent = startRequest(dispatch, getState);
    dispatch({ type: 'MOBILE_RELATION_LOAD_PARAMS', data: { loading: true } });
    try {
      await fetchRelationRows(dispatch, getState, isCurrent, relationControl, getType);
    } catch {
      if (isCurrent()) dispatch({
        type: 'MOBILE_RELATION_LOAD_PARAMS',
        data: { loading: false, ...(retryFromPage === undefined ? {} : { pageIndex: retryFromPage }) },
      });
    }
  };

export const updateRelationRows = (data, value) => (dispatch: AppDispatch, getState: GetState) => {
  const { relationRow } = getState().mobile;
  dispatch({
    type: 'MOBILE_RELATION_ROWS',
    data,
  });
  dispatch({
    type: 'MOBILE_RELATION_ROW',
    data: {
      count: relationRow.count + value,
    },
  });
};

export const updatePageIndex =
  (index: number, params = {}) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const previousPage = getState().mobile.loadParams.pageIndex;
    dispatch({
      type: 'MOBILE_RELATION_LOAD_PARAMS',
      data: { pageIndex: index, ...params },
    });
    return dispatch(loadRowRelationRows(undefined, undefined, index > 1 ? previousPage : undefined));
  };

export const updateActionParams = data => dispatch => {
  dispatch({
    type: 'MOBILE_RELATION_ACTION_PARAMS',
    data,
  });
};

export const reset = () => (dispatch: AppDispatch) => {
  activeRequests.delete(dispatch);
  dispatch({
    type: 'MOBILE_RELATION_LOAD_PARAMS',
    data: {
      pageIndex: 1,
      loading: true,
      isMore: true,
      keywords: '',
    },
  });
  dispatch({
    type: 'MOBILE_RELATION_ACTION_PARAMS',
    data: {
      isEdit: false,
      selectedRecordIds: [],
    },
  });
  dispatch({
    type: 'MOBILE_RELATION_ROW_INFO',
    data: {},
  });
  dispatch({
    type: 'MOBILE_RELATION_ROWS',
    data: [],
  });
  dispatch({
    type: 'MOBILE_RELATION_ROW',
    data: { count: 0 },
  });
};
