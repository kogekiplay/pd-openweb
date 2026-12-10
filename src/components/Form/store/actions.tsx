import _, { isEmpty } from 'lodash';
import sheetAjax from 'src/api/worksheet';
import { formatSearchConfigs } from 'src/pages/widgetConfig/util';
import { getExpandWidgetIdsMap } from 'src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/config';
import { browserIsMobile } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import { isChildTableStore } from 'src/utils/subListStoreTypes';
import { replaceRulesTranslateInfo } from 'src/utils/translate';
import { FORM_ERROR_TYPE, FROM } from '../core/config';
import { getSubListErrorOfStore, prepareDataFormat } from '../core/DataFormatBase';
import { dispatchCustomEvents } from '../core/customEventTypes';
import { checkAllValueAvailable, checkRequired, getRuleErrorInfo, prepareDefaultValueExecutor } from '../core/formUtils';
import { mergeFormDataWidthSystem, replaceStr } from '../core/formUtils/helper';
import { updateRulesData } from '../core/formUtils/updateRulesData';
import type { FormControl, FormError } from '../core/types';
import { formatControlValue, getServiceError } from '../core/utils';
import type {
  FormDataFormat,
  FormStoreState,
  OnChangeEnhance,
  StoreDispatch,
  StoreOperation,
  StoreProps,
  TriggerEventAction,
} from './types';

export const updateErrorItemsAction = (dispatch: StoreDispatch, items: FormError[]) => {
  dispatch({
    type: 'SET_ERROR_ITEMS',
    payload: items,
  });
};

export const updateUniqueErrorItemsAction = (dispatch: StoreDispatch, items: FormError[]) => {
  dispatch({
    type: 'SET_UNIQUE_ERROR_ITEMS',
    payload: items,
  });
};

export const updateRulesLoadingAction = (dispatch: StoreDispatch, loading: boolean) => {
  dispatch({
    type: 'SET_RULES_LOADING',
    payload: loading,
  });
};

export const updateLoadingItemsAction = (dispatch: StoreDispatch, items: Record<string, boolean>) => {
  dispatch({
    type: 'SET_LOADING_ITEMS',
    payload: items,
  });
};

export const updateActiveTabControlIdAction = (dispatch: StoreDispatch, id?: string) => {
  dispatch({
    type: 'SET_ACTIVE_TAB_CONTROL_ID',
    payload: id,
  });
};

export const updateConfigLockAction = (dispatch: StoreDispatch, lock: boolean) => {
  dispatch({
    type: 'SET_CONFIG_LOCK',
    payload: lock,
  });
};

export const updateEmSizeNumAction = (dispatch: StoreDispatch, num: number | string | undefined) => {
  dispatch({
    type: 'SET_EM_SIZE_NUM',
    payload: num,
  });
};

