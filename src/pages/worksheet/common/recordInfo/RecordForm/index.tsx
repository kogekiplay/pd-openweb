import React, { Fragment, useContext, useEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { useMeasure } from 'react-use';
import cx from 'classnames';
import _, { get } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, ScrollView, Skeleton } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import type { ScrollViewHandle } from 'ming-ui/components/ScrollView';
import DragMask from 'worksheet/common/DragMask';
import { RECORD_INFO_FROM } from 'worksheet/constants/enum';
import ViewContext from 'worksheet/views/ViewContext';
import CustomFields from 'src/components/Form';
import SectionTableNav from 'src/components/Form/components/SectionTableNav';
import { updateRulesData } from 'src/components/Form/core/formUtils/updateRulesData';
import { getControlsByTab, isPublicLink } from 'src/components/Form/core/utils';
import retryableComponent from 'src/utils/retryableComponent';
import { browserIsMobile } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import Abnormal from './Abnormal';
import FormHeader from './FormHeader';
import FormSection, { getDefaultIsUnfold } from './FormSection';

const RecordPay = retryableComponent(() => import('src/components/RecordPay'));
const FormCover = retryableComponent(() => import(/* webpackChunkName: "record-form-cover" */ './FormCover'));

/* RecordForm 往下透传给关联记录表格 / 下拉的上下文。原先是 React.createContext() 一个参数都没给，
   类型成了 Context<unknown>，消费方的解构在 strictFunctionTypes 下全部报错。
   字段按 Provider 实际给的（{ width, recordbase, iseditting, isMingoCreate }）与消费方实际读的对齐：
   width 来自 useMeasure()；recordbase 里消费方读 recordTitle / instanceId / workId。
   默认值仍是 undefined（与原先不传参完全一致），不在 Provider 下时消费方各自有 = {} / || {} 兜底。 */
export interface RecordFormContextValue {
  width?: number;
  recordbase?: { recordTitle?: string; instanceId?: string; workId?: string; [key: string]: unknown };
  iseditting?: boolean;
  isMingoCreate?: boolean;
}
export const RecordFormContext = React.createContext<RecordFormContextValue | undefined>(undefined);

// 编辑态且不分栏时外面包一层 ScrollView，否则不包。原来写成 Con = 条件 ? ScrollView : Fragment 再统一传 props，
// 类型上只能按两者都得接受来查 —— Fragment 接不住那组滚动属性。拆成一个组件在里面分支，ref 在 React 19 里是普通 prop，原样交给 ScrollView
function FormScrollWrap({
  scrollable,
  children,
  ...scrollProps
}: { scrollable: boolean; children?: ReactNode } & ComponentPropsWithRef<typeof ScrollView>) {
  return scrollable ? <ScrollView {...scrollProps}>{children}</ScrollView> : <Fragment>{children}</Fragment>;
}

const ShadowCon = styled.div`
  width: 100%;
  position: absolute;
  left: 0;
  top: -6px;
  overflow: hidden;
`;

const HIDDEN_CONTROL_IDS = ['rowid'];
const NOT_LOGIN_HIDDEN_TYPES = [26, 27, 21, 48];

const Shadow = styled.div`
  margin-top: 6px;
  height: 6px;
  box-shadow: var(--shadow-md);
`;

const FixedCon = styled.div`
  z-index: -1;
  padding: 0px var(--space-6);
  position: absolute;
  bottom: 0px;
  width: 100%;
  background: var(--color-background-primary);
`;

const Bottom = styled.div`
  height: 48px;
`;

const StickyBar = styled.div`
  cursor: pointer;
  position: sticky;
  margin-top: -32px;
  transition: 0.2s ease;
  left: 0px;
  top: 0px;
  right: 10px;
  padding: 0 14px 0 var(--space-6);
  opacity: 0;
  transform: translateY(-32px);
  z-index: 3;
  font-size: var(--font-xs);
  color: var(--color-text-title);
  line-height: 32px;
  display: flex;
  background-color: var(--color-background-primary);
  cursor: pinter;
  .title {
    color: var(--color-text-secondary);
  }
  .splitter {
    color: var(--color-text-secondary);
    margin: 0 6px;
  }
  .content {
    flex: 1;
    font-weight: bold;
  }
  &#stickyBarActive {
    opacity: 1;
    transform: translateY(0px);
  }
`;

