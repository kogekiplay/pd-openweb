import React, {
  createContext,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import RecordInfoContext from 'src/pages/worksheet/common/recordInfo/RecordInfoContext';
import { browserIsMobile } from 'src/utils/common';
import type { SubListStore } from 'src/utils/controlTypes';
import { FORM_ERROR_TYPE } from './core/config';
import DataFormat, { needsDataFormatPreparation, prepareDataFormat } from './core/DataFormatBase';
import { commonDefaultProps, commonPropTypes } from './core/formPropTypes';
import { destroyMapLocation, retainMapLocation } from './core/mapUtils';
import type { FormControl, FormError } from './core/types';
import { useFormEventManager } from './core/useFormEventManager';
import { loadFormIntegrationSdk } from 'src/utils/platform/browser/formIntegrationSdk';
import { fixWeixinInputBlurScroll } from './MobileForm/tools/utils';
import retryableFormWidget from './retryableFormWidget';
import {
  checkControlUniqueAction,
  getConfigAction,
  getFilterDataByRuleAction,
  getSubmitDataAction,
  handleChangeAction,
  submitFormDataAction,
  triggerCustomEventAction,
  updateActiveTabControlIdAction,
  updateConfigLockAction,
  updateErrorItemsAction,
  updateErrorStateAction,
  updateLoadingItemsAction,
  updateRulesLoadingAction,
  updateUniqueErrorItemsAction,
} from './store/actions';
import type { EntranceContextValue, EntranceProps, EntranceRef } from './store/entranceTypes';
import { initialState, reducer } from './store/reducers';
import type { CustomEventParams, StoreRuleOptions } from './store/types';
import './index.less';

export const EntranceContext = createContext<EntranceContextValue | undefined>(undefined);
export const useFormStore = () => {
  const context = useContext(EntranceContext);

  if (!context) {
    throw new Error('useFormStore must be used within a EntranceContext');
  }

  return context;
};

const isMobile = browserIsMobile();
const LoadableMobileForm = retryableFormWidget(() => import('./MobileForm'));
const LoadableDesktopForm = retryableFormWidget(() => import('./DesktopForm'));
const WidgetsVerifyCode = retryableFormWidget(() => import('./components/WidgetsVerifyCode'));
const Form = React.forwardRef<EntranceRef, EntranceProps>((componentProps, ref) => {
  const initialProps: EntranceProps = {};
  const props: EntranceProps = _.defaults(initialProps, componentProps, commonDefaultProps);
  const recordInfoContext = useContext(RecordInfoContext);
  const workflowInstanceId = _.get(recordInfoContext, 'recordBaseInfo.instanceId');
  const workflowWorkId = _.get(recordInfoContext, 'recordBaseInfo.workId');
  const originalControlProps = props.controlProps;
  const controlProps = useMemo(() => {
    if (isMobile || !(workflowInstanceId || workflowWorkId)) return originalControlProps;

    // Flow identifiers belong to controls; preserve the form event isolation instanceId.
    return { ...originalControlProps, instanceId: workflowInstanceId, workId: workflowWorkId };
  }, [originalControlProps, workflowInstanceId, workflowWorkId]);
  const dataFormat = useRef<DataFormat | null>(null);
  const abortController = useRef(new AbortController());
  const controlRefs = useRef({});
  const storeCenter = useRef<Record<string, SubListStore>>({});
  const changeStatus = useRef(false);
  const submitBegin = useRef(false);
  const pendingSubmitOptions = useRef<StoreRuleOptions | undefined>(undefined);
  const configVersion = useRef(0);
  const readyConfigVersion = useRef<number | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement | null>(null); // 专门用于获取真实DOM的ref

  const firstRenderMap = useRef({
    flag: true,
    worksheetId: true,
    recordId: true,
  });
  const [state, dispatch] = useReducer(reducer, {
    ...initialState,
    rules: props.rules || [],
    rulesLoading: !props.disableRules && !props.rules,
    searchConfig: props.searchConfig || [],
  });
  const stateRef = useRef(state);
  const Component = isMobile ? LoadableMobileForm : LoadableDesktopForm; // 定义 getState 方法，始终返回最新 state

  const getState = () => stateRef.current;
  /**
   * 规则筛选数据
   */

  const getFilterDataByRule = (isInit = false) => {
    if (!dataFormat.current) return;
    getFilterDataByRuleAction(dispatch, {
      props,
      dataFormat: dataFormat.current,
      getState,
      isInit,
      updateChangeStatus: bool => {
        changeStatus.current = bool;
      },
      onChangeEnhance,
    });
  };
  /**
   * 获取配置（业务规则 || 查询配置）
   */

  const getConfig = ({
    getRules,
    getSearchConfig,
  }: {
    getRules?: boolean | undefined;
    getSearchConfig?: boolean | undefined;
  }) => {
    const version = ++configVersion.current;
    updateConfigLockAction(dispatch, false);
    void getConfigAction(dispatch, {
      props,
      getRules,
      getSearchConfig,
      isCurrent: () => version === configVersion.current,
      onReady: () => { readyConfigVersion.current = version; },
    });
  };
  /**
   * 更新error显示状态
   */

  const updateErrorState = (isShow: boolean, controlId: string) => {
    updateErrorStateAction(dispatch, {
      getState,
      isShow,
      controlId,
    });
  };

  const getSubmitData = (options?: StoreRuleOptions) => {
    if (!dataFormat.current) return undefined;
    return getSubmitDataAction(dispatch, {
      props,
      getState,
      options,
      dataFormat: dataFormat.current,
      getSubmitBegin: () => submitBegin.current,
      getControlRefs: () => controlRefs.current,
      getFormContainer: () => containerRef.current,
      newErrorDialog,
    });
  };
  /**
   * 表单提交数据
   */

  const submitFormData = (options?: StoreRuleOptions) => {
    if (!dataFormat.current) return false;
    pendingSubmitOptions.current = options;
    submitFormDataAction(dispatch, {
      props,
      getState,
      options,
      dataFormat: dataFormat.current,
      updateSubmitBegin: bool => {
        submitBegin.current = bool;
        if (!bool) pendingSubmitOptions.current = undefined;
      },
      getSubmitBegin: () => submitBegin.current,
      getControlRefs: () => controlRefs.current,
      getFormContainer: () => containerRef.current,
      newErrorDialog,
    });
    return undefined;
  };
  /**
   * 组件onChange方法
   */

  const handleChange = (value: unknown, cid?: string, item?: FormControl, searchByChange = true) => {
    if (!dataFormat.current || !item || cid === undefined) return;
    handleChangeAction(dispatch, {
      props,
      getState,
      dataFormat: dataFormat.current,
      value,
      cid,
      item,
      updateChangeStatus: bool => {
        changeStatus.current = bool;
      },
      onChangeEnhance,
      searchByChange,
    });
  };

  const updateErrorItems = (items: FormError[]) => {
    updateErrorItemsAction(dispatch, items);
  };

  const updateUniqueErrorItems = (items: FormError[]) => {
    updateUniqueErrorItemsAction(dispatch, items);
  };

  const updateRulesLoading = (loading: boolean) => {
    updateRulesLoadingAction(dispatch, loading);
  };

  const setActiveTabControlId = (id: string | undefined) => {
    updateActiveTabControlIdAction(dispatch, id);
  };

  const updateLoadingItems = (items: Record<string, boolean>) => {
    updateLoadingItemsAction(dispatch, items);
  };
  /**
   * 提交的时唯一值错误
   */

  const uniqueErrorUpdate = (uniqueErrorIds: string[]) => {
    const { uniqueErrorItems } = getState();
    alert(_l('记录提交失败：数据重复'), 2);
    (uniqueErrorIds || []).forEach((controlId: string) => {
      if (
        !_.find(uniqueErrorItems, item => item.controlId === controlId && item.errorType === FORM_ERROR_TYPE.UNIQUE)
      ) {
        uniqueErrorItems.push({
          controlId,
          errorType: FORM_ERROR_TYPE.UNIQUE,
          showError: true,
        });
        updateUniqueErrorItems(uniqueErrorItems);
      }
    });
  };
  /**
   * 更新渲染数据
   */

  const updateRenderData = () => {
    if (!dataFormat.current) return;
    const newErrorItems = dataFormat.current.getErrorControls();
    const { errorItems = [] } = state;
    getFilterDataByRule();
    if (newErrorItems.length !== errorItems.length) updateErrorItems(newErrorItems);
  };

  const triggerCustomEvent = (params: CustomEventParams) => {
    if (!dataFormat.current) return;
    const version = configVersion.current;
    triggerCustomEventAction(dispatch, {
      isCurrent: () => version === configVersion.current,
      params,
      props,
      getState,
      dataFormat: dataFormat.current,
      updateRenderData,
      handleChange,
    });
  };

  const checkControlUnique = (controlId: string, controlType: number | undefined, controlValue: string) => {
    checkControlUniqueAction(dispatch, {
      props,
      getState,
      controlId,
      controlType,
      controlValue,
    });
  };

  const getWorkflowParams = () => {
    const { mobileApprovalRecordInfo = {} } = props;
    const { instanceId, workId } = browserIsMobile()
      ? mobileApprovalRecordInfo
      : _.get(recordInfoContext, 'recordBaseInfo') || {};
    return {
      instanceId,
      workId,
    };
  };

  const onChangeEnhance = (dataSource: FormControl[], controlIds: string[], obj: unknown) => {
    props.onChange?.(dataSource, controlIds, obj);
  };
  /**
   * 初始化数据
   */

  const initSourceAction = (data: FormControl[] = [], disabled: boolean | undefined, reInit = false) => {
    const {
      appId,
      isCharge,
      isCreate,
      projectId,
      worksheetId,
      initSource,
      recordId,
      recordCreateTime,
      from,
      onFormDataReady = () => {},
      masterRecordRowId,
      ignoreLock,
      verifyAllControls,
      loadRowsWhenChildTableStoreCreated,
      controlProps = {},
    } = props;
    const { rules, searchConfig } = state;
    const { instanceId, workId } = getWorkflowParams();
    dataFormat.current = new DataFormat({
      setSubListStore: true,
      isCharge,
      projectId,
      appId,
      worksheetId,
      recordId,
      data: data.map(c => ({ ...c, ...controlProps })),
      isCreate: _.isUndefined(isCreate) ? initSource || !recordId : isCreate,
      disabled,
      recordCreateTime,
      masterRecordRowId,
      ignoreLock,
      rules,
      from,
      instanceId,
      workId,
      verifyAllControls,
      abortController: abortController.current,
      storeCenter: storeCenter.current,
      embedData: { ..._.pick(props, ['projectId', 'appId', 'groupId', 'worksheetId', 'recordId', 'viewId']) },
      searchConfig: (searchConfig || []).filter(i => !i['eventType']),
      loadRowsWhenChildTableStoreCreated,
      updateLoadingItems: loadingItems => {
        updateLoadingItems({ ...loadingItems });
      },
      activeTrigger: () => {
        if (!changeStatus.current && dataFormat.current) {
          onChangeEnhance(dataFormat.current.getDataSource(), dataFormat.current.getUpdateControlIds(), {
            noSaveTemp: true,
          });
          changeStatus.current = true;
        }
      },
      onAsyncChange: changes => {
        const currentDataFormat = dataFormat.current;
        if (!currentDataFormat) return;
        const { controlId, controlIds } = changes;

        if (isMobile) {
          // H5 子表行详情依赖原始异步回填值重放 DataFormat，避免 getDataSource 快照未包含最新 sourcevalue。
          onChangeEnhance(currentDataFormat.getDataSource(), controlIds || [controlId], {
            isAsyncChange: true,
            asyncChanges: changes,
          });
        } else {
          onChangeEnhance(currentDataFormat.getDataSource(), [controlId], {
            isAsyncChange: true,
          });
        }

        changeStatus.current = true;
        getFilterDataByRule();
        updateErrorItems(currentDataFormat.getErrorControls()); // updateLoadingItems({ ...state.loadingItems });
      },
    });
    getFilterDataByRule(true);
    updateErrorItems(
      dataFormat.current.getErrorControls().map(item => ({
        ...item,
        showError: reInit ? false : 'reInit' in item && typeof item.reInit === 'boolean' ? item.reInit : undefined,
      })),
    );
    updateUniqueErrorItems([]);
    updateRulesLoading(false);
    changeStatus.current = !reInit;
    onFormDataReady(dataFormat.current);
  };
  /**
   * 渲染短信验证码
   */

  const renderVerifyCode = (item: FormControl) => {
    const { controlId, type } = item;
    const { smsVerificationFiled, smsVerification, worksheetId } = props;

    if (window.isPublicWorksheet && smsVerification && type === 3 && smsVerificationFiled === controlId && item.value) {
      return (
        <WidgetsVerifyCode
          {...item}
          verifyCode={state.verifyCode}
          worksheetId={worksheetId}
          handleChange={(code: string) =>
            dispatch({
              type: 'SET_VERIFY_CODE',
              payload: code,
            })
          }
        />
      );
    }

    return null;
  }; // 提示错误二次确认层

  /** 校验错误项：controlId 定位控件，errorMessage 是文案，ignoreErrorMessage 表示"可忽略"。 */
  type FormValidateError = {
    controlId?: string | undefined;
    errorMessage?: string | undefined;
    ignoreErrorMessage?: boolean | undefined;
  };

  // errors 必须标类型：不标的话它是隐式 any，但下面第 378 行的 _.uniqBy 在装上
  // @types/lodash 后会【反向约束】它 —— TS 把 errors 推成字符串数组，于是
  // i.ignoreErrorMessage / item.errorMessage 全部报 TS2339
  // （报文里那串 charAt / charCodeAt 就是 String 的原型成员，很好认）。
  const showErrorDialog = async (errors: FormValidateError[], options?: StoreRuleOptions) => {
    const version = configVersion.current;
    const isAllIgnoreError = errors.every(i => i.ignoreErrorMessage);

    const uniqueErrors = _.uniqBy(errors, 'errorMessage');

    if (isMobile) {
      const { mobileConfirmPopupFunc } = await import('ming-ui/components/MobileConfirmPopup');
      if (version !== configVersion.current) return;
      mobileConfirmPopupFunc({
        title: _l('表单存在以下错误，请正确填写'),
        cancelText: _l('忽略，继续保存'),
        confirmText: _l('前往修改'),
        removeCancelBtn: !isAllIgnoreError,
        closeFnName: 'onConfirm',
        onConfirm: () => {},
        onCancel: () => {
          // 新建子表保存
          if (props.continueSubmit) {
            props.continueSubmit({
              ignoreDialog: true,
            });
          } else {
            submitFormData({ ...options, ignoreDialog: true });
          }
        },
        children: (
          <div className="mobileConfirmContent">
            {uniqueErrors.map((item, index) => {
              return (
                <div className="errorItem" key={`${item.controlId}-${index}`}>
                  <div className="errorIcon">
                    <Icon
                      className="Font16 mRight10"
                      icon={item.ignoreErrorMessage ? 'error_outline' : 'error1'}
                      style={{
                        color: item.ignoreErrorMessage ? 'var(--color-warning)' : 'var(--color-error)',
                      }}
                    />
                  </div>

                  <div className="flex WordBreak Font14 textPrimary">{item.errorMessage}</div>
                </div>
              );
            })}
          </div>
        ),
      });
    } else {
      const [{ default: Dialog }, { default: Tooltip }] = await Promise.all([
        import('ming-ui/components/Dialog'),
        import(/* webpackChunkName: "form-tooltip" */ 'ming-ui/antd-components/Tooltip'),
      ]);
      if (version !== configVersion.current) return;
      Dialog.confirm({
        className: 'newRuleErrorMsgDialog',
        title: <span className="Bold Font17">{_l('表单存在以下错误，请正确填写')}</span>,
        okText: _l('前往修改'),
        cancelText: _l('忽略，继续保存'),
        description: (
          <div>
            {uniqueErrors.map((item, index) => {
              return (
                <div key={index} className="errorItem">
                  <Tooltip
                    title={item.ignoreErrorMessage ? _l('非强制校验，可选择忽略') : _l('必须修改正确后才能保存')}
                    placement="bottomLeft"
                    align={{
                      offset: [-12, 0],
                    }}
                  >
                    <Icon
                      className="Font16 pointer"
                      icon={item.ignoreErrorMessage ? 'error_outline' : 'error1'}
                      style={{
                        color: item.ignoreErrorMessage ? 'var(--color-warning)' : 'var(--color-error)',
                      }}
                    />
                  </Tooltip>

                  <div className="flex WordBreak Font14 textPrimary">{item.errorMessage}</div>
                </div>
              );
            })}
          </div>
        ),
        removeCancelBtn: !isAllIgnoreError,
        onlyClose: true,
        onOk: () => {},
        onCancel: () => {
          submitFormData({ ...options, ignoreDialog: true });
        },
      });
    }
  };

  const newErrorDialog = (errors: FormValidateError[], options?: StoreRuleOptions) => {
    void showErrorDialog(errors, options).catch(() => alert(_l('加载失败，请重试'), 2));
  };

  const setLoadingInfo = (key: string, status: boolean) => {
    if (!dataFormat.current) return;
    dataFormat.current.loadingInfo[key] = status;
    updateLoadingItems({ ...dataFormat.current.loadingInfo });
  }; // 初始化数据

  useLayoutEffect(() => () => {
    configVersion.current++;
  }, [props.appId, props.worksheetId]);

  useLayoutEffect(() => () => {
    submitBegin.current = false;
    pendingSubmitOptions.current = undefined;
  }, [props.appId, props.worksheetId, props.recordId]);

  useEffect(() => {
    const { rulesLoading, searchConfig } = state;
    const { data, disabled, isWorksheetQuery } = props;

    if (!rulesLoading && !isWorksheetQuery) {
      initSourceAction(data, disabled);
    } else if (rulesLoading || (isWorksheetQuery && searchConfig && !(searchConfig || []).length)) {
      getConfig({
        getRules: rulesLoading,
        getSearchConfig: isWorksheetQuery && !(searchConfig || []).length,
      });
    }

    if (window.isWeiXin) {
      $(document).on('blur.weixinInputBlurScroll', '.customMobileFormContainer input', fixWeixinInputBlurScroll);
    }

    loadFormIntegrationSdk();
    return () => {
      $(document).off('blur.weixinInputBlurScroll', '.customMobileFormContainer input', fixWeixinInputBlurScroll);
    };
  }, []);

  useEffect(() => {
    retainMapLocation();

    return () => {
      abortController.current.abort();
      destroyMapLocation();
    };
  }, []);

  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]); // 监听 是否执行getConfig，如果执行，则等待配置加载完再初始化数据

  useEffect(() => {
    if (state.rules && state.searchConfig && state.configLock && readyConfigVersion.current === configVersion.current) {
      initSourceAction(props.data, props.disabled);
      updateConfigLockAction(dispatch, false);
    }
  }, [state.rules, state.searchConfig, state.configLock]);
  useEffect(() => {
    if (Object.values(state.loadingItems).every(i => !i) && submitBegin.current) {
      submitFormData(pendingSubmitOptions.current);
    }
  }, [state.loadingItems, state.renderData]); // 监听 flag 和 data.length

  useEffect(() => {
    if (firstRenderMap.current.flag) {
      firstRenderMap.current.flag = false;
      return;
    }

    initSourceAction(props.data, props.disabled, true);
  }, [props.flag, (props.data || []).length, props.disabled, props.isRecordLock]); // 监听 worksheetId

  useEffect(() => {
    if (firstRenderMap.current.worksheetId) {
      firstRenderMap.current.worksheetId = false;
      return;
    }

    getConfig({
      getRules: true,
      getSearchConfig: true,
    });
  }, [props.appId, props.worksheetId]); // 监听 recordId

  useEffect(() => {
    if (firstRenderMap.current.recordId) {
      firstRenderMap.current.recordId = false;
      return;
    }

    storeCenter.current = {};
  }, [props.recordId]); // 暴露方法

  useImperativeHandle(ref, () => ({
    uniqueErrorUpdate,
    submitFormData,
    getSubmitData,
    handleChange,
    triggerCustomEvent,
    getFilterDataByRule,
    setActiveTabControlId,
    updateRenderData,
    dataFormat: dataFormat.current,
    state,
  })); // 使用表单事件管理器

  const widgetEventProps = useFormEventManager({
    containerRef,
    stateRef,
    from: props.from,
    disabledTabs: props.disabledTabs,
    disabledChildTableCheck: props.disabledChildTableCheck,
    flag: props.flag,
  });
  return (
    <EntranceContext.Provider
      value={{
        state,
        dispatch,
      }}
    >
      <div className="h100 w100 formContainer" ref={containerRef}>
        <Component
          {...props}
          {...state}
          {...widgetEventProps}
          controlProps={controlProps}
          controlRefs={controlRefs}
          dataFormat={dataFormat}
          checkControlUnique={checkControlUnique}
          submitFormData={submitFormData}
          renderVerifyCode={renderVerifyCode}
          setActiveTabControlId={setActiveTabControlId}
          updateErrorState={updateErrorState}
          handleChange={handleChange}
          triggerCustomEvent={triggerCustomEvent}
          setLoadingInfo={setLoadingInfo}
          updateRenderData={updateRenderData}
        />
      </div>
    </EntranceContext.Provider>
  );
});
const Entrance = React.forwardRef<EntranceRef, EntranceProps>((props: EntranceProps, ref) => {
  const controls = useMemo(
    () => props.controlProps ? props.data?.map(control => ({ ...control, ...props.controlProps })) : props.data,
    [props.data, props.controlProps],
  );
  const rules = props.rules;
  const [preparation, setPreparation] = useState<{
    controls: typeof controls;
    rules: typeof rules;
    status: 'ready' | 'failed';
  }>();
  const [attempt, setAttempt] = useState(0);
  const needsPreparation = needsDataFormatPreparation(controls, rules);

  useEffect(() => {
    if (!needsPreparation) return undefined;
    let active = true;
    Promise.resolve(prepareDataFormat(controls, rules)).then(
      () => { if (active) setPreparation({ controls, rules, status: 'ready' }); },
      () => { if (active) setPreparation({ controls, rules, status: 'failed' }); },
    );
    return () => { active = false; };
  }, [controls, rules, needsPreparation, attempt]);

  if (needsPreparation && preparation?.status === 'failed' && preparation.controls === controls && preparation.rules === rules) {
    return (
      <div role="alert">
        <button type="button" onClick={() => { setPreparation(undefined); setAttempt(value => value + 1); }}>
          {_l('加载失败，点击重试')}
        </button>
      </div>
    );
  }
  if (needsPreparation) return <div aria-busy="true" />;
  return <Form {...props} ref={ref} />;
});

Entrance.propTypes = { ...commonPropTypes };
export default Entrance;
