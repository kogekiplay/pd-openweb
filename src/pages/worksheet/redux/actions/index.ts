import update from 'immutability-helper';
import _, { find, flatten, get, includes, some, values } from 'lodash';
import appManagementAjax from 'src/api/appManagement';
import worksheetAjax from 'src/api/worksheet';
import addRecord from 'worksheet/common/newRecord/addRecord';
import {
  formatFilterValues,
  formatFilterValuesToServer,
  handleConditionsDefault,
  validate,
} from 'worksheet/common/Sheet/QuickFilter/utils';
import { formatValuesOfCondition } from 'worksheet/common/WorkSheetFilter/util';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import { permitList } from 'src/pages/FormSet/config.js';
import { refreshBtnData } from 'src/pages/FormSet/util';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { formatSearchConfigs } from 'src/pages/widgetConfig/util';
import { AREA } from 'src/pages/worksheet/common/Sheet/GroupFilter/constants.js';
import type { AppPkgData, WorksheetBase, WorksheetInfo, WorksheetView } from 'src/pages/worksheet/types';
import type { AppDispatch, GetState } from 'src/redux/types';
import { getTranslateInfo } from 'src/utils/app';
import { getHighAuthControls } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { needHideViewFilters } from 'src/utils/filter';
import { addBehaviorLog } from 'src/utils/project';
import {
  replaceAdvancedSettingTranslateInfo,
  replaceBtnsTranslateInfo,
  replaceControlsTranslateInfo,
  replaceRulesTranslateInfo,
} from 'src/utils/translate';
import { getHighAuthSheetSwitchPermit } from 'src/utils/worksheet';
import type { WorksheetActionOf } from '../reducers/worksheetActions';
import { initBoardViewData } from './boardView';
import { refresh as customWidgetViewRefresh } from './customWidgetView';
import { refresh as detailViewRefresh } from './detailView';
import { refresh as galleryViewRefresh } from './galleryview';
import { addNewRecord as addGunterNewRecord, resetLoadGunterView } from './gunterview';
import { updateGunterSearchRecord } from './gunterview';
import { getDefaultHierarchyData, resetHierarchyViewData, updateHierarchySearchRecord } from './hierarchy';
import { initMapViewData, mapNavGroupFiltersUpdate } from './mapView';
import { getNavGroupCount, updateNavGroup } from './navFilter.js';
import {
  setHighLightOfRows,
  setViewLayout,
  addRecord as sheetViewAddRecord,
  refresh as sheetViewRefresh,
} from './sheetview';
import { isHaveCharge } from './util';
import { beginViewRequest, cancelViewRequests, worksheetViewKey } from './viewRequests';

export { initMobileGunter } from './viewRequests';