export const getFilterDataByRuleAction = (
  dispatch: StoreDispatch,
  {
    props,
    dataFormat,
    getState,
    isInit = false,
    updateChangeStatus = () => {},
    onChangeEnhance = () => {},
    disabledRuleSet = false,
  }: {
    props: StoreProps;
    dataFormat: FormDataFormat;
    getState: () => FormStoreState;
    isInit?: boolean;
    updateChangeStatus?: (value: boolean) => void;
    onChangeEnhance?: OnChangeEnhance;
    disabledRuleSet?: boolean;
  },
) => {
  const { ignoreHideControl, recordId, from, systemControlData, verifyAllControls } = props;
  const { rules = [], searchConfig = [], uniqueErrorItems = [] } = getState();
  let lastRuleSetValueChange: { cid?: string | undefined; value?: unknown } | undefined;

  let tempRenderData = updateRulesData({
    rules,
    recordId,
    data: mergeFormDataWidthSystem(dataFormat.getDataSource(), systemControlData),
    from,
    updateControlIds: dataFormat.getUpdateRuleControlIds(),
    currentRuleControlIds: dataFormat.getCurrentRuleControlIds(),
    disabledRuleSet,
    ignoreHideControl,
    checkRuleValidator: (controlId: string | undefined, errorType, errorMessage, rule) => {
      if (controlId === undefined) return;
      dataFormat.setErrorControl(controlId, errorType, errorMessage, rule, isInit);
    },
    verifyAllControls,
    searchConfig: searchConfig.filter(item => item['eventType'] === 2),
    handleChange: (value, cid, item, searchByChange, setComplete) => {
      const valueChanged = item && item.value !== value;

      const completeRuleSetValueAction = () => {
        dataFormat.resetCurrentRuleControlIds();
        setTimeout(() => {
          // 禁止重新设置值
          getFilterDataByRuleAction(dispatch, { props, dataFormat, getState, disabledRuleSet: true });

          const { cid: completeControlId, value: completeValue } = lastRuleSetValueChange || {};
          const newErrorItems = dataFormat.getErrorControls();
          updateErrorItemsAction(
            dispatch,
            newErrorItems.map(item =>
              item.controlId === completeControlId && item.errorType === FORM_ERROR_TYPE.RULE_REQUIRED
                ? Object.assign({}, item, { showError: !!checkRequired({ ...item, value: completeValue }) })
                : item,
            ),
          );

          const ids = dataFormat.getUpdateControlIds();

          if (ids.length && completeControlId) {
            onChangeEnhance(dataFormat.getDataSource(), ids, { controlId: completeControlId });
            updateChangeStatus(true);
          }
        }, 50);
      };

      if (valueChanged) {
        dataFormat.updateDataSource({
          controlId: cid,
          value,
          removeUniqueItem: id => {
            _.remove(uniqueErrorItems, o => o.controlId === id && o.errorType === FORM_ERROR_TYPE.UNIQUE);
          },
          searchByChange: searchByChange,
        });

        lastRuleSetValueChange = { cid, value };
      }

      if (setComplete) {
        completeRuleSetValueAction();
      }
    },
  });

  const controlMap: Record<string, FormControl> = {};
  const sectionControlsMap: Record<string, FormControl[]> = {};

  tempRenderData.forEach(item => {
    const key = item.controlId === undefined ? 'undefined' : item.controlId;
    if (!controlMap[key]) controlMap[key] = item;

    if (item.sectionId) {
      sectionControlsMap[item.sectionId] = sectionControlsMap[item.sectionId] || [];
      const members = sectionControlsMap[item.sectionId] || [];
      members.push(item);
      sectionControlsMap[item.sectionId] = members;
    }
  });

  tempRenderData.forEach(item => {
    // 标签页显示，但标签页内没有显示字段，标签页隐藏
    if (item.type === 52 && controlState(item, from).visible && !item.hidden) {
      const childWidgets = sectionControlsMap[item.controlId === undefined ? 'undefined' : item.controlId] || [];

      if (_.every(childWidgets, c => !(controlState(c, from).visible && !c.hidden))) {
        item.fieldPermission = replaceStr(item.fieldPermission || '111', 0, '0');
      }
    }

    // 标签页字读，所有子集只读
    if (item.sectionId && !controlState(controlMap[item.sectionId], from).editable) {
      item.fieldPermission = replaceStr(item.fieldPermission || '111', 1, '0');
    }
  });

  dispatch({
    type: 'SET_RENDER_DATA',
    payload: tempRenderData,
  });
};

/**
 * 获取配置（业务规则 || 查询配置）
 */
