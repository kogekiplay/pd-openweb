import _ from 'lodash';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getIconByType } from 'src/pages/widgetConfig/util';
import AddCondition from 'src/pages/worksheet/common/WorkSheetFilter/components/AddCondition';
import type { FormControl } from 'src/utils/controlTypes';

const Con = styled.div(
  ({ disabled }) => `
    display: flex;
    border-radius: var(--radius-sm);
    height: 36px;
    line-height: 34px;
    padding: 0 6px 0 10px;
    border: 1px solid var(--color-border-primary);
    min-width: 100px;
    cursor: ${disabled ? 'pointer' : ''};
    overflow: hidden;
    ${disabled ? 'background-color: var(--color-background-secondary)' : ''}
    .flex {
      flex: 1;
      overflow: hidden;
    }
    .placeholder {
      color: var(--color-text-disabled);
    }
    .downIcon {
      line-height: 34px;
      margin-left: var(--space-2);
    }
`,
);
const ControlIconItemCon = styled.div`
  display: flex;
  align-items: center;
  .controlName {
    flex: 1;
  }
`;

export interface ControlIconItemProps {
  control?: FormControl | undefined;
}

function ControlIconItem(props: ControlIconItemProps) {
  const { control = {} } = props;
  const iconName = getIconByType(control.type);
  return (
    <ControlIconItemCon>
      <Icon icon={iconName} className="textTertiary Font16 mRight8" />
      <span className="controlName ellipsis" title={control.controlName}>
        {control.controlName}
      </span>
    </ControlIconItemCon>
  );
}

ControlIconItem.propTypes = {
  control: shape({}),
};

export default function ControlSelect(props: { controls?: FormControl[] | undefined; [key: string]: any }) {
  const {
    disabled,
    selected,
    style,
    popupStyle,
    offset,
    doNotCloseMenuWhenAdd,
    controls = [],
    hiddenIds = [],
    children,
    isAppendToBody,
    onChange = () => {},
  } = props;
  const control = _.find(controls, { controlId: selected });
  return (
    <AddCondition
      style={popupStyle}
      disabled={disabled}
      renderInParent={!isAppendToBody}
      columns={controls.filter((c: FormControl) => !_.includes(hiddenIds, c.controlId))}
      doNotCloseMenuWhenAdd={doNotCloseMenuWhenAdd}
      onAdd={onChange}
      offset={offset || [0, 0]}
      classNamePopup="addControlDrop"
    >
      {children || (
        <Con disabled={disabled} className="controlSelect" style={style}>
          <div className="flex">
            {!control && <span className="placeholder">{_l('请选择')}</span>}
            {control && <ControlIconItem control={control} />}
          </div>
          <Icon icon="arrow-down-border" className="Font18 textTertiary downIcon" />
        </Con>
      )}
    </AddCondition>
  );
}

ControlSelect.propTypes = {
  disabled: bool,
  selected: string,
  style: shape({}),
  controls: arrayOf(shape({})),
  offset: arrayOf(number),
  hiddenIds: arrayOf(string),
  onChange: func,
};
