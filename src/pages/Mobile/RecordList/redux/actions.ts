import update from 'immutability-helper';
import _, { find, flatten, get, some } from 'lodash';
import homeAppAjax from 'src/api/homeApp';
import sheetAjax from 'src/api/worksheet';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import { sortDataByCustomItems } from 'worksheet/redux/actions/util';
import { readBoardGroups } from 'worksheet/redux/reducers/boardViewApi';
import type {
  BoardRecordCountDelta,
  BoardRecordCounts,
} from 'worksheet/redux/reducers/boardViewTypes';
import { getBoardItemKey } from 'worksheet/redux/util';
import {
  getCalendartypeData,
  getCalendarViewType,
  getTimeControls,
  setDataFormat,
} from 'worksheet/views/CalendarView/util';
import { handleConditionsDefault, validate } from 'src/pages/Mobile/RecordList/QuickFilter/utils.js';
import { formatFilterValues, formatFilterValuesToServer } from 'src/pages/worksheet/common/Sheet/QuickFilter/utils.js';
import { formatForSave } from 'src/pages/worksheet/common/WorkSheetFilter/model';
import { formatOriginFilterGroupValue } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { fireWhenViewLoaded as PcFireWhenViewLoaded, refreshSheet } from 'src/pages/worksheet/redux/actions/index.js';
import { canEditApp, sortDataByGroupItems } from 'src/pages/worksheet/redux/actions/util';
import type { AppDispatch, GetState, RootState } from 'src/redux/types';
import { calendarPairs } from 'src/utils/advancedSettingBoundary';
import { getTranslateInfo } from 'src/utils/app';
import { getFilledRequestParams, getRequest } from 'src/utils/common';
import { isLessThan } from 'src/utils/comparisonBoundary';
import { getAdvanceSetting, isTimeStyle } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { formatQuickFilter, needHideViewFilters } from 'src/utils/filter';
import { addBehaviorLog, compatibleMDJS, dateConvertToUserZone } from 'src/utils/project';
import { objectValue } from 'src/utils/recordValueBoundary';
import {
  replaceAdvancedSettingTranslateInfo,
  replaceControlsTranslateInfo,
  replaceRulesTranslateInfo,
} from 'src/utils/translate';
import {
  filterButtonBySheetSwitchPermit,
  getGroupControlId,
  getSheetOperateButtonIds,
  getSheetOperatesButtons,
} from 'src/utils/worksheet';
import { getFlatSheetRows } from '../util';

const dealBoardViewRecordCount = data => {
  if (!data || !_.isArray(data)) return {};
  return data.map(item => ({ [item.key]: item.totalNum })).reduce((p, c) => ({ ...p, ...c }), {});
};

export function changeBoardViewData(data) {
  return {
    type: 'MOBILE_CHANGE_BOARD_VIEW_DATA',
    data,
  };
}

export function initBoardViewRecordCount(data: BoardRecordCounts) {
  return { type: 'MOBILE_INIT_BOARD_VIEW_RECORD_COUNT', data };
}

export function updateBoardViewRecordCount(data: BoardRecordCountDelta) {
  return { type: 'MOBILE_UPDATE_BOARD_VIEW_RECORD_COUNT', data };
}

/** hasMoreData 来自已存在的布尔计算；kanbanIndex 的请求透传域仍未知，不在本片认证。 */
export function changeBoardViewState(data: { kanbanIndex: unknown; hasMoreData: boolean }) {
  return { type: 'MOBILE_CHANGE_BOARD_VIEW_STATE', data };
}

function fireWhenViewLoaded(view: any = {}, { controls = [] }: { controls?: FormControl[] | undefined } = {}) {
  return (dispatch: AppDispatch) => {
    if (_.includes([1, 7, 21], view.viewType)) {
      dispatch(PcFireWhenViewLoaded(view, controls));
    }

    if (!get(view, 'fastFilters')) return;
    const newFastFilters = handleConditionsDefault(view.fastFilters || [], controls);
    const fastFiltersHasDefaultValue = some(newFastFilters, validate);

    if (fastFiltersHasDefaultValue) {
      if (get(view, 'advancedSetting.clicksearch') !== '1') {
        dispatch(
          updateQuickFilter(
            newFastFilters.filter(validate).map(condition => ({
              ...condition,
              filterType: condition.dataType === 29 ? 24 : condition.filterType || 2,
              spliceType: condition.spliceType || 1,
              values: formatFilterValuesToServer(
                condition.dataType,
                formatFilterValues(condition.dataType, condition.values),
              ),
              ...(condition.dataType === 36 ? { value: 1 } : {}),
            })),
            view,
            { noLoad: true },
          ),
        );
      }

      dispatch(updateQuickFilterWithDefault(newFastFilters));
    } else {
      dispatch(updateQuickFilterWithDefault(view.fastFilters));
    }
  };
}

// 处理分组数据
function getGroupData({ data = [], view = {}, controls = [], groupKey, moreRows = [], currentKeyPageIndex = 1 }) {
  const result = data.slice();
  const index = _.findIndex(result, v => v.key === groupKey);

  if (index > -1) {
    result[index] = {
      ...result[index],
      rows: _.get(result, `[${index}].rows`, []).concat(moreRows),
      pageIndex: currentKeyPageIndex,
    };
  }

  const viewControls = _.find(controls, c => c.controlId === getGroupControlId(view));
  return viewControls ? sortDataByGroupItems(result, view, controls) : result;
}

type RowRequests = {
  version: number;
  groupVersion: number;
  worksheetVersion: number;
  appVersion: number;
  savedFiltersVersion: number;
  worksheetLoad?: { noNeedGetApp: unknown } | undefined;
  savedFiltersLoading?: boolean | undefined;
  request?: ReturnType<typeof sheetAjax.getFilterRows> | undefined;
};
const requestsByStore = new WeakMap<GetState, RowRequests>();

function rowRequestsFor(getState: GetState) {
  const requests: RowRequests = requestsByStore.get(getState) ?? {
    version: 0,
    groupVersion: 0,
    worksheetVersion: 0,
    appVersion: 0,
    savedFiltersVersion: 0,
  };
  requestsByStore.set(getState, requests);
  return requests;
}

function startRowQuery(dispatch: AppDispatch, getState: GetState) {
  const requests = rowRequestsFor(getState);
  const version = ++requests.version;
  const { base, groupDataInfo } = getState().mobile;
  if (base.type !== 'single') requests.request?.abort?.();
  requests.request = undefined;
  if (groupDataInfo.isGroupLoading) {
    dispatch({ type: 'UPDATE_GROUP_DATA_INFO', data: { isGroupLoading: false } });
  }
  return version;
}