export const getConfigAction = async (
  dispatch: StoreDispatch,
  {
    props,
    getRules,
    getSearchConfig,
    isCurrent = () => true,
    onReady = () => {},
  }: {
    props: StoreProps;
    getRules?: boolean | undefined;
    getSearchConfig?: boolean | undefined;
    isCurrent?: () => boolean;
    onReady?: () => void;
  },
) => {
  const { appId, worksheetId, onRulesLoad = () => {} } = props;
  if (!isCurrent()) return;

  try {
    if ((getRules || getSearchConfig) && !worksheetId) throw new Error('Missing worksheet ID');

    const rules = getRules ? await sheetAjax.getControlRules({ worksheetId, type: 1 }) : undefined;
    if (!isCurrent()) return;
    const config = getSearchConfig ? await sheetAjax.getQueryBySheetId({ worksheetId }) : undefined;
    if (!isCurrent()) return;

    if (rules !== undefined) {
      const translatedRules = replaceRulesTranslateInfo(appId || '', worksheetId || '', rules);
      if (translatedRules.some(rule => rule.type === 0 && !rule.disabled && rule.ruleItems?.some(item => item.type === 9))) {
        const preparation = prepareDataFormat(undefined, translatedRules);
        if (preparation) {
          await preparation;
          if (!isCurrent()) return;
        }
      }
      onRulesLoad(translatedRules);
      if (!isCurrent()) return;
      dispatch({ type: 'SET_RULES', payload: translatedRules });
    }
    if (getSearchConfig) dispatch({ type: 'SET_SEARCH_CONFIG', payload: formatSearchConfigs(config) });

    onReady();
    updateConfigLockAction(dispatch, true);
  } catch {
    if (!isCurrent()) return;
    updateConfigLockAction(dispatch, false);
    updateRulesLoadingAction(dispatch, false);
    alert(_l('表单配置加载失败，请刷新后重试'), 3);
  }
};

/**
 * 更新error显示状态
 */
export const updateErrorStateAction = (
  dispatch: StoreDispatch,
  { getState, isShow, controlId }: { getState: () => FormStoreState; isShow: boolean; controlId?: string },
) => {
  const { errorItems, uniqueErrorItems } = getState();

  if (controlId) {
    updateErrorItemsAction(
      dispatch,
      errorItems.map(item => (item.controlId === controlId ? Object.assign({}, item, { showError: false }) : item)),
    );
    updateUniqueErrorItemsAction(
      dispatch,
      uniqueErrorItems.map(item =>
        item.controlId === controlId ? Object.assign({}, item, { showError: false }) : item,
      ),
    );
  } else {
    updateErrorItemsAction(
      dispatch,
      errorItems.map(item => Object.assign({}, item, { showError: isShow })),
    );
    updateUniqueErrorItemsAction(
      dispatch,
      uniqueErrorItems.map(item => Object.assign({}, item, { showError: isShow })),
    );
  }
};

/**
 * 提交错误信息弹层
 */
export const errorDialog = async (errors: string[]) => {
  if (browserIsMobile()) {
    const { Dialog: MobileDialog } = await import('antd-mobile');
    MobileDialog.alert({
      content: (
        <div>
          {errors.map((item, index) => (
            <div key={index} className="textSecondary mBottom6 WordBreak">
              {item}
            </div>
          ))}
        </div>
      ),
      confirmText: _l('取消'),
    });
  } else {
    const { default: Dialog } = await import('ming-ui/components/Dialog');
    Dialog.confirm({
      className: 'ruleErrorMsgDialog',
      title: <span className="Bold Font17 Red">{_l('错误提示')}</span>,
      description: (
        <div>
          {errors.map((item, index) => (
            <div key={index} className="textSecondary mBottom6 WordBreak">
              {item}
            </div>
          ))}
        </div>
      ),
      removeCancelBtn: true,
    });
  }
};

/**
 * 获取提交数据
 */
