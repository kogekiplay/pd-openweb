import React from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import DropComponent from 'src/pages/widgetConfig/components/Dropdown';
import { DefaultEmpty, SectionItemWrap } from './style';
import './index.less';

const THEME_COLORS: Record<string, string> = {
  0: 'var(--color-warning)',
  1: 'var(--color-primary)',
  2: 'var(--color-success)',
};

const DropComponentWrap = styled(DropComponent)`
  padding: 0 var(--space-2) 0 var(--space-3);
  & > i {
    font-size: var(--font-lg) !important;
  }
`;

const renderItem = (newVal: string) => {
  let iconContent: React.JSX.Element | null = null;

  if (newVal === '1') {
    iconContent = <div className="rangeIcon"></div>;
  } else if (newVal === '2') {
    iconContent = <Icon icon="play_circle_filled" className="headerArrowIcon Font20" />;
  }

  return (
    <div
      className="mTop5 w100 mBottom5 flexColumn"
      style={{ background: 'var(--color-background-primary)', padding: '0 var(--space-3)', borderRadius: '3px' }}
    >
      <SectionItemWrap theme={THEME_COLORS[newVal]!} color="var(--color-text-primary)" sectionstyle={newVal}>
        <div className="titleBox">
          {iconContent}
          <div className="titleText">{_l('标题')}</div>
        </div>
      </SectionItemWrap>
      <DefaultEmpty />
    </div>
  );
};

const getDropData = () => {
  return Array.from({ length: 3 }).map((_item, index) => {
    const newVal = String(index);
    return {
      value: newVal,
      children: renderItem(newVal),
    };
  });
};

interface StyleSettingProps {
  sectionstyle: string;
  onChange: (value: string) => void;
}

export default function StyleSetting({ sectionstyle, onChange }: StyleSettingProps) {
  return (
    <DropComponentWrap
      /* 这个 props 会被 widgetConfig/components/Dropdown 原样透传给 antd 的 Dropdown，
         而 antd 6 已废弃 overlayClassName（"Please use `classNames.root` instead"）。
         全仓只有这一处是直达 antd Dropdown 的，其余几处走的是自家 Tooltip / SearchRecord，
         那两个包装器内部本来就已经转成 classNames.root 了。 */
      classNames={{ root: 'sectionStyleDrop' }}
      value={sectionstyle}
      data={getDropData()}
      renderDisplay={() => renderItem(sectionstyle)}
      onChange={(value: string) => onChange(value)}
    />
  );
}