export const updateBase = base => (dispatch: AppDispatch, getState: GetState) => {
  const {
    worksheetInfo: { views, template },
  } = getState().mobile;
  const prevBase = getState().mobile.base;
  const { worksheetId: prevWorksheetId, viewId: prevViewId } = prevBase;
  const prevAppId = prevBase.type === 'single' ? prevBase.singleAppId : prevBase.appId;
  const viewChanged = prevViewId && base.viewId && prevViewId !== base.viewId;
  const view = _.find(views, v => v.viewId === base.viewId) || {};
  dispatch({ type: 'WORKSHEET_UPDATE_BASE', base });
  if ((viewChanged || _.includes([1, 7, 21], view.viewType)) && !_.isEmpty(view) && !needHideViewFilters(view)) {
    dispatch({ type: 'MOBILE_UPDATE_FILTERS' });
    dispatch({ type: 'MOBILE_UPDATE_QUICK_FILTER', filter: [] });
    dispatch(fireWhenViewLoaded(view, { controls: template.controls }));
  }

  dispatch({ type: 'MOBILE_UPDATE_BASE', base });
  const nextBase = getState().mobile.base;
  const nextAppId = nextBase.type === 'single' ? nextBase.singleAppId : nextBase.appId;
  const appChanged = nextAppId !== prevAppId || nextBase.type !== prevBase.type;
  const worksheetChanged = nextBase.worksheetId !== prevWorksheetId || appChanged;
  if (worksheetChanged || nextBase.viewId !== prevViewId) {
    const requests = rowRequestsFor(getState);
    const { worksheetLoad, savedFiltersLoading } = requests;
    requests.worksheetVersion++;
    if (appChanged) requests.appVersion++;
    requests.savedFiltersVersion++;
    requests.worksheetLoad = undefined;
    requests.savedFiltersLoading = false;
    startRowQuery(dispatch, getState);
    dispatch({ type: 'MOBILE_FETCH_SHEETROW_SUCCESS' });
    dispatch(updateIsPullRefreshing(false));
    if (worksheetChanged) {
      dispatch({ type: 'UPDATE_SAVED_FILTERS', filters: [] });
    } else if (worksheetLoad) {
      dispatch(loadWorksheet(worksheetLoad.noNeedGetApp));
    } else if (savedFiltersLoading) {
      dispatch(loadSavedFilters(nextBase.worksheetId));
    }
  }
};