export const getSubmitDataAction = (
  dispatch: StoreDispatch,
  {
    props,
    getState,
    options,
    dataFormat,
    getSubmitBegin,
    getControlRefs,
    getFormContainer,
    newErrorDialog,
  }: StoreOperation,
) => {
  const { from, recordId, ignoreHideControl, systemControlData, tabControlProp = {}, worksheetId } = props;
  const { rules, activeTabControlId, errorItems, uniqueErrorItems } = getState();
  const { silent, ignoreAlert, verifyAllControls, ignoreDialog, noTriggerError } = options || {};
  const updateControlIds = dataFormat.getUpdateControlIds();
  const data = dataFormat.getDataSource();
  const submitBegin = getSubmitBegin();
  // 校验需要系统字段，提交不需要，防止数据被变更
  const ruleList = updateRulesData({
    rules,
    data: mergeFormDataWidthSystem(data, systemControlData),
    recordId,
    checkAllUpdate: true,
    ignoreHideControl,
  });
  // 保存时必走，防止无字段变更判断错误
  const errors =
    updateControlIds.length || !recordId || submitBegin || verifyAllControls
      ? checkAllValueAvailable(rules, ruleList, recordId, from)
      : [];

  // checkAll等校验执行完过滤系统字段
  const list = ruleList.filter(i => !_.find(systemControlData, s => s.controlId === i.controlId));
  const ids = verifyAllControls
    ? list
        .filter(item => controlState(item, from).visible && controlState(item, from).editable && item.type !== 52)
        .map(it => it.controlId)
    : list
        .filter(item => {
          // 标签页隐藏、只读，内部字段报错校验过滤
          const parentControls = _.find(list, t => t.controlId === item.sectionId);

          if (
            parentControls &&
            (!controlState(parentControls, from).visible ||
              parentControls.hidden ||
              !controlState(parentControls, from).editable)
          ) {
            return false;
          }

          return controlState(item, from).visible && controlState(item, from).editable && item.type !== 52;
        })
        .map(it => it.controlId);
  const subListErrorControls = data
    .filter(c => c.type === 34)
    .map(c => ({
      controlId: c.controlId,
      // 工作流审批规则可能会在当前表单数据上改写子表字段必填状态，子表 store 里的 control 可能还是旧配置。
      error: isChildTableStore(c.store) ? getSubListErrorOfStore(c.store, c) : undefined,
    }))
    .filter(c => !isEmpty(c.error));
  const currentErrorItems = _.uniqBy(
    errorItems.concat(dataFormat.getErrorControls ? dataFormat.getErrorControls() : []),
    item => [item.controlId, item.errorType, item.ruleId].filter(_.identity).join('-'),
  );
  const totalErrors = currentErrorItems
    .concat(uniqueErrorItems)
    .concat(subListErrorControls)
    .filter(it => _.includes(ids, it.controlId) && !it.ignoreErrorMessage);
  const hasError = !!totalErrors.length;
  const hasRuleError = (ignoreDialog ? errors.filter(e => !e.ignoreErrorMessage) : errors).length;

  // 提交时所有错误showError更新为true
  if (!noTriggerError) {
    updateErrorStateAction(dispatch, { getState, isShow: true });
  }

  // 标签页内报错，展开标签页
  // 分段内报错，展开分段
  if (hasError) {
    const expandWidgetIdsMap = getExpandWidgetIdsMap(data, from);
    const controlRefs = getControlRefs();

    // 分段
    data.forEach(d => {
      if (d.type === 22) {
        const expandWidgetIds = expandWidgetIdsMap[d.controlId === undefined ? 'undefined' : d.controlId] || [];
        const { handleExpand } = controlRefs[d.controlId === undefined ? 'undefined' : d.controlId] || {};
        const visibleErrors = totalErrors.filter(i => _.includes(expandWidgetIds, i.controlId));

        if (visibleErrors.length > 0 && _.isFunction(handleExpand)) {
          handleExpand(true);
        }
      }
    });

    // 标签页
    // 定位到第一个报错
    const firstErrorItem = _.head(
      totalErrors
        .map(t => _.find(data, d => d.controlId === t.controlId))
        .filter((control): control is FormControl => control !== undefined)
        .sort((a, b) => (a.row ?? NaN) - (b.row ?? NaN)),
    );

    if (firstErrorItem && !firstErrorItem.isSubList) {
      // 详情页与审批弹层可能同时存在相同 id 的表单，只在当前表单实例内定位错误控件。
      const formContainer = getFormContainer && getFormContainer();
      const formItemId = `formItem-${worksheetId}-${firstErrorItem.controlId}`;
      const ele =
        formContainer &&
        Array.from(formContainer.getElementsByClassName('customFormItem')).find(
          item => item.id === formItemId && item.closest('.formContainer') === formContainer,
        );
      ele && ele.scrollIntoView({ block: 'center' });
    }

    // 所有报错附属标签页
    const tabErrorControls = data
      .filter(d => _.find(totalErrors, t => t.controlId === d.controlId) && d.sectionId)
      .map(t => _.find(data, d => d.controlId === t.sectionId))
      .filter((control): control is FormControl => control !== undefined)
      .sort((a, b) => (a.row ?? NaN) - (b.row ?? NaN));

    if (!!tabErrorControls.length && !_.find(tabErrorControls, t => t.controlId === activeTabControlId)) {
      const tempId = _.get(tabErrorControls, '0.controlId');
      updateActiveTabControlIdAction(dispatch, tempId);
      if (_.isFunction(tabControlProp.handleSectionClick)) {
        tabControlProp.handleSectionClick(tempId);
      }
    }
  }

  if (hasRuleError && !silent && !ignoreDialog) {
    newErrorDialog(errors, options);
  }

  let error;

  if (hasError) {
    if (!ignoreAlert && !silent) alert(_l('请正确填写记录'), 3);
    error = true;
  } else if ($('.recordInfoForm,.formMain').find('.fileUpdateLoading').length) {
    alert(_l('附件正在上传，请稍后'), 3);
    error = true;
  } else if (hasRuleError) {
    error = true;
  }

  return { data: list, fullData: data, updateControlIds, hasError, hasRuleError, error, ids };
};

