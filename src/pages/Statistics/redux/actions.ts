import _ from 'lodash';
import reportRequestAjax from '../api/report';
import reportConfigAjax from '../api/reportConfig';
import worksheetAjax from 'src/api/worksheet';
import { reportTypes } from 'statistics/Charts/common';
import { formatValuesOfOriginConditions, redefineComplexControl } from 'worksheet/common/WorkSheetFilter/util';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';
import { VIEW_DISPLAY_TYPE } from 'src/pages/worksheet/constants/enum';
import type { AppDispatch, GetState } from 'src/redux/types';
import { getTranslateInfo } from 'src/utils/app';
import { getFilledRequestParams, pathCompletion } from 'src/utils/common';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import { isAreaControl, isNumberControl, isTimeControl } from '../common/controlUtils';
import {
  filterAreaParticleSizeDropdownData,
  filterDisableParticleSizeTypes,
  getNewReport,
  initConfigDetail,
  isXAxisControl,
} from '../common/reportConfigUtils';
import { fillValueMap, mergeReportData } from '../common/reportDataUtils';
import { filterTimeParticleSizeDropdownData } from '../common/timeUtils';

export const changeBase = data => {
  return (dispatch: AppDispatch) => {
    dispatch({
      type: 'CHANGE_STATISTICS_BASE',
      data: data,
    });
  };
};

type RequestKey = 'detail' | 'reportData' | 'tableData' | 'worksheet' | 'filter' | 'cache';
type Abortable = { abort?: () => void };
type RequestFailure = { errorCode?: number; errorMessage?: string };
const requestsByStore = new WeakMap<GetState, Map<RequestKey, Abortable>>();

function getRequests(getState: GetState) {
  let requests = requestsByStore.get(getState);
  if (!requests) {
    requests = new Map();
    requestsByStore.set(getState, requests);
  }
  return requests;
}

function cancelRequests(getState: GetState, keys?: RequestKey[]) {
  const requests = getRequests(getState);
  for (const key of keys || [...requests.keys()]) {
    const request = requests.get(key);
    requests.delete(key);
    request?.abort?.();
  }
}

function runRequest<T>(
  getState: GetState,
  key: RequestKey,
  request: () => Promise<T> & Abortable,
  onSuccess: (result: T, isCurrent: () => boolean) => void | Promise<void>,
  onFailure?: (error?: RequestFailure) => void,
) {
  const requests = getRequests(getState);
  cancelRequests(getState, [key]);
  let pending: Promise<T> & Abortable;
  try {
    pending = request();
  } catch (error) {
    onFailure?.(error as RequestFailure);
    return Promise.resolve();
  }
  requests.set(key, pending);
  const isCurrent = () => requests.get(key) === pending;
  return pending
    .then(result => (isCurrent() ? onSuccess(result, isCurrent) : undefined))
    .catch(error => {
      if (isCurrent()) onFailure?.(error);
    })
    .finally(() => {
      if (isCurrent()) requests.delete(key);
    });
}

export const getReportConfigDetail = (data, callBack?: (() => void) | undefined) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { reportId, reportType, appId, customPageConfig = {} } = data;
    const { currentReport: oldReport, base } = getState().statistics;
    const { viewId, permissions, pageId, appType, settingVisible } = base;
    const isPublicShare = _.get(window, 'shareState.shareId') || window.shareAuthor;
    cancelRequests(getState);

    if (reportType) {
      dispatch({
        type: 'CHANGE_STATISTICS_LOADING',
        data: true,
      });
    }

    if (!permissions || !settingVisible) {
      if (isPublicShare) {
        dispatch(getReportData());
      } else {
        dispatch(getWorksheetInfo(appId));
      }

      return undefined;
    }

    if (!reportType) {
      dispatch({
        type: 'CHANGE_STATISTICS_DETAIL_LOADING',
        data: true,
      });
    }

    return runRequest(
      getState,
      'detail',
      () =>
        reportConfigAjax.getReportConfigDetail({
          reportId,
          reportType,
          appId,
          pageId,
          appType: appId ? appType : undefined,
        }),
      result => {
        const { id } = window.appInfo || {};
        // 只有切换图表类型时沿用当前配置，进入编辑时使用接口返回的完整配置。
        const { currentReport, axisControls } = initConfigDetail(
          reportId,
          result,
          reportType ? oldReport : {},
          customPageConfig,
        );

        if (viewId && !reportId && !_.get(currentReport, ['filter', 'viewId'])) {
          currentReport.filter.viewId = viewId;
        }

        if (currentReport.reportType === reportTypes.BarChart) {
          currentReport.displaySetup.showChartType =
            _.get(oldReport, 'displaySetup.showChartType') || currentReport.displaySetup.showChartType;
        }

        if (reportId) {
          dispatch({
            type: 'CHANGE_STATISTICS_BASE',
            data: {
              ...base,
              appType: result.appType,
            },
          });
        }

        dispatch({
          type: 'CHANGE_STATISTICS_CURRENT_REPORT',
          data: currentReport,
        });
        dispatch({
          type: 'CHANGE_STATISTICS_AXIS_CONTROLS',
          data: axisControls.map(item => {
            return {
              ...item,
              controlName: getTranslateInfo(id, null, item.controlId).name || item.controlName,
            };
          }),
        });
        if (callBack) {
          callBack();
          return;
        }

        if (reportType) {
          dispatch(getReportData());
        } else {
          const worksheetId = result.appId;
          dispatch(getWorksheetInfo(worksheetId));
        }
      },
      () => {
        dispatch({ type: 'CHANGE_STATISTICS_DETAIL_LOADING', data: false });
        dispatch({ type: 'CHANGE_STATISTICS_LOADING', data: false });
      },
    );
  };
};