export function fireWhenViewLoaded(view: WorksheetView = {}, { forceUpdate, controls } = {}) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, quickFilter } = getState().sheet;
    const { chartId } = base || {};
    if (!get(view, 'fastFilters')) return;
    const newFastFilters = handleConditionsDefault(
      view.fastFilters || [],
      controls || get(getState(), 'sheet.controls') || [],
    );
    const fastFiltersHasDefaultValue = some(newFastFilters, validate);

    if ((fastFiltersHasDefaultValue || forceUpdate) && !chartId) {
      // clicksearch=1（"在执行查询后显示数据"）下保留手动查询语义：默认值只回填到 quickFilterWithDefault（输入框预设），不写入 quickFilter，避免自动触发查询导致空状态变成"没有符合条件的记录"。
      if (get(view, 'advancedSetting.clicksearch') !== '1') {
        dispatch(
          updateQuickFilter(
            newFastFilters.filter(validate).map(condition => ({
              ...condition,
              filterType: condition.dataType === 29 && condition.filterType === 2 ? 24 : condition.filterType || 2,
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
      // 配置中取消快速筛选默认值时，条件还在但 newFastFilters 全部无有效默认值，旧的 quickFilter 仍是按默认值生成的过滤，需要主动清空并刷新视图，避免列表沿用旧请求。
      if (!chartId && !_.isEmpty(quickFilter)) {
        dispatch(updateQuickFilter([], view));
      }

      dispatch(updateQuickFilterWithDefault(view.fastFilters));
    }
  };
}

export function handleLoadOperateButtons({ worksheetInfo }) {
  return dispatch => {
    const actionColumn = flatten(
      (worksheetInfo.views || []).map(v => safeParse(get(v, 'advancedSetting.actioncolumn'), 'array')),
    );
    // 分组（group）中也包含自定义按钮，需一并触发加载
    const needLoadCustomButtons =
      !get(window, 'shareState.shareId') && find(actionColumn, c => ['btn', 'group'].includes(c.type));
    const needLoadPrintList = !get(window, 'shareState.shareId') && find(actionColumn, c => c.type === 'print');

    if (!needLoadCustomButtons && !needLoadPrintList) {
      dispatch({
        type: 'WORKSHEET_UPDATE_OPERATE_BUTTON_LOADING',
        loading: false,
      });
    }

    const loadingStatus = {
      customButtons: !!needLoadCustomButtons,
      printList: !!needLoadPrintList,
    };

    function handleUpdateOperateButtonLoading() {
      if (values(loadingStatus).every(v => !v)) {
        dispatch({
          type: 'WORKSHEET_UPDATE_OPERATE_BUTTON_LOADING',
          loading: false,
        });
      }
    }

    if (needLoadCustomButtons) {
      dispatch(
        loadCustomButtons(
          {
            appId: worksheetInfo.appId,
            worksheetId: worksheetInfo.worksheetId,
          },
          () => {
            loadingStatus.customButtons = false;
            handleUpdateOperateButtonLoading();
          },
        ),
      );
    }

    if (needLoadPrintList) {
      worksheetAjax.getPrintList({ worksheetId: worksheetInfo.worksheetId }).then(data => {
        dispatch({
          type: 'WORKSHEET_UPDATE_PRINT_LIST',
          printList: data,
        });
        loadingStatus.printList = false;
        handleUpdateOperateButtonLoading();
      });
    }
  };
}

export const updateBase = (base: Partial<WorksheetBase>) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().sheet;
    const viewChanged = _.get(sheet, 'base.viewId') && base.viewId && _.get(sheet, 'base.viewId') !== base.viewId;

    if (viewChanged) {
      const view = _.find(sheet.views, v => v.viewId === base.viewId);

      if (view && needHideViewFilters(view)) {
        dispatch(clearFilters());
      }

      // 层级视图切换视图时清空数据，避免显示上一视图的旧数据
      if (view?.viewType === 2) {
        dispatch(resetHierarchyViewData());
      }
    }

    const nextBase = { ...base, chartId: base.chartId || undefined };
    const scopeChanged = worksheetViewKey(sheet.base) !== worksheetViewKey({ ...sheet.base, ...nextBase });
    if (scopeChanged) cancelViewRequests(dispatch);
    dispatch({ type: 'WORKSHEET_UPDATE_BASE', base: nextBase });
    if (viewChanged) dispatch({ type: 'WORKSHEET_SHEETVIEW_CLEAR' });
    if (scopeChanged) dispatch({ type: 'WORKSHEET_VIEW_UPDATE_ROWS_LOADING', value: false });
    if (viewChanged) {
      const view = _.find(sheet.views, v => v.viewId === base.viewId);
      if (view) {
        dispatch(fireWhenViewLoaded(view, { controls: sheet.controls }));
      }
    }
  };
};

export const clearChartId = () => updateBase({ chartId: undefined });

// 更新个别字段
export const updateWorksheetSomeControls = (
  controls: FormControl[],
): WorksheetActionOf<'WORKSHEET_UPDATE_SOME_CONTROLS'> => ({
  type: 'WORKSHEET_UPDATE_SOME_CONTROLS',
  controls,
});

export const updateIsCharge = (isCharge: boolean): WorksheetActionOf<'WORKSHEET_UPDATE_IS_CHARGE'> => ({
  type: 'WORKSHEET_UPDATE_IS_CHARGE',
  isCharge,
});
export const updateAppPkgData = (appPkgData: AppPkgData): WorksheetActionOf<'WORKSHEET_UPDATE_APPPKGDATA'> => ({
  type: 'WORKSHEET_UPDATE_APPPKGDATA',
  appPkgData,
});

export const updateWorksheetLoading = (loading: boolean): WorksheetActionOf<'WORKSHEET_UPDATE_LOADING'> => ({
  type: 'WORKSHEET_UPDATE_LOADING',
  loading,
});

let worksheetRequest: ApiResult | null = null;

export function loadWorksheet(worksheetId: string, setRequest) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base = {}, appPkgData = {}, views = [] } = getState().sheet;
    const { viewId, chartId } = base;
    const appId = base.type === 'single' ? base.singleAppId : base.appId;

    if (worksheetRequest && worksheetRequest.abort && base.type !== 'single') {
      worksheetRequest.abort();
    }

    dispatch({
      type: 'WORKSHEET_FETCH_START',
    });

    const args = {
      worksheetId,
      reportId: chartId || undefined,
      getViews: true,
      getTemplate: true,
      getRules: true,
      getSwitchPermit: true,
    };

    // 【结果用带类型的局部常量接】worksheetRequest 只为下一次进表时 abort 用，标的是 ApiResult（Promise<any>）；
    // 直接在它上面 .then，接口已核对过的响应类型会被抹成 any，整个 WORKSHEET_INIT 的载荷跟着变 any
    const baseInfoRequest = worksheetAjax.getWorksheetBaseInfo(args);
    worksheetRequest = baseInfoRequest;
    if (_.isFunction(setRequest)) {
      setRequest(baseInfoRequest);
    }

    baseInfoRequest
      .then(async res => {
        const translateInfo = getTranslateInfo(appId, null, worksheetId);
        res.name = translateInfo.name || res.name;
        res.entityName = translateInfo.recordName || res.entityName;
        if (_.get(window, 'shareState.isPublicView') || _.get(window, 'shareState.isPublicPage')) {
          res.allowAdd = false;
        }

        if (![1, 4].includes(res.resultCode)) {
          dispatch({
            type: 'WORKSHEET_INIT_FAIL',
          });
          return;
        }

        const addBehaviorLogInfo = sessionStorage.getItem('addBehaviorLogInfo')
          ? JSON.parse(sessionStorage.getItem('addBehaviorLogInfo'))
          : {};

        if (addBehaviorLogInfo.entityId === appId || addBehaviorLogInfo.entityId === worksheetId) {
          sessionStorage.removeItem('addBehaviorLogInfo');
        } else if (addBehaviorLogInfo.type === 'group') {
          addBehaviorLog('worksheet', worksheetId, {}, true);
        } else {
          addBehaviorLog('worksheet', worksheetId, {}, true);
          addBehaviorLog('app', appId, {}, true);
        }

        if (_.get(res, 'template.controls')) {
          res.template.controls = replaceControlsTranslateInfo(appId, worksheetId, res.template.controls);
        }

        const manageView =
          viewId === worksheetId && (appPkgData.appRoleType ?? 0) > 99
            ? _.find(views, l => l.viewId === worksheetId)
            : undefined;

        // AI 实时预览（PreviewFrame）会把 previewMode=ai 拼到 iframe URL 上：表已建好但视图还在建时，
        // res.views 还是空数组，工作表会渲染「无视图」错误页。
        // 这里在 store 注入一个内置「全部」表格视图（viewType=0）兜底，
        // 让下游 Sheet / SheetView / ViewControl 都能拿到一个 view 对象正常渲染。
        // 普通工作表打开（views 为空属于真实异常）不会触发，避免掩盖问题。
        const isAIPreview = /[?&]previewMode=ai(?:&|$)/.test(typeof location !== 'undefined' ? location.search : '');
        const aiPreviewViews =
          isAIPreview && _.isEmpty(res.views) && !chartId
            ? [{ viewId: '__preview_all__', viewType: 0, name: _l('全部'), advancedSetting: {} }]
            : [];

        dispatch({
          type: 'WORKSHEET_INIT',
          value: Object.assign(
            {
              ...res,
              // res.views 兜 null/undefined：AI 刚建好的无视图工作表后端可能不回 views 字段，
              // 直接 .map 会抛错，且外层 .catch 的判断恒为 false（不会派发 INIT_FAIL），
              // 导致 WORKSHEET_INIT 永不派发、loading 卡死在骨架屏。
              views: (manageView ? [manageView] : []).concat(
                (res.views || []).map(v => ({ ...v, viewType: !chartId ? v.viewType : 0 })),
                aiPreviewViews,
              ),
            },
            {
              isRequestingRelationControls: true,
            },
          ),
        });
        const infoRequest = worksheetAjax.getWorksheetInfo({ ...args, resultType: undefined });
        worksheetRequest = infoRequest;
        infoRequest
          .then(async infoRes => {
            let queryRes;
            infoRes.name = translateInfo.name || infoRes.name;
            if (infoRes.isWorksheetQuery) {
              queryRes = await worksheetAjax.getQueryBySheetId({ worksheetId }, { silent: true });
            }

            if (_.get(window, 'shareState.isPublicView') || _.get(window, 'shareState.isPublicPage')) {
              infoRes.allowAdd = false;
            }

            if (queryRes) {
              dispatch({
                type: 'WORKSHEET_SEARCH_CONFIG_INIT',
                value: formatSearchConfigs(queryRes),
              });
            }

            window[`timeZone_${appId}`] = infoRes.appTimeZone;
            const newControls = replaceControlsTranslateInfo(appId, worksheetId, _.get(infoRes, 'template.controls'));
            infoRes.entityName = translateInfo.recordName || infoRes.entityName;
            if (infoRes.advancedSetting) {
              infoRes.advancedSetting = replaceAdvancedSettingTranslateInfo(
                appId,
                worksheetId,
                res.advancedSetting || {},
              );
            }

            if (infoRes.rules && infoRes.rules.length) {
              infoRes.rules = replaceRulesTranslateInfo(appId, worksheetId, res.rules);
            }

            if (infoRes.views) {
              infoRes.views.forEach(view => {
                (view.viewControls || []).forEach(item => {
                  item.worksheetName = getTranslateInfo(appId, null, item.worksheetId).name || item.worksheetName;
                });
              });
            }

            if (_.isEmpty(newControls)) {
              return;
            }

            dispatch({
              type: 'WORKSHEET_UPDATE_VIEWS',
              views: isAIPreview && _.isEmpty(infoRes.views) && !chartId ? [...aiPreviewViews] : infoRes.views,
            });

            infoRes.template.controls = newControls;
            dispatch(updateWorksheetSomeControls(newControls));
            dispatch({
              type: 'WORKSHEET_UPDATE_WORKSHEETINFO',
              info: Object.assign(
                !chartId
                  ? infoRes
                  : {
                      ...infoRes,
                      views: infoRes.views.map(v => ({ ...v, viewType: 0 })),
                    },
              ),
            });
            dispatch(handleLoadOperateButtons({ worksheetInfo: infoRes }));
            const currentView = find(infoRes.views, { viewId });

            if (currentView) {
              dispatch(fireWhenViewLoaded(currentView, { controls: infoRes.template.controls }));
            }

            dispatch(setViewLayout(viewId));
            if (worksheetId) {
              dispatch({
                type: 'WORKSHEET_PERMISSION_INIT',
                value: infoRes.switches,
              });
            }

            dispatch({
              type: 'WORKSHEET_UPDATE_IS_REQUESTING_RELATION_CONTROLS',
              value: false,
            });
          })
          // 这条内层链必须自己兜住 catch：上面第 309 行【重新赋值】了 worksheetRequest，
          // 于是下一次进工作表时 fetchSheet 开头那句 worksheetRequest.abort() 打的是
          // 【这个】请求。它既没有被 return 进外层链、外层的 .catch 也就接不到，
          // 被 abort 后直接变成 "Uncaught (in promise) {errorCode: 1,
          // errorMessage: '请求被取消'}" 刷在控制台。
          // errorCode 1 = 主动取消（见 src/common/global.ts:424 的 textStatus === 'abort'），
          // 是预期行为，不该报；其余错误仍标记初始化失败。
          .catch(err => {
            if (get(err, 'errorCode') !== 1) {
              dispatch({
                type: 'WORKSHEET_INIT_FAIL',
              });
            }
          });
      })
      .catch(err => {
        // 原来写的是 `!get(err, 'errorCode') === 1`，按 (!errorCode) === 1 解析 ——
        // 布尔值永远不等于 1，整个条件【恒为 false】，等于任何错误下
        // WORKSHEET_INIT_FAIL 都从不派发，页面只会一直停在加载态。
        // 本意是"不是取消才算失败"。
        if (get(err, 'errorCode') !== 1) {
          dispatch({
            type: 'WORKSHEET_INIT_FAIL',
          });
        }
      });
  };
}