const LockWrap = styled.div`
  padding: 0px var(--space-8) var(--space-4) var(--space-8);
  .lockContent {
    display: flex;
    align-items: center;
    border-left: 3px solid var(--color-border-primary);
    .lockIcon {
      font-size: var(--font-lg);
      color: var(--color-text-secondary);
      &:hover {
        ${props => (props.isAdmin ? 'cursor: pointer;color:var(--color-primary-text);' : '')}
      }
      i {
        margin: 0 var(--space-3);
      }
    }
  }
`;

const Div = styled.div``;

function getTopHeight() {
  let height = Number(localStorage.getItem('recordinfoSplitHeight'));

  if (height > window.innerHeight - 140) {
    height = window.innerHeight - 140;
  }

  return height;
}

function mergeTabData(tabData: FormControl[] = [], eventData: FormControl[] = [], dealFrom: number) {
  const fieldById = new Map<string, FormControl>();
  const visibleSections = new Set<string>();
  const sections = new Set(
    tabData.filter(tab => tab.type === 52 && tab.controlId !== 'detail').map(tab => tab.controlId),
  );
  for (const field of eventData) {
    if (!fieldById.has(field.controlId)) fieldById.set(field.controlId, field);
    if (
      field.sectionId &&
      sections.has(field.sectionId) &&
      !visibleSections.has(field.sectionId) &&
      controlState(field, dealFrom).visible &&
      !field.hidden
    ) {
      visibleSections.add(field.sectionId);
    }
  }

  return tabData
    .filter(tab => tab.type !== 52 || tab.controlId === 'detail' || visibleSections.has(tab.controlId))
    .map(tab => ({ ...tab, fieldPermission: fieldById.get(tab.controlId)?.fieldPermission }))
    .filter(tab => controlState(tab, dealFrom).visible && !tab.hidden);
}

