import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import { AnimationWrap, SettingItem } from 'src/pages/widgetConfig/styled';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../../util/setting';

export default function TreeTableLevel(props: { data: FormControl; onChange: (change: Partial<FormControl>) => void }) {
  const { data, onChange } = props;
  const { defaultlayer } = getAdvanceSetting(data);
  const LEVEL_SETTING_LIST = Array.from({ length: 5 }).map((_item, index) => ({
    text: `${index + 1}`,
    value: `${index + 1}`,
  }));

  return (
    <SettingItem>
      <div className="settingItemTitle">{_l('默认展开层级')}</div>
      <AnimationWrap>
        {LEVEL_SETTING_LIST.map(({ text, value }, index) => {
          return (
            <div
              key={index}
              className={cx('animaItem overflow_ellipsis', { active: defaultlayer === value })}
              onClick={() => onChange(handleAdvancedSettingChange(data, { defaultlayer: value }))}
            >
              {text}
            </div>
          );
        })}
      </AnimationWrap>
    </SettingItem>
  );
}