export const loadWorksheet = (noNeedGetApp?: unknown) => (dispatch: AppDispatch, getState: GetState) => {
  const { base, appDetail, filterControls = [] } = getState().mobile;
  const { worksheetId, viewId: requestedViewId } = base;
  const appId = base.type === 'single' ? base.singleAppId : base.appId;
  const requests = rowRequestsFor(getState);
  let version = ++requests.worksheetVersion;
  let expectedViewId = requestedViewId;
  requests.worksheetLoad = { noNeedGetApp };
  const isCurrent = () => {
    const current = getState().mobile.base;
    const currentAppId = current.type === 'single' ? current.singleAppId : current.appId;
    return requests.worksheetVersion === version && current.worksheetId === worksheetId &&
      current.viewId === expectedViewId && currentAppId === appId;
  };
  const { filters } = getState().sheet;
  const { appSection } = appDetail;
  const { appNaviStyle } = appDetail.detail || {};
  let currentNavWorksheetId = localStorage.getItem('currentNavWorksheetId');
  let currentNavWorksheetInfo =
    currentNavWorksheetId &&
    localStorage.getItem(`currentNavWorksheetInfo-${currentNavWorksheetId}`) &&
    JSON.parse(localStorage.getItem(`currentNavWorksheetInfo-${currentNavWorksheetId}`));
  dispatch({ type: 'MOBILE_UPDATE_SHEET_VIEW', sheetView: { pageIndex: 1, isMore: true, count: 0 } });
  const { getFilters } = getRequest();

  if (!window.isMingDaoApp || !getFilters) {
    dispatch(updateActiveSavedFilter([]));
  }

  if (appNaviStyle === 2 && worksheetId && currentNavWorksheetInfo?.worksheetId === worksheetId) {
    dispatch({ type: 'WORKSHEET_INIT', value: currentNavWorksheetInfo });
    dispatch({ type: 'WORKSHEET_PERMISSION_INIT', value: currentNavWorksheetInfo.switches || [] });
    dispatch({ type: 'MOBILE_WORK_SHEET_INFO', data: currentNavWorksheetInfo });
    dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading: false });
    dispatch(loadSavedFilters(worksheetId));
    // getFilters === 'true' 用于兼容从APP直接访问通过/mobile/mobileView嵌入隐藏的视图

    const views =
      base.type === 'single' || getFilters === 'true'
        ? currentNavWorksheetInfo.views
        : (currentNavWorksheetInfo.views || []).filter(
            v => _.get(v, 'advancedSetting.showhide') !== 'hide' && _.get(v, 'advancedSetting.showhide') !== 'spc&happ',
          );
    const view = base.viewId ? _.find(views, v => v.viewId === base.viewId) : views[0] || {};

    dispatch(fireWhenViewLoaded(view, { controls: _.get(currentNavWorksheetInfo, 'template.controls') || [] }));
  } else {
    dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading: true });
  }

  const worksheetRequest = sheetAjax
    .getWorksheetInfo({
      worksheetId: base.worksheetId,
      getTemplate: true,
      getViews: true,
      getRules: true,
      getSwitchPermit: true,
    })
    .then(workSheetInfo => {
      if (!isCurrent()) return;
      requests.worksheetLoad = undefined;
      requests.savedFiltersLoading = false;
      compatibleMDJS('workItemInfo', { item: workSheetInfo });
      const addBehaviorLogInfo = sessionStorage.getItem('addBehaviorLogInfo')
        ? JSON.parse(sessionStorage.getItem('addBehaviorLogInfo'))
        : {};

      if (addBehaviorLogInfo.entityId === appId || addBehaviorLogInfo.entityId === base.worksheetId) {
        sessionStorage.removeItem('addBehaviorLogInfo');
      } else if (addBehaviorLogInfo.type === 'group') {
        addBehaviorLog('worksheet', base.worksheetId, {}, true);
      } else {
        addBehaviorLog('worksheet', base.worksheetId, {}, true);
        addBehaviorLog('app', appId, {}, true);
      }

      if (_.get(window, 'shareState.isPublicView') || _.get(window, 'shareState.isPublicPage')) {
        workSheetInfo.allowAdd = false;
      }

      if (appNaviStyle === 2) {
        /* 同 Mobile/CustomPage：原先这里 `sheet.appSectionId = item.appSectionId` 是在改
           store 里的对象（appSection 取自 getState().mobile.appDetail），
           而下面只用 workSheetId 做匹配，盖上去的字段没人读。直接删。 */
        let navSheetList = _.flatten(appSection.map(item => item.workSheetInfo))
          .flatMap((value: unknown) => {
            const item = objectValue(value);
            return item &&
              typeof item['status'] === 'number' &&
              [1, 3].includes(item['status']) &&
              !item['navigateHide']
              ? [item]
              : [];
          }) //左侧列表状态为1 且 角色权限没有设置隐藏
          .slice(0, 4);
        navSheetList.forEach(item => {
          if (item['workSheetId'] === workSheetInfo.worksheetId) {
            safeLocalStorageSetItem(`currentNavWorksheetInfo-${item['workSheetId']}`, JSON.stringify(workSheetInfo));
          }
        });
      }

      const sheetTranslateInfo = getTranslateInfo(appId, null, base.worksheetId);
      const { advancedSetting = {}, switches = [] } = workSheetInfo;
      // 原来 template 默认成 {}，下面读 template.controls；改成直接取 controls，缺省时同样是空
      //（这里取的是翻译前的；下面 fireWhenViewLoaded 要的是翻译后的，那边直接读 workSheetInfo.template）
      const templateControls = workSheetInfo.template?.controls;
      workSheetInfo.name = sheetTranslateInfo.name || workSheetInfo.name;
      workSheetInfo.entityName = sheetTranslateInfo.recordName || workSheetInfo.entityName;
      workSheetInfo.advancedSetting = {
        ...advancedSetting,
        title: advancedSetting.title ? sheetTranslateInfo.formTitle || advancedSetting.title : '',
        sub: advancedSetting.sub ? sheetTranslateInfo.formSub || advancedSetting.sub : '',
        continue: advancedSetting.continue ? sheetTranslateInfo.formContinue || advancedSetting.continue : '',
      };
      workSheetInfo.views = (workSheetInfo.views || []).map(view => {
        return {
          ...view,
          name: getTranslateInfo(appId, base.worksheetId, view.viewId).name || view.name,
        };
      });
      let view =
        base.viewId &&
        base.viewId !== 'undefined' &&
        _.findIndex(
          workSheetInfo.views.map(v => v.viewId),
          v => v === base.viewId,
        ) > -1
          ? _.find(workSheetInfo.views, v => v.viewId === base.viewId)
          : workSheetInfo.views[0];

      if (_.includes(['hide', 'spc&happ'], _.get(view, 'advancedSetting.showhide')) && base.type !== 'single') {
        view = _.find(
          workSheetInfo.views,
          v => !_.includes(['hide', 'spc&happ'], _.get(v, 'advancedSetting.showhide')),
        );
      }

      if (view && requestedViewId !== view.viewId) {
        dispatch(updateBase({ viewId: view.viewId }));
        version = requests.worksheetVersion;
        expectedViewId = view.viewId;
      }

      if (workSheetInfo.template) {
        workSheetInfo.template.controls = replaceControlsTranslateInfo(
          appId,
          workSheetInfo.worksheetId,
          templateControls || [],
        );
      }

      if (workSheetInfo.advancedSetting) {
        workSheetInfo.advancedSetting = replaceAdvancedSettingTranslateInfo(
          appId,
          workSheetInfo.worksheetId,
          workSheetInfo.advancedSetting || {},
        );
      }

      if (workSheetInfo.rules && workSheetInfo.rules.length) {
        workSheetInfo.rules = replaceRulesTranslateInfo(appId, workSheetInfo.worksheetId, workSheetInfo.rules);
      }

      dispatch(loadSavedFilters(workSheetInfo.worksheetId));
      dispatch({ type: 'WORKSHEET_INIT', value: workSheetInfo });
      dispatch({ type: 'WORKSHEET_PERMISSION_INIT', value: switches });
      dispatch({ type: 'MOBILE_WORK_SHEET_INFO', data: workSheetInfo });
      dispatch({
        type: 'MOBILE_SHEET_PERMISSION_INIT',
        value: switches,
      });
      dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading: false });
      dispatch({ type: 'WORKSHEET_UPDATE_FILTERS', filters: { ...filters, filterControls } });
      dispatch(fireWhenViewLoaded(view, { controls: workSheetInfo.template?.controls }));
    })
    .catch(error => {
      if (!isCurrent()) return;
      console.error(error);
      requests.worksheetLoad = undefined;
      dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading: false });
    });
  if (noNeedGetApp) return worksheetRequest;

  const detail = appDetail.detail || {};

  if (appNaviStyle === 2 && location.href.includes('mobile/app') && String(detail.id) === String(base.appId)) {
    dispatch({
      type: 'MOBILE_UPDATE_IS_CHARGE',
      value: canEditApp(detail.permissionType, detail.isLock),
    });
    dispatch({
      type: 'MOBILE_APP_COLOR',
      value: detail.iconColor,
    });
    return worksheetRequest;
  }

  const appVersion = ++requests.appVersion;
  const appRequest = homeAppAjax
    .getApp({
      appId,
      getLang: true,
    })
    .then(data => {
      const currentBase = getState().mobile.base;
      const currentAppId = currentBase.type === 'single' ? currentBase.singleAppId : currentBase.appId;
      if (requests.appVersion !== appVersion || currentAppId !== appId) return;
      dispatch({
        type: 'UPDATE_APP_DETAIL',
        data: {
          ...appDetail,
          appName: data.name,
          detail: {
            ...appDetail.detail,
            ...data,
          },
        },
      });
      const isCharge = canEditApp(data.permissionType, data.isLock);
      dispatch({
        type: 'MOBILE_UPDATE_IS_CHARGE',
        value: isCharge,
      });
      dispatch({
        type: 'MOBILE_APP_COLOR',
        value: data.iconColor,
      });
    })
    .catch(() => {});
  return Promise.all([worksheetRequest, appRequest]);
};

export const loadSavedFilters = (worksheetId: string) => (dispatch: AppDispatch, getState: GetState) => {
  const base = getState().mobile.base;
  if (!worksheetId || worksheetId !== base.worksheetId) return undefined;
  const { viewId } = base;
  const requests = rowRequestsFor(getState);
  const version = ++requests.savedFiltersVersion;
  requests.savedFiltersLoading = true;
  const isCurrent = () => {
    const current = getState().mobile.base;
    return version === requests.savedFiltersVersion && worksheetId === current.worksheetId && viewId === current.viewId;
  };
  return sheetAjax.getWorksheetFilters({ worksheetId }).then(data => {
    if (!isCurrent()) return;
    let filters = data.map(formatOriginFilterGroupValue);

    if (md.global.Account.isPortal) {
      filters = filters.filter(o => o.type !== 2); // 外部门户 排除公共筛选
    }

    dispatch({ type: 'UPDATE_SAVED_FILTERS', filters });
  }).catch(() => {}).finally(() => {
    if (isCurrent()) requests.savedFiltersLoading = false;
  });
};