function RecordForm(props) {
  const {
    formWidth,
    iseditting,
    ignoreLock,
    isRecordLock,
    hideFormHeader,
    type = 'edit',
    loading,
    from,
    isDraft,
    isMingoCreate = false,
    formFlag,
    abnormal,
    isLock,
    recordbase,
    maskinfo,
    controlProps = {},
    recordinfo = {},
    filledByAiMap = {},
    relateRecordData,
    view = {},
    showError,
    sheetSwitchPermit,
    mountRef,
    updateRecordDialogOwner,
    updateRelateRecordTableCount = () => {},
    onRelateRecordsChange = () => {},
    updateWorksheetControls,
    registerCell = () => {},
    onChange,
    onSave,
    saveDraft = () => {},
    onError,
    masterRecordRowId,
    loadRowsWhenChildTableStoreCreated,
    formDidMountFlag,
    onFormDataReady = () => {},
    onWidgetChange = () => {},
    onManualWidgetChange = () => {},
    widgetStyle = {},
    renderAbnormal,
    payConfig = {},
    onUpdateFormSectionWidth = () => {},
    updateRecordLock = () => {},
    onRefresh = () => {},
  } = props;
  let { formdata = [] } = props;
  const { isSubList, worksheetId, recordId, recordTitle, allowEdit, viewId = '' } = recordbase;
  const [runtimeFormData, setRuntimeFormData] = useState({});
  const runtimeData =
    runtimeFormData.recordId === recordId && runtimeFormData.formFlag === formFlag ? runtimeFormData.data : undefined;
  const runtimeControlMap = {};

  (runtimeData || []).forEach(item => {
    runtimeControlMap[item.controlId] = item;
  });

  formdata.forEach(item => {
    // item 是记录级的副本（RecordInfo 的 tempFormData 来自 recordinfo.formData，
    // 沿途几处都是 map 出来的新对象），所以这层照旧就地写。
    item.defaultState = {
      required: item.required,
      controlPermissions: item.controlPermissions,
      fieldPermission: item.fieldPermission,
      showControls: item.showControls,
    };

    // 但 relationControls 里的对象与 redux 的 sheet.controls[i].relationControls 是【同一批】
    // —— 记录的 formData 复用了工作表模板里的关联控件。原来这里是
    //   (item.relationControls || []).forEach(c => { c.defaultState = {...} })
    // 就地写，等于在渲染期改 store。redux 3 的 createStore 默默容忍，迁到 RTK
    // configureStore 之后默认带 immutableStateInvariantMiddleware，而它是【抛错】不是警告：
    //   A state mutation was detected between dispatches, in the path
    //   'sheet.controls.1.relationControls.0.defaultState'
    // 这条没打断到关键回调，所以只表现为控制台噪音（不像 sheetList 那处会把左栏卡在骨架屏），
    // 但它是从下一次 dispatch 抛出来的，会把那次 dispatch 的调用方打断 —— 属于随时可能咬人的雷。
    //
    // 改成复制。注意要保持数组引用稳定：原来就地改时引用天然不变，这里若每次渲染都
    // 无条件 map 一个新数组，下游按引用做记忆化的地方会白白重渲染（这是记录表单的热路径）。
    // 所以只在确实需要更新时才重建 —— 第一次跑完 defaultState 就与自身字段一致了，
    // 之后除非 required / controlPermissions / fieldPermission 真的变了才会再建，
    // 与「每次渲染都按当前值重算」的旧语义等价。
    const relationControls: FormControl[] = item.relationControls;

    if (relationControls && relationControls.length) {
      const needsUpdate = relationControls.some(
        (c: FormControl) =>
          !c.defaultState ||
          c.defaultState.required !== c.required ||
          c.defaultState.controlPermissions !== c.controlPermissions ||
          c.defaultState.fieldPermission !== c.fieldPermission,
      );

      if (needsUpdate) {
        item.relationControls = relationControls.map((c: FormControl) => ({
          ...c,
          defaultState: {
            required: c.required,
            controlPermissions: c.controlPermissions,
            fieldPermission: c.fieldPermission,
          },
        }));
      }
    }
  });
  const viewContext = useContext(ViewContext);
  const dealFrom = recordId && from !== 21 ? 3 : 2;
  const getRulesData = updateRulesData({
    from: dealFrom,
    rules: recordinfo.rules,
    data: formdata.map((control: FormControl) => {
      const runtimeControl = control.controlId === undefined ? undefined : runtimeControlMap[control.controlId];

      return runtimeControl && runtimeControl.store
        ? {
            ...control,
            store: runtimeControl.store,
            value: control.type === 34 && control.value === undefined ? runtimeControl.value : control.value,
          }
        : control;
    }),
    recordId,
  })
    .filter(control => controlState(control, dealFrom).visible)
    .map(c =>
      Object.assign((!ignoreLock && isLock) || isRecordLock ? { ...c, disabled: true } : c, {
        isDraft: from === RECORD_INFO_FROM.DRAFT,
      }),
    )
    .filter(c => !c.hidden);
  const { commonData = [], tabData = [] } = getControlsByTab(getRulesData, widgetStyle, dealFrom);

  // 事件导致的显隐，分栏折叠处要控制
  const [eventData, setEventData] = useState();
  const baseTabControls = mergeTabData(tabData, getRulesData, dealFrom);
  const tabControlsWithEvent = eventData ? mergeTabData(tabData, eventData, dealFrom) : baseTabControls;
  // 事件联动触发重算时，可能出现短暂空结果，导致底部关联表格标签栏不渲染
  const tabControls = tabControlsWithEvent.length ? tabControlsWithEvent : baseTabControls;
  const defaultTabId = _.get(_.head(tabControls), 'controlId');
  const isFixedLeft = _.get(widgetStyle, 'tabposition') === '3';
  const isFixedRight = _.get(widgetStyle, 'tabposition') === '4';
  const isFixed = _.includes(['2', '3', '4'], _.get(recordinfo, 'advancedSetting.tabposition'));

  const scrollRef = useRef<ScrollViewHandle>(null);
  const customwidget = useRef<any>(undefined);
  const recordForm = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLDivElement>(null);
  const sectionTab = useRef<any>(undefined);
  const [sizeRef, { width }] = useMeasure();
  const [isSplit, setIsSplit] = useState(
    Boolean(localStorage.getItem('recordinfoSplitHeight')) && recordId && tabControls.length && !isFixed, // 分栏只对标签页底部时生效
  );
  const [formHeight, setFormHeight] = useState(0);
  const [topHeight, setTopHeight] = useState(getTopHeight());
  const [dragVisible, setDragVisible] = useState<boolean | undefined>();

  // 左右布局，非默认标签页，显示单独header
  const getActiveTabControl = (tempId?) => {
    const sectionTabId = tempId || _.get(sectionTab, 'current.activeControlId') || defaultTabId;
    return (isFixedLeft || isFixedRight) && sectionTabId !== 'detail'
      ? _.find(tabControls, t => t.controlId === sectionTabId)
      : '';
  };

  const handleSectionClick = (controlId?) => {
    const tempId = controlId || defaultTabId;

    if (isFixedLeft || isFixedRight) {
      if (tempId === _.get(customwidget, 'current.state.activeTabControlId') || !tabControls.length) return;
      customwidget && customwidget.current && customwidget.current.setActiveTabControlId(tempId);
      sectionTab && sectionTab.current && sectionTab.current.setActiveId(tempId);
      setTabHeaderControl(getActiveTabControl(tempId));

      const stickyBar = recordForm.current && recordForm.current.querySelector<HTMLElement>('.topCon .stickyBar');

      if (stickyBar) {
        stickyBar.id = tempId === 'detail' ? '' : 'stickyBarActive';
      }

      // 切换标签页，滚动条置顶，重新校验staticBar显示情况
      scrollToTable();
    }
  };

  const [tabHeaderControl, setTabHeaderControl] = useState(getActiveTabControl());
  const systemControlData = [
    {
      controlId: 'caid',
      type: 26,
      value: JSON.stringify([
        _.pick(recordId ? recordinfo.createAccount : md.global.Account, ['accountId', 'avatar', 'fullname']),
      ]),
    },
    {
      controlId: 'ownerid',
      type: 26,
      value: JSON.stringify([
        _.pick(recordId ? recordinfo.ownerAccount : md.global.Account, ['accountId', 'avatar', 'fullname']),
      ]),
    },
  ];
  useEffect(() => {
    mountRef(customwidget);
    setFormHeight(recordForm.current.clientHeight);
    setNavVisible();
    setSectionFixed(false);
  });

  function setSplit(value) {
    if (value) {
      safeLocalStorageSetItem('recordinfoSplitHeight', String(topHeight || formHeight * 0.5));
    } else {
      localStorage.removeItem('recordinfoSplitHeight');
    }

    setIsSplit(value);
    if (recordForm.current && !topHeight) {
      setTopHeight(formHeight * 0.5);
    }
  }

  function setNavVisible() {
    if (!tabControls.length || type !== 'edit' || !recordForm.current || !nav.current) {
      return;
    }

    const scrollConElement = recordForm.current.querySelector<HTMLElement>('.recordInfoFormScroll');
    const formElement = recordForm.current.querySelector<HTMLElement>('.recordInfoFormContent .customFieldsContainer');
    const scrollContentElement = recordForm.current.querySelector<HTMLElement>('.recordInfoFormScroll > div');

    if (!scrollConElement || !formElement || !scrollContentElement) {
      return;
    }

    const visible =
      scrollContentElement.scrollTop + scrollConElement.clientHeight <
      formElement.clientHeight + formElement.offsetTop + 58 + 26 + 1;
    // style.zIndex 是字符串属性；以前 nav 是 any，赋数字靠 DOM 自己转，这里写明
    nav.current.style.zIndex = visible ? '3' : '-1';
  }

  function setStickyBarVisible({ isSplit }: { isSplit?: boolean } = {}) {
    if (!recordForm.current) return;

    const scrollContentElement = recordForm.current.querySelector<HTMLElement>(
      isSplit ? '.topCon' : '.recordInfoFormScroll > div',
    );
    const stickyBar = recordForm.current.querySelector<HTMLElement>('.topCon .stickyBar');
    const recordTitle = recordForm.current.querySelector<HTMLElement>('.topCon .recordTitle');

    if (!scrollContentElement || !stickyBar) return;

    // 【保持 NaN 语义】recordTitle 取不到时原先是 (undefined + undefined) = NaN，
    // 比较恒为 false。换成 ?. 结果一样；写成 || 0 会变成「> 0」，那才是行为改变。
    const visible = scrollContentElement.scrollTop > recordTitle?.offsetTop + recordTitle?.offsetHeight;
    stickyBar.id = visible || tabHeaderControl ? 'stickyBarActive' : '';
  }

  // 只有编辑态且不分栏时外层才是 ScrollView；下面那组滚动属性也只在这时给 ——
  // 原来按 type === 'edit' 给，分栏时就落在了 Fragment 上（React 忽略并告警，ref 也挂不上）
  const formScrollable = type === 'edit' && !isSplit;
  const TopCon = isSplit ? ScrollView : Div;

  function scrollToTable() {
    // 标签页设置在顶部时，切换标签页不滚动（避免内容跳动）
    if (_.get(widgetStyle, 'tabposition') === '2') return;

    const $recordInfoFormScroll = $(recordForm.current).find('.recordInfoFormScroll');
    const $relateRecordBlockCon = $(recordForm.current).find('.relateRecordBlockCon');

    if (isFixed && scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
      return;
    }

    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: $relateRecordBlockCon[0].offsetTop - $recordInfoFormScroll.height() + 112 + 34 * 11,
      });
    }
  }

  function setSectionFixed(isScroll = true) {
    if (isSplit || isFixedLeft || isFixedRight) return;
    if (!recordForm.current) return;

    const scrollContentElement = recordForm.current.querySelector<HTMLElement>('.recordInfoFormScroll > div');
    const sectionTabBarElement = recordForm.current.querySelector<HTMLElement>(
      '.relateRecordBlock #widgetSectionTabBar',
    );
    const headerElement = recordForm.current.querySelector<HTMLElement>('.recordInfoFormHeader');

    if (scrollContentElement && sectionTabBarElement) {
      const isHideHeader = _.get(view, 'advancedSetting.showtitle') === '0';
      let stickyH = isHideHeader ? 22 : 30;

      if (payConfig.isShowPay) {
        stickyH = 56;
      }

      if (!headerElement.clientHeight) {
        stickyH = 0;
      }

      const isFixed = scrollContentElement.scrollTop + stickyH >= sectionTabBarElement.offsetTop;
      // 记录详情切换因为支付导致的固定问题
      const preFixed = !isScroll && sectionTabBarElement && sectionTabBarElement.style.position === 'sticky';

      if (isFixed || preFixed) {
        $(sectionTabBarElement).css({
          position: 'sticky',
          top: stickyH,
          background: 'var(--color-background-primary)',
          zIndex: 3,
        });
      }
    }
  }

  const isMobile = browserIsMobile();

  const renderFormSection = () => {
    if (abnormal || formdata.length === 0) return null;
    return (
      <FormSection
        from={from === 21 ? 21 : dealFrom}
        tabControls={tabControls}
        widgetStyle={widgetStyle}
        ref={sectionTab}
        onClick={(controlId: string) => handleSectionClick(controlId)}
        onUpdateFormSectionWidth={onUpdateFormSectionWidth}
      />
    );
  };

  const renderRecordLock = () => {
    const { ruleItems = [] } = _.find(recordinfo.rules, r => r.type === 2) || {};
    const message = _.get(ruleItems, '0.message');
    const isAdmin = recordinfo.roleType === 2 && !isPublicLink();
    return (
      <LockWrap isAdmin={isAdmin}>
        <div className="lockContent">
          <Tooltip
            title={_l('锁定%0不允许编辑和删除。管理员可在应用内解锁。', recordinfo.entityName)}
            placement="bottomLeft"
          >
            <span className="lockIcon" onClick={() => updateRecordLock()}>
              <Icon icon="lock" />
            </span>
          </Tooltip>
          {message && <span className="textSecondary">{message}</span>}
        </div>
      </LockWrap>
    );
  };

  if (loading) {
    return (
      <div className="contentBox flex flexColumn">
        <div style={{ padding: 10 }}>
          <Skeleton
            style={{ flex: 1 }}
            direction="column"
            widths={['30%', '40%', '90%', '60%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
          <Skeleton
            style={{ flex: 1 }}
            direction="column"
            widths={['40%', '55%', '100%', '80%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
          <Skeleton
            style={{ flex: 2 }}
            direction="column"
            widths={['45%', '100%', '100%', '100%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
        </div>
      </div>
    );
  }

  return (
    <RecordFormContext.Provider value={{ width, recordbase, iseditting, isMingoCreate }}>
      {isFixedLeft && renderFormSection()}
      <div className="recordInfoForm flex flexColumn" ref={recordForm}>
        {(from === RECORD_INFO_FROM.WORKSHEET_ROW_LAND || from === RECORD_INFO_FROM.WORKFLOW) && recordTitle && (
          <DocumentTitle title={_l('记录-%0', recordTitle)} />
        )}
        {!abnormal && !!formdata.length && (
          <div className={cx(isSplit ? 'flexColumn' : 'flex', { overflowHidden: !!recordId, isSplit })} ref={sizeRef}>
            {dragVisible && (
              <DragMask
                value={topHeight}
                direction="vertical"
                min={formHeight * 0.2}
                max={formHeight * 0.8}
                onChange={value => {
                  safeLocalStorageSetItem('recordinfoSplitHeight', value);
                  setTopHeight(value);
                  setDragVisible(false);
                }}
              />
            )}
            <FormScrollWrap
              scrollable={formScrollable}
              {...(formScrollable
                ? {
                    className: 'recordInfoFormScroll Relative flex',
                    ref: scrollRef,
                    options: { overflow: { x: 'hidden' } },
                    onScroll: () => {
                      setNavVisible();
                      setStickyBarVisible();
                      setSectionFixed();
                    },
                  }
                : {})}
            >
              <TopCon
                className="topCon"
                style={isSplit ? { height: topHeight || 300 } : {}}
                onScroll={
                  isSplit
                    ? () => {
                        setStickyBarVisible({ isSplit: true });
                      }
                    : () => {}
                }
              >
                {type === 'edit' &&
                  !isSubList &&
                  !tabHeaderControl &&
                  widgetStyle.coverid &&
                  formdata.some((control: FormControl) => control.controlId === widgetStyle.coverid) && (
                    <FormCover
                      flag={formFlag}
                      formData={formdata}
                      widgetStyle={widgetStyle}
                      worksheetId={worksheetId}
                      recordId={recordId}
                    />
                  )}
                {!tabHeaderControl && payConfig?.isShowPay && (
                  <RecordPay
                    projectId={recordinfo.projectId || props.projectId}
                    appId={recordinfo.appId}
                    worksheetId={worksheetId}
                    viewId={viewId}
                    rowId={recordId}
                    from={from}
                    isCharge={get(viewContext, 'isCharge') || recordbase.isCharge}
                    sheetSwitchPermit={sheetSwitchPermit}
                    payConfig={payConfig}
                    entityName={recordinfo.entityName}
                    isRecordLock={isRecordLock}
                    onUpdateSuccess={onRefresh}
                  />
                )}
                {type === 'edit' && (
                  <StickyBar
                    className="stickyBar"
                    onClick={() => {
                      const scrollEl = recordForm.current.querySelector<HTMLElement>('.recordInfoFormScroll > div');
                      if (scrollEl) scrollEl.scrollTop = 0;
                      // 左右布局时，回到顶部同时，跳转第一个标签页
                      if (tabHeaderControl) {
                        handleSectionClick();
                      }
                    }}
                  >
                    <div className="title">{recordinfo.worksheetName}</div>
                    <div className="splitter">/</div>
                    <div className="content ellipsis" title={recordTitle}>
                      {recordTitle}
                    </div>
                  </StickyBar>
                )}
                {type === 'edit' && !isSubList && !tabHeaderControl && (
                  <FormHeader
                    hideFormHeader={hideFormHeader}
                    view={view}
                    isLock={isLock}
                    recordbase={recordbase}
                    maskinfo={maskinfo}
                    recordinfo={recordinfo}
                    updateRecordDialogOwner={updateRecordDialogOwner}
                    sheetSwitchPermit={sheetSwitchPermit}
                    viewId={viewId}
                    from={from}
                    isRecordLock={isRecordLock}
                  />
                )}
                {type === 'edit' && isRecordLock && renderRecordLock()}
                {type === 'edit' && tabHeaderControl && (
                  <div className={cx(_.get(view, 'advancedSetting.showtitle') === '0' ? 'mTop30' : 'mTop46')}>
                    <div className="recordInfoFormHeader textTertiary ">
                      <div className="recordTitleForSection flex">{_.get(tabHeaderControl, 'controlName')}</div>
                    </div>
                  </div>
                )}
                <div className={cx('recordInfoFormContent', { noAuth: !allowEdit })}>
                  <CustomFields
                    isEditing={iseditting}
                    ignoreLock={ignoreLock}
                    isRecordLock={isRecordLock}
                    forceFull={formWidth < 500 ? 1 : undefined}
                    ref={customwidget}
                    from={from === 21 ? from : recordId ? 3 : isMobile ? 5 : 2}
                    isDraft={from === RECORD_INFO_FROM.DRAFT || isDraft}
                    flag={formFlag}
                    formDidMountFlag={formDidMountFlag}
                    widgetStyle={widgetStyle}
                    filledByAiMap={filledByAiMap}
                    controlProps={{ ...controlProps, updateWorksheetControls, updateRelateRecordTableCount }}
                    data={formdata.filter(
                      c =>
                        !_.includes(HIDDEN_CONTROL_IDS, c.controlId) &&
                        !(_.get(window, 'shareState.isPublicForm') && _.includes(NOT_LOGIN_HIDDEN_TYPES, c.type)),
                    )}
                    systemControlData={systemControlData}
                    rules={recordinfo.rules}
                    isWorksheetQuery={recordinfo.isWorksheetQuery}
                    disabled={!allowEdit || isRecordLock}
                    projectId={recordinfo.projectId || props.projectId}
                    groupId={recordinfo.groupId}
                    masterRecordRowId={masterRecordRowId}
                    worksheetId={worksheetId}
                    recordId={recordId}
                    registerCell={registerCell}
                    showError={showError}
                    onChange={onChange}
                    onSave={onSave}
                    saveDraft={saveDraft}
                    onError={onError}
                    loadRowsWhenChildTableStoreCreated={loadRowsWhenChildTableStoreCreated}
                    sheetSwitchPermit={sheetSwitchPermit}
                    viewId={viewId}
                    showSplitIcon={type === 'edit' && commonData.length > 0}
                    appId={recordinfo.appId}
                    entityName={recordinfo.entityName}
                    isCharge={get(viewContext, 'isCharge') || recordbase.isCharge}
                    onFormDataReady={dataFormat => {
                      setRuntimeFormData({ recordId, formFlag, data: dataFormat.getDataSource() });
                      setNavVisible();
                      if (!recordId) {
                        onChange(dataFormat.getDataSource(), [], { noSaveTemp: true });
                      }

                      onFormDataReady(dataFormat);
                    }}
                    onWidgetChange={onWidgetChange}
                    onManualWidgetChange={onManualWidgetChange}
                    handleEventPermission={() => {
                      setEventData(_.get(customwidget, 'current.state.renderData'));
                    }}
                    // 关联列表拆进去补充参数
                    tabControlProp={{
                      formdata,
                      isSplit,
                      setSplit,
                      formWidth,
                      scrollToTable,
                      beginDrag: () => setDragVisible(true),
                      updateRelateRecordTableCount,
                      recordbase: {
                        ...recordbase,
                        allowEdit: isLock || isRecordLock ? false : recordbase.allowEdit,
                      },
                      // 新建记录更新
                      relateRecordData,
                      setNavVisible,
                      splitTabDom:
                        recordForm.current && recordForm.current.querySelector<HTMLElement>('#newCustomTabSectionWrap'),
                      onRelateRecordsChange,
                      updateWorksheetControls,
                      handleSectionClick,
                    }}
                  />
                </div>
              </TopCon>
              {type === 'edit' && !isSplit && <Bottom />}
            </FormScrollWrap>
            <div id="newCustomTabSectionWrap" className={cx('relateRecordBlockCon', { flex: isSplit })}></div>
            {!isSplit && type === 'edit' && !!tabControls.length && !isFixedLeft && !isFixedRight && (
              <FixedCon ref={nav}>
                <ShadowCon>
                  <Shadow />
                </ShadowCon>
                <SectionTableNav
                  sideVisible={controlProps.sideVisible}
                  showSplitIcon={!!recordId && commonData.length > 0}
                  widgetStyle={widgetStyle}
                  setSplit={setSplit}
                  isSplit={isSplit}
                  controls={tabControls}
                  onClick={(controlId: string) => {
                    customwidget.current.setActiveTabControlId(controlId);
                    scrollToTable();
                  }}
                />
              </FixedCon>
            )}
          </div>
        )}
        {(abnormal || formdata.length === 0) && (
          <Abnormal
            resultCode={recordinfo.errorCode === 300016 ? recordinfo.errorCode : recordinfo.resultCode}
            entityName={recordinfo.entityName}
            empty={!!formdata.length}
            renderAbnormal={renderAbnormal && recordinfo.resultCode === 7 && (() => renderAbnormal(recordinfo))}
          />
        )}
      </div>
      {isFixedRight && renderFormSection()}
    </RecordFormContext.Provider>
  );
}

RecordForm.propTypes = {
  type: PropTypes.string,
  loading: PropTypes.bool,
  showError: PropTypes.bool,
  formFlag: PropTypes.any,
  abnormal: PropTypes.bool,
  controlProps: PropTypes.shape({}),
  view: PropTypes.shape({}),
  recordbase: PropTypes.shape({}),
  recordinfo: PropTypes.shape({}),
  from: PropTypes.number,
  formdata: PropTypes.arrayOf(PropTypes.shape({})),
  relateRecordData: PropTypes.shape({}),
  mountRef: PropTypes.func,
  updateRecordDialogOwner: PropTypes.func,
  updateRows: PropTypes.func,
  onChange: PropTypes.func,
  onFormDataReady: PropTypes.func,
  onRelateRecordsChange: PropTypes.func,
  onSave: PropTypes.func,
  saveDraft: PropTypes.func,
  onCancel: PropTypes.func,
  addRefreshEvents: PropTypes.func,
  reloadRecord: PropTypes.func,
  registerCell: PropTypes.func,
  updateWorksheetControls: PropTypes.func,
};

export default function RecordFormCon(props) {
  const { loading, widgetStyle = {} } = props;
  const isFixedLeft = _.get(widgetStyle, 'tabposition') === '3';
  const isUnfold = getDefaultIsUnfold(undefined, widgetStyle);

  if (loading) {
    const skeleton = (
      <Fragment>
        <Skeleton
          style={{ flex: 1 }}
          direction="column"
          widths={['30%', '40%', '90%', '60%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
        <Skeleton
          style={{ flex: 1 }}
          direction="column"
          widths={['40%', '55%', '100%', '80%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
        <Skeleton
          style={{ flex: 2 }}
          direction="column"
          widths={['45%', '100%', '100%', '100%']}
          active
          itemStyle={{ marginBottom: '10px' }}
        />
      </Fragment>
    );
    return (
      <Fragment>
        {isFixedLeft && (
          <div
            style={{
              padding: 10,
              width: isUnfold ? 220 : 55,
              borderRight: '1px solid var(--color-border-primary)',
              flexShrink: 0,
            }}
          >
            {skeleton}
          </div>
        )}
        <div className="recordInfoForm flex flexColumn">
          <div style={{ padding: 10 }}>{skeleton}</div>
        </div>
      </Fragment>
    );
  }

  return <RecordForm {...props} />;
}

RecordFormCon.propTypes = {
  loading: PropTypes.bool,
  formWidth: PropTypes.number,
  widgetStyle: PropTypes.shape({}),
};
