import type { FormControl } from 'src/utils/controlTypes';
import { Input } from 'antd';
import { SettingItem } from '../../styled';

export default function WidgetDes({ data = {}, onChange }: { data: FormControl & { desc?: string | undefined }; onChange: (change: Partial<FormControl>) => void }) {
  return (
    <SettingItem>
      <div className="settingItemTitle">{_l('字段说明')}</div>
      <Input.TextArea autoSize={false} rows={4} value={data.desc} onChange={e => onChange({ desc: e.target.value })} />
    </SettingItem>
  );
}
