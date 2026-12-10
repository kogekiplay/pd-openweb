import type { CSSProperties, ReactNode } from 'react';
import { Tabs as AntdTabs } from 'antd';
import cx from 'classnames';

interface TabsProps<T> {
  className?: string | undefined;
  center?: boolean | undefined;
  tabStyle?: CSSProperties | undefined;
  tabs?: readonly T[] | undefined;
  active?: unknown;
  onChange?: ((tab: T) => void) | undefined;
}

export default function Tabs<T extends { text: ReactNode; value: unknown }>({
  className,
  center = true,
  tabStyle,
  tabs = [],
  active,
  onChange,
}: TabsProps<T>) {
  return (
    <AntdTabs
      className={cx('ming-ui-tabs', className)}
      centered={center}
      activeKey={String(tabs.findIndex(tab => tab.value === active))}
      items={tabs.map((tab, index) => ({ key: String(index), label: <span style={tabStyle}>{tab.text}</span> }))}
      onChange={key => {
        const tab = tabs[Number(key)];
        if (tab) onChange?.(tab);
      }}
    />
  );
}
