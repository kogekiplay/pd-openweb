import type { FormControl } from 'src/utils/controlTypes';
import { Fragment } from 'react';
import { RadioGroup } from 'ming-ui';
import { SettingItem } from '../../styled';
import { handleAdvancedSettingChange } from '../../util/setting';
import DepartmentConfig from '../components/WidgetHighSetting/ControlSetting/DepartmentConfig';
import WidgetUserPermission from '../components/WidgetUserPermission';

const DEPARTMENT_TYPES = [
  {
    value: 0,
    text: _l('单选'),
  },
  {
    value: 1,
    text: _l('多选'),
  },
];

export default function Department(props: { data: FormControl; onChange: (change: Partial<FormControl>) => void; from?: number | string | undefined; fromExcel?: boolean | undefined }) {
  const { data, from, onChange, fromExcel } = props;
  const { enumDefault } = data;
  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">{_l('选择方式')}</div>
        <RadioGroup
          size="middle"
          checkedValue={enumDefault}
          data={DEPARTMENT_TYPES}
          onChange={type => {
            if (type !== enumDefault) {
              onChange(handleAdvancedSettingChange({ ...data, enumDefault: type, unique: false }, { defsource: '' }));
            }
          }}
        />
      </SettingItem>
      <DepartmentConfig {...props} />
      {from !== 'subList' && !fromExcel && <WidgetUserPermission {...props} />}
    </Fragment>
  );
}
