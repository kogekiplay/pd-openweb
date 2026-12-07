import { useEffect, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { SETTING_MODE_DISPLAY } from '../../../config/setting';
import { getAdvanceSetting } from '../../../util/setting';
import ExplainContent from '../../content/ExplainContent';
import SettingContent from '../../content/SettingContent';
import StyleContent from '../StyleContent';
import WidgetIntro from '../WidgetIntro';

import type { FormControl } from 'src/utils/controlTypes';

const SubControlConfigWrap = styled.div`
  position: absolute;
  background: var(--color-background-primary);
  top: 0;
  left: 0;
  width: 100%;
  bottom: 0;
  z-index: 9;
  display: flex;
  flex-direction: column;
  & > div:nth-child(2) {
    margin-top: 0;
    padding: 0 var(--space-5);
    flex: unset;
  }
  .subListConfigContent {
    flex: 1;
    min-width: 0;
    padding: 0 var(--space-5) 60px var(--space-5);
    overflow: auto;
    overflow-x: hidden;
  }
  .backToSupConfig {
    line-height: 36px;
    padding: var(--space-3) var(--space-5);
    font-size: 15px;
    color: var(--color-text-title);
    span {
      margin-left: 6px;
    }
  }
  .introSwitch .introSwitchMenu {
    width: 160px;
  }
`;

export default function SubControlConfig({
  subListData,
  controls,
  control,
  backTop,
  changeWidgetData,
  allControls,
  subQueryConfigs,
  updateSubQueryConfigs,
  ...rest
}: {
  subListData: { controlName?: string; dataSource?: string; [field: string]: any };
  controls: FormControl[];
  control?: FormControl;
  backTop: () => void;
  changeWidgetData: (...args: any[]) => void;
  allControls: FormControl[];
  subQueryConfigs?: { id: string; [field: string]: any }[];
  updateSubQueryConfigs?: any;
  [prop: string]: any;
}) {
  const { controlId } = control || {};
  const queryId = _.get(getAdvanceSetting(control, 'dynamicsrc'), 'id');
  const { controlName, dataSource: subListSheetId } = subListData;
  const [settingMode, setSettingMode] = useState(SETTING_MODE_DISPLAY.SETTING);

  const handleChange = (obj: Partial<FormControl>) => {
    changeWidgetData(controlId, obj);
  };

  const subListProps = {
    ...rest,
    subListData,
    data: control!,
    onChange: handleChange,
    from: 'subList',
    subListSheetId,
    settingMode: settingMode,
    allControls: controls.filter(c => c.controlId !== controlId),
    globalSheetControls: allControls,
    queryConfig: _.find(subQueryConfigs || [], i => i.id === queryId) || {},
    updateQueryConfigs: updateSubQueryConfigs,
    queryControls: controls, // 子表allControls被过滤过，用新字段覆盖
  };

  const getContent = () => {
    switch (settingMode) {
      case SETTING_MODE_DISPLAY.CONTROL_STYLE:
        return <StyleContent {...subListProps} />;
      case SETTING_MODE_DISPLAY.DESC:
        return <ExplainContent {...subListProps} />;
      default:
        return <SettingContent {...subListProps} />;
    }
  };

  useEffect(() => {
    setSettingMode(SETTING_MODE_DISPLAY.SETTING);
  }, [controlId]);

  return (
    <SubControlConfigWrap>
      <div className="backToSupConfig pointer" onClick={backTop}>
        <Icon icon="arrow-left-border" className="Font18 textSecondary" />
        <span className="Bold">{controlName}</span>
      </div>
      <WidgetIntro {...subListProps} setSettingMode={setSettingMode} />
      <div className="subListConfigContent">{getContent()}</div>
    </SubControlConfigWrap>
  );
}
