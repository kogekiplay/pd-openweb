import { Fragment, useEffect, useState } from 'react';
import { CaretRightOutlined } from '@ant-design/icons';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, SvgIcon } from 'ming-ui';
import { SettingCollapseWrap } from 'src/pages/widgetConfig/widgetSetting/content/styled.js';
import { getIcons } from 'src/pages/workflow/WorkflowSettings/utils.js';
import { VIEW_DISPLAY_TYPE, VIEW_TYPE_ICON } from 'src/pages/worksheet/constants/enum.js';
import { pathCompletion } from 'src/utils/common';
import { getWidgetInfo, toEditWidgetPage } from '../../../util';
import { REFERENCE_TYPE } from './config';
import { ExtraTime } from './styled';
import type { FormControl } from 'src/utils/controlTypes';


export interface ReferenceItem {
  id: string;
  appId: string;
  parentId: string;
  parentName: string;
  type: number;
  name: string;
  referenceType: number;
  disabled?: boolean;
  enabled?: boolean;
  appType?: number;
  actionId?: string;
  referenceItems?: ReferenceItem[];
}

export interface ReferenceApp {
  appId: string;
  appName: string;
  iconColor?: string;
  appIcon?: string;
  ctime?: string;
  references: ReferenceItem[];
}

export interface ReferenceSheetInfo {
  worksheetId?: string;
  appId?: string | undefined;
  name?: string;
  controls?: FormControl[];
  worksheetList?: { worksheetId: string; controls: FormControl[] }[];
}

interface ReferenceModuleProps {
  appType: string;
  list?: ReferenceApp[];
  loading?: boolean;
  type?: number;
  globalSheetInfo?: ReferenceSheetInfo;
}

type GroupedReferenceApp = Omit<ReferenceApp, 'references'> & {
  references: { parentId: string; parentName?: string | undefined; referenceItems: ReferenceItem[] }[];
};

export interface ReferenceRuleGroup {
  disabled: boolean;
  references: ReferenceItem[];
}

const renderHeader = (l: Pick<ReferenceApp, 'iconColor' | 'appIcon' | 'appName'>) => {
  return (
    <div className="flexCenter">
      <div className="itemAppIcon" style={{ background: l.iconColor }}>
        <SvgIcon url={l.appIcon} fill="var(--color-white)" size={13} />
      </div>
      {l.appName}
    </div>
  );
};