export const updateWorksheetInfo = (
  info: Partial<WorksheetInfo>,
): WorksheetActionOf<'WORKSHEET_UPDATE_WORKSHEETINFO'> => ({
  type: 'WORKSHEET_UPDATE_WORKSHEETINFO',
  info,
});

export function loadCustomButtons(
  {
    appId,
    viewId,
    rowId,
    worksheetId,
  }: {
    appId?: string | undefined;
    viewId?: string | undefined;
    rowId?: string | undefined;
    worksheetId?: string | undefined;
    [key: string]: any;
  },
  cb = () => {},
) {
  return dispatch => {
    if (!worksheetId || _.get(window, 'shareState.isPublicView') || _.get(window, 'shareState.isPublicPage')) {
      return;
    }

    worksheetAjax
      .getWorksheetBtns({
        appId,
        viewId,
        rowId,
        worksheetId,
      })
      .then(newButtons => {
        const buttons = replaceBtnsTranslateInfo(appId, newButtons);

        if (!viewId) {
          dispatch({
            type: 'WORKSHEET_UPDATE_SHEETBUTTONS',
            buttons,
          });
        } else {
          dispatch({
            type: 'WORKSHEET_UPDATE_BUTTONS',
            buttons,
          });
        }

        cb();
      });
  };
}