export const getReportData = ({ reload = false } = {}) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, currentReport, reportData } = getState().statistics;
    const { permissions, report, pageId, settingVisible, sheetVisible, filters, filtersGroup, linkageFiltersGroup } =
      base;
    const data = getNewReport(getState().statistics);
    cancelRequests(getState, ['reportData', 'tableData']);

    const success = result => {
      result.reportId = report ? report.id : null;
      const data = fillValueMap(result, pageId);

      if (permissions) {
        const nextReport = settingVisible ? currentReport : { ...data, ...currentReport };
        const param = mergeReportData(nextReport, result, report ? report.id : null);
        dispatch({
          type: 'CHANGE_STATISTICS_CURRENT_REPORT',
          data: {
            ...nextReport,
            ...param,
            name: data.name || currentReport.name,
            // yaxisList: data.yaxisList,
          },
        });
      } else {
        if (data.reportType === reportTypes.PivotTable) {
          data.pivotTable = {
            columnSummary: data.columnSummary,
            lineSummary: data.lineSummary,
            columns: data.columns,
            lines: data.lines,
            showColumnTotal: data.showColumnTotal,
            showLineTotal: data.showLineTotal,
          };
        }

        dispatch({
          type: 'CHANGE_STATISTICS_CURRENT_REPORT',
          data: !_.isNumber(currentReport.status) ? data : currentReport,
        });
      }

      dispatch({
        type: 'CHANGE_STATISTICS_REPORT_DATA',
        data: data,
      });
      dispatch({
        type: 'CHANGE_STATISTICS_LOADING',
        data: false,
      });
      dispatch({
        type: 'CHANGE_STATISTICS_DETAIL_LOADING',
        data: false,
      });
    };

    const fail = (error?: RequestFailure) => {
      const { errorCode = 0 } = error || {};
      dispatch({
        type: 'CHANGE_STATISTICS_REPORT_DATA',
        data: { status: errorCode >= 500 ? -3 : 0 },
      });
      if (errorCode !== 1) {
        dispatch({
          type: 'CHANGE_STATISTICS_LOADING',
          data: false,
        });
      }
    };

    dispatch({
      type: 'CHANGE_STATISTICS_LOADING',
      data: true,
    });
    if (settingVisible) {
      if (!data.reportType) {
        fail();
        return;
      }

      data.filter.filterId = null;
      void runRequest(getState, 'reportData', () => reportConfigAjax.getData(data), success, fail);
    } else {
      if (!report) {
        fail();
        return;
      }

      const { filter = {}, sorts, version, reportType } = data;
      const { particleSizeType } = data.xaxes || {};
      const requestExtensions: { particleSizeType?: unknown } = {};
      const requestFilters: unknown[] = [];
      const params = {
        reportId: report.id,
        pageId,
        version,
        reload,
        filters: requestFilters,
        ...requestExtensions,
        ...getFilledRequestParams({}),
      };

      if (!_.isEmpty(filters)) {
        params.filters.push(filters);
      }

      if (!_.isEmpty(filter.filterControls)) {
        params.filters.push(filter.filterControls);
      }

      if (!_.isEmpty(filtersGroup)) {
        params.filters.push(filtersGroup);
      }

      if (!_.isEmpty(linkageFiltersGroup)) {
        params.filters.push(linkageFiltersGroup);
      }

      if (reportType !== reportTypes.CountryLayer) {
        params.particleSizeType = particleSizeType;
      }

      if (!_.isEmpty(reportData)) {
        Object.assign(params, {
          filterRangeId: filter.filterRangeId,
          rangeType: filter.rangeType,
          rangeValue: filter.rangeValue,
          today: filter.today,
          dynamicFilter: filter.dynamicFilter,
          sorts,
        });
      }

      void runRequest(getState, 'reportData', () => reportRequestAjax.getData(params), success, fail);
    }

    if (sheetVisible && settingVisible) {
      dispatch(
        changeBase({
          reportSingleCacheId: null,
          apkId: null,
        }),
      );
      dispatch(getTableData());
    }
  };
};

export const getTableData = () => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, reportData } = getState().statistics;
    const { report, pageId, settingVisible, filters, filtersGroup, linkageFiltersGroup } = base;
    const data = getNewReport(getState().statistics);

    dispatch({
      type: 'CHANGE_STATISTICS_TABLE_DATA',
      data: {},
    });

    const formatYaxisList = data => {
      const { yaxisList = [] } = data;
      const leftYaxisList = reportData.yaxisList || [];
      const rightYaxisList = _.get(reportData, ['rightY', 'yaxisList']) || [];

      if (yaxisList.length > 1) {
        yaxisList.forEach(item => {
          const isRight = _.find(rightYaxisList, { controlId: item.controlId });
          const { magnitude, ydot, suffix, dot } = isRight ? rightYaxisList[0] : leftYaxisList[0];
          item.magnitude = magnitude;
          item.ydot = ydot;
          item.suffix = suffix;
          item.dot = dot;
        });
      }

      return data;
    };

    const applyTableData = (result, requestPageId) => {
      result.style ||= {};
      result.valueMap ||= {};
      dispatch({
        type: 'CHANGE_STATISTICS_TABLE_DATA',
        data: fillValueMap(formatYaxisList(result), requestPageId),
      });
    };

    if (settingVisible) {
      return runRequest(
        getState,
        'tableData',
        () => reportConfigAjax.getTableData(data),
        result => {
          applyTableData(result, data.pageId);
        },
      );
    } else {
      if (!report) {
        cancelRequests(getState, ['tableData']);
        return undefined;
      }

      const { filter = {}, sorts, country, reportType } = data;
      const { particleSizeType } = data.xaxes || {};
      const requestExtensions: { particleSizeType?: unknown } = {};
      const requestFilters: unknown[] = [];
      const params = {
        reportId: report.id,
        pageId,
        version: data.version,
        reload: true,
        filters: requestFilters,
        ...requestExtensions,
      };

      if (!_.isEmpty(filters)) {
        params.filters.push(filters);
      }

      if (!_.isEmpty(filter.filterControls)) {
        params.filters.push(filter.filterControls);
      }

      if (!_.isEmpty(filtersGroup)) {
        params.filters.push(filtersGroup);
      }

      if (!_.isEmpty(linkageFiltersGroup)) {
        params.filters.push(linkageFiltersGroup);
      }

      if (reportType !== reportTypes.CountryLayer) {
        params.particleSizeType = particleSizeType;
      }

      if (!_.isEmpty(reportData)) {
        Object.assign(params, {
          filterRangeId: filter.filterRangeId,
          rangeType: filter.rangeType,
          rangeValue: filter.rangeValue,
          today: filter.today,
          dynamicFilter: filter.dynamicFilter,
          sorts,
        });
      }

      if (!_.isEmpty(country)) {
        Object.assign(params, {
          filterCode: country.drillFilterCode,
          particleSizeType: country.drillParticleSizeType,
        });
      }

      return runRequest(
        getState,
        'tableData',
        () => reportRequestAjax.getTableData(params),
        result => {
          applyTableData(result, params.pageId);
        },
      );
    }
  };
};

