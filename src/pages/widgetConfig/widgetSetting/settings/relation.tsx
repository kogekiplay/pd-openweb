import type { FormControl } from 'src/utils/controlTypes';
import { Fragment } from 'react';
import { Dropdown } from 'ming-ui';
import { RELATION_OPTIONS } from '../../config/setting';
import { SettingItem } from '../../styled';

export default function Relation({ data, onChange }: { data: FormControl; onChange: (change: Partial<FormControl>) => void }) {
  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">{_l('类型')}</div>
        <Dropdown
          border
          value={data.enumDefault}
          data={RELATION_OPTIONS.filter(item => (item.isHide ? item.isHide(md.global.SysSettings.forbidSuites) : true))}
          onChange={value => onChange({ enumDefault: value })}
        />
      </SettingItem>
    </Fragment>
  );
}