export function updateCustomButtons(btns, isAdd) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().sheet;
    let { buttons = [], sheetButtons = [] } = sheet;

    if (isAdd) {
      const sheet = getState().sheet;
      const { base } = sheet;
      const { worksheetId, appId, viewId } = base;
      dispatch({
        type: 'WORKSHEET_UPDATE_SHEETBUTTONS',
        buttons: refreshBtnData(_.cloneDeep(sheetButtons), btns, isAdd),
      }); //更新本表的按钮
      dispatch(loadCustomButtons({ worksheetId, appId, viewId })); //因为按钮有排序 需要通过接口获取
    } else {
      dispatch({
        type: 'WORKSHEET_UPDATE_SHEETBUTTONS',
        buttons: refreshBtnData(_.cloneDeep(sheetButtons), btns, isAdd),
      });
      dispatch({
        type: 'WORKSHEET_UPDATE_BUTTONS',
        buttons: refreshBtnData(_.cloneDeep(buttons), btns, isAdd),
      });
    }
  };
}

// 更新所有视图
export const updateViews = (views: WorksheetView[] | undefined): WorksheetActionOf<'WORKSHEET_UPDATE_VIEWS'> => ({
  type: 'WORKSHEET_UPDATE_VIEWS',
  views,
});

// 更新单个视图
export const updateView = (view: WorksheetView): WorksheetActionOf<'WORKSHEET_UPDATE_VIEW'> => ({
  type: 'WORKSHEET_UPDATE_VIEW',
  view,
});