export const getReportSingleCacheId = data => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { base, worksheetInfo, currentReport } = getState().statistics;
    const { report, sheetId, filters = [], filtersGroup = [], linkageFiltersGroup = [] } = base;
    const {
      viewId,
      filterControls = [],
      filterRangeId,
      rangeType,
      rangeValue,
      dynamicFilter,
      today = false,
      customRangeValue,
    } = currentReport.filter || {};
    const { drillParticleSizeType } = currentReport.country || {};
    const { isPersonal, match, contrastType } = data;

    if (!report) return undefined;

    if (!isPersonal) {
      dispatch({
        type: 'CHANGE_STATISTICS_REPORTSINGLECACHE_LOADING',
        data: true,
      });
    }

    const finish = () => {
      if (!isPersonal) dispatch({ type: 'CHANGE_STATISTICS_REPORTSINGLECACHE_LOADING', data: false });
    };
    return runRequest(
      getState,
      'cache',
      () =>
        reportRequestAjax.getReportSingleCacheId({
          isPersonal,
          match,
          contrastType,
          reportId: report.id,
          particleSizeType: drillParticleSizeType,
          appId: sheetId,
          filters: [[...filters], [...filterControls], [...filtersGroup], [...linkageFiltersGroup]].filter(
            _ => _.length,
          ),
          filterRangeId,
          rangeType,
          rangeValue,
          dynamicFilter,
          today,
          customRangeValue,
        }),
      result => {
        finish();
        if (!result.id) return;
        if (isPersonal) {
          window.open(pathCompletion(`/worksheet/${worksheetInfo.worksheetId}/view/${viewId}?chartId=${result.id}`));
        } else {
          dispatch(
            changeBase({
              reportSingleCacheId: result.id,
              apkId: result.apkId,
            }),
          );
        }
      },
      finish,
    );
  };
};

export const requestOriginalData = data => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { worksheetInfo, currentReport } = getState().statistics;
    const { filter = {} } = currentReport;
    const style = currentReport.style || {};
    const viewDataType = style.viewDataType || 1;
    const { viewId } = filter;
    const view = _.find(worksheetInfo.views, { viewId });

    if (viewDataType === 2 && view && [VIEW_DISPLAY_TYPE.sheet].includes(view.viewType.toString())) {
      data.isPersonal = true;
    } else {
      dispatch(
        changeBase({
          sheetVisible: true,
          match: data.match,
        }),
      );
    }

    dispatch(getReportSingleCacheId(data));
  };
};

export const getWorksheetInfo = (worksheetId: string) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { filter } = currentReport;
    const filterId = _.get(filter, 'filterId');

    cancelRequests(getState, ['worksheet', 'filter', 'reportData', 'tableData']);

    if (!worksheetId) {
      dispatch({
        type: 'CHANGE_STATISTICS_DETAIL_LOADING',
        data: false,
      });
      dispatch(getReportData());
      return undefined;
    }

    return runRequest(
      getState,
      'worksheet',
      () =>
        worksheetAjax.getWorksheetInfo({
          worksheetId,
          getTemplate: true,
          getViews: true,
          getSwitchPermit: true,
        }),
      (worksheetResult, isCurrent) => {
        const setSheetRun = () => {
          if (!isCurrent()) return;
          const { appId = '', template } = worksheetResult;
          const controls = template?.controls
            ? replaceControlsTranslateInfo(appId, worksheetId, template.controls)
            : [];

          dispatch({
            type: 'CHANGE_STATISTICS_WORKSHEET_INFO',
            data: {
              worksheetId,
              ..._.pick(worksheetResult, ['appId', 'projectId', 'resultCode', 'switches']),
              name: getTranslateInfo(appId, null, worksheetId).name || worksheetResult.name,
              views: (worksheetResult.views || []).map(item => {
                return {
                  ...item,
                  name: getTranslateInfo(appId, null, item.viewId || '').name || item.name,
                };
              }),
              columns: controls.map(item => redefineComplexControl(item)),
            },
          });
          dispatch(getReportData());
          dispatch({
            type: 'CHANGE_STATISTICS_DETAIL_LOADING',
            data: false,
          });
        };

        if (!filterId) return setSheetRun();
        return runRequest(
          getState,
          'filter',
          () => worksheetAjax.getWorksheetFilterById({ filterId }),
          filterResult => {
            if (filterResult && isCurrent()) {
              const newCurrentReport = {
                ...currentReport,
                filter: {
                  ...filter,
                  filterControls: formatValuesOfOriginConditions(filterResult.items),
                },
              };
              dispatch({ type: 'CHANGE_STATISTICS_CURRENT_REPORT', data: newCurrentReport });
              dispatch({ type: 'CHANGE_STATISTICS_FILTER_ITEM', data: filterResult.items });
            }
            setSheetRun();
          },
          setSheetRun,
        );
      },
      error => {
        dispatch({
          type: 'CHANGE_STATISTICS_WORKSHEET_INFO',
          data: {
            worksheetId,
            views: [],
            columns: [],
            resultCode: error?.errorCode,
            errorMessage: error?.errorMessage,
          },
        });
        dispatch(getReportData());
        dispatch({
          type: 'CHANGE_STATISTICS_DETAIL_LOADING',
          data: false,
        });
      },
    );
  };
};

export const changeFilterItem = data => {
  return (dispatch: AppDispatch) => {
    dispatch({
      type: 'CHANGE_STATISTICS_FILTER_ITEM',
      data,
    });
  };
};