export const fetchSheetRows =
  (param: Record<string, any> = {}) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const {
      base,
      filters,
      sheetView,
      worksheetInfo = {},
      quickFilter,
      sheetFiltersGroup,
      mobileNavGroupFilters,
      filterControls = [],
      batchCheckAll,
      batchOptVisible,
      currentSheetRows,
      batchOptCheckedData,
    } = getState().mobile;

    const { appId, worksheetId, viewId, maxCount, type } = base;
    if ((param.worksheetId && param.worksheetId !== worksheetId) || (param.viewId && viewId && param.viewId !== viewId)) {
      return undefined;
    }
    const requests = rowRequestsFor(getState);
    const version = startRowQuery(dispatch, getState);
    const isCurrent = () => {
      const currentBase = getState().mobile.base;
      return version === requests.version && worksheetId === currentBase.worksheetId && viewId === currentBase.viewId;
    };
    const finish = () => {
      dispatch({ type: 'MOBILE_FETCH_SHEETROW_SUCCESS' });
      dispatch(updateIsPullRefreshing(false));
    };
    let { views = [], template = {} } = worksheetInfo;
    views =
      base.type === 'single'
        ? views
        : views.filter(
            v => _.get(v, 'advancedSetting.showhide') !== 'hide' && _.get(v, 'advancedSetting.showhide') !== 'spc&happ',
          );
    const view = _.find(views, v => v.viewId === viewId) || views[0];
    if (!worksheetId || !view || (view.navGroup?.length && !_.includes([0, 1, 3, 4, 6], view.viewType))) {
      finish();
      return undefined;
    }
    const defaultViewId = _.get(views[0], 'viewId');
    const showCurrentView = _.some(views, v => v.viewId === viewId);
    const isMobileSingleView = type === 'single';

    if (!showCurrentView && !isMobileSingleView) {
      updateBase({ viewId: defaultViewId });
      safeLocalStorageSetItem(`mobileViewSheet-${worksheetId}`, defaultViewId);
    }

    const { keyWords, requestParams } = filters;
    const { chartId, getFilters } = getRequest();
    // 看板
    const isKanban = view.viewType === 1;
    // 日历
    const isCalendar = view.viewType === 4;

    let pageIndex = param.pageIndex || sheetView.pageIndex || param.kanbanIndex;
    let extraParams = param;
    let pageSize = 50;

    // 分组参数
    let groupControlId = getGroupControlId(view);
    if (isKanban) groupControlId = view.viewControl;
    const groupControl = _.find(template.controls, { controlId: groupControlId });

    if (groupControl) {
      extraParams.kanbanIndex = 1;
      extraParams.kanbanSize = 50;
    }

    if (!!groupControl && groupControl.type === 29) {
      extraParams.relationWorksheetId = groupControl.dataSource;
    }

    if (groupControlId) {
      extraParams.pageSize = 10;
    }

    // 看板分页用特殊字段
    if (isKanban) {
      extraParams.kanbanIndex = param.kanbanIndex;
      extraParams.kanbanSize = param.kanbanSize;
    }

    // 筛选列表分栏模式下&不显示‘全部’项初始不调用接口
    if (
      !_.isEmpty(view.navGroup) &&
      view.navGroup.length > 0 &&
      _.get(view, 'advancedSetting.appnavtype') == '3' &&
      _.get(view, 'advancedSetting.showallitem') === '1' &&
      _.isEmpty(mobileNavGroupFilters)
    ) {
      dispatch(changeMobileSheetRows([]));
      finish();
      return undefined;
    }

    if (maxCount) {
      pageIndex = 1;
      pageSize = maxCount;
    }

    dispatch({ type: 'MOBILE_FETCH_SHEETROW_START' });
    if (isKanban || isCalendar) dispatch({ type: 'MOBILE_UPDATE_SHEET_VIEW', sheetView: { pageIndex } });
    const rowRequest = {
      worksheetId,
      appId,
      searchType: 1,
      pageSize,
      pageIndex,
      status: 1,
      viewId: viewId && (showCurrentView || isMobileSingleView || getFilters === 'true') ? viewId : defaultViewId,
      keyWords,
      filterControls: filterControls,
      sortControls: [],
      reportId: chartId ? chartId : undefined,
      filtersGroup: sheetFiltersGroup,
      fastFilters: formatQuickFilter(quickFilter),
      navGroupFilters: mobileNavGroupFilters,
      langType: window.shareState.shareId ? getCurrentLangCode() : undefined,
      requestParams,
      ...extraParams,
    };
    const params: Omit<typeof rowRequest, 'pageSize' | 'pageIndex'> & {
      pageSize?: number;
      pageIndex?: unknown;
      kanbanIndex?: unknown;
      kanbanSize?: unknown;
    } = getFilledRequestParams(rowRequest);

    // 看板分页用特殊字段
    if (isKanban) {
      delete params.pageSize;
      delete params.pageIndex;
    }

    const currentRequest = sheetAjax.getFilterRows(params);
    requests.request = currentRequest;
    return currentRequest
      .then(sheetRowsAndTem => {
        if (!isCurrent()) return;

        const newData = sheetRowsAndTem && sheetRowsAndTem.data ? sheetRowsAndTem.data : [];
        let listData = getGroupData({
          data: pageIndex === 1 ? newData : currentSheetRows.concat(newData),
          view,
          controls: template.controls,
        });

        if (groupControlId) {
          const groupopen = _.get(view, 'advancedSetting.groupopen') || '2';
          dispatch({
            type: 'UPDATE_GROUP_DATA_INFO',
            data: {
              groupData: listData,
              unfoldedKeys: !['3', '2'].includes(groupopen)
                ? [_.get(listData, '[0].key')]
                : groupopen === '2'
                  ? listData.map(o => o.key)
                  : [],
            },
          });
        }

        const isMore = listData.length < sheetRowsAndTem.count;
        listData = groupControlId
          ? _.reduce(_.cloneDeep(listData), (result, item) => result.concat(item.rows ? item.rows : []), []).map(v =>
              JSON.parse(v),
            )
          : listData;
        if (batchOptVisible) {
          if (batchCheckAll) {
            dispatch(changeBatchOptData(listData.map(item => item.rowid)));
          }

          if (batchOptCheckedData.length === sheetRowsAndTem.count) {
            dispatch({ type: 'UPDATE_BATCH_CHECK_ALL', data: true });
          }
        }

        dispatch({
          type: 'MOBILE_CHANGE_SHEET_ROWS',
          data: listData,
        });
        dispatch({
          type: 'CHANGE_GALLERY_VIEW_DATA',
          list: listData,
        });
        // 看板逻辑
        if (isKanban) {
          const formatData = sortDataByCustomItems(readBoardGroups(newData), view, template.controls);
          dispatch(changeBoardViewData(formatData));
          dispatch(initBoardViewRecordCount(dealBoardViewRecordCount(formatData)));
          dispatch(
            changeBoardViewState({
              kanbanIndex: params.kanbanIndex,
              hasMoreData: !isLessThan(sheetRowsAndTem.data, params.kanbanSize),
            }),
          );
        }

        if (isCalendar) {
          dispatch({
            type: 'MOBILE_CHANGE_CALENDAR_LIST',
            data: listData,
          });
          dispatch(updateFormatData(listData));
        }

        dispatch(changeSheetControls());
        dispatch({
          type: 'MOBILE_UPDATE_VIEW_CODE',
          value: sheetRowsAndTem.resultCode,
        });
        dispatch({
          type: 'MOBILE_UPDATE_SHEET_VIEW',
          sheetView: {
            pageIndex,
            isMore,
            count: sheetRowsAndTem.count,
          },
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!isCurrent()) return;
        requests.request = undefined;
        if (isCalendar) dispatch({ type: 'MOBILE_CHANGE_CALENDAR_LOADING', data: false });
        finish();
      });
  };