const SAVE_WORKSHEET_VIEW_NON_EDITABLE_ATTRS = [
  'appId',
  'worksheetId',
  'workSheetId',
  'viewId',
  'projectId',
  'appSectionId',
  'groupId',
  'createAccountId',
  'version',
  'isApp',
  'pluginInfo',
  'editAttrs',
  'editAdKeys',
];

function getSaveViewEditAttrs(saveParams: Record<string, any> = {}) {
  const attrs = Array.isArray(saveParams.editAttrs) ? saveParams.editAttrs : Object.keys(saveParams);

  return attrs.filter(
    (attr, index: number) =>
      attr &&
      !SAVE_WORKSHEET_VIEW_NON_EDITABLE_ATTRS.includes(attr) &&
      attrs.findIndex(item => item === attr) === index,
  );
}

// 更新单个视图
export function saveView(viewId: string, newConfig, cb) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().sheet;
    const { base, views, navGroupFilters, worksheetInfo } = sheet;
    const view = _.find(views, v => v.viewId === viewId);
    const saveParams = { ...newConfig };
    const editAttrs = getSaveViewEditAttrs(saveParams);

    if (!view) {
      console.error('can not find view');
      return;
    }

    // 筛选需要在保存成功后再触发界面更新
    const updateAfterSave =
      _.some(['filters', 'moreSort', 'viewControl', 'fastFilters'].map(k => editAttrs.includes(k))) ||
      (editAttrs.includes('advancedSetting') &&
        (!!_.get(saveParams, ['advancedSetting', 'navfilters']) ||
          !!_.get(saveParams, ['advancedSetting', 'colorid'])));

    if (saveParams.filters) {
      saveParams.filters = saveParams.filters.map(formatValuesOfCondition);
    }

    dispatch({ type: 'VIEW_UPDATE_VIEW_SET_LOADING', saveViewSetLoading: true });
    worksheetAjax
      .saveWorksheetView({
        ...saveParams,
        ..._.pick(base, ['appId', 'worksheetId']),
        viewId,
        editAttrs,
      })
      .then(data => {
        // 使用后端返回的编辑后的值 更新当前视图
        const nextView = editAttrs.reduce(
          (p, c) => {
            return { ...p, [c]: data[c] };
          },
          { ...view, ...newConfig },
        );

        if (
          _.get(newConfig, 'advancedSetting.shownullitem') !== _.get(view, 'advancedSetting.shownullitem') &&
          _.get(newConfig, 'advancedSetting.shownullitem') === '' &&
          navGroupFilters &&
          navGroupFilters.length > 0
        ) {
          if (navGroupFilters[0].values.length <= 0) {
            dispatch(updateGroupFilter([]));
          }
        }

        if (editAttrs.includes('navGroup')) {
          dispatch(updateGroupFilter([], nextView));
          dispatch(getNavGroupCount());
        }

        if (includes(saveParams.editAdKeys, 'actioncolumn')) {
          dispatch(
            handleLoadOperateButtons({
              worksheetInfo: {
                ...worksheetInfo,
                views: worksheetInfo.views.map(v => (v.viewId === nextView.viewId ? nextView : v)),
              },
            }),
          );
        }

        dispatch({
          type: 'WORKSHEET_UPDATE_VIEW',
          view: data,
        });
        if (updateAfterSave) {
          if (
            (_.includes(editAttrs, 'filters') && !_.isEqual(view.filters, nextView.filters)) ||
            _.get(view, 'advancedSetting.colorid') !== _.get(nextView, 'advancedSetting.colorid')
          ) {
            dispatch(refreshSheet(nextView));
          }
        }

        if (typeof cb === 'function') {
          cb(nextView);
        }

        dispatch({ type: 'VIEW_UPDATE_VIEW_SET_LOADING', saveViewSetLoading: false });
      })
      .catch(() => {
        alert(_l('视图配置保存失败'), 3);
        dispatch({ type: 'VIEW_UPDATE_VIEW_SET_LOADING', saveViewSetLoading: false });
      });
  };
}

