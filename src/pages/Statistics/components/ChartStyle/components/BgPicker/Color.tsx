import type { ComponentRef, Ref } from 'react';
import styled from 'styled-components';
import { ColorPicker } from 'ming-ui';
import { replaceColor } from 'statistics/Charts/NumberChart';
import { APP_NAV_WHITE } from 'src/utils/domain/app/color';

interface ColorProps {
  themeColor: string;
  value: string;
  colorPickerRef: Ref<ComponentRef<typeof ColorPicker>>;
  config: { bgColor?: string };
  onChange: (patch: { bgStyleValue: string; bgColor: string }) => void;
}

const Wrap = styled.div`
  .ColorPickerPanelTrigger {
    background: transparent;
    padding: 0;
    border-radius: 0;
    box-shadow: none;
  }
`;

export default (props: ColorProps) => {
  const { themeColor, value, colorPickerRef, config, onChange } = props;
  const { bgColor = APP_NAV_WHITE } = config;
  const { iconColor } = replaceColor({ iconColor: bgColor }, {}, themeColor);
  return (
    <Wrap>
      <ColorPicker
        ref={colorPickerRef}
        notTrigger={true}
        sysColor={true}
        themeColor={themeColor}
        value={iconColor}
        onChange={(color: string) => {
          onChange({ bgStyleValue: value, bgColor: color });
        }}
      />
    </Wrap>
  );
};
