import { readability, TinyColor } from '@ctrl/tinycolor';

export type AppIconToneMode = 'light' | 'dark';
export type AppIconSkinHint = 'pure-minimal' | 'warm-paper' | 'deep-space' | 'translucent-frost' | string;

export interface AppIconVisualStyle {
  background: string;
  boxShadow: string;
  iconFill: string;
  isPreserve?: boolean;
}

const WHITE = new TinyColor({ r: 255, g: 255, b: 255 });
const SLATE = { h: 215, s: 0.18, l: 0.44 };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const tint = (h: number, s: number, l: number, a = 1) => new TinyColor({ h, s, l, a }).toRgbString();
const gradient = (top: string, bottom: string) => `linear-gradient(180deg, ${top}, ${bottom})`;
const border = (color: string) => `inset 0 0 0 1px ${color}`;

export function isPreserveColorIcon(icon?: string | null, iconUrl?: string | null): boolean {
  const suffix = /_preserve(?:\.svg)?$/i;
  return suffix.test(icon ?? '') || suffix.test((iconUrl ?? '').split(/[?#]/, 1)[0] ?? '');
}

function seedFrom(color?: string | null) {
  const seed = new TinyColor(color ?? '');
  const { r, g, b } = seed.toRgb();
  const hsl = seed.toHsl();
  return !seed.isValid || hsl.a === 0 || hsl.s < 0.14 || Math.max(r, g, b) - Math.min(r, g, b) < 0.04 * 255
    ? SLATE
    : hsl;
}

export function resolveAppIconVisual({
  iconColor,
  icon,
  iconUrl,
  mode = 'light',
  skin,
  variant = 'app',
}: {
  iconColor?: string | null | undefined;
  icon?: string | null | undefined;
  iconUrl?: string | null | undefined;
  mode?: AppIconToneMode | undefined;
  skin?: AppIconSkinHint | undefined;
  variant?: 'app' | 'item' | undefined;
}): AppIconVisualStyle {
  const dark = mode === 'dark';
  const warm = skin === 'warm-paper';
  if (isPreserveColorIcon(icon, iconUrl)) {
    return {
      background: dark ? tint(215, 0.16, 0.18) : warm ? tint(38, 0.28, 0.98) : WHITE.toHexString(),
      boxShadow: border(dark ? tint(215, 0.2, 0.8, 0.2) : tint(215, 0.2, 0.2, 0.13)),
      iconFill: 'currentColor',
      isPreserve: true,
    };
  }

  const { h, s, l } = seedFrom(iconColor);
  const saturation = Math.min(s, warm ? 0.62 : 0.7);
  const brightIcon = dark ? tint(h, Math.min(s, 0.8), 0.76) : '';
  if (variant === 'item') {
    return {
      background: tint(h, saturation, dark ? 0.45 : 0.42, dark ? 0.18 : 0.12),
      boxShadow: border(tint(h, saturation, dark ? 0.65 : 0.32, 0.22)),
      iconFill: dark ? brightIcon : tint(h, saturation, 0.235),
    };
  }

  if (dark) {
    const glassSaturation = Math.min(s, 0.48);
    return {
      background: gradient(tint(h, glassSaturation, 0.35, 0.28), tint(h, glassSaturation, 0.3, 0.15)),
      boxShadow: `inset 0 1px 0 ${tint(h, glassSaturation, 0.77, 0.25)}, ${border(tint(h, glassSaturation, 0.61, 0.32))}`,
      iconFill: brightIcon,
    };
  }

  const red = h < 38 || h > 295;
  const hueSaturation = red ? Math.min(saturation, 0.68) : saturation;
  const yellowGreen = h >= 38 && h <= 195;
  const indigo = h >= 235 && h <= 295;
  const min = yellowGreen ? 0.36 : indigo ? 0.46 : red ? 0.44 : 0.43;
  const max = yellowGreen ? 0.43 : indigo ? 0.54 : 0.5;
  let lightness = clamp(l, min, max);
  let top = tint(h, hueSaturation, lightness + 0.045);
  while (readability(WHITE, top) < 3.8) {
    lightness -= 0.01;
    top = tint(h, hueSaturation, lightness + 0.045);
  }
  return {
    background: gradient(top, tint(h, hueSaturation, lightness - 0.045)),
    boxShadow: `inset 0 1px 0 ${tint(h, hueSaturation, 0.95, 0.32)}, ${border(tint(h, hueSaturation, 0.18, 0.2))}, 0 2px 5px ${tint(h, hueSaturation, 0.24, 0.22)}`,
    iconFill: WHITE.toHexString(),
  };
}
