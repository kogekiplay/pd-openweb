import type { ComponentProps, ComponentType, ReactNode } from 'react';
import type { FormControl } from 'src/utils/controlTypes';

interface SettingContentProps {
  data?: FormControl | undefined;
  from?: string | undefined;
  [key: string]: any;
}

import { lazy, Suspense, useEffect, useState } from 'react';
import { CaretRightOutlined } from '@ant-design/icons';
import { Collapse } from 'antd';
import { LoadDiv } from 'ming-ui';
import { EXPAND_ITEMS } from '../../config/widget';
import { supportSettingCollapse } from '../../util';
import WorksheetReference from '../components/WorksheetReference';
import { SettingCollapseWrap } from './styled';

const { Panel } = Collapse;

const totalExpandKeys = EXPAND_ITEMS.map(i => i.key);
const collapseComponents = {
  WidgetBase: lazy(() => import('../components/WidgetBase')),
  WidgetOperate: lazy(() => import('../components/WidgetOperate')),
  WidgetHighSetting: lazy(() => import('../components/WidgetHighSetting')),
  WidgetSecurity: lazy(() => import('../components/WidgetSecurity')),
  BothWayRelate: lazy(() => import('../components/BothWayRelate')),
  WidgetPermission: lazy(() => import('../components/WidgetPermission')),
  WidgetMobile: lazy(() => import('../components/WidgetMobile')),
};

export default function SettingContent(props: SettingContentProps) {
  const { data: { controlId } = {}, from } = props;
  const [expandKeys, setExpandKeys] = useState<string[]>([]);

  const getPanelData = () => {
    const defaultItems: ((typeof EXPAND_ITEMS)[number] & { children: ReactNode })[] = [];
    EXPAND_ITEMS.forEach(item => {
      if (supportSettingCollapse(props, item.key)) {
        const Widget = collapseComponents[item.name as keyof typeof collapseComponents] as unknown as ComponentType<SettingContentProps>;
        if (!Widget) return;

        defaultItems.push({
          ...item,
          children: (
            <Suspense fallback={<LoadDiv className="mTop10" />}>
              <Widget {...props} />
            </Suspense>
          ),
        });
      }
    });
    return defaultItems;
  };

  useEffect(() => {
    setExpandKeys(totalExpandKeys);
  }, [controlId]);

  return (
    <SettingCollapseWrap
      bordered={false}
      activeKey={expandKeys}
      expandIcon={({ isActive }: { isActive: boolean }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
      onChange={(value: string[]) => {
        setExpandKeys(value);
      }}
    >
      {getPanelData().map(item => {
        return (
          <Panel
            header={item.label}
            key={item.key}
            {...(item.key === 'base' && from !== 'subList' ? { extra: <WorksheetReference {...(props as ComponentProps<typeof WorksheetReference>)} /> } : {})}
          >
            {item.children}
          </Panel>
        );
      })}
    </SettingCollapseWrap>
  );
}
