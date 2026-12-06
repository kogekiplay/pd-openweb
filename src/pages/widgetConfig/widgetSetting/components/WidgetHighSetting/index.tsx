import type { ComponentProps } from 'react';

import ControlSetting from './ControlSetting';

// 高级设置
export default function WidgetHighSetting(props: ComponentProps<typeof ControlSetting>) {
  return <ControlSetting {...props} />;
}
