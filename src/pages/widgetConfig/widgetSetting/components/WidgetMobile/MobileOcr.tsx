import { Checkbox } from 'ming-ui';
import { updateConfig } from '../../../util/setting';

// 移动端设置
export default function WidgetOcr({ data, onChange }: {
  data: { strDefault?: string | undefined };
  onChange: (patch: { strDefault: string }) => void;
}) {
  const { strDefault } = data;
  const [disableAlbum] = (strDefault || '00').split('');

  return (
    <div className="labelWrap">
      <Checkbox
        size="small"
        checked={disableAlbum === '1'}
        onClick={(checked: boolean) =>
          onChange({ strDefault: updateConfig({ config: strDefault || '00', value: +!checked, index: 0 } as { config: string; value: number; index: number }) })
        }
        text={_l('禁用相册')}
      />
    </div>
  );
}