export const changeCurrentReport = (data, isRequest: boolean) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    dispatch({
      type: 'CHANGE_STATISTICS_CURRENT_REPORT',
      data: {
        ...currentReport,
        ...data,
      },
    });
    if (isRequest) {
      dispatch(getReportData());
    }
  };
};

export const closeCurrentReport = () => {
  return (dispatch: AppDispatch) => {
    dispatch({
      type: 'CHANGE_STATISTICS_CURRENT_REPORT',
      data: {},
    });
  };
};

export const changeSheetId = activeSheetId => {
  return (dispatch: AppDispatch) => {
    dispatch({
      type: 'CHANGE_STATISTICS_DETAIL_LOADING',
      data: true,
    });
    dispatch({
      type: 'CHANGE_STATISTICS_LOADING',
      data: true,
    });
    dispatch({
      type: 'CHANGE_STATISTICS_CURRENT_REPORT',
      data: {},
    });
    dispatch({
      type: 'CHANGE_STATISTICS_REPORT_DATA',
      data: {},
    });
    dispatch({
      type: 'CHANGE_STATISTICS_FILTER_ITEM',
      data: [],
    });
    dispatch(
      getReportConfigDetail({
        appId: activeSheetId,
        reportType: null,
        reportId: null,
      }),
    );
  };
};

export const changeControlCheckbox = (event, item) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport, base } = getState().statistics;
    const { reportType, xaxes, yaxisList, rightY, split, pivotTable, config = {} } = currentReport;
    const targetList = _.get(config, 'targetList') || [];
    const rightYaxisList = _.get(rightY, ['yaxisList']) || [];
    const rightSplit = _.get(rightY, ['split']);
    const lines = _.get(pivotTable, ['lines']) || [];
    const columns = _.get(pivotTable, ['columns']) || [];
    const { checked } = event.target;

    if (checked) {
      if (!base.report) return;

      const isNumber = isNumberControl(item.type);
      const isSplit = [reportTypes.BarChart, reportTypes.LineChart, reportTypes.DualAxes].includes(reportType);

      if (reportType === reportTypes.BidirectionalBarChart && isNumber) {
        if (!yaxisList.length) {
          dispatch(addYaxisList(item));
        } else if (!rightYaxisList.length) {
          dispatch(addRightYaxisList(item));
        } else {
          alert(_l('方向1和方向2仅支持添加一个数值'), 2);
        }

        return;
      }

      if (reportType === reportTypes.PivotTable) {
        if (isNumber) {
          dispatch(addYaxisList(item));
          return;
        }

        if (lines.length <= columns.length) {
          dispatch(addLines(item));
        } else {
          dispatch(addColumns(item));
        }

        return;
      }

      if (reportType === reportTypes.DualAxes) {
        if (isNumber) {
          if (yaxisList.length && split.controlId && rightSplit && _.isEmpty(rightSplit.controlId)) {
            dispatch(addRightYaxisList(item));
            return;
          }

          if (_.isEmpty(split.controlId)) {
            if (yaxisList.length <= rightYaxisList.length) {
              dispatch(addYaxisList(item));
            } else {
              dispatch(addRightYaxisList(item));
            }

            return;
          }
        }

        if (yaxisList.length === 1) {
          if (isSplit && _.isEmpty(split.controlId)) {
            dispatch(changeSplit(item));
            return;
          }
        }

        if (rightYaxisList.length === 1) {
          if (isSplit && rightSplit && _.isEmpty(rightSplit.controlId)) {
            dispatch(changeRightSplit(item));
            return;
          }
        }

        dispatch(
          getReportConfigDetail(
            {
              reportId: base.report.id,
              appId: base.sheetId,
              reportType: reportTypes.PivotTable,
            },
            () => {
              if (split.controlId) {
                dispatch(addLines(split, false));
              }

              if (rightSplit && rightSplit.controlId) {
                dispatch(addColumns(rightSplit));
              }

              rightYaxisList.forEach(item => {
                dispatch(addYaxisList(item));
              });
              if (isNumber) {
                dispatch(addYaxisList(item));
              } else {
                dispatch(addColumns(item));
              }
            },
          ),
        );
        return;
      }

      if (reportType === reportTypes.NumberChart && yaxisList.length) {
        if (isNumber) {
          dispatch(addYaxisList(item));
          return;
        } else {
          dispatch(
            getReportConfigDetail(
              {
                reportId: base.report.id,
                appId: base.sheetId,
                reportType: reportTypes.BarChart,
              },
              () => {
                dispatch(addXaxes(item));
              },
            ),
          );
          return;
        }
      }

      if (
        [reportTypes.PieChart, reportTypes.FunnelChart, reportTypes.WordCloudChart, reportTypes.CountryLayer].includes(
          reportType,
        )
      ) {
        if (_.isEmpty(xaxes.controlId) && !isNumber) {
          dispatch(addXaxes(item));
          return;
        }

        if ((yaxisList.length && xaxes.controlId) || yaxisList.length >= 1) {
          dispatch(
            getReportConfigDetail(
              {
                reportId: base.report.id,
                appId: base.sheetId,
                reportType: reportTypes.PivotTable,
              },
              () => {
                isNumber ? dispatch(addYaxisList(item)) : dispatch(addColumns(item));
              },
            ),
          );
          return;
        }
      }

      if ([reportTypes.GaugeChart, reportTypes.ProgressChart].includes(reportType)) {
        dispatch(
          getReportConfigDetail(
            {
              reportId: base.report.id,
              appId: base.sheetId,
              reportType: reportTypes.PivotTable,
            },
            () => {
              isNumber ? dispatch(addYaxisList(item)) : dispatch(addColumns(item));
            },
          ),
        );
        return;
      }

      if (_.isEmpty(xaxes.controlId) && !isNumber) {
        if (
          ([reportTypes.CountryLayer].includes(reportType) && !isAreaControl(item.type)) ||
          ([reportTypes.RadarChart, reportTypes.FunnelChart].includes(reportType) && isTimeControl(item.type)) ||
          !isXAxisControl(item.type)
        ) {
          dispatch(
            getReportConfigDetail(
              {
                reportId: base.report.id,
                appId: base.sheetId,
                reportType: reportTypes.BarChart,
              },
              () => {
                dispatch(addXaxes(item));
              },
            ),
          );
        } else {
          dispatch(addXaxes(item));
        }

        if (!reportType) {
          dispatch(
            getReportConfigDetail({
              reportId: base.report.id,
              appId: base.sheetId,
              reportType: reportTypes.BarChart,
            }),
          );
        }
      }

      if (xaxes.controlId && !isNumber) {
        if (yaxisList.length > 1) {
          dispatch(
            getReportConfigDetail(
              {
                reportId: base.report.id,
                appId: base.sheetId,
                reportType: reportTypes.DualAxes,
              },
              () => {
                dispatch(changeSplit(item, false));
                dispatch(changeYaxisList({ yaxisList: [yaxisList[0]] }, false));
                dispatch(changeRightYaxisList({ yaxisList: [yaxisList[1]] }));
              },
            ),
          );
          return;
        }

        if (yaxisList.length) {
          if (isSplit && _.isEmpty(split.controlId)) {
            dispatch(changeSplit(item));
            return;
          }
        }

        dispatch(
          getReportConfigDetail(
            {
              reportId: base.report.id,
              appId: base.sheetId,
              reportType: reportTypes.PivotTable,
            },
            () => {
              if (split.controlId) {
                dispatch(addLines(split, false));
              }

              dispatch(addColumns(item));
            },
          ),
        );
      }

      if (isNumber) {
        if (split.controlId) {
          dispatch(
            getReportConfigDetail(
              {
                reportId: base.report.id,
                appId: base.sheetId,
                reportType: reportTypes.DualAxes,
              },
              () => {
                dispatch(changeSplit(split, false));
                dispatch(addRightYaxisList(item));
              },
            ),
          );
          return;
        }

        dispatch(addYaxisList(item));
        if (!reportType) {
          dispatch(
            getReportConfigDetail({
              reportId: base.report.id,
              appId: base.sheetId,
              reportType: reportTypes.NumberChart,
            }),
          );
        }
      }
    } else {
      if (item.controlId === xaxes.controlId) {
        dispatch(removeXaxes());
      }

      if (_.find(yaxisList, { controlId: item.controlId })) {
        dispatch(removeYaxisList(item.controlId));
      }

      if (_.find(rightYaxisList, { controlId: item.controlId })) {
        dispatch(removeRightYaxisList(item.controlId));
      }

      if (split && item.controlId === split.controlId) {
        dispatch(changeSplit({ controlId: null, particleSizeType: 0 }));
      }

      if (rightSplit && item.controlId === rightSplit.controlId) {
        dispatch(changeRightSplit({ controlId: null, particleSizeType: 0 }));
      }

      if (item.controlId === _.get(config, 'min.controlId')) {
        dispatch(changeConfig({ min: null }));
      }

      if (item.controlId === _.get(config, 'max.controlId')) {
        dispatch(changeConfig({ max: null }));
      }

      if (_.find(targetList, { controlId: item.controlId })) {
        const index = _.findIndex(targetList, { controlId: item.controlId });
        dispatch(removeTargetValueAxis(index));
      }

      const lineItem = _.find(lines, { controlId: item.controlId });
      const columnItem = _.find(columns, { controlId: item.controlId });

      if (lineItem) {
        dispatch(removeLines(lineItem));
      }

      if (columnItem) {
        dispatch(removeColumns(columnItem));
      }
    }
  };
};