/**
 * 表单提交数据
 */
export const submitFormDataAction = (
  dispatch: StoreDispatch,
  {
    props,
    getState,
    options,
    dataFormat,
    updateSubmitBegin,
    getSubmitBegin,
    getControlRefs,
    getFormContainer,
    newErrorDialog,
  }: StoreOperation & { updateSubmitBegin: (value: boolean) => void },
) => {
  if (!dataFormat) return;

  const { loadingItems, rules } = getState();
  updateSubmitBegin(true);
  const { from, entityName = _l('记录') } = props;
  const submitSave = options?.['onRecordSave'] as StoreProps['onSave'];
  const onSave = typeof submitSave === 'function' ? submitSave : props.onSave;
  const { data, updateControlIds, error, ids } = getSubmitDataAction(dispatch, {
    props,
    getState,
    options,
    dataFormat,
    getSubmitBegin,
    getControlRefs,
    getFormContainer,
    newErrorDialog,
  });

  if (!error && _.some(Object.values(loadingItems), i => i)) {
    return;
  }

  if (!onSave) {
    updateSubmitBegin(false);
    return;
  }
  onSave(error, {
    data,
    updateControlIds,
    isQuickUpdateCheck: options?.['isQuickUpdateCheck'],
    alertLockError: () => {
      const { ruleItems = [] } = _.find(rules, r => r.type === 2) || {};
      const message = _.get(ruleItems, '0.message');
      alert(_l('%0已锁定，无法保存%1', entityName, message ? `（${message}）` : ''), 3);
    },
    handleRuleError: badData => {
      badData.forEach(itemBadData => {
        const [rowId, ruleId, controlId] = (itemBadData || '').split(':').reverse();
        const control = _.find(data, d => d.controlId === controlId);

        if (control && control.type === 34) {
          const state = control.store && control.store.getState();
          const ruleError = getRuleErrorInfo(_.get(state, 'base.worksheetInfo.rules'), [[ruleId, rowId].join(':')]);
          ruleError.forEach(ruleErrorItem => {
            if (_.get(ruleErrorItem, 'errorInfo.0.errorMessage')) {
              const error = {
                [`${rowId}-${_.get(ruleErrorItem, 'errorInfo.0.controlId')}`]: _.get(
                  ruleErrorItem,
                  'errorInfo.0.errorMessage',
                ),
              };

              if (!isEmpty(error)) {
                dataFormat.callStore(
                  { fnName: 'dispatch', controlId: controlId },
                  {
                    type: 'UPDATE_CELL_ERRORS',
                    value: error,
                  },
                );
              }
            }
          });
        }
      });
      let totalRuleError = getRuleErrorInfo(rules, badData)
        .reduce<FormError[]>((total, its) => {
          return total.concat(its.errorInfo);
        }, [])
        .filter(i => _.find(data, d => d.controlId === i.controlId));
      const hideControlErrors = totalRuleError.filter(
        i =>
          !controlState(
            _.find(data, d => d.controlId === i.controlId),
            from,
          ).visible,
      );

      // 后端校验隐藏字段报错
      if (hideControlErrors.length > 0) {
        newErrorDialog(hideControlErrors, options);
      }

      // 过滤掉子表报错、ids：不需校验的字段合集
      totalRuleError = totalRuleError.filter(it => _.includes(ids, it.controlId));
      updateErrorItemsAction(dispatch, totalRuleError);
    },
    // 接口报错
    handleServiceError: badData => {
      const { serviceError, hideControlErrors } = getServiceError(badData, data, from);

      // 后端校验隐藏字段报错
      if (hideControlErrors.length > 0) {
        void errorDialog(hideControlErrors).catch(console.error);
      }

      updateErrorItemsAction(dispatch, serviceError);
      alert(_l('记录提交失败：有必填字段未填写'), 2);
    },
  });
  updateSubmitBegin(false);
};

