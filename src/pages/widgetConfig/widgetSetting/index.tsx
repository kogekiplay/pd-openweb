import React, { Fragment, useEffect, useMemo, useState } from 'react';
import { isEmpty } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import { SETTING_MODE_DISPLAY } from '../config/setting';
import { DEFAULT_CONFIG } from '../config/widget';
import { enumWidgetType, supportWidgetIntroOptions } from '../util';
import { getAdvanceSetting } from '../util/setting';
import WidgetBatchOption from '../widgetDisplay/components/WidgetBatchOption';
import { CloseIcon, FixedIcon, WidgetStyleSetting } from '../widgetDisplay/components/WidgetStyle';
import StyleContent from '../widgetSetting/components/StyleContent';
import WidgetIntro from './components/WidgetIntro';
import CustomEvent from './content/CustomEvent';
import ExplainContent from './content/ExplainContent';
import SettingContent from './content/SettingContent';

const SettingWrap = styled.div`
  position: relative;
  width: 350px;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background-color: var(--color-background-primary);
  ${props => (!props.showSetting ? 'display: none;' : '')}
  .widgetSettingHeader {
    margin: 14px var(--space-5) 0 var(--space-5);
    display: flex;
    align-items: center;
    position: relative;
    .closeIcon {
      position: absolute;
      right: 0px;
      top: 0px;
    }
  }

  .emptyStatus {
    margin-top: 240px;
    text-align: center;
  }
  .settingContentWrap {
    width: 100%;
    flex: 1;
    min-height: 0;
    padding: 0px var(--space-5) 60px var(--space-5);
    overflow-x: hidden;
  }
  .labelWrap {
    display: flex;
    margin-top: var(--space-2);
    .icon-help {
      margin-left: var(--space-1);
    }
    .ming.Checkbox {
      display: inline-flex;
      align-items: center;
      .Checkbox-box {
        margin-right: 10px;
        flex-shrink: 0;
        .icon-help {
          margin-left: var(--space-1);
        }
      }
      &.displayCover {
        align-items: flex-start;
        span:nth-child(2) {
          margin-top: -2px;
          white-space: break-spaces;
        }
      }
    }
  }
`;

type Widget = import('src/utils/controlTypes').FormControl;
interface SettingProps {
  widgets?: Widget[][] | undefined;
  activeWidget?: Widget | undefined;
  handleDataChange?(id: string | undefined, change: Widget, callback?: () => void): void;
  queryConfigs?: { id: string; eventType: number }[] | undefined;
  globalSheetInfo?: { worksheetId?: string | undefined } | undefined;
  isRecycle?: boolean | undefined;
  styleInfo?: { activeStatus?: boolean; info?: Record<string, unknown> } | undefined;
  setStyleInfo?(change: { info?: Record<string, unknown>; activeStatus?: boolean }): void;
  setActiveWidget?(widget: Widget): void;
  settingPanelFixed?: boolean | undefined;
  setPanelVisible?: ((update: { settingVisible: boolean }) => void) | undefined;
  batchActive?: unknown;
  settingPanelVisible?: boolean | undefined;
}

