import React, { Fragment, memo, useEffect, useRef, useState } from 'react';
import { Tabs } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import RelationList from 'mobile/RelationRow/RelationList';
import { ADD_EVENT_ENUM } from '../../core/enum';
import type { FormControl } from 'src/utils/controlTypes';
import { getTitleStyle, normalizeLegacyNeutralTextColor } from '../tools/utils';
import RelateRecord from '../widgets/RelateRecord';
import RelationSearch from '../widgets/RelationSearch';

const TabCon = styled.div`
  user-select: none;
  .md-adm-tabs {
    background-color: var(--color-background-primary);
    border-bottom: 1px solid var(--color-border-primary);
    .adm-tabs-header {
      border: none !important;
    }
  }
  &.fixedTabs {
    z-index: 999;
    &.top {
      top: 49px;
    }
    &.top41 {
      top: 41px;
    }
    &.top0 {
      top: 0 !important;
    }
  }
  &.shareRecord.fixedTabs {
    top: 44px !important;
  }

  .adm-tabs-tab {
    display: flex;
  }
  .adm-tabs-tab .tabName {
    color: var(--color-text-secondary);
    max-width: 100px;
    display: block;
  }
  .adm-tabs-tab {
    color: var(--color-text-secondary);
  }
  .adm-tabs-tab-active .tabName,
  .adm-tabs-tab-active .count {
    color: var(--color-primary-text);
  }

  .tabLine {
    height: 12px;
    width: 1px;
    left: -12px;
    top: 15px;
    position: absolute;
    background-color: var(--color-border-primary);
  }
  &.hide {
    display: block !important;
    opacity: 0;
    z-index: -1;
  }
`;

const IconCon = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
  margin-right: 6px;
`;

const RelateTabCon = styled.div`
  margin: unset !important;
  height: calc(100% - 44px);
