import { useRef, useState } from 'react';
import { Tabs } from 'antd';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Tooltip } from 'ming-ui/antd-components';
import { replaceColor } from 'statistics/Charts/NumberChart';
import { APP_NAV_WHITE } from 'src/utils/domain/app/color';
import Color from './Color';
import Custom from './Custom';
import Gradient from './Gradient';
import Image, { images } from './Image';

const Wrap = styled.div`
  background: var(--color-background-primary);
  border-radius: var(--radius-md);
  width: 485px;
  box-shadow: var(--shadow-lg);
  .ant-tabs {
    .ant-tabs-nav {
      margin: 0 !important;
    }
    .ant-tabs-tab-active {
      font-weight: bold;
    }
    .ant-tabs-tab-btn {
      color: var(--color-text-secondary);
    }
    .ant-tabs-tab {
      padding: 9px 0;
    }
    .ant-tabs-nav-list {
      padding: 0 15px;
    }
    .ant-tabs-content {
      padding: 10px;
    }
  }
`;

const ClearWrap = styled.div`
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  background-color: var(--color-background-primary);
  position: relative;
  &:hover {
    border-color: var(--color-text-disabled);
  }
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 1px;
    background-color: var(--color-error);
    transform: rotateZ(-45deg) scale(1.35);
  }
`;

const TABS = [
  {
    name: _l('纯色'),
    value: 'color',
  },
  {
    name: _l('渐变'),
    value: 'gradient',
  },
  {
    name: _l('图片'),
    value: 'image',
  },
  {
    name: _l('自定义'),
    value: 'custom',
  },
];

export default function BgPicker(props: {
  themeColor: string;
  config: { bgStyleValue?: string; bgColor?: string; gradient?: string; bgImageIndex?: number };
  displaySetup?: { previewUrl?: string; imageUrl?: string } | undefined;
  handleChangeDisplaySetup?: (config: Record<string, unknown>) => void;
  onChange: (config: Record<string, unknown>) => void;
}) {
  const { themeColor, config, onChange } = props;
  const { bgStyleValue } = config;
  const [tab, setTab] = useState(bgStyleValue || TABS[0]!.value);
  const colorPickerRef = useRef<any>(undefined);

  const getBgStyle = () => {
    if (bgStyleValue === 'color') {
      const { bgColor = APP_NAV_WHITE } = config;
      const { iconColor } = replaceColor({ iconColor: bgColor }, {}, themeColor);
      return { backgroundColor: iconColor };
    }

    if (bgStyleValue === 'gradient') {
      const { gradient } = config;
      return { background: `linear-gradient(${gradient})` };
    }

    if (bgStyleValue === 'image') {
      const { bgImageIndex } = config;
      const src = images(`./${bgImageIndex}.jpg`);
      return { backgroundImage: `url(${src})`, backgroundSize: 'cover' };
    }

    if (bgStyleValue === 'custom') {
      const { displaySetup } = props;
      const previewUrl = displaySetup!.previewUrl || displaySetup!.imageUrl;
      return { backgroundImage: `url(${previewUrl})`, backgroundSize: 'cover' };
    }

    return { backgroundColor: 'var(--color-background-primary)' };
  };

  return (
    <Trigger
      zIndex={1000}
      action={['click']}
      popupAlign={{ points: ['tl', 'bl'], offset: [0, 5], overflow: { adjustX: true, adjustY: true } }}
      onPopupVisibleChange={visible => {
        if (!visible && colorPickerRef.current) {
          colorPickerRef.current.onClose();
        }
      }}
      popup={
        <Wrap>
          <Tabs
            activeKey={tab}
            onChange={tab => {
              setTab(tab);
            }}
            tabBarExtraContent={
              <Tooltip title={_l('清空')} placement="bottom">
                <ClearWrap
                  className="pointer mRight10"
                  onClick={() => {
                    onChange({ bgStyleValue: '', bgColor: APP_NAV_WHITE });
                  }}
                />
              </Tooltip>
            }
            items={TABS.map(tab => ({
              key: tab.value,
              label: tab.name,
              children: (
                <>
                  {tab.value === 'color' && <Color value={tab.value} {...props} colorPickerRef={colorPickerRef} />}
                  {tab.value === 'gradient' && <Gradient value={tab.value} {...props} />}
                  {tab.value === 'image' && <Image value={tab.value} {...props} />}
                  {tab.value === 'custom' && <Custom value={tab.value} {...props} />}
                </>
              ),
            }))}
          />
        </Wrap>
      }
    >
      <div className="colorWrap pointer overflowHidden pAll0">
        <div className="colorBlock" style={getBgStyle()}></div>
      </div>
    </Trigger>
  );
}