function WidgetSetting(props: SettingProps) {
  const {
    widgets = [],
    activeWidget: data = {},
    handleDataChange,
    queryConfigs = [],
    globalSheetInfo,
    isRecycle,
    styleInfo = {},
    setStyleInfo,
    setActiveWidget,
    settingPanelFixed,
    activeWidget,
    setPanelVisible = () => {},
    batchActive,
    settingPanelVisible,
    ...rest
  } = props;
  const { type, controlId } = data;
  const ENUM_TYPE = enumWidgetType[type!] as keyof typeof DEFAULT_CONFIG;
  const info = DEFAULT_CONFIG[ENUM_TYPE] || {};
  const queryId = _.get(getAdvanceSetting(data, 'dynamicsrc'), 'id');
  const queryConfig = _.find(queryConfigs, item => item.id === queryId) || {};
  const customQueryConfig = queryConfigs.filter(i => i.eventType === 1);

  const onChange = (obj: Partial<Widget>, callback?: () => void) => {
    if (isEmpty(obj)) return;
    handleDataChange!(controlId, { ...data, ...obj }, callback);
  };

  const showSetting = useMemo(() => {
    if (!settingPanelFixed) return true;
    return settingPanelFixed && settingPanelVisible;
  }, [settingPanelFixed, settingPanelVisible]);

  // 1: 设置，2: 样式， 3: 说明，4: 事件
  const [settingMode, setSettingMode] = useState(SETTING_MODE_DISPLAY.SETTING);
  const allProps = {
    ...rest,
    data,
    info,
    globalSheetInfo: globalSheetInfo!,
    widgets,
    settingMode,
    queryConfig,
    customQueryConfig,
    isRecycle,
    styleInfo,
    setStyleInfo,
    activeWidget,
    setActiveWidget,
    settingPanelFixed,
    fixedKey: 'settingPanelFixed',
    setPanelVisible,
    batchActive,
    settingPanelVisible,
    onChange: onChange,
  };

  const getContent = () => {
    if (!_.isEmpty(batchActive)) {
      return <WidgetBatchOption {...allProps} queryConfigs={queryConfigs} />;
    }

    if (styleInfo.activeStatus && !isRecycle)
      return (
        <WidgetStyleSetting {...allProps} handleChange={(obj: Record<string, unknown>) => setStyleInfo!({ info: { ...styleInfo.info, ...obj } })} />
      );
    if (isEmpty(data)) return <div className="emptyStatus">{_l('没有选中的字段')}</div>;
    if ([17, 18].includes(type!)) return <div className="emptyStatus">{_l('日期段控件已下架，不支持配置')}</div>;

    switch (settingMode) {
      case SETTING_MODE_DISPLAY.CONTROL_STYLE:
        return <StyleContent {...allProps} />;
      case SETTING_MODE_DISPLAY.DESC:
        return <ExplainContent {...allProps} />;
      case SETTING_MODE_DISPLAY.EVENT:
        return <CustomEvent {...allProps} />;
      default:
        return <SettingContent {...allProps} />;
    }
  };

  const renderHeader = () => {
    if (!_.isEmpty(batchActive)) return null;

    let content: React.JSX.Element | null = null;

    if (styleInfo.activeStatus && !isRecycle) {
      content = (
        <Fragment>
          <div className="Font17 Bold mRight10">{_l('表单样式')}</div>
          <FixedIcon {...allProps} />
        </Fragment>
      );
    } else {
      if (isEmpty(data) || [17, 18].includes(type!)) {
        content = <FixedIcon {...allProps} />;
      } else {
        content = (
          <WidgetIntro
            {...allProps}
            setSettingMode={(value: number) => {
              safeLocalStorageSetItem(`worksheetMode-${globalSheetInfo!.worksheetId}`, JSON.stringify(value));
              setSettingMode(value);
            }}
          />
        );
      }
    }

    return (
      <div className="widgetSettingHeader">
        {content}
        {!isRecycle && (
          <CloseIcon
            onClose={() => {
              setPanelVisible({ settingVisible: false });
              setActiveWidget!({});
              if (styleInfo.activeStatus) {
                setStyleInfo!({ activeStatus: false });
              }
            }}
          />
        )}
      </div>
    );
  };

  useEffect(() => {
    const tempMode = safeParse(window.localStorage.getItem(`worksheetMode-${globalSheetInfo!.worksheetId}`) || '1');
    const canNotSet = isRecycle || (controlId || '').includes('-') || !supportWidgetIntroOptions(data, tempMode);
    setSettingMode(canNotSet ? 1 : tempMode || settingMode);
  }, [controlId]);

  return (
    <SettingWrap id="widgetConfigSettingWrap" showSetting={showSetting}>
      {renderHeader()}
      <div className="settingContentWrap">{getContent()}</div>
    </SettingWrap>
  );
}

export default ErrorBoundary.wrap(WidgetSetting);