/**
 * 组件onChange方法
 * searchByChange: api查询被动赋值引起的工作表查询，文本类按失焦处理
 */
export const handleChangeAction = (
  dispatch: StoreDispatch,
  {
    props,
    getState,
    dataFormat,
    value,
    cid,
    item,
    updateChangeStatus = () => {},
    onChangeEnhance = () => {},
    searchByChange = true,
  }: {
    props: StoreProps;
    getState: () => FormStoreState;
    dataFormat: FormDataFormat;
    value: unknown;
    cid?: string;
    item: FormControl;
    updateChangeStatus?: (value: boolean) => void;
    onChangeEnhance?: OnChangeEnhance;
    searchByChange?: boolean;
  },
) => {
  const { uniqueErrorItems } = getState();
  const { onWidgetChange = () => {}, onManualWidgetChange = () => {} } = props;
  let disabledRuleSet = false;

  if (item.type === 34) {
    disabledRuleSet =
      value !== null && typeof value === 'object' && 'disabledRuleSet' in value && value.disabledRuleSet === true;
  }

  if (searchByChange) {
    // 手动更改表单
    onManualWidgetChange();
  }

  if (!_.get(value, 'rows')) {
    onWidgetChange();
  }

  if (item.value !== value || cid !== item.controlId || _.get(value, 'isFormTable')) {
    if (_.get(value, 'isFormTable')) {
      value = value !== null && typeof value === 'object' && 'value' in value ? value.value : undefined;
    }

    dataFormat.updateDataSource({
      controlId: cid,
      value,
      removeUniqueItem: id => {
        _.remove(uniqueErrorItems, o => o.controlId === id && o.errorType === FORM_ERROR_TYPE.UNIQUE);
      },
      searchByChange: searchByChange,
    });

    getFilterDataByRuleAction(dispatch, {
      props,
      dataFormat,
      getState,
      disabledRuleSet,
    });

    const newErrorItems = dataFormat.getErrorControls();
    updateErrorItemsAction(
      dispatch,
      newErrorItems.map(item =>
        item.controlId === cid && item.errorType === FORM_ERROR_TYPE.RULE_REQUIRED
          ? Object.assign({}, item, { showError: !!checkRequired({ ...item, value }) })
          : item,
      ),
    );

    const ids = dataFormat.getUpdateControlIds();

    if (ids.length) {
      onChangeEnhance(dataFormat.getDataSource(), ids, { controlId: cid });
      updateChangeStatus(true);
    }
  }
};

/**
 * 自定义事件
 */