const refreshViewModules = {
  calendar: () => import(/* webpackChunkName: "calendar-view-refresh" */ './calendarview'),
  resource: () => import(/* webpackChunkName: "resource-view-refresh" */ './resourceview'),
};

export const cancelResourceViewRefresh = () => (dispatch: AppDispatch) => cancelViewRequests(dispatch, 'resource:');

function lazyViewRefresh(kind: keyof typeof refreshViewModules, view: WorksheetView) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const matchesCurrentView = () => {
      const { activeViewStatus, base, views } = getState().sheet;
      const currentView = base.viewId ? views.find(item => item.viewId === base.viewId) : views[0];
      return activeViewStatus === 1 && !base.showAsSheetView && !!currentView &&
        (!view.worksheetId || view.worksheetId === base.worksheetId) &&
        currentView.viewId === view.viewId && String(currentView.viewType) === VIEW_DISPLAY_TYPE[kind];
    };
    if (!matchesCurrentView()) return undefined;
    const request = beginViewRequest(dispatch, getState, `${kind}:refresh-module`);
    return refreshViewModules[kind]().then(
      ({ refresh }) => {
        if (request.isCurrent() && matchesCurrentView()) dispatch(refresh());
      },
      () => {
        if (request.isCurrent() && matchesCurrentView()) alert(_l('加载失败，请重试'), 2);
      },
    ).finally(request.finish);
  };
}

// 刷新视图
export function refreshSheet(view, options?) {
  return dispatch => {
    if (
      String(view.viewType) === VIEW_DISPLAY_TYPE.sheet ||
      (String(view.viewType) === VIEW_DISPLAY_TYPE.structure && get(view, 'advancedSetting.hierarchyViewType') === '3')
    ) {
      dispatch(sheetViewRefresh(options));
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.board) {
      dispatch(initBoardViewData());
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.structure) {
      dispatch(getDefaultHierarchyData(undefined, options));
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.calendar) {
      return dispatch(lazyViewRefresh('calendar', view));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.gallery) {
      dispatch(galleryViewRefresh());
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.gunter) {
      dispatch(resetLoadGunterView());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.detail) {
      dispatch(detailViewRefresh());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.resource) {
      return dispatch(lazyViewRefresh('resource', view));
    } else if (
      String(view.viewType) === VIEW_DISPLAY_TYPE.customize &&
      (_.get(options, 'isRefreshBtn') || _.get(options, 'isAutoRefresh'))
    ) {
      dispatch(customWidgetViewRefresh());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.map) {
      dispatch(initMapViewData(undefined, true));
      dispatch(updateNavGroup());
    }
    return undefined;
  };
}

// 添加记录
export function addNewRecord(data, view) {
  return dispatch => {
    if (
      String(view.viewType) === VIEW_DISPLAY_TYPE.sheet ||
      (String(view.viewType) === VIEW_DISPLAY_TYPE.structure && get(view, 'advancedSetting.hierarchyViewType') === '3')
    ) {
      dispatch(sheetViewAddRecord(data));
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.board) {
      dispatch(initBoardViewData());
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.structure) {
      dispatch(getDefaultHierarchyData());
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.calendar) {
      return dispatch(lazyViewRefresh('calendar', view));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.gallery) {
      dispatch(galleryViewRefresh());
      dispatch(updateNavGroup());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.gunter) {
      dispatch(addGunterNewRecord(data));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.resource) {
      return dispatch(lazyViewRefresh('resource', view));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.detail) {
      dispatch(detailViewRefresh());
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.map) {
      dispatch(initMapViewData(undefined, true));
      dispatch(updateNavGroup());
    }
    return undefined;
  };
}

