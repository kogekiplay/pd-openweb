import _ from 'lodash';
import moment from 'moment';
import sheetAjax from 'src/api/worksheet';
import instance from 'src/pages/workflow/api/instanceVersion';
import processAjax from 'src/pages/workflow/api/processVersion';
import { getFilter } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { getTranslateInfo } from 'src/utils/app';
import { renderText as renderCellText } from 'src/utils/control';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import { getDatePickerConfigs, getShowFormat } from 'src/utils/domain/control/date';
import { getAppTimeZone } from 'src/utils/platform/runtime/config';
import { dateAppZoneToServerZone, dateConvertToServerZone } from 'src/utils/platform/runtime/timeZone';
import type { FormControl } from 'src/utils/controlTypes';
import { fromType, typeForCon } from '../../core/config';

const getPrintClientId = (params: ApiPayload) => _.get(params, 'clientId') || window.clientId || sessionStorage.getItem('clientId');

// 打印接口返回的是按控件展示格式化后的字符串，需先严格解析，避免无效日期进入筛选条件。
const normalizePrintFilterDateValues = (formData: FormControl[] | undefined, appId: string) =>
  _.map(formData, control => {
    if (!control || !([15, 16] as readonly (number | undefined)[]).includes(control.type) || !_.isString(control.value) || !control.value) {
      return control;
    }

    const { formatMode } = getDatePickerConfigs(control);
    const formats = _.uniq([getShowFormat(control), formatMode].filter(Boolean));
    const parsedValue = moment(control.value, formats, true);

    if (!parsedValue.isValid()) {
      return { ...control, value: '' };
    }

    if (control.type === 16) {
      // 按控件时区设置换算为服务端时区值，再由 getFilter 按应用时区生成关联筛选值。
      const appTimeZone = getAppTimeZone(appId);
      const convertToServerZone =
        control.advancedSetting?.timezonetype === '1'
          ? (value: string) => dateAppZoneToServerZone(value, appTimeZone)
          : dateConvertToServerZone;

      return {
        ...control,
        value: convertToServerZone(parsedValue.format('YYYY-MM-DD HH:mm:ss')),
      };
    }

    return {
      ...control,
      value: parsedValue.format(formatMode),
    };
  });

export const getAttributeName = (receiveControls: ApiPayload, rowValue: ApiPayload) => {
  const { controlValues = [] } = rowValue;
  const control = receiveControls.find(
(    item: { type: number; controlId: string; attribute: number; }) => ![43, 49].includes(item.type) && item.controlId !== 'wfcotime' && item.attribute === 1,
  ); //去除 文本识别 43 接口查询按钮
  if (!control) return '';

  const value = controlValues.find((item: { id?: ApiPayload }) => item.id === control.controlId)?.value;

  // 系统打印接口返回的日期值已经按字段格式处理，二次解析 EU 等日期格式会得到 Invalid date
  if ([15, 16].includes(control.type)) {
    return value || '';
  }

  return renderCellText({ ...control, value }) || '';
};

export const getApproval = ({ rowId, approvalIds, params, updateApprovalAjax }: { rowId?: string; [key: string]: any }) => {
  const { from, printType, type, worksheetId, appId } = params;
  const clientId = getPrintClientId(params);

  if (printType && printType === 'flow') return Promise.resolve([]);

  let promiseList = [
    instance.getTodoList2({
      startAppId: worksheetId,
      startSourceId: rowId,
      complete: true,
      clientId,
    }),
    instance.getTodoList2({
      startAppId: worksheetId,
      startSourceId: rowId,
      clientId,
    }),
  ];

  if (from === fromType.FORM_SET && type !== typeForCon.PREVIEW) {
    promiseList.push(
      processAjax.list({
        relationId: appId,
        processListType: '11',
      }),
    );
  }

  return Promise.all(promiseList).then(([res1, res2, res3 = []]) => {
    let ajaxWithProcessIdMap: Record<string, {
      ajaxList: Array<() => ReturnType<typeof instance.get2>>;
      alreadyGet: boolean;
      originalData: { id?: string; workId?: string; process?: { parentId: string } }[];
    }> = {};
    let res = res1.concat(res2);
    const otherProcess = res3.find((l: { groupId?: ApiPayload }) => l.groupId === worksheetId);
    const otherApproval = otherProcess
      ? otherProcess.processList
          .filter((l: { id?: ApiPayload }) => !res.find((m: ApiPayload) => l.id === _.get(m, 'process.parentId')))
          .map((l: { id?: ApiPayload }) => ({ ...l, checked: !!approvalIds.find((m: ApiPayload) => m === l.id), processId: l.id }))
      : [];

    res.forEach((item: { id?: ApiPayload; workId?: ApiPayload; process?: ApiPayload }) => {
      const requestFn = () =>
        instance.get2({
          id: item.id,
          workId: item.workId,
          clientId,
        });

      if (_.has(ajaxWithProcessIdMap, item.process.parentId)) {
        ajaxWithProcessIdMap[item.process.parentId]!.ajaxList.push(requestFn);
        ajaxWithProcessIdMap[item.process.parentId]!.originalData.push(item);
      } else {
        ajaxWithProcessIdMap[item.process.parentId] = {
          ajaxList: [requestFn],
          alreadyGet: false,
          originalData: [item],
        };
      }
    });
    updateApprovalAjax(ajaxWithProcessIdMap);
    const approvalList = res.map((item: { process?: ApiPayload }) => ({
      name: item.process.name,
      processId: item.process.parentId,
      checked: !!approvalIds.find((l: ApiPayload) => l === item.process.parentId),
    }));
    return approvalList.concat(otherApproval);
  });
};