export const loadGroupMore = groupKey => async (dispatch: AppDispatch, getState: GetState) => {
  const {
    base,
    filters,
    quickFilter,
    sheetFiltersGroup,
    mobileNavGroupFilters,
    groupDataInfo,
    filterControls = [],
    worksheetInfo = {},
    sheetButtons = [],
    printList = [],
    sheetSwitchPermit,
  } = getState().mobile;
  const { appId, worksheetId, viewId } = base;
  let { views = [], template = {} } = worksheetInfo;
  const view = _.find(views, v => v.viewId === viewId) || views[0];
  const { keyWords, requestParams } = filters;
  const { currentKeyPageIndex = 1, isGroupLoading } = groupDataInfo;
  if (isGroupLoading || !view || !groupDataInfo.groupData.some(group => group.key === groupKey)) return;

  const requests = rowRequestsFor(getState);
  const { version } = requests;
  const groupVersion = ++requests.groupVersion;
  const isCurrentView = () => {
    const currentBase = getState().mobile.base;
    return requests.version === version && currentBase.worksheetId === worksheetId && currentBase.viewId === viewId;
  };
  const { chartId } = getRequest();

  const params = getFilledRequestParams({
    worksheetId,
    appId,
    searchType: 1,
    pageSize: 10,
    pageIndex: currentKeyPageIndex,
    status: 1,
    viewId,
    keyWords,
    filterControls: filterControls,
    sortControls: [],
    reportId: chartId ? chartId : undefined,
    filtersGroup: sheetFiltersGroup,
    fastFilters: formatQuickFilter(quickFilter),
    navGroupFilters: mobileNavGroupFilters,
    kanbanKey: groupKey,
    requestParams,
  });

  dispatch({ type: 'UPDATE_GROUP_DATA_INFO', data: { isGroupLoading: true } });
  try {
    const { data = [] } = await sheetAjax.getFilterRows(params);
    if (!isCurrentView() || groupVersion !== requests.groupVersion) return;
    const { groupData } = getState().mobile.groupDataInfo;
    if (!groupData.some(group => group.key === groupKey)) return;
    const { rows = [] } = _.find(data, v => v.key === groupKey) || {};

    dispatch({
      type: 'UPDATE_GROUP_DATA_INFO',
      data: {
        groupData: getGroupData({
          data: groupData,
          view,
          controls: template.controls,
          groupKey,
          moreRows: rows,
          currentKeyPageIndex,
        }),
      },
    });

    let operatesButtons = getSheetOperatesButtons(view, { buttons: sheetButtons, printList });
    operatesButtons = filterButtonBySheetSwitchPermit(operatesButtons, sheetSwitchPermit, view.viewId);
    const rowIds = rows.map(row => (_.isString(row) ? safeParse(row) : row).rowid).filter(Boolean);
    const btnIds = getSheetOperateButtonIds(operatesButtons);

    if (!_.isEmpty(rowIds) && !_.isEmpty(btnIds)) {
      sheetAjax
        .checkWorksheetRowsBtn({ worksheetId, rowIds, btnIds })
        .then(result => {
          if (!isCurrentView()) return;
          const buttonsCheckStatus = {};
          result.forEach(item => {
            item.rowIds.forEach((rowId: string) => {
              buttonsCheckStatus[`${rowId}-${item.btnId}`] = true;
            });
          });
          dispatch(updateButtonsCheckStatus(buttonsCheckStatus, { rowIds, btnIds }));
        })
        .catch(() => {});
    }
  } catch {
    // Leave the group and page index available for retry.
  } finally {
    if (isCurrentView() && groupVersion === requests.groupVersion) {
      dispatch({ type: 'UPDATE_GROUP_DATA_INFO', data: { isGroupLoading: false } });
    }
  }
};

export const changeMobileSheetRows = data => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_CHANGE_SHEET_ROWS', data });
};

export const unshiftSheetRow = data => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_UNSHIFT_SHEET_ROWS',
    data: data,
  });
};

export const changePageIndex = (pageIndex: number) => (dispatch: AppDispatch, getState: GetState) => {
  const { sheetView, sheetRowLoading, isPullRefreshing } = getState().mobile;
  const index = pageIndex || sheetView.pageIndex + 1;

  if ((!sheetRowLoading && sheetView.isMore) || isPullRefreshing || pageIndex === 1) {
    return dispatch(fetchSheetRows({ pageIndex: index }));
  }
  return undefined;
};

export const updateQuickFilter =
  (filter = [], _view, { noLoad } = {}) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const { base = {}, worksheetInfo = {} } = getState().mobile;
    const view = _.find(worksheetInfo.views || [], item => base.viewId === item.viewId) || {};

    dispatch({
      type: 'MOBILE_UPDATE_QUICK_FILTER',
      filter: filter,
    });
    dispatch({
      type: 'MOBILE_UPDATE_SHEET_VIEW',
      sheetView: { pageIndex: 1 },
    });

    if (noLoad) return;

    if (_.includes([7, 21], view.viewType)) {
      dispatch({
        type: 'WORKSHEET_UPDATE_QUICK_FILTER',
        filter: filter,
      });
      dispatch(refreshSheet(view, { resetPageIndex: true }));
    } else {
      dispatch(fetchSheetRows());
    }
  };

export function updateQuickFilterWithDefault(filter = []) {
  return (dispatch: AppDispatch) => {
    dispatch({
      type: 'UPDATE_QUICK_FILTER_WITH_DEFAULT',
      filter: filter.map(condition => ({
        ...condition,
        values: formatFilterValues(condition.dataType, condition.values),
      })),
    });
  };
}

export const updateFilters = (filters, view) => (dispatch: AppDispatch, getState: GetState) => {
  const { base = {}, worksheetInfo = {} } = getState().mobile;
  view = view || _.find(worksheetInfo.views || [], item => base.viewId === item.viewId) || {};
  dispatch({
    type: 'MOBILE_UPDATE_FILTERS',
    filters,
  });
  if (view.viewType === 7) {
    dispatch({
      type: 'WORKSHEET_UPDATE_FILTERS',
      filters,
    });
    dispatch(refreshSheet(view, { changeFilters: true }));
  }
};

export const updateActiveSavedFilter = filter => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_ACTIVE_SAVED_FILTERS', filter });
  dispatch({ type: 'MOBILE_UPDATE_FILTER_CONTROLS', filterControls: formatForSave(filter) });
};

export const updateFiltersGroup = (filter, view) => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_UPDATE_FILTERS_GROUP',
    filter: filter,
  });
  dispatch({
    type: 'MOBILE_UPDATE_SHEET_VIEW',
    sheetView: { pageIndex: 1 },
  });
  if (view?.viewType === 4) {
    // 日历视图需要按当前可视区间带 beginTime/endTime 请求，避免普通列表请求覆盖区间数据。
    dispatch(getNotScheduledEventList({ onlyGetCount: true }));
    return;
  }

  dispatch(fetchSheetRows());
};

