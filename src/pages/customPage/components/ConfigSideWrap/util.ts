import { generate } from '@ant-design/colors';
import type { CustomPageTitleStyles } from '../../configTypes';

export const defaultTitleStyles = {
  color: 'var(--color-text-primary)',
  fontSize: 15,
  fontBold: true,
  fontItalic: false,
  textAlign: 'left',
  index: 0,
} satisfies CustomPageTitleStyles;

export const replaceTitleColor = <Style extends Partial<CustomPageTitleStyles>>(data: Style, themeColor?: string | null) => {
  data = { ...data };
  if (data.color === 'DARK_COLOR' && themeColor) {
    data.color = themeColor;
  }

  if (data.color === 'LIGHT_COLOR' && themeColor) {
    data.color = generate(themeColor)[0]!;
  }

  return data;
};

export const replaceTitleStyle = (data: Partial<CustomPageTitleStyles>, themeColor?: string | null) => {
  const { color } = replaceTitleColor(data, themeColor);
  const style = {
    fontSize: data.fontSize,
    fontWeight: data.fontBold ? 'bold' : undefined,
    fontStyle: data.fontItalic ? 'italic' : undefined,
    color,
  };
  return style;
};
