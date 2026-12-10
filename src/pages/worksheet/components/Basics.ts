import styled, { keyframes } from 'src/utils/typedStyled';
import type {
  CardButtonProps,
  CircleProps,
  CssDimension,
  CustomButtonProps,
  HrProps,
  PositionProps,
  TipBlockProps,
} from './basicTypes';

// common
const commonInput = `
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  background: var(--color-background-primary);
  resize: none;
  width: 100%;
  padding: 10px;
  font-size: var(--font-sm);
  &::placeholder {
    color: var(--color-text-disabled);
  }
`;

export const commonShadow = `
  box-shadow: var(--shadow-lg);
`;

// 函数
const numberToPx = (number: CssDimension | undefined) => (number ? `${number}px` : '');

const resolveRadiusTier = (borderRadius: CssDimension, height: CssDimension): 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'pill' => {
  const r = Number(borderRadius);
  const h = Number(height);
  if (Number.isFinite(r) && Number.isFinite(h) && h > 0 && r >= h / 2) return 'pill';
  if (!Number.isFinite(r) || r <= 4) return 'xs';
  if (r <= 6) return 'sm';
  if (r <= 8) return 'md';
  if (r <= 12) return 'lg';
  return 'xl';
};

// 基础形状
export const Circle = styled.div<CircleProps>(
  ({ width = 20 }) => `
  display: inline-block;
  width: ${width}px;
  height: ${width}px;
  border-radius: var(--radius-circle);
`,
);
export const CustomButton = styled.div<CustomButtonProps>(
  ({
    fontSize = 13,
    height = 36,
    borderRadius = 3,
    padding = '0 16px',
    bg = 'var(--color-background-secondary)',
    color = 'var(--color-text-secondary)',
    hoverBg,
    hoverColor,
  }) => `
  cursor: pointer;
  font-size: ${fontSize}px;
  height: ${height}px;
  line-height: ${height}px;
  border-radius: ${Number(borderRadius) <= 0 ? '0' : `var(--radius-${resolveRadiusTier(borderRadius, height)})`};
  padding: ${padding};
  background-color: ${bg};
  color: ${color};
  &:hover {
    background-color: ${hoverBg || bg};
    color: ${hoverColor || color};
  }
`,
);

// html 元素
export const Hr = styled.div<HrProps>(
  ({ color = 'var(--color-border-primary)', margin = '20px 0' }) =>
    `border: none; border-top: 1px solid ${color}; margin: ${margin};`,
);
const H = styled.div`
  color: var(--color-text-title);
  font-weight: bold;
  vertical-align: middle;
  margin: var(--space-4) 0;
`;
export const H1 = styled(H)`
  font-size: 17px;
`;
export const H2 = styled(H)`
  font-size: 15px;
`;
export const H3 = styled(H)`
  font-size: var(--font-sm);
  margin: var(--space-5) 0 10px;
`;

export const Bold600 = styled.div`
  font-weight: 600;
`;

// 组件
export const Tip75 = styled.div`
  color: var(--color-text-secondary);
  font-size: var(--font-sm);
`;
export const Tip9e = styled.div`
  color: var(--color-text-tertiary);
  font-size: var(--font-sm);
`;
export const Tip99 = styled.div`
  color: var(--color-text-tertiary);
  font-size: var(--font-sm);
`;
export const Tipbd = styled.div`
  color: var(--color-text-disabled);
  font-size: var(--font-sm);
`;
export const TipBlock = styled.div<TipBlockProps>(
  ({ color = 'var(--color-text-tertiary)', bgcolor = 'var(--color-background-tertiary)' }) => `
  color: ${color};
  font-size: var(--font-sm);
  background-color: ${bgcolor};
  padding: var(--space-3);
`,
);

export const TextBlock = styled.div`
  border-radius: var(--radius-sm);
  height: 36px;
  line-height: 36px;
  background-color: var(--color-background-tertiary);
  color: var(--color-text-title);
  font-size: var(--font-md);
  padding: 0 10px;
`;

export const BorderBox = styled(TextBlock)`
  ${commonInput}
  input {
    border: none;
    background: inherit;
    font-size: inherit;
    width: 100%;
    margin-left: -1px;
  }
`;

export const Textarea = styled.textarea`
  ${commonInput}
`;

export const Absolute = styled.div<PositionProps>(
  ({ top, bottom, left, right }) => `
  position: absolute;
  top: ${numberToPx(top)};
  bottom: ${numberToPx(bottom)};
  left: ${numberToPx(left)};
  right: ${numberToPx(right)};
`,
);

export const Fixed = styled.div<PositionProps>(
  ({ top, bottom, left, right }) => `
  position: fixed;
  top: ${numberToPx(top)};
  bottom: ${numberToPx(bottom)};
  left: ${numberToPx(left)};
  right: ${numberToPx(right)};
`,
);

export const BlackBtn = styled.span`
  display: inline-block;
  cursor: pointer;
  font-size: var(--font-sm);
  margin-left: var(--space-4);
  border-radius: var(--radius-pill);
  padding: 0 var(--space-3);
  height: 32px;
  line-height: 32px;
  color: var(--color-white);
  background-color: var(--color-on-app-ink-24);
  .icon {
    position: relative;
    top: 2px;
    font-size: var(--font-xl);
    margin-right: 6px;
  }
  &:hover {
    background-color: var(--color-on-app-ink-30);
  }
`;

// 居中

export const VerticalMiddle = styled.div`
  display: flex;
  align-items: center;
`;

export const FlexCenter = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const FlexSpacer = styled.div`
  flex: 1;
`;

// animations

export const rotate = keyframes`
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
`;

export const CardButton = styled.span<CardButtonProps>`
  cursor: pointer;
  width: 22px;
  height: 22px;
  font-size: var(--font-md);
  border-radius: var(--radius-pill);
  background: var(--color-background-primary);
  color: var(--color-text-secondary);
  box-shadow: var(--shadow-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-background-secondary);
  ${({ isMobile }) => (isMobile ? 'width: 32px;height: 32px;font-size: var(--font-xl);' : '')}
  &:hover {
    ${({ isMobile }) =>
      !isMobile ? ' color: var(--color-text-title); box-shadow: var(--shadow-md);' : ''}
  }
  &.red:hover {
    color: var(--color-error-text);
  }
`;

export const FormTopImgCon = styled.div`
  width: 100%;
  border-radius: var(--radius-sm) var(--radius-sm) 0px 0px;
  overflow: hidden;
  img {
    width: 100%;
    height: auto;
  }
`;