export const resetSheetView = () => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_UPDATE_SHEET_VIEW',
    sheetView: { pageIndex: 1 },
  });
  dispatch({
    type: 'MOBILE_UPDATE_FILTERS',
    filters: { keyWords: '', quickFilterKeyWords: '' },
  });
  dispatch(fetchSheetRows());
};

export const emptySheetRows = () => (dispatch: AppDispatch, getState: GetState) => {
  startRowQuery(dispatch, getState);
  dispatch({ type: 'MOBILE_FETCH_SHEETROW_SUCCESS' });
  dispatch(updateIsPullRefreshing(false));
  dispatch(changeMobileSheetRows([]));
  dispatch({ type: 'MOBILE_WORK_SHEET_INFO', data: {} });
};

export const emptySheetControls = () => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_CHANGE_SHEET_CONTROLS', value: [] });
  dispatch({ type: 'MOBILE_UPDATE_QUICK_FILTER', filter: [] });
  dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading: true });
};

export const changeSheetControls = () => (dispatch: AppDispatch, getState: GetState) => {
  const { base, worksheetInfo } = getState().mobile;
  const { views, template } = worksheetInfo;
  const { viewId } = base;
  const firstView = _.isEmpty(views) ? {} : views[0];
  const view = viewId ? _.find(views, { viewId }) || {} : firstView;
  const newControls = ((template && template.controls) || []).filter(item => {
    if (item.attribute === 1) {
      return true;
    }

    return _.isEmpty(view) ? true : !view.controls.includes(item.controlId);
  });
  dispatch({
    type: 'MOBILE_WORK_SHEET_CONTROLS',
    value: newControls,
  });
};

export const updateCurrentView =
  ({ currentView, sortCid, sortType }) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const { worksheetInfo } = getState().mobile;
    const { views } = worksheetInfo;
    const base = {
      appId: worksheetInfo.appId,
      viewId: currentView.viewId,
      worksheetId: currentView.worksheetId,
    };
    sheetAjax
      .saveWorksheetView({
        ...base,
        name: currentView.name,
        filters: currentView.filters,
        controls: currentView.controls,
        sortCid,
        sortType,
      })
      .then(result => {
        worksheetInfo.views = views.map(item => {
          if (item.viewId === currentView.viewId) {
            return result;
          }

          return item;
        });
        dispatch(fetchSheetRows(base));
      });
  };

export const changeMobileGroupFilters = data => (dispatch: AppDispatch) => {
  dispatch({ type: 'CHANGE_MOBILE_GROUPFILTERS', data });
};

export const changeMobielSheetLoading = (loading: boolean) => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_WORK_SHEET_UPDATE_LOADING', loading });
};

export const changeBatchOptVisible = flag => (dispatch: AppDispatch) => {
  dispatch({ type: 'CHABGE_MOBILE_BATCHOPT_VISIBLE', flag });
  dispatch(updateBatchCheckAll(false));
  dispatch(changeBatchOptData([]));
};

export const updateBatchCheckAll = (isAll: boolean) => (dispatch: AppDispatch, getState: GetState) => {
  const { currentSheetRows, groupDataInfo, base, worksheetInfo } = getState().mobile;
  const { groupData, unfoldedKeys } = groupDataInfo;
  const view = _.find(worksheetInfo.views || [], v => v.viewId === base.viewId);
  const groupControlId = getGroupControlId(view);
  const groupRows = getFlatSheetRows({ groupData, unfoldedKeys });
  dispatch({ type: 'UPDATE_BATCH_CHECK_ALL', data: isAll });
  const batchData = groupControlId
    ? groupRows.map(item => safeParse(item).rowid)
    : currentSheetRows.map(item => item.rowid);

  if (isAll) {
    dispatch(changeBatchOptData(batchData));
  } else {
    dispatch(changeBatchOptData([]));
  }
};

export const changeBatchOptData = data => (dispatch: AppDispatch) => {
  dispatch({ type: 'CAHNGE_BATCHOPT_CHECKED', data });
};

export const updateMobileViewPermission = params => (dispatch: AppDispatch) => {
  let { viewId, appId, worksheetId } = params;
  sheetAjax.getViewPermission({ viewId, appId, worksheetId }).then(data => {
    if (data.view) {
      dispatch({ type: 'UPDATE_MOBILEVIEW_PERMISSION', data: data.view });
    }
  });
};

export const updateClickChart = flag => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_CLICK_CHART', flag });
};

export const updateFilterControls = filterControls => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_UPDATE_FILTER_CONTROLS', filterControls });
};

export const updateIsPullRefreshing = (flag: boolean) => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_IS_PULL_REFRESHING', flag });
};

export const updatePreviewRecordId = data => (dispatch: AppDispatch) => {
  safeLocalStorageSetItem('mobilePreviewRecordId', data);
  dispatch({ type: 'UPDATE_PREVIEW_RECORD', data });
};

export const updateRow =
  ({ recordId, rowData, isViewData }: { recordId?: string; [key: string]: any }) =>
  (dispatch: AppDispatch) => {
    dispatch({
      type: 'MOBILE_UPDATE_SHEET_ROW_BY_ROWID',
      recordId,
      rowUpdatedValue: rowData,
      isViewData,
    });
  };

export const updateGroupDataInfo = data => (dispatch: AppDispatch, getState: GetState) => {
  const { batchOptVisible, groupDataInfo, batchOptCheckedData } = getState().mobile;
  const { groupData } = groupDataInfo;
  dispatch({
    type: 'UPDATE_GROUP_DATA_INFO',
    data,
  });
  if (batchOptVisible) {
    const expandRows = getFlatSheetRows({ groupData, unfoldedKeys: data.unfoldedKeys || groupDataInfo.unfoldedKeys });
    dispatch({ type: 'UPDATE_BATCH_CHECK_ALL', data: batchOptCheckedData.length === expandRows.length });
  }
};

const getBoardViewPara = (sheet = {}) => {
  const { base, filters, quickFilter, sheetFiltersGroup, mobileNavGroupFilters, filterControls = [] } = sheet;
  const { appId, worksheetId, viewId } = base;
  const { keyWords, requestParams } = filters;
  const { chartId } = getRequest();
  const params = getFilledRequestParams({
    worksheetId,
    appId,
    searchType: 1,
    status: 1,
    viewId,
    keyWords,
    kanbanSize: 50,
    filterControls: filterControls,
    sortControls: [],
    reportId: chartId ? chartId : undefined,
    filtersGroup: sheetFiltersGroup,
    fastFilters: formatQuickFilter(quickFilter),
    navGroupFilters: mobileNavGroupFilters,
    requestParams,
  });

  return params;
};

