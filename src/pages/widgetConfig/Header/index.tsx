import type { ComponentProps } from 'react';

import Header from 'src/components/worksheetConfigHeader';

export default function WidgetConfigHeader({ name: worksheetName, ...rest }: Omit<ComponentProps<typeof Header>, 'worksheetName'> & { name: string }) {
  const widgetProps = { ...rest, worksheetName, showAiBtn: !md.global.SysSettings.hideAIBasicFun };
  return <Header {...widgetProps} />;
}
