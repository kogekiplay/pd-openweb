import { Checkbox } from 'ming-ui';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';

// 操作设置
export default function SignatureOperate(props: {
  data: Parameters<typeof handleAdvancedSettingChange>[0];
  onChange: (value: ReturnType<typeof handleAdvancedSettingChange>) => void;
}) {
  const { data, onChange } = props;
  const { allowappupload = '1' } = getAdvanceSetting(data);

  return (
    <div className="labelWrap">
      <Checkbox
        size="small"
        text={_l('允许从移动设备扫码上传')}
        checked={allowappupload !== '0'}
        onClick={(checked: boolean) => onChange(handleAdvancedSettingChange(data, { allowappupload: String(+!checked) }))}
      />
    </div>
  );
}