// 打开创建记录弹层
export function openNewRecord({ isDraft, allowShowMingoCreate } = {}) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, views, worksheetInfo, navGroupFilters, sheetSwitchPermit, isCharge, appPkgData } = getState().sheet;
    const { appId, viewId, groupId, worksheetId } = base;
    const isManageView = isHaveCharge(appPkgData.appRoleType) && viewId === worksheetId;
    const lastSheetSwitchPermit =
      isManageView && worksheetId ? getHighAuthSheetSwitchPermit(sheetSwitchPermit, worksheetId) : sheetSwitchPermit;
    const view = _.find(views, { viewId }) || (!viewId && views[0]) || {};
    const { advancedSetting = {} } = view;
    let { usenav } = advancedSetting;
    const hasGroupFilter =
      usenav === '1' && //设置了创建记录时，以选中列表作为默认值
      !_.isEmpty(view.navGroup) &&
      view.navGroup.length > 0 &&
      _.includes(
        [
          VIEW_DISPLAY_TYPE.sheet,
          VIEW_DISPLAY_TYPE.gallery,
          VIEW_DISPLAY_TYPE.map,
          VIEW_DISPLAY_TYPE.structure,
          VIEW_DISPLAY_TYPE.board,
        ],
        String(view.viewType),
      );

    function handleAdd(param = {}) {
      const publicShare =
        isOpenPermit(permitList.recordShareSwitch, lastSheetSwitchPermit, viewId) && !md.global.Account.isPortal;
      const privateShare = isOpenPermit(permitList.embeddedLink, lastSheetSwitchPermit, viewId);

      if (isManageView) {
        worksheetInfo.template.controls = getHighAuthControls(_.get(worksheetInfo, 'template.controls'));
        worksheetInfo.rules = [];
      }

      return addRecord({
        ...param,
        showFillNext: true,
        allowShowMingoCreate,
        appId,
        viewId,
        worksheetId,
        worksheetInfo,
        groupId,
        projectId: worksheetInfo.projectId,
        needCache: true,
        addType: 1,
        showShare: publicShare || privateShare,
        sheetSwitchPermit: lastSheetSwitchPermit,
        hidePublicShare: !publicShare,
        privateShare: privateShare,
        isCharge: isCharge,
        appPkgData: appPkgData,
        entityName: worksheetInfo.entityName,
        isDraft,
        onAdd: data => {
          if (!_.isEmpty(data)) {
            dispatch(addNewRecord(data, view));
            dispatch(setHighLightOfRows([data.rowid]));
            return;
          }
        },
        updateWorksheetControls: controls => {
          dispatch(updateWorksheetSomeControls(controls));
        },
        addNewRecord: (data, view) => {
          dispatch(addNewRecord(data, view));
        },
      });
    }

    if (hasGroupFilter && !_.isEmpty(navGroupFilters) && navGroupFilters.length > 0) {
      let defaultFormData;
      let data = navGroupFilters[0]!;

      if (AREA.includes(data.dataType)) {
        defaultFormData = { [data.controlId]: data.navNames };
        handleAdd({
          defaultFormData,
          defaultFormDataEditable: true,
        });
      } else if ([9, 10, 11, 28].includes(data.dataType)) {
        defaultFormData = {
          [data.controlId]: data.dataType === 28 ? data.values[0] : JSON.stringify([data.values[0]]),
        };
        handleAdd({
          defaultFormData,
          defaultFormDataEditable: true,
        });
      } else if ([26, 27, 48].includes(data.dataType)) {
        let value = '';
        const id = _.get(data, 'values[0]');
        const name = _.get(data, 'navNames[0]');

        if (id && name) {
          value = JSON.stringify([safeParse(name)]);
        } else {
          value = '[]';
        }

        defaultFormData = { [data.controlId]: value };
        handleAdd({
          defaultFormData,
          defaultFormDataEditable: true,
        });
      } else if ([29, 35].includes(data.dataType)) {
        const targetWorksheetId = _.find(worksheetInfo.template.controls, { controlId: data.controlId })!.dataSource;

        if (!targetWorksheetId) {
          return;
        }

        worksheetAjax
          .getRowDetail({
            worksheetId: targetWorksheetId,
            rowId: data.values[0],
          })
          .then(res => {
            defaultFormData = {
              [data.controlId]: JSON.stringify([
                {
                  sid: data.values[0],
                  name: data.navNames[0] || '',
                  sourcevalue: res.rowData,
                },
              ]),
            };
            handleAdd({
              defaultFormData,
              defaultFormDataEditable: true,
            });
          });
      }
    } else {
      handleAdd();
    }
  };
}

// 更新字段
export const updateWorksheetControls = controls => ({
  type: 'WORKSHEET_UPDATE_CONTROLS',
  controls,
});

// 更新字段
export const refreshWorksheetControls = () => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const sheet = getState().sheet;
    const { worksheetId } = sheet.base;
    worksheetAjax.getWorksheetInfo({ worksheetId, getTemplate: true }).then(res => {
      dispatch({
        type: 'WORKSHEET_UPDATE_SOME_CONTROLS',
        controls: res.template.controls,
      });
    });
  };
};

// 更新筛选条件
export function updateFilters(filters, view) {
  return dispatch => {
    dispatch({
      type: 'WORKSHEET_UPDATE_FILTERS',
      filters,
    });
    dispatch(refreshSheet(view, { changeFilters: true }));
  };
}