`;

interface MobileTab extends FormControl {
  iconUrl?: string | undefined;
  showTabLine?: boolean | undefined;
  tabContentNode?: React.ReactNode;
}
function TabIcon({ control = {}, widgetStyle = {}, activeTabControlId }: { control?: MobileTab | undefined; widgetStyle?: object | undefined; activeTabControlId?: string | undefined }) {
  let iconUrl = control.iconUrl;
  const showIcon = _.get(widgetStyle, 'showicon') || '1';
  const isActiveCurrentTab = control.controlId === activeTabControlId;
  const icon = _.get(control, 'advancedSetting.icon');
  const showType = _.get(control, 'advancedSetting.showtype');

  if (_.includes([29, 51], control.type) && showType === '2') {
    return showIcon === '1' && icon ? (
      <IconCon>
        <Icon
          icon={icon}
          className="Font14"
          style={{ color: isActiveCurrentTab ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}
        />
      </IconCon>
    ) : null;
  }

  if (control.type === 52 && showIcon === '1') {
    if (!icon) {
      return (
        <IconCon>
          <Icon
            icon="subheader"
            className="Font14"
            style={{ color: isActiveCurrentTab ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}
          />
        </IconCon>
      );
    }

    iconUrl = safeParse(icon).iconUrl;
  }

  return iconUrl ? (
    <IconCon>
      <SvgIcon
        url={iconUrl}
        fill={isActiveCurrentTab ? 'var(--color-primary)' : 'var(--color-text-secondary)'}
        size={16}
      />
    </IconCon>
  ) : null;
}

const parseStyleString = (str: string) => {
  return str.split(';').reduce<Record<string, string>>((acc, item) => {
    if (!item.trim()) return acc;
    const [key, value] = item.split(':');
    const jsKey = key!.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    acc[jsKey] = value!.trim();
    return acc;
  }, {});
};

const getCount = (control: FormControl = {}) => {
  const { value } = control;

  if (!value || (_.isString(value) && value.startsWith('deleteRowIds'))) return '';
  if (_.isNumber(value)) return value;

  const data = _.isArray(value) ? value : value ? JSON.parse(value) : [];

  if (_.isArray(data) && data.length) return data.length;
  return undefined;
};

interface MobileWidgetSectionProps {
  disabled?: boolean | undefined;
  activeTabControlId?: string | undefined;
  tabControlProp: {
    otherTabs?: MobileTab[] | undefined;
    changeMobileTab?: ((tab: MobileTab | undefined) => void) | undefined;
  };
  recordId?: string | undefined;
  viewId?: string | undefined;
  projectId?: string | undefined;
  worksheetId?: string | undefined;
  appId?: string | undefined;
  widgetStyle?: object | undefined;
  flag?: string | number | undefined;
  from?: number | undefined;
  isDraft?: boolean | undefined;
  view?: { viewType?: number | undefined; childType?: number | undefined } | undefined;
  tabControls?: MobileTab[] | undefined;
  data?: FormControl[] | undefined;
  loadMoreRelateCards?: unknown;
  mobileApprovalRecordInfo?: { workId?: string | undefined; instanceId?: string | undefined } | undefined;
  setActiveTabControlId?: ((id: string | undefined) => void) | undefined;
  renderForm?: ((controls: FormControl[] | undefined) => React.ReactNode) | undefined;
  onChange?: ((value: unknown, id: string | undefined, tab: MobileTab) => void) | undefined;
  triggerCustomEvent?: ((control: MobileTab & { triggerType: string }) => void) | undefined;
}

function MobileWidgetSection(props: MobileWidgetSectionProps) {
  const {
    disabled,
    activeTabControlId,
    tabControlProp,
    recordId,
    viewId,
    projectId,
    worksheetId,
    appId,
    widgetStyle,
    flag,
    from,
    isDraft,
    view = {},
    tabControls = [],
    data = [],
    loadMoreRelateCards,
    mobileApprovalRecordInfo = {},
    setActiveTabControlId = () => {},
    renderForm = (): React.ReactNode => undefined,
    onChange = () => {},
  } = props;
  const { otherTabs = [], changeMobileTab = () => {} } = tabControlProp;
  const [newFlag, setNewFlag] = useState(flag);
  const $sectionControls = useRef<MobileTab[]>([]);
  const allTabs = tabControls.concat(otherTabs).filter(v => v);
  const hideTab = _.get(widgetStyle, 'hidetab') === '1' && tabControls.length === 1 && _.isEmpty(otherTabs);
  const activeControl = (
    _.find(allTabs, i => i.controlId === activeTabControlId) || _.get(tabControls[0], 'controlId') || {}
  ) as MobileTab;

  useEffect(() => {
    changeMobileTab(tabControls[0]);
  }, []);

  useEffect(() => {
    if (activeControl.type === 52) {
      return;
    }

    setActiveTabControlId(_.get(tabControls[0], 'controlId'));
    changeMobileTab(tabControls[0]);
  }, [flag]);

  useEffect(() => {
    sectionCustomEvent();
  }, [tabControls.length]);

  const sectionCustomEvent = () => {
    let changeControls: MobileTab[] = [];
    let triggerType = '';
    const preControls = _.get($sectionControls, 'current') || [];

    if (preControls.length > tabControls.length) {
      // 卸载
      changeControls = _.differenceBy(preControls, tabControls, 'controlId');
      triggerType = ADD_EVENT_ENUM.HIDE;
    } else {
      // 挂载
      changeControls = _.differenceBy(tabControls, preControls, 'controlId');
      triggerType = ADD_EVENT_ENUM.SHOW;
    }

    if (_.isFunction(props.triggerCustomEvent) && changeControls.length && triggerType) {
      changeControls.forEach(itemControl => {
        props.triggerCustomEvent!({ ...itemControl, triggerType });
      });
    }

    $sectionControls.current = tabControls;
  };

  const TabsContent = () => {
    return (
      <Tabs
        className="md-adm-tabs flexUnset"
        activeLineMode="fixed"
        activeKey={activeTabControlId!}
        onChange={tab => {
          setNewFlag(Date.now());
          setActiveTabControlId(tab);
          changeMobileTab(_.find(allTabs, t => t.controlId === tab));
        }}
      >
        {allTabs.map((tab, index: number) => {
          const count = getCount(tab);
          const titleStyle = getTitleStyle(tab.advancedSetting?.['titlestyle']);
          const titleColor = tab.advancedSetting?.['titlecolor'];
          const style: React.CSSProperties = {};

          if (titleStyle) {
            Object.assign(style, parseStyleString(titleStyle));
          }

          if (titleColor) {
            style.color = normalizeLegacyNeutralTextColor(titleColor);
          }

          return (
            <Tabs.Tab
              key={tab.controlId}
              title={
                <Fragment>
                  {tab.showTabLine && <i className="tabLine" />}
                  <span className={cx('tabName ellipsis bold', { mLeft8: index === 0 })} style={style}>
                    <TabIcon control={tab} widgetStyle={widgetStyle} activeTabControlId={activeTabControlId} />
                    {tab.controlName}
                  </span>
                  {_.get(tab, 'advancedSetting.showcount') !== '1' && tab.type === 29 && tab.value && count ? (
                    <span className="count bold">{`(${count})`}</span>
                  ) : (
                    ''
                  )}
                </Fragment>
              }
            />
          );
        })}
      </Tabs>
    );
  };

  const renderContent = () => {
    // 自定义tab
    if (otherTabs.filter(it => it.controlId === activeTabControlId).length) {
      return activeControl.tabContentNode;
    }

    // 标签页
    if (activeControl.type === 52) {
      const desc = activeControl.desc;
      return (
        <div className="flex">
          {desc && <div className="mTop16 mBottom16 pLeft20 pRight20 textTertiary">{desc}</div>}
          <div className="customMobileFormContainer pBottom60 mTop8">{renderForm(activeControl.child)}</div>
        </div>
      );
    }

    // 列表多条、查询记录 呈现态
    if (recordId && (disabled || activeControl.disabled)) {
      return (
        <div className="flexColumn h100">
          <RelationList
            worksheetId={worksheetId}
            appId={appId}
            from={from === 3 ? 1 : from}
            recordId={recordId}
            widgetStyle={widgetStyle}
            formData={data}
            viewId={viewId}
            controlId={activeControl.controlId}
            control={activeControl}
            workId={mobileApprovalRecordInfo.workId}
            instanceId={mobileApprovalRecordInfo.instanceId}
          />
        </div>
      );
    }

    // 列表多条 新增/编辑
    if (activeControl.type === 29) {
      const initC = _.find(tabControls, v => v.controlId === activeControl.controlId);
      const c = { ...activeControl, disabled: initC!.disabled, value: initC!.value, isDraft };
      return (
        <RelateTabCon className="customMobileFormContainer pTop10">
          <RelateRecord
            {...c}
            projectId={projectId}
            worksheetId={worksheetId}
            appId={appId}
            from={from}
            flag={newFlag}
            recordId={recordId}
            widgetStyle={widgetStyle}
            formData={data}
            showRelateRecordEmpty={true}
            onChange={(value: unknown, cid = activeControl.controlId) => {
              props.triggerCustomEvent!({ ...activeControl, triggerType: ADD_EVENT_ENUM.CHANGE });
              onChange(value, cid, activeControl);
            }}
            loadMoreRelateCards={loadMoreRelateCards}
          />
        </RelateTabCon>
      );
    }

    // 查询记录列表 新增
    if (activeControl.type === 51) {
      return (
        <div className="customMobileFormContainer pTop10 mLeft0 mRight0">
          <RelationSearch
            {...activeControl}
            worksheetId={worksheetId}
            appId={appId}
            from={from}
            flag={flag}
            recordId={recordId}
            widgetStyle={widgetStyle}
            formData={data}
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="h100 flexColumn">
      {/* 标签 */}
      {hideTab ? null : (
        <Fragment>
          <TabCon className="tabsWrapper">{TabsContent()}</TabCon>
          <TabCon
            className={cx(`fixedTabs Fixed w100 hide top`, {
              hide: !disabled,
              shareRecord: window.shareState.isPublicRecord,
              top0: view.viewType === 6 && view.childType === 1 && location.pathname.includes('mobile/mobileView'),
            })}
          >
            {TabsContent()}
          </TabCon>
        </Fragment>
      )}
      {/* 表单内容 */}
      {renderContent()}
    </div>
  );
}

MobileWidgetSection.propTypes = {
  disabled: PropTypes.bool,
  activeTabControlId: PropTypes.string,
  tabControlProp: PropTypes.object,
  recordId: PropTypes.string, // 记录id
  viewId: PropTypes.string, // 视图id
  worksheetId: PropTypes.string, // 表id
  appId: PropTypes.string, // 应用id
  widgetStyle: PropTypes.object, // 字段样式配置
  flag: PropTypes.string,
  from: PropTypes.number,
  isDraft: PropTypes.bool, // 是否是草稿记录
  tabControls: PropTypes.array, // 标签页字段
  data: PropTypes.array, // formData
  loadMoreRelateCards: PropTypes.bool, // 分页加载关联记录
  setActiveTabControlId: PropTypes.func,
  renderForm: PropTypes.func,
  onChange: PropTypes.func,
};

export default memo(MobileWidgetSection);