export const getApprovalDetail = ({ approvalList, approvalRef, params }: { approvalList?: ApiPayload; approvalRef?: ApiPayload; params?: ApiPayload }) => {
  const { ajaxList = [], originalData = [] } = approvalRef || {};
  const { appId } = params;
  return Promise.all(ajaxList.map((fn: ApiPayload) => fn())).then(resData => {
    resData.forEach((item, index) => {
      let _index = approvalList.findIndex((m: { processId?: ApiPayload }) => m.processId === item.parentId);
      approvalList[_index].checked = true;
      const data = { ...originalData[index], processInfo: item, checked: true };
      data.processInfo.works?.forEach((work: { flowNode?: ApiPayload }) => {
        work.flowNode.name = getTranslateInfo(appId, item.parentId, work.flowNode.id).nodename || work.flowNode.name;
      });
      if (!approvalList[_index].child) approvalList[_index].child = [data];
      else approvalList[_index].child.push(data);
    });
    return approvalList;
  });
};

export const isRelationControl = (type: number) => {
  return [34, 51, 29].includes(type);
};

const formatRelationRows = (res: ApiPayload, controls: ApiPayload) => {
  const result: Record<string, Record<string, { data?: ApiPayload }>> = {};

  res.forEach((item: ApiPayload, i: number) => {
    const { data: controlGroup, rowIds = [] } = item || {};
    const control = controls[i] || {};
    const controlId = control.controlId;
    if (!controlId || !_.isArray(controlGroup)) return;

    controlGroup.forEach((relationData, j) => {
      const rowId = rowIds[j];
      if (!rowId) return;

      if (!result[rowId]) {
        result[rowId] = {};
      }

      const relationAppId = _.get(relationData, 'worksheet.appId') || control.appId;
      const relationWorksheetId = _.get(relationData, 'worksheet.worksheetId') || control.dataSource;

      result[rowId]![controlId] = {
        ...relationData,
        template: relationData.template
          ? {
              ...relationData.template,
              controls: replaceControlsTranslateInfo(
                relationAppId,
                relationWorksheetId,
                relationData.template.controls,
              ),
            }
          : relationData.template,
      };
    });
  });

  return result;
};

export const getAllRelationRows = ({ params, relationControls, controlProcessedMap }: { params?: ApiPayload; relationControls?: ApiPayload; controlProcessedMap?: ApiPayload }) => {
  const { worksheetId, rowIds } = params;

  const promiseList = relationControls.map((control: { controlId?: ApiPayload; type?: ApiPayload; enumDefault?: ApiPayload }) => {
    const requestRowIds: string[] = [];
    const filtersMap = rowIds.reduce((acc: ApiPayload, rowId: string) => {
      const filters = getFilter({
        control: { ...control, recordId: rowId },
        formData: normalizePrintFilterDateValues(controlProcessedMap[rowId], params.appId),
        filterKey: 'resultfilters',
        appId: params.appId,
      });

      // emptyRule = 3 且动态值为空时，getFilter 返回 false，对应行不发请求
      if (filters === false) {
        return acc;
      }

      // 过滤空值 & 空数组
      if (!filters?.length) {
        requestRowIds.push(rowId);
        return acc;
      }

      requestRowIds.push(rowId);
      acc[rowId] = filters;
      return acc;
    }, {});

    if (!requestRowIds.length) {
      return Promise.resolve({
        data: [],
        rowIds: [],
      });
    }

    return sheetAjax
      .getRowRelationRows({
        worksheetId,
        controlId: control.controlId,
        getRules: true,
        getWorksheet: true,
        keywords: '',
        pageIndex: 1,
        pageSize: control?.type === 51 && control.enumDefault === 1 ? 1 : 1000,
        rowids: requestRowIds,
        rowAndFilterControls: filtersMap,
        getType: 5,
      })
      .then(data => ({
        data,
        rowIds: requestRowIds,
      }));
  });

  return Promise.all(promiseList).then(res => {
    if (!res.length) return {};

    const dataMap = formatRelationRows(res, relationControls);
    return dataMap;
  });
};

export const findLastVisibleByBinary = (pageElements: ApiPayload, viewBottom: ApiPayload) => {
  let left = 0;
  let right = pageElements.length - 1;
  let result = -1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midTop = pageElements[mid].offsetTop;

    if (midTop < viewBottom) {
      result = mid; // mid 是可见的，尝试找更靠后的
      left = mid + 1;
    } else {
      right = mid - 1; // mid 不可见，往前找
    }
  }

  return result + 1; // 页码（1-based）
};