export const removeXaxes = () => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { xaxes, sorts, reportType } = currentReport;
    const id = xaxes.particleSizeType ? `${xaxes.controlId}-${xaxes.particleSizeType}` : xaxes.controlId;
    const data = {
      xaxes: {
        ...xaxes,
        controlId: null,
        controlName: null,
        controlType: null,
        emptyType: 0,
        particleSizeType: 0,
        xaxisEmpty: false,
        displayMode: 'text',
      },
      sorts: sorts.filter(item => _.findKey(item) !== id),
    };

    if (reportType === reportTypes.FunnelChart) {
      Object.assign(data, {
        displaySetup: {
          ...currentReport.displaySetup,
          showOptionIds: [],
        },
      });
    }

    dispatch(changeCurrentReport(data, true));
  };
};

export const addXaxes = (control, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { xaxes, split, displaySetup, reportType } = currentReport;
    const isTime = isTimeControl(control.type);
    const isArea = isAreaControl(control.type);
    const showtype = _.get(control, 'advancedSetting.showtype');

    const data = {
      xaxes: {
        ...xaxes,
        controlId: control.controlId,
        controlName: control.controlName,
        controlType: control.type,
        particleSizeType: (function () {
          if (isTime) {
            return 1;
          }

          if (isArea) {
            const splitParticleSizeType = split.particleSizeType;
            const dropdownData = filterAreaParticleSizeDropdownData(control).filter(
              item => item.value !== splitParticleSizeType,
            );
            return _.get(dropdownData[0], 'value');
          }

          return 0;
        })(),
        emptyType: 0,
        showFormat: isTime ? '0' : undefined,
        xaxisEmpty: false,
      },
      displaySetup: {
        ...displaySetup,
        xdisplay: {
          ...displaySetup.xdisplay,
          title: reportType === reportTypes.ScatterChart ? displaySetup.xdisplay.title : control.controlName,
        },
        showRowList: control.type === 40 ? false : displaySetup.showRowList,
      },
    };

    if (isTime && showtype === '4') {
      data.xaxes.particleSizeType = 3;
    }

    if (isTime && showtype === '5') {
      data.xaxes.particleSizeType = 5;
    }

    if (control.type === WIDGETS_TO_API_TYPE_ENUM.TIME) {
      data.xaxes.particleSizeType = 6;
    }

    if (isArea) {
      data.country = {
        filterCode: '',
        filterCodeName: '',
        municipality: false,
        particleSizeType: 1,
      };
    }

    dispatch(changeCurrentReport(data, isRequest));
  };
};

