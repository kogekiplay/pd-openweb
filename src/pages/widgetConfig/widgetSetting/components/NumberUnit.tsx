import type { FormControl } from 'src/utils/controlTypes';
import { Input } from 'antd';
import { SettingItem } from '../../styled';

export default function NumberUnit({ data, onChange }: { data: FormControl; onChange: (change: Partial<FormControl>) => void }) {
  return (
    <SettingItem>
      <div className="settingItemTitle">{_l('单位')}</div>
      <Input value={data.unit} onChange={e => onChange({ unit: e.target.value })} />
    </SettingItem>
  );
}
