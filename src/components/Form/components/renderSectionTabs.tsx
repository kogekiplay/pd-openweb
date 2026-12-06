import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { getTitleStyle, normalizeLegacyNeutralTextColor } from 'src/utils/controlCommon';
import type { ControlAdvancedSetting, FormControl } from 'src/utils/controlTypes';
import { isRelateRecordTableStore } from 'src/utils/subListStoreTypes';

const Tab = styled.div<{ titleColor?: string | undefined; titleStyle?: string | undefined }>`
  flex: 0 0 auto;
  position: relative;
  line-height: 55px;
  padding: 0 19px;
  font-size: 15px;
  color: var(--color-text-title);
  text-align: center;
  cursor: pointer;
  font-weight: bold;
  max-width: 220px;
  display: flex;
  align-items: center;
  &:hover {
    background-color: var(--color-overlay-ink-4);
    &:after {
      display: none;
    }
  }
  &:after {
    content: ' ';
    position: absolute;
    top: 18px;
    bottom: 18px;
    width: 1px;
    background-color: var(--color-overlay-ink-4);
    right: 0px;
  }
  &:last-child:after {
    display: none;
  }
  &.active:before {
    content: ' ';
    position: absolute;
    left: 0px;
    right: 0px;
    height: 3px;
    background-color: var(--color-primary);
    bottom: 0px;
  }
  .tabName {
    ${props => props.titleColor && `color: ${props.titleColor};`};
    ${props => props.titleStyle && `${props.titleStyle};`};
  }
`;
const Num = styled.div`
  display: inline-block;
  color: var(--color-text-secondary);
  white-space: pre;
`;

const IconCon = styled.span<{ isFixedRight: boolean }>`
  line-height: 18px;
  display: inline-block;
  ${props => (props.isFixedRight ? 'margin-left: 10px;' : ' margin-right: 10px;')}
`;

type SectionTabControl = FormControl & {
  controlId: string;
  advancedSetting: ControlAdvancedSetting;
  iconUrl?: string | undefined;
};

interface SectionTabsProps {
  widgetStyle?: ControlAdvancedSetting | undefined;
  controls?: SectionTabControl[] | undefined;
  activeControlId?: string | undefined;
  onClick: (controlId: string, control: FormControl) => void;
  showTip?: boolean | undefined;
  isFixedLeft?: boolean | undefined;
}

export function renderTabs(props: SectionTabsProps) {
  const {
    widgetStyle = {},
    controls = [],
    activeControlId,
    onClick,
    showTip = false,
    isFixedLeft,
  } = props;

  function renderIcon(control: SectionTabControl) {
    let iconUrl = control.iconUrl;
    const showIcon = _.get(widgetStyle, 'showicon') || '1';
    const isFixedActive = _.includes(['3', '4'], widgetStyle['tabposition']) && activeControlId === control.controlId;
    const isFixedRight = widgetStyle['tabposition'] === '4';

    if (showIcon !== '1') return null;

    if (_.includes([51, 52], control.type)) {
      const icon = _.get(control, 'advancedSetting.icon');

      if (!icon) {
        const defaultIcon = control.type === 51 ? 'Worksheet_query' : 'subheader';
        return (
          <IconCon isFixedRight={isFixedRight}>
            <Icon icon={defaultIcon} className="Font20" style={{ color: 'var(--color-text-secondary)' }} />
          </IconCon>
        );
      }

      iconUrl = safeParse(icon).iconUrl;
    }

    return (
      iconUrl && (
        <IconCon isFixedRight={isFixedRight}>
          <SvgIcon
            url={iconUrl}
            fill={isFixedActive ? 'var(--color-primary)' : 'var(--color-text-secondary)'}
            size={20}
          />
        </IconCon>
      )
    );
  }

  return (
    <Fragment>
      {controls.map((control, i) => {
        let showNum =
          _.get(control, 'advancedSetting.showcount') !== '1' &&
          control.type !== 51 &&
          _.isNumber(Number(control.value)) &&
          !_.isNaN(Number(control.value)) &&
          Number(control.value) !== 0;
        let num = control.value || 0;

        if (control.type === 29 && isRelateRecordTableStore(control.store) && !control.store.getState().loading) {
          num = control.store.getState().tableState.count;
        }

        const titleStyle = getTitleStyle(control.advancedSetting.titlestyle);
        return (
          <Tooltip key={i} placement="right" title={!showTip ? '' : control.controlName}>
            <Tab
              key={i}
              titleStyle={titleStyle}
              titleColor={
                control.advancedSetting.titlecolor
                  ? normalizeLegacyNeutralTextColor(control.advancedSetting.titlecolor)
                  : undefined
              }
              title={control.controlName}
              className={cx('ellipsis sectionTabItem', activeControlId === control.controlId ? 'active' : '')}
              onClick={() => {
                if (activeControlId !== control.controlId) {
                  onClick(control.controlId, control);
                }
              }}
            >
              {renderIcon(control)}
              <span className="ellipsis tabName">{control.controlName}</span>
              {showNum && !!num && <Num>{isFixedLeft ? num : `（${num}）`}</Num>}
            </Tab>
          </Tooltip>
        );
      })}
    </Fragment>
  );
}