export const addValueAxis = (key, control, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { advancedSetting = {} } = control;
    const isPercent = advancedSetting.numshow === '1';
    const isNumber = isNumberControl(control.type, false);
    const { config = {} } = currentReport;
    const data = {
      config: {
        ...config,
        [key]: {
          controlId: control.controlId,
          controlName: control.controlName,
          controlType: control.type,
          magnitude: isPercent ? 7 : 0,
          roundType: 2,
          dotFormat: '1',
          suffix: isPercent ? '%' : '',
          ydot: isPercent ? 0 : 2,
          showNumber: true,
          percent: {
            enable: false,
            type: 2,
            dot: '2',
            dotFormat: '1',
            roundType: 2,
          },
          normType: isNumber ? 1 : 5,
          emptyShowType: 0,
          dot: control.dot,
          rename: '',
          value: undefined,
        },
      },
    };
    dispatch(changeCurrentReport(data, isRequest));
  };
};

export const addTargetValueAxis = (index: number, control) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { advancedSetting = {} } = control;
    const isPercent = advancedSetting.numshow === '1';
    const isNumber = isNumberControl(control.type, false);
    const { config = {} } = currentReport;
    const targetList = config.targetList || [];
    const data = {
      controlId: control.controlId,
      controlName: control.controlName,
      controlType: control.type,
      magnitude: isPercent ? 7 : 0,
      roundType: 2,
      dotFormat: '1',
      suffix: isPercent ? '%' : '',
      ydot: isPercent ? 0 : 2,
      showNumber: true,
      percent: {
        enable: false,
        type: 2,
        dot: '2',
        dotFormat: '1',
        roundType: 2,
      },
      normType: isNumber ? 1 : 5,
      emptyShowType: 0,
      dot: control.dot,
      rename: '',
    };
    targetList[index] = data;
    dispatch(
      changeConfig({
        targetList,
      }),
    );
  };
};

export const removeTargetValueAxis = (index: number) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { targetList = [] } = currentReport.config || {};
    targetList[index] = null;
    dispatch(
      changeConfig({
        targetList,
      }),
    );
  };
};

export const changeConfig = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const config = {
      ...currentReport.config,
      ...data,
    };
    dispatch(changeCurrentReport({ config }, isRequest));
  };
};

export const addYaxisList = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { yaxisList = [], reportType, pivotTable } = currentReport;
    const firstYAxis = reportType !== reportTypes.PivotTable && yaxisList[0];
    const { advancedSetting = {} } = data;
    const isPercent = advancedSetting.numshow === '1';
    const isNumber = isNumberControl(data.type, false);
    const defaultMagnitude = reportType === reportTypes.PivotTable ? 1 : 0;
    const axis = {
      controlId: data.controlId,
      controlName: data.controlName,
      controlType: data.type,
      magnitude: firstYAxis ? firstYAxis.magnitude : isPercent ? 7 : defaultMagnitude,
      roundType: firstYAxis ? firstYAxis.roundType : 2,
      dotFormat: firstYAxis ? firstYAxis.dotFormat : '1',
      suffix: firstYAxis ? firstYAxis.suffix : isPercent ? '%' : '',
      ydot: firstYAxis ? firstYAxis.ydot : isPercent ? 0 : 2,
      fixType: firstYAxis ? firstYAxis.fixType : 0,
      showNumber: true,
      hide: false,
      percent: {
        enable: false,
        type: 2,
        dot: '2',
        dotFormat: '1',
        roundType: 2,
      },
      normType: isNumber ? 1 : 5,
      emptyShowType: 0,
      dot: data.dot,
      rename: '',
      advancedSetting,
    };
    const newYaxisList = yaxisList.concat(axis);

    if (reportType === reportTypes.PivotTable) {
      const { lineSummary, columnSummary } = pivotTable;
      const sumData = {
        controlId: data.controlId,
        name: '',
        sum: 0,
        type: 1,
      };
      const columnControlList = columnSummary.controlList || [];
      const lineControlList = lineSummary.controlList || [];
      dispatch(
        changeYaxisList(
          {
            pivotTable: {
              ...pivotTable,
              columnSummary: {
                ...columnSummary,
                controlList: columnControlList.concat(sumData),
              },
              lineSummary: {
                ...lineSummary,
                controlList: lineControlList.concat(sumData),
              },
            },
            yaxisList: newYaxisList,
          },
          isRequest,
        ),
      );
    } else {
      dispatch(changeYaxisList({ yaxisList: newYaxisList }, isRequest));
    }
  };
};

export const addIndexYaxisList = (data, index: number, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { reportType, yaxisList, displaySetup, summary } = currentReport;
    const firstYAxis = _.isEmpty(yaxisList[0]) ? null : yaxisList[0];
    const { advancedSetting = {} } = data;
    const isPercent = advancedSetting.numshow === '1';
    const isNumber = isNumberControl(data.type, false);
    const axis = {
      controlId: data.controlId,
      controlName: data.controlName,
      controlType: data.type,
      magnitude: firstYAxis ? firstYAxis.magnitude : isPercent ? 7 : 0,
      roundType: firstYAxis ? firstYAxis.roundType : 2,
      dotFormat: firstYAxis ? firstYAxis.dotFormat : '1',
      suffix: firstYAxis ? firstYAxis.suffix : isPercent ? '%' : '',
      ydot: firstYAxis ? firstYAxis.ydot : isPercent ? 0 : 2,
      fixType: firstYAxis ? firstYAxis.fixType : 0,
      showNumber: true,
      percent: {
        enable: false,
        type: 2,
        dot: '2',
        dotFormat: '1',
        roundType: 2,
      },
      normType: isNumber ? 1 : 5,
      emptyShowType: 0,
      dot: data.dot,
      rename: '',
      advancedSetting,
    };

    if (index === 0) {
      displaySetup.xdisplay.title = data.controlName;
      if (reportType === reportTypes.WorldMap) {
        summary.controlId = axis.controlId;
      }
    }

    if (index === 1) {
      displaySetup.ydisplay.title = data.controlName;
    }

    yaxisList[index] = axis;
    dispatch(
      changeYaxisList(
        {
          yaxisList,
          displaySetup,
          summary,
        },
        isRequest,
      ),
    );
  };
};

