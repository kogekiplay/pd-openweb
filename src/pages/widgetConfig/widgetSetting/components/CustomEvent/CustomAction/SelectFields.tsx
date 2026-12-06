import _ from 'lodash';
import ActionDropDown from 'src/pages/FormSet/components/columnRules/actionDropdown/ActionDropDown.jsx';
import { SYS, SYS_CONTROLS } from 'src/pages/widgetConfig/config/widget';
import { SettingItem } from '../../../../styled';
import { ACTION_VALUE_ENUM } from '../config';
import type { FormControl } from 'src/utils/controlTypes';

export default function SelectFields(props: {
  allControls: FormControl[];
  actionType?: number | string | undefined;
  actionItems?: NonNullable<React.ComponentProps<typeof ActionDropDown>['values']> | undefined;
  onSelectField?: (items: ApiPayload) => void;
  disabled?: boolean | undefined;
  hiddenTitle?: boolean | undefined;
  className?: string | undefined;
}) {
  const { allControls, actionType, actionItems = [], onSelectField = () => {}, disabled, hiddenTitle } = props;
  const filterSysControls = allControls.filter(i => !_.includes(SYS_CONTROLS.concat(SYS), i.controlId));
  return (
    <SettingItem className={props.className}>
      {!hiddenTitle && <div className="settingItemTitle">{_l('字段')}</div>}
      <ActionDropDown
        disabled={disabled}
        actionType={Number(actionType)}
        showSelectAll={actionType !== ACTION_VALUE_ENUM.ACTIVATE_TAB}
        values={actionItems}
        dropDownData={filterSysControls}
        onChange={(_key, value) => {
          onSelectField(value);
        }}
      />
    </SettingItem>
  );
}
