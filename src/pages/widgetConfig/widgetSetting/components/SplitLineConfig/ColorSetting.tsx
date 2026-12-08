import styled from 'styled-components';
import { ColorPicker, Icon } from 'ming-ui';

interface ColorSettingProps {
  defaultValue: string;
  value?: string;
  onChange: (color: string) => void;
  themeFollow?: boolean;
}

const ColorBox = styled.div`
  width: 100px;
  height: 32px;
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  padding: var(--space-1);
  box-sizing: border-box;
  display: flex;
  .boxBg {
    flex: 1;
    border-radius: var(--radius-sm);
    background: ${props => props.background};
  }
  .iconBox {
    padding: var(--space-1);
    line-height: 15px;
    color: var(--color-text-disabled);
    font-size: var(--font-md);
    margin-left: 5px;
    border-radius: var(--radius-sm);
    &:hover {
      background: var(--color-background-hover);
    }
  }
`;

export default function ColorSetting(props: ColorSettingProps) {
  const { defaultValue, value, onChange, themeFollow } = props;

  return (
    <ColorPicker
      themeFollow={themeFollow}
      dynamicColor
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [-260, 3],
      }}
      sysColor
      isPopupBody
      value={value}
      onChange={(value: string) => onChange(value)}
    >
      <ColorBox background={value}>
        <div className="boxBg"></div>
        {value && value.toLowerCase().includes(defaultValue) ? (
          <Icon icon="arrow-down-border" className="iconBox" />
        ) : (
          <Icon
            icon="rotate"
            className="iconBox"
            onClick={e => {
              e.stopPropagation();
              onChange(defaultValue);
            }}
          />
        )}
      </ColorBox>
    </ColorPicker>
  );
}