export const changeYaxisList = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { reportType, displaySetup, split = {} } = currentReport;
    const { yaxisList = [], sorts = [] } = data;

    if (!displaySetup) return;
    const title = yaxisList.length ? _.get(yaxisList[0], 'controlName') : null;

    if (reportType === reportTypes.TopChart) {
      const defaultSorts = yaxisList.length ? [{ [yaxisList[0].controlId]: 2 }] : [];
      data.sorts = sorts.length ? sorts : defaultSorts;
    }

    dispatch(
      changeCurrentReport(
        {
          ...data,
          displaySetup: {
            ...displaySetup,
            ydisplay: {
              ...displaySetup.ydisplay,
              title: reportType === reportTypes.ScatterChart ? displaySetup.ydisplay.title : title,
            },
            isPerPile: yaxisList.length > 1 || split.controlId ? displaySetup.isPerPile : false,
            isPile: yaxisList.length > 1 || split.controlId ? displaySetup.isPile : false,
          },
        },
        isRequest,
      ),
    );
  };
};

export const removeYaxisList = id => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { yaxisList, split, sorts, reportType, pivotTable, summary, config = {} } = currentReport;
    const newYaxisList = yaxisList.filter(item => item.controlId !== id);
    const data = {
      yaxisList: newYaxisList,
      split: {
        ...split,
        controlId: newYaxisList.length ? split.controlId : '',
      },
      sorts: sorts.filter(item => _.findKey(item) !== id),
    };

    if (reportType === reportTypes.PivotTable) {
      const { lineSummary, columnSummary } = pivotTable;
      const columnControlList = columnSummary.controlList || [];
      const lineControlList = lineSummary.controlList || [];
      data.pivotTable = {
        ...pivotTable,
        columnSummary: {
          ...columnSummary,
          controlList: columnControlList.filter(item => item.controlId !== id),
        },
        lineSummary: {
          ...lineSummary,
          controlList: lineControlList.filter(item => item.controlId !== id),
        },
      };
    }

    if (id === summary.controlId) {
      data.summary = {
        ...summary,
        controlId: '',
      };
    }

    if (reportType === reportTypes.ProgressChart) {
      const targetList = config.targetList || [];
      const index = _.findIndex(yaxisList, { controlId: id });
      data.config = {
        ...config,
        targetList: targetList.filter((_, i) => i !== index),
      };
    }

    if ([reportTypes.BarChart, reportTypes.LineChart, reportTypes.DualAxes].includes(reportType)) {
      const { controlList = [] } = summary;
      data.summary = {
        ...summary,
        controlList: controlList.filter(item => item.controlId !== id),
      };
    }

    dispatch(changeYaxisList(data));
  };
};

export const changeSplit = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { xaxes, sorts, split } = currentReport;
    const deleteId = split.controlId
      ? split.particleSizeType
        ? `${split.controlId}-${split.particleSizeType}`
        : split.controlId
      : null;
    const param = {
      splitId: null,
      split: {
        ...split,
        ...data,
      },
    };

    if (data.controlId) {
      param.split.controlId = data.controlId;
      param.split.controlName = data.controlName;
      param.split.controlType = data.type;
      const isTime = isTimeControl(data.type);
      const isArea = isAreaControl(data.type);

      if (isTime) {
        if (data.type === WIDGETS_TO_API_TYPE_ENUM.TIME) {
          param.split.particleSizeType = 11;
        } else {
          param.split.particleSizeType = 10;
        }
      }

      if (isArea) {
        const xaxesParticleSizeType = xaxes.particleSizeType;
        const dropdownData = filterAreaParticleSizeDropdownData(data).filter(
          item => item.value !== xaxesParticleSizeType,
        );
        param.split.particleSizeType = _.get(dropdownData[0], 'value');
      }
    }

    if (deleteId) {
      param.sorts = sorts.filter(item => _.findKey(item) !== deleteId);
    }

    dispatch(changeCurrentReport(param, isRequest));
  };
};

export const addRightYaxisList = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { rightY } = currentReport;
    const { yaxisList } = rightY;
    const { advancedSetting = {} } = data;
    const isNumber = isNumberControl(data.type, false);
    const isPercent = advancedSetting.numshow === '1';
    const firstYAxis = yaxisList[0];
    const axis = {
      controlId: data.controlId,
      controlName: data.controlName,
      controlType: data.type,
      magnitude: firstYAxis ? firstYAxis.magnitude : isPercent ? 7 : 0,
      roundType: firstYAxis ? firstYAxis.roundType : 2,
      dotFormat: firstYAxis ? firstYAxis.dotFormat : '1',
      suffix: firstYAxis ? firstYAxis.suffix : isPercent ? '%' : '',
      ydot: firstYAxis ? firstYAxis.ydot : isPercent ? 0 : 2,
      fixType: firstYAxis ? firstYAxis.fixType : 0,
      showNumber: true,
      percent: {
        enable: false,
        type: 2,
        dot: '2',
        dotFormat: '1',
        roundType: 2,
      },
      normType: isNumber ? 1 : 5,
      emptyShowType: 0,
      dot: data.dot,
      rename: '',
      advancedSetting,
    };
    const newYaxisList = yaxisList.concat(axis);
    dispatch(changeRightYaxisList({ yaxisList: newYaxisList }, isRequest));
  };
};

export const changeRightYaxisList = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { rightY } = currentReport;
    const { yaxisList, split, sorts } = data;
    const title = yaxisList.length ? yaxisList[0].controlName : null;
    dispatch(
      changeCurrentReport(
        {
          sorts: sorts ? sorts : currentReport.sorts,
          rightY: {
            ...rightY,
            yaxisList,
            split: split ? split : rightY.split,
            display: {
              ...rightY.display,
              ydisplay: {
                ...rightY.display.ydisplay,
                title,
              },
            },
          },
        },
        isRequest,
      ),
    );
  };
};