// 清空筛选条件
export function clearFilters() {
  return dispatch => {
    dispatch({
      type: 'WORKSHEET_CLEAR_FILTERS',
    });
  };
}

// 更新快速筛选条件
export function updateQuickFilter(filter = [], view, { noLoad } = {}) {
  return dispatch => {
    dispatch({
      type: 'WORKSHEET_UPDATE_QUICK_FILTER',
      filter: filter,
    });
    if (!noLoad) {
      dispatch(refreshSheet(view, { resetPageIndex: true }));
    }
  };
}

// 更新快速筛选条件
export function updateQuickFilterWithDefault(
  filter: import('src/pages/worksheet/types').WorksheetFilterCondition[] = [],
) {
  return dispatch => {
    dispatch({
      type: 'WORKSHEET_UPDATE_QUICK_FILTER_WITH_DEFAULT',
      filter: filter.map(condition => ({
        ...condition,
        values: formatFilterValues(condition.dataType, condition.values),
      })),
    });
  };
}

// 重置快速筛选条件
export function resetQuickFilter(view) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { quickFilter } = getState().sheet;

    if (_.isEmpty(quickFilter)) {
      return;
    }

    dispatch({
      type: 'WORKSHEET_RESET_QUICK_FILTER',
    });
    dispatch(refreshSheet(view));
  };
}

// 更新分组筛选条件
export function updateGroupFilter(navGroupFilters = [], view?) {
  return dispatch => {
    dispatch({
      type: 'WORKSHEET_UPDATE_GROUP_FILTER',
      navGroupFilters,
    });
    if (String(_.get(view, 'viewType')) === VIEW_DISPLAY_TYPE.map) {
      dispatch(mapNavGroupFiltersUpdate(navGroupFilters, view));
    }
  };
}

// 展开或收起工作表列表
export function updateSheetListVisible(visible) {
  return {
    type: visible ? 'WORKSHEET_SHOW_LIST' : 'WORKSHEET_HIDE_LIST',
  };
}

export function copyCustomPage(para) {
  return function (dispatch: AppDispatch, getState: GetState) {
    const sheetList = getState().sheetList.data;
    appManagementAjax.copyCustomPage(para).then(data => {
      if (data) {
        alert(_l('复制成功'));
        const item = {
          workSheetId: data,
          workSheetName: para.name,
          type: 1,
          status: 1,
          icon: para.icon || '1_0_home',
          iconColor: para.iconColor || '#616161',
        };
        dispatch({
          type: 'SHEET_LIST',
          data: update(sheetList, { $push: [item] }),
        });
      } else {
        alert(_l('复制失败'), 2);
      }
    });
  };
}

// 更新viewControl搜索
export function updateSearchRecord(view: WorksheetView = {}, record) {
  return function (dispatch) {
    if (String(view.viewType) === VIEW_DISPLAY_TYPE.structure) {
      dispatch(updateHierarchySearchRecord(record));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.gunter) {
      dispatch(updateGunterSearchRecord(record));
    } else if (String(view.viewType) === VIEW_DISPLAY_TYPE.map) {
      dispatch({
        type: 'CHANGE_MAP_VIEW_SEARCH_DATA',
        data: record,
      });
    }
  };
}

export function updateCurrentViewState(updates) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, views } = getState().sheet;
    const { viewId } = base;
    const view = _.find(views, v => v.viewId === viewId);
    dispatch({
      type: 'WORKSHEET_UPDATE_VIEW',
      view: { ...view, ...updates },
    });
  };
}

export function updateViewShowcount(showcount) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base } = getState().sheet;
    const { viewId } = base;

    if (!showcount) {
      window.localStorage.removeItem('showcount_' + viewId);
    } else {
      safeLocalStorageSetItem('showcount_' + viewId, showcount);
    }

    dispatch({
      type: 'VIEW_UPDATE_SHOW_COUNT',
      showcount,
    });
  };
}

export function loadManageView(worksheetId: string, callback) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base = {}, appPkgData = {} } = getState().sheet;
    const { appId } = base;

    // 角色还没取到（appRoleType 为 undefined）时原来就不拦，照旧放行，由接口自己判权限
    if (!worksheetId || (appPkgData.appRoleType !== undefined && appPkgData.appRoleType < 100)) return;

    worksheetAjax
      .getWorksheetViewById({
        appId,
        worksheetId,
        viewId: worksheetId,
      })
      .then(res => {
        dispatch({
          type: 'WORKSHEET_ADD_MANAGE_VIEW',
          views: [{ ...res, name: _l('数据管理') }],
        });
        callback(res);
      });
  };
}