export const triggerCustomEventAction = (
  dispatch: StoreDispatch,
  { params, props, getState, dataFormat, updateRenderData, handleChange, isCurrent = () => true }:
    TriggerEventAction & { isCurrent?: () => boolean },
) => {
  const { systemControlData = [], handleEventPermission = () => {}, from, tabControlProp = {} } = props;
  const { searchConfig = [], renderData = [] } = getState();
  const replaceData = params.newItem ? [...systemControlData, params.newItem] : systemControlData;

  const customProps = {
    ...params,
    ..._.pick(props, ['from', 'recordId', 'projectId', 'worksheetId', 'appId', 'isRecordLock']),
    formData: mergeFormDataWidthSystem(dataFormat.getDataSource(), replaceData), // 合并系统字段和最新变更字段值
    renderData,
    searchConfig: searchConfig.filter(i => i['eventType'] === 1),
    checkRuleValidator: (controlId: string | undefined, errorType: string, errorMessage: string | undefined) => {
      dataFormat.setErrorControl(controlId, errorType, errorMessage);
    },
    checkEventComplete: (eventLoading: Record<string, boolean>) => {
      updateLoadingItemsAction(dispatch, { ...eventLoading });
    },
    setErrorItems: () => {},
    setRenderData: () => {
      updateRenderData();
      handleEventPermission();
    },
    handleChange: (value: unknown, cid?: string, item?: FormControl, searchByChange?: boolean) => {
      handleChange(value, cid, item, searchByChange);
    },
    handleActiveTab: (id: string) => {
      const curControl = _.find(renderData, r => r.controlId === id);

      if (
        curControl &&
        controlState(curControl, from).visible &&
        !(_.includes([FROM.PUBLIC_ADD, FROM.PUBLIC_EDIT], from) && _.includes([29, 51], curControl.type))
      ) {
        updateActiveTabControlIdAction(dispatch, id);
        if (_.isFunction(tabControlProp.handleSectionClick)) {
          tabControlProp.handleSectionClick(id);
        }
      }
    },
  };
  dispatchCustomEvents(customProps, async event => {
    // Stored event protocol: custom-function filter (4) or set-value action (5) with a function item (1).
    const usesFunction = event.eventActions?.some(({ filters, actions }) =>
      filters?.some(filter => filter.valueType === '4') ||
      actions?.some(action => action.actionType === '5' && action.actionItems?.some(item => item.type === '1')),
    );
    const { runCustomEvent } = await import('../core/customEvent');
    if (usesFunction && isCurrent()) await prepareDefaultValueExecutor();
    if (isCurrent()) await runCustomEvent(customProps, event);
  }, dispatch);
};

/**
 * 验证唯一值
 */
export const checkControlUniqueAction = (
  dispatch: StoreDispatch,
  {
    props,
    getState,
    controlId,
    controlType,
    controlValue,
  }: {
    props: StoreProps;
    getState: () => FormStoreState;
    controlId?: string;
    controlType?: number | undefined;
    controlValue: string;
  },
) => {
  if (controlId === undefined) return;
  const { uniqueErrorItems } = getState();
  const { worksheetId, recordId, checkCellUnique, onError = () => {} } = props;

  if (_.isFunction(checkCellUnique)) {
    if (checkCellUnique(controlId, controlValue)) {
      _.remove(uniqueErrorItems, item => item.controlId === controlId && item.errorType === FORM_ERROR_TYPE.UNIQUE);
    } else {
      uniqueErrorItems.push({
        controlId,
        errorType: FORM_ERROR_TYPE.UNIQUE,
        showError: true,
      });
    }

    updateUniqueErrorItemsAction(dispatch, uniqueErrorItems);
    return;
  }

  updateLoadingItemsAction(dispatch, { [controlId]: true });

  sheetAjax
    .checkFieldUnique({
      worksheetId,
      controlId,
      controlType,
      controlValue: formatControlValue(controlValue, controlType),
    })
    .then(res => {
      const isError = !res.isSuccess && res.data && res.data.rowId !== recordId;

      if (isError) {
        uniqueErrorItems.push({
          controlId,
          errorType: FORM_ERROR_TYPE.UNIQUE,
          showError: true,
        });
        onError();
      } else if (res.isSuccess) {
        _.remove(uniqueErrorItems, item => item.controlId === controlId && item.errorType === FORM_ERROR_TYPE.UNIQUE);
      }

      updateUniqueErrorItemsAction(dispatch, uniqueErrorItems);
    })
    .catch(() => {
      onError();
    })
    .finally(() => {
      updateLoadingItemsAction(dispatch, { [controlId]: false });
    });
};