export const removeRightYaxisList = id => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { sorts, rightY, reportType } = currentReport;
    const { yaxisList, split, summary } = rightY;
    const newYaxisList = yaxisList.filter(item => item.controlId !== id);
    const data = {
      yaxisList: newYaxisList,
      split: {
        ...split,
        controlId: newYaxisList.length ? split.controlId : '',
      },
      sorts: sorts.filter(item => _.findKey(item) !== id),
    };

    if ([reportTypes.BarChart, reportTypes.LineChart, reportTypes.DualAxes].includes(reportType)) {
      const { controlList = [] } = summary;
      data.summary = {
        ...summary,
        controlList: controlList.filter(item => item.controlId !== id),
      };
    }

    dispatch(changeRightYaxisList(data));
  };
};

export const changeRightSplit = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { sorts, rightY } = currentReport;
    const split = rightY.split;
    const deleteId = split.controlId
      ? split.particleSizeType
        ? `${split.controlId}-${split.particleSizeType}`
        : split.controlId
      : null;
    const param = {
      rightY: {
        ...rightY,
        splitId: null,
        split: {
          ...split,
          ...data,
        },
      },
    };

    if (deleteId) {
      param.sorts = sorts.filter(item => _.findKey(item) !== deleteId);
    }

    dispatch(changeCurrentReport(param, isRequest));
  };
};

export const addLines = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { pivotTable } = currentReport;
    const { lines, columns } = pivotTable;
    const isTime = isTimeControl(data.type);
    const isArea = isAreaControl(data.type);
    const showtype = _.get(data, 'advancedSetting.showtype');
    const axis = {
      controlId: data.controlId,
      controlName: data.controlName,
      controlType: data.type,
    };

    if (isTime || isArea) {
      const disableParticleSizeTypes = [...lines, ...columns]
        .filter(item => item.particleSizeType)
        .map(item => `${item.controlId}-${item.particleSizeType}`);
      const dropdownData = isTime
        ? filterTimeParticleSizeDropdownData(showtype, data.type)
        : filterAreaParticleSizeDropdownData(data);
      const newDisableParticleSizeTypes = filterDisableParticleSizeTypes(data.controlId, disableParticleSizeTypes);
      const allowTypes = dropdownData
        .map(item => item.value)
        .filter(item => !newDisableParticleSizeTypes.includes(item));

      if (allowTypes.length) {
        axis.particleSizeType = allowTypes[0];
      } else {
        alert(_l('不允许添加重复粒度'), 2);
        return;
      }
    }

    dispatch(
      changeCurrentReport(
        {
          pivotTable: {
            ...currentReport.pivotTable,
            lines: lines.concat(axis),
          },
        },
        isRequest,
      ),
    );
  };
};

export const removeLines = ({ controlId, particleSizeType }: { controlId?: string; [key: string]: any }) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { pivotTable, sorts } = currentReport;
    const { lines } = pivotTable;
    const id = particleSizeType ? `${controlId}-${particleSizeType}` : controlId;
    const list = lines.filter(item => {
      if (item.particleSizeType) {
        return item.controlId == controlId ? item.particleSizeType !== particleSizeType : true;
      } else {
        return item.controlId !== controlId;
      }
    });
    dispatch(
      changeCurrentReport(
        {
          pivotTable: {
            ...pivotTable,
            lines: list,
          },
          sorts: sorts.filter(item => _.findKey(item) !== id),
        },
        true,
      ),
    );
  };
};

export const addColumns = (data, isRequest = true) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { pivotTable } = currentReport;
    const { lines, columns } = pivotTable;
    const isTime = isTimeControl(data.type);
    const isArea = isAreaControl(data.type);
    const showtype = _.get(data, 'advancedSetting.showtype');
    const axis = {
      controlId: data.controlId,
      controlName: data.controlName,
      controlType: data.type,
    };

    if (isTime || isArea) {
      const disableParticleSizeTypes = [...lines, ...columns]
        .filter(item => item.particleSizeType)
        .map(item => `${item.controlId}-${item.particleSizeType}`);
      const dropdownData = isTime
        ? filterTimeParticleSizeDropdownData(showtype, data.type)
        : filterAreaParticleSizeDropdownData(data);
      const newDisableParticleSizeTypes = filterDisableParticleSizeTypes(data.controlId, disableParticleSizeTypes);
      const allowTypes = dropdownData
        .map(item => item.value)
        .filter(item => !newDisableParticleSizeTypes.includes(item));

      if (allowTypes.length) {
        axis.particleSizeType = allowTypes[0];
      } else {
        alert(_l('不允许添加重复粒度'), 2);
        return;
      }
    }

    dispatch(
      changeCurrentReport(
        {
          pivotTable: {
            ...currentReport.pivotTable,
            columns: columns.concat(axis),
          },
        },
        isRequest,
      ),
    );
  };
};

export const removeColumns = ({ controlId, particleSizeType }: { controlId?: string; [key: string]: any }) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { currentReport } = getState().statistics;
    const { pivotTable, sorts } = currentReport;
    const { columns } = pivotTable;
    const id = particleSizeType ? `${controlId}-${particleSizeType}` : controlId;
    const list = columns.filter(item => {
      if (item.particleSizeType) {
        return item.controlId == controlId ? item.particleSizeType !== particleSizeType : true;
      } else {
        return item.controlId !== controlId;
      }
    });
    dispatch(
      changeCurrentReport(
        {
          pivotTable: {
            ...pivotTable,
            columns: list,
          },
          sorts: sorts.filter(item => _.findKey(item) !== id),
        },
        true,
      ),
    );
  };
};

export const changeDirection = value => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { direction, reportData } = getState().statistics;
    const style = reportData.style || {};
    const newDirection = value ? value : direction === 'vertical' ? 'horizontal' : 'vertical';
    sessionStorage.setItem('chartSheetDirection', newDirection);
    dispatch({
      type: 'CHANGE_STATISTICS_DIRECTION',
      data: newDirection,
    });
    if (newDirection === 'vertical' && style.pivotTableColumnFreeze) {
      dispatch(getReportData());
    }
  };
};

export const destroy = () => {
  return (dispatch: AppDispatch, getState: GetState) => {
    cancelRequests(getState);
    dispatch({
      type: 'CHANGE_STATISTICS_RESET',
      data: null,
    });
  };
};
