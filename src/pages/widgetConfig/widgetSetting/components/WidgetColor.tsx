import styled from 'styled-components';
import { ColorPicker, Icon } from 'ming-ui';

/**
 * 根据背景色判断文字颜色
 * @param {string} backgroundColor - 背景色，格式为 '#RRGGBB'
 * @returns {number} - 文字颜色判断值
 */
const getColorCountByBg = (backgroundColor: string) => {
  const parseHex = (hex: string) => parseInt(hex, 16);
  const [r, g, b] = [backgroundColor.slice(1, 3), backgroundColor.slice(3, 5), backgroundColor.slice(5, 7)].map(
    parseHex,
  );

  return r! * 0.299 + g! * 0.587 + b! * 0.114;
};

const SelectIcon = styled.div`
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${props => props.color};
  border-radius: var(--radius-sm);
  cursor: pointer;
  position: relative;
  margin-right: var(--space-1);
  .hoverMask {
    display: none;
    font-size: var(--font-lg);
  }
  .text {
    color: ${props => (props.textColor >= 192 ? 'var(--color-text-title)' : 'var(--color-white)')};
  }
  &:hover {
    .text {
      display: none;
    }
    .hoverMask {
      display: block;
      width: 100%;
      height: 100%;
      background: var(--color-background-overlay-light);
      text-align: center;
      line-height: 32px;
      color: var(--color-white);
      z-index: 1;
    }
  }
`;

const NormalIconStyle = styled.div`
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 34px;
  border: 1px solid var(--color-border-primary);
  background: var(--color-background-primary);
  & > div {
    position: relative;
    width: 24px;
    height: 24px;
    background: ${props => props.color};
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    .line {
      position: absolute;
      width: 135%;
      height: 1px;
      background: var(--color-error);
      transform: rotate(45deg);
      transform-origin: left;
    }
  }
`;

export default function WidgetColor({ handleChange, color, text, isNormal = true, fromWidget }: {
  handleChange: NonNullable<React.ComponentProps<typeof ColorPicker>['onChange']>;
  color?: string | undefined;
  text?: React.ReactNode;
  isNormal?: boolean;
  fromWidget?: boolean | undefined;
}) {
  return (
    <ColorPicker
      dynamicColor
      sysColor
      isPopupBody
      lightBefore
      value={color}
      fromWidget={fromWidget}
      onChange={handleChange}
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [-260, 0],
      }}
    >
      {isNormal ? (
        <NormalIconStyle color={color}>
          <div>{!color && <div className="line"></div>}</div>
        </NormalIconStyle>
      ) : (
        <SelectIcon color={color} textColor={getColorCountByBg(color!)}>
          <span className="text">{text}</span>
          <div className="hoverMask">
            <Icon icon="task_custom_btn_unfold" />
          </div>
        </SelectIcon>
      )}
    </ColorPicker>
  );
}