// 获取看板下一页分组
export const loadBoardViewNextGroup = ({ callback = _.noop }: { callback?: (() => void) | undefined }) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().mobile;
    const { boardView } = sheet;
    const { boardViewState, boardViewRecordCount, boardData } = boardView;
    const { hasMoreData, kanbanIndex } = boardViewState;
    const params = getBoardViewPara(sheet);

    if (!hasMoreData || !params) {
      callback();
      return;
    }

    const nextKanbanIndex = kanbanIndex + 1;
    sheetAjax
      .getFilterRows({ ...params, kanbanIndex: nextKanbanIndex })
      .then(({ data = [] }) => {
        // 将已经存在的看板过滤掉
        const existedKeys = boardData.map(item => item.key);
        const filterData = data
          .filter(item => !_.includes(existedKeys, item['key']))
          .map((item, index: number) => ({ ...item, sort: existedKeys.length + index + 1 }));
        dispatch(changeBoardViewData(boardData.concat(filterData)));
        dispatch(initBoardViewRecordCount({ ...boardViewRecordCount, ...dealBoardViewRecordCount(filterData) }));
        let nextBoardViewState = { kanbanIndex: nextKanbanIndex, hasMoreData };
        if (data.length < 50) nextBoardViewState.hasMoreData = false;
        dispatch(changeBoardViewState(nextBoardViewState));
      })
      .finally(() => {
        callback();
      });
  };
};

// 获取看板单个分组下的数据（滚动加载）
export const loadBoardViewGroupItemData =
  /** 选项袋复用**同文件既有 canonical**：唯一调用方 `getSingleBoardGroup`（下方 `:1058`）对同一形状已声明
   *  `{ pageIndex?: number; kanbanKey?: string }` 并原样转发；`kanbanKey` 因此可证为 `string`。 */
  ({ pageIndex = 1, kanbanKey }: { pageIndex?: number | undefined; kanbanKey?: string | undefined }, callback: () => void = _.noop) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().mobile;
    const { boardView } = sheet;
    const params = getBoardViewPara(sheet);

    Object.assign(params, { pageIndex, kanbanKey });

    sheetAjax
      .getFilterRows(params)
      .then(({ data = [] }) => {
        const { boardData } = boardView;
        const boardViewIndex = _.findIndex(boardData, item => item.key === kanbanKey);
        const nextData = _.get(
          _.find(data, item => item.key === kanbanKey),
          'rows',
        );
        dispatch({
          type: 'MOBILE_CHANGE_BOARD_VIEW_DATA',
          data:
            pageIndex === 1
              ? data
              : update(boardData, {
                  [boardViewIndex]: {
                    rows: {
                      $set: [...boardData[boardViewIndex].rows, ...nextData],
                    },
                  },
                }),
        });
        dispatch(initBoardViewRecordCount(dealBoardViewRecordCount(data)));
      })
      .finally(() => {
        callback();
      });
  };

export const initBoardViewData = () => {
  return (dispatch: AppDispatch) => {
    dispatch(
      fetchSheetRows({
        kanbanIndex: 1,
        kanbanSize: 50,
      }),
    );
  };
};

export const getSingleBoardGroup = (
  { pageIndex = 1, kanbanKey }: { pageIndex?: number | undefined; kanbanKey?: string | undefined } = {},
  callback?: () => void,
) => {
  return (dispatch: AppDispatch) => {
    dispatch(
      loadBoardViewGroupItemData(
        {
          pageIndex,
          kanbanKey,
        },
        callback,
      ),
    );
  };
};

export function updateBoardViewRecord(data) {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'MOBILE_UPDATE_BOARD_VIEW_RECORD', data });
    if (data.target) {
      let targetKey = getBoardItemKey(data.target);
      if (targetKey === 'user-undefined') targetKey = '-1';
      dispatch(updateBoardViewRecordCount([data.key, -1]));
      dispatch(updateBoardViewRecordCount([targetKey, 1]));
    }
  };
}

// 更新多选看板
export const updateMultiSelectBoard = data => ({ type: 'MOBILE_UPDATE_MULTI_SELECT_BOARD', data });

export function addBoardViewRecord(data) {
  return (dispatch: AppDispatch) => {
    const { item, key } = data;
    dispatch({ type: 'MOBILE_ADD_BOARD_VIEW_RECORD', data: { item, key } });
    dispatch(updateBoardViewRecordCount([key, 1]));
  };
}

export function delBoardViewRecord(data) {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'MOBILE_DEL_BOARD_VIEW_RECORD_COUNT', data });
    dispatch(updateBoardViewRecordCount([data.key, -1]));
  };
}

export const initCalendarViewData = searchArgs => {
  return (dispatch: AppDispatch) => {
    if (searchArgs.beginTime) {
      searchArgs.beginTime = dateConvertToUserZone(searchArgs.beginTime);
    }

    if (searchArgs.endTime) {
      searchArgs.endTime = dateConvertToUserZone(searchArgs.endTime);
    }

    if (!searchArgs.isSilent) {
      dispatch({ type: 'MOBILE_CHANGE_CALENDAR_LOADING', data: true });
    }

    dispatch(
      fetchSheetRows({
        beginTime: searchArgs.beginTime,
        endTime: searchArgs.endTime,
        pageSize: 10000000,
      }),
    );
  };
};

export const getCalendarData = () => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, worksheetInfo } = getState().mobile;
    const { viewId = '', worksheetId } = base;
    const { views, template } = worksheetInfo;
    const view = _.find(views, { viewId }) || {};
    const controls = (template && template.controls) || [];
    let {
      calendarType = '0',
      unweekday = '',
      colorid = '',
      begindate = '',
      enddate = '',
      calendarcids: rawCalendarCids = '[]',
    } = getAdvanceSetting(view);

    let calendarcids = calendarPairs(rawCalendarCids);

    let colorList = colorid ? controls.find(it => it.controlId === colorid) || [] : [];
    let timeControls = getTimeControls(controls);

    if (calendarcids.length <= 0) {
      calendarcids = [{ begin: begindate ? begindate : (timeControls[0] || {}).controlId, end: enddate }]; //兼容老数据
    }

    let calendarInfo = calendarcids.map(o => {
      const startData = o.begin ? timeControls.find(it => it.controlId === o.begin) || {} : {};
      const endData = o.end ? timeControls.find(it => it.controlId === o.end) || {} : {};
      return {
        ...o,
        startData,
        startFormat: isTimeStyle(startData) ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD',
        endData,
        endFormat: isTimeStyle(endData) ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD',
      };
    });

    let viewType = getCalendartypeData()[`${worksheetId}-${viewId}`];
    let typeStr = '';

    if (viewType) {
      if (['dayGridWeek', 'timeGridWeek'].includes(viewType)) {
        typeStr = isTimeStyle(calendarInfo[0]?.startData) ? 'timeGridWeek' : 'dayGridWeek';
      } else if (['timeGridDay', 'dayGridDay'].includes(viewType)) {
        typeStr = isTimeStyle(calendarInfo[0]?.startData) ? 'timeGridDay' : 'dayGridDay';
      } else {
        typeStr = viewType;
      }
    }

    dispatch({
      type: 'MOBILE_CHANGE_CALENDAR_DATA',
      data: {
        calendarInfo,
        unweekday,
        colorOptions: colorList.options || [],
        initialView: typeStr ? typeStr : getCalendarViewType(calendarType, calendarInfo[0]?.startData),
      },
    });
  };
};