export const WorksheetField = (props: ReferenceModuleProps) => {
  const { appType, list = [], loading, type, globalSheetInfo = {} } = props;
  const isWorksheet = type === 2;
  const [expandKeys, setExpandKeys] = useState<string[]>([]);
  const [groupList, setGroupList] = useState<GroupedReferenceApp[]>([]);

  useEffect(() => {
    handleGroup();
  }, [loading]);

  const isPassive = (item: ReferenceItem) => {
    const { worksheetList, controls } = globalSheetInfo;

    if ((!worksheetList && !controls) || item.type !== 29 || type !== 2) return false;

    if (controls) {
      const control = controls.find(l => l.sourceControlId === item.id);

      return (
        control &&
        _.get(
          _.find(control.relationControls, l => l.controlId === item.id),
          'row',
        )! > 9999
      );
    }

    const parentWorksheet = _.find(worksheetList, l => l.worksheetId === item.parentId);

    return !parentWorksheet ? false : !_.find(parentWorksheet.controls, l => l.controlId === item.id);
  };

  const handleGroup = () => {
    const groups = list.map(item => {
      return {
        ...item,
        references: _.map(_.groupBy(item.references, 'parentId'), (list, key) => {
          return { parentId: key, parentName: _.get(list, '0.parentName'), referenceItems: list || [] };
        }),
      };
    });
    setGroupList(groups);

    if (appType === 'total') {
      setExpandKeys(groups.map(i => i.appId));
    }
  };

  const renderChildItem = (item: ReferenceItem) => {
    const isPassiveItem = isPassive(item);
    return (
      <Fragment>
        <div
          className={cx('overflow_ellipsis mTop8 mBottom8 controlName pLeft22', {
            isPassive: isPassiveItem || !item.appId,
          })}
          onClick={() => {
            !isPassiveItem &&
              item.appId &&
              toEditWidgetPage({
                sourceId: item.parentId,
                targetControl: item.id,
                fromURL: 'newPage',
              });
          }}
        >
          <Icon icon={_.get(getWidgetInfo(item.type), 'icon')} className="Font16" />
          <span className="overflow_ellipsis Bold mLeft6">
            {item.name}
            {isPassiveItem ? _l('（被动关联）') : null}
          </span>
        </div>
        {!isWorksheet && <div className="pLeft44">{REFERENCE_TYPE[item.referenceType]}</div>}
      </Fragment>
    );
  };

  const renderItem = (i: GroupedReferenceApp) => {
    return (
      <Fragment>
        {(i.references || []).map((item, index) => {
          return (
            <div key={index} className="referenceItem">
              <div className="textSecondary overflow_ellipsis flexCenter">
                <Icon icon="worksheet" className="Font16 mRight8" />
                {_.get(item, 'parentName')}
                {!isWorksheet && item.parentId === globalSheetInfo.worksheetId && `（${_l('本表')}）`}
              </div>
              {item.referenceItems.map(l => renderChildItem(l))}
            </div>
          );
        })}
      </Fragment>
    );
  };

  if (appType === 'total') {
    return (
      <SettingCollapseWrap
        contentBg="var(--color-background-secondary)"
        headerPadding={12}
        bordered={false}
        activeKey={expandKeys}
        expandIcon={({ isActive }: { isActive?: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
        onChange={(value: string[]) => {
          setExpandKeys(value);
        }}
        /* antd 6 已废弃 Panel children，改用 items；header -> label，key 原样沿用。 */
        items={groupList.map(l => ({ key: l.appId, label: renderHeader(l), children: renderItem(l) }))}
      />
    );
  }

  return <Fragment>{groupList.map(l => renderItem(l))}</Fragment>;
};

const renderWorkflowItem = (item: ReferenceApp) => {
  return (
    <Fragment>
      {(item.references || []).map((i, index) => {
        return (
          <div key={index} className="referenceItem">
            <div className="ruleContent">
              <div className="flex overflow_ellipsis textPrimary Bold">{i.parentName}</div>
              <div className="ruleStatus flexCenter justifyContentRight">
                <div
                  className="point"
                  style={{ background: i.enabled ? 'var(--color-task)' : 'var(--color-text-placeholder)' }}
                ></div>
                <div className="mLeft6">{i.enabled ? _l('开启') : _l('关闭')}</div>
              </div>
            </div>
            {(i.referenceItems || []).map((r, index) => {
              return (
                <div
                  key={index}
                  className="flexCenter overflow_ellipsis mTop8 pointer controlName"
                  onClick={() => window.open(pathCompletion(`/workflowedit/${i.parentId}/1/${r.type}/${r.id}`))}
                >
                  <i className={`${getIcons(r.type, r.appType, r.actionId)}`} />
                  <span className="flex overflow_ellipsis mLeft6">{r.name || _l('分支')}</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </Fragment>
  );
};

export const WorksheetWorkflow = (props: ReferenceModuleProps & {
  workflowLoadings: Record<string, boolean>;
  refreshItemWorkflowReference: (app: ReferenceApp) => void;
}) => {
  const { appType, list = [], loading, workflowLoadings, refreshItemWorkflowReference } = props;
  const [expandKeys, setExpandKeys] = useState<string[]>([]);

  useEffect(() => {
    if (appType === 'total') {
      setExpandKeys(list.map(i => i.appId));
    }
  }, [loading]);

  const renderExtra = (item: ReferenceApp) => {
    return (
      <ExtraTime
        className="pointer"
        isLoading={workflowLoadings[item.appId]}
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          refreshItemWorkflowReference(item);
        }}
      >
        <span className="time">{item.ctime}</span>
        <Icon icon="workflow_cycle" className="getBtn" />
      </ExtraTime>
    );
  };

  if (appType === 'total') {
    return (
      <SettingCollapseWrap
        bordered={false}
        headerPadding={12}
        contentBg="var(--color-background-secondary)"
        activeKey={expandKeys}
        expandIcon={({ isActive }: { isActive?: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
        onChange={(value: string[]) => {
          setExpandKeys(value);
        }}
        /* extra 在 ItemType 里同名，直接搬过来即可。 */
        items={list.map(l => ({
          key: l.appId,
          label: renderHeader(l),
          extra: renderExtra(l),
          children: renderWorkflowItem(l),
        }))}
      />
    );
  }

  return <Fragment>{list.map(l => renderWorkflowItem(l))}</Fragment>;
};

const renderRuleItem = (i: ReferenceRuleGroup) => {
  return (
    <Fragment>
      {(i.references || []).map((item, index) => {
        return (
          <div key={index} className="referenceItem">
            <div
              className="flex overflow_ellipsis Bold pointer hoverColorPrimary"
              onClick={() => window.open(pathCompletion(`/worksheet/formSet/edit/${item.parentId}/display`))}
            >
              {item.name}
            </div>
            <div className="mTop6">{item.type === 0 ? _l('交互规则') : _l('验证规则')}</div>
          </div>
        );
      })}
    </Fragment>
  );
};

export const WorksheetRules = (props: { list?: ReferenceRuleGroup[]; loading?: boolean }) => {
  const { list = [], loading } = props;
  const [expandKeys, setExpandKeys] = useState<string[]>([]);

  useEffect(() => {
    // key 已统一成字符串（见下面 items 里的 String(l.disabled)），这里同步转换才能对上
    setExpandKeys(list.map(i => String(i.disabled)));
  }, [loading]);

  return (
    <SettingCollapseWrap
      bordered={false}
      headerPadding={12}
      contentBg="var(--color-background-secondary)"
      activeKey={expandKeys}
      expandIcon={({ isActive }: { isActive?: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
      onChange={(value: string[]) => {
        setExpandKeys(value);
      }}
      /* 这里的 key 是布尔 l.disabled（上面 setExpandKeys(list.map(i => i.disabled)) 也按它来），
         ItemType 的 key 只接受 string | number，所以两边一起转成字符串，保持能对上。 */
      items={list.map(l => ({
        key: String(l.disabled),
        label: l.disabled ? _l('关闭') : _l('开启'),
        children: renderRuleItem(l),
      }))}
    />
  );
};

export const WorksheetView = (props: ReferenceModuleProps) => {
  const { list = [], appType, loading, globalSheetInfo = {} } = props;
  const [expandKeys, setExpandKeys] = useState<string[]>([]);

  useEffect(() => {
    if (appType === 'total') {
      setExpandKeys(list.map(i => i.appId));
    }
  }, [loading]);

  const renderItem = (i: ReferenceApp) => {
    return (
      <Fragment>
        {(i.references || []).map((item, index) => {
          const viewType = VIEW_DISPLAY_TYPE[item.type as keyof typeof VIEW_DISPLAY_TYPE];
          const { color, icon } = _.find(VIEW_TYPE_ICON, v => v.id === viewType) || {};
          return (
            <div key={index} className="referenceItem">
              <div className="textSecondary overflow_ellipsis flexCenter">
                <Icon icon="worksheet" className="Font16 mRight8" />
                {item.parentName}
                {item.parentId === globalSheetInfo.worksheetId && `（${_l('本表')}）`}
              </div>
              <div
                className="flexRow pLeft22 mTop8 hoverColorPrimary pointer flexCenter"
                onClick={() => window.open(pathCompletion(`/worksheet/${item.parentId}/view/${item.id}`))}
              >
                <Icon style={{ color, fontSize: '16px', marginRight: '6px' }} icon={icon} />
                <div className="flex overflow_ellipsis Bold">{item.name}</div>
              </div>
              <div className="mTop8 textPrimary pLeft44">{REFERENCE_TYPE[item.referenceType]}</div>
            </div>
          );
        })}
      </Fragment>
    );
  };

  if (appType === 'total') {
    return (
      <SettingCollapseWrap
        bordered={false}
        headerPadding={12}
        contentBg="var(--color-background-secondary)"
        activeKey={expandKeys}
        expandIcon={({ isActive }: { isActive?: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
        onChange={(value: string[]) => {
          setExpandKeys(value);
        }}
        items={list.map(l => ({ key: l.appId, label: renderHeader(l), children: renderItem(l) }))}
      />
    );
  }

  return <Fragment>{list.map(l => renderItem(l))}</Fragment>;
};