export const updateFormatData = listData => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { calendarView, base, worksheetInfo } = getState().mobile;
    const { viewId = '' } = base;
    const { views, template } = worksheetInfo;
    const controls = (template && template.controls) || [];
    const view = _.find(views, { viewId }) || {};
    const { calendarData = {} } = calendarView;
    let list = [];
    listData.map(item => {
      let data = setDataFormat({
        ...item,
        worksheetControls: controls,
        currentView: { ...view, appId: base.appId },
        calendarData,
      });
      list.push({
        ...data[0],
      });
    });
    dispatch({ type: 'MOBILE_CHANGE_CALENDAR_FORMAT_DATA', data: list });
  };
};

const getCalendarEventListPara = (sheet: Pick<RootState['mobile'], 'base'>) => {
  const { base } = sheet;
  const { appId, worksheetId, viewId } = base;
  const { chartId } = getRequest();
  const params = getFilledRequestParams({
    worksheetId,
    appId,
    status: 1,
    viewId,
    reportId: chartId ? chartId : undefined,
    pageSize: 20,
    beginTime: '',
    endTime: '',
  });

  return params;
};

export const formatEventList = ({ listData, controls, view, calendarData, typeEvent }) => {
  const formatList = [];
  listData.map(item => {
    let data = setDataFormat({
      ...item,
      worksheetControls: controls,
      currentView: view,
      calendarData,
      byRowId: typeEvent !== 'eventScheduled',
    });
    formatList.push(...data);
  });
  return formatList;
};

export const getNotScheduledEventList = ({
  pageIndex = 1,
  keyWords = '',
  onlyGetCount = false,
  callback = _.noop,
} = {}) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().mobile;
    const { calendarView, calenderNotScheduled, sheetFiltersGroup } = sheet;
    const { calendarData = {} } = calendarView;
    const { calendarInfo = [] } = calendarData;
    const { list = [], loading, total } = calenderNotScheduled;

    if (loading) return;
    const filterControls = calendarInfo.map(o => ({
      controlId: o.begin,
      datatype: o.startData.type,
      values: [],
      spliceType: 1, //且
      filterType: 7,
      dateRange: 0,
    }));

    let params = {
      pageIndex,
      keyWords,
      filterControls: [...sheetFiltersGroup, ...filterControls],
      ...getCalendarEventListPara(sheet),
    };

    if (!onlyGetCount) {
      dispatch({
        type: 'MOBILE_CHANGE_CALENDAR_NOT_SCHEDULED',
        data: {
          loading: true,
          ...(pageIndex === 1 ? { list: [] } : {}),
        },
      });
    }

    sheetAjax
      .getFilterRows(params)
      .then(({ data = [], count = 0 }) => {
        // 初始化时获取未排期数量
        if (onlyGetCount) {
          dispatch({
            type: 'MOBILE_CHANGE_CALENDAR_NOT_SCHEDULED_TOTAL',
            total: count,
          });
          return;
        }

        const hasMore = list.length + data.length < count;
        // 有搜索条件的时候，还是以实际数量为准
        const realTotal = keyWords ? total : count;
        const base = { total: realTotal, hasMore, loading: false };
        const newList = {
          ...base,
          list: pageIndex === 1 ? data : [...(list || []), ...(data || [])],
        };

        dispatch({
          type: 'MOBILE_CHANGE_CALENDAR_NOT_SCHEDULED',
          data: newList,
        });
      })
      .finally(() => {
        callback();
      });
  };
};

export const resetCalendarNotScheduled = () => {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'MOBILE_RESET_CALENDAR_NOT_SCHEDULED' });
  };
};

export const deleteCalendarNotScheduled = (rowid: string) => {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'MOBILE_DELETE_CALENDAR_NOT_SCHEDULED', rowid });
  };
};

export const updateCalendarNotScheduled = (rowid: string, rowData = {}) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().mobile;
    const { calendarView } = sheet;
    const { calendarData = {} } = calendarView;
    const { calendarInfo = [] } = calendarData;
    const beginControlId = calendarInfo.map(o => o.begin) || [];
    const hasScheduled = beginControlId.some(key => !!rowData[key]);

    if (hasScheduled) {
      dispatch(deleteCalendarNotScheduled(rowid));
      return;
    }

    dispatch({ type: 'MOBILE_UPDATE_CALENDAR_NOT_SCHEDULED', rowid, rowData });
  };
};

export function loadCustomButtons(
  { appId, worksheetId }: { appId?: string; worksheetId?: string; [key: string]: any },
  cb = () => {},
) {
  return (dispatch: AppDispatch) => {
    if (!worksheetId || _.get(window, 'shareState.isPublicView') || _.get(window, 'shareState.isPublicPage')) {
      return;
    }

    sheetAjax
      .getWorksheetBtns({
        appId,
        worksheetId,
      })
      .then(buttons => {
        dispatch({
          type: 'MOBILE_WORKSHEET_UPDATE_SHEET_BUTTONS',
          buttons,
        });
        dispatch({
          type: 'WORKSHEET_UPDATE_SHEETBUTTONS',
          buttons,
        });
        cb();
      });
  };
}

export function handleLoadOperateButtons({ worksheetInfo }) {
  return (dispatch: AppDispatch) => {
    const actionColumn = flatten(
      worksheetInfo.views.map(v => safeParse(get(v, 'advancedSetting.actioncolumn'), 'array')),
    );
    const needLoadCustomButtons =
      !get(window, 'shareState.shareId') && find(actionColumn, c => ['btn', 'group'].includes(c.type));
    const needLoadPrintList = !get(window, 'shareState.shareId') && find(actionColumn, c => c.type === 'print');

    const { appId, worksheetId } = worksheetInfo;

    if (needLoadCustomButtons) {
      dispatch(
        loadCustomButtons({
          appId,
          worksheetId,
        }),
      );
    }

    if (needLoadPrintList) {
      sheetAjax.getPrintList({ worksheetId }).then(data => {
        dispatch({
          type: 'MOBILE_WORKSHEET_UPDATE_PRINT_LIST',
          printList: data,
        });
        dispatch({
          type: 'WORKSHEET_UPDATE_PRINT_LIST',
          printList: data,
        });
      });
    }
  };
}

export function onDeleteSuccess({ rowId }: { rowId?: string; [key: string]: any }) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentSheetRows } = getState().mobile;
    dispatch(changeMobileSheetRows(currentSheetRows.filter(r => r.rowid !== rowId)));
  };
}

export function addMobileNewRecord({ view }) {
  return (dispatch: AppDispatch) => {
    if (String(view.viewType) === VIEW_DISPLAY_TYPE.board) {
      dispatch(initBoardViewData());
    }
  };
}

export function updateButtonsCheckStatus(
  buttonsCheckStatus,
  {
    rowIds = [],
    btnIds = [],
  }: {
    rowIds?: Array<string | undefined>;
    btnIds?: Array<string | undefined>;
  } = {},
) {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'MOBILE_UPDATE_BUTTONS_CHECK_STATUS', buttonsCheckStatus, rowIds, btnIds });
  };
}
