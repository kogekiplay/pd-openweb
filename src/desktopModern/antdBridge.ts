import { theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { readability, TinyColor } from '@ctrl/tinycolor';
import type { ThemeMode } from 'src/common/theme';
import { antdTheme, mixWithTransparent, PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { buildDesktopSkinVars } from './skins';

const FONT_FAMILY = [
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  '"PingFang SC"',
  '"Hiragino Sans GB"',
  '"Microsoft YaHei"',
  'sans-serif',
].join(', ');

export function buildDesktopAntdTheme(mode: ThemeMode, appSeed?: string | null): ThemeConfig {
  const safeSeed = appSeed && new TinyColor(appSeed).isValid ? appSeed : PLATFORM_PRIMARY;
  const skin = buildDesktopSkinVars(mode, safeSeed);
  const sharedTheme = antdTheme(safeSeed);
  const dark = mode === 'dark';
  const radii = { borderRadius: 8, borderRadiusSM: 6, borderRadiusLG: 12 };
  const surface = skin['--pd-surface-bg'];
  const subtle = skin['--pd-subtle-bg'];
  const elevated = skin['--pd-elevated-bg'];
  const text = skin['--pd-text-primary'];
  const border = skin['--pd-border-subtle'];
  const accent = skin['--pd-accent'];
  const accentText = skin['--pd-accent-text'];
  const soft = skin['--pd-accent-soft'];
  const softHover = skin['--pd-accent-soft-hover'];
  const buttonColor = skin['--pd-accent-solid'];
  const buttonText = skin['--pd-accent-on-solid'];
  const floatShadow = skin['--pd-shadow-float'];

  const sharedHover = new TinyColor(sharedTheme.components['Button']?.['colorPrimaryHover']).toHexString();
  const buttonBase = new TinyColor(buttonColor);
  const buttonTone = new TinyColor(buttonText).isLight()
    ? new TinyColor({ r: 0, g: 0, b: 0 })
    : new TinyColor({ r: 255, g: 255, b: 255 });
  const buttonHover =
    !dark && sharedHover !== buttonColor && readability(sharedHover, buttonText) >= 4.5
      ? sharedHover
      : buttonBase.mix(buttonTone, 9).toHexString();
  const field = {
    ...radii,
    colorBgContainer: subtle,
    colorBorder: border,
    activeBorderColor: accent,
    hoverBorderColor: accentText,
  };
  const overlay = { ...radii, colorBgElevated: elevated, boxShadowSecondary: floatShadow };
  const drawer = {
    ...overlay,
    boxShadowDrawerLeft: floatShadow,
    boxShadowDrawerRight: floatShadow,
    boxShadowDrawerUp: floatShadow,
    boxShadowDrawerDown: floatShadow,
  };
  // Antd styles use a filter shadow on arrowed overlays.
  const shadowInk = new TinyColor(dark ? skin['--pd-shell-bg'] : text);
  const arrowOverlay = {
    ...overlay,
    dropShadowPopover:
      `drop-shadow(0 4px 10px ${mixWithTransparent(shadowInk, dark ? 0.32 : 0.08)}) ` +
      `drop-shadow(0 12px 22px ${mixWithTransparent(shadowInk, dark ? 0.48 : 0.12)})`,
  };

  return {
    algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      ...sharedTheme.token,
      // ConfigProvider takes the original seed and derives the mode-specific primary from it.
      colorPrimary: safeSeed,
      colorTextLightSolid: buttonText,
      colorBgBase: skin['--pd-shell-bg'],
      colorBgContainer: surface,
      colorBgElevated: elevated,
      colorBgLayout: skin['--pd-shell-bg'],
      colorBorder: border,
      colorBorderSecondary: skin['--pd-border-hairline'],
      colorText: text,
      colorTextSecondary: skin['--pd-text-secondary'],
      colorTextTertiary: skin['--pd-text-tertiary'],
      ...radii,
      boxShadowSecondary: floatShadow,
      fontFamily: FONT_FAMILY,
    },
    components: {
      Button: {
        ...radii,
        colorPrimary: buttonColor,
        colorPrimaryHover: buttonHover,
        colorPrimaryActive: buttonBase.mix(buttonTone, 17).toHexString(),
        primaryColor: buttonText,
        solidTextColor: buttonText,
      },
      Input: {
        ...field,
        activeBg: subtle,
        hoverBg: skin['--pd-hover-bg'],
        activeShadow: `0 0 0 2px ${skin['--pd-focus-ring']}`,
      },
      Select: {
        ...field,
        ...overlay,
        selectorBg: subtle,
        activeOutlineColor: skin['--pd-focus-ring'],
        optionActiveBg: skin['--pd-hover-bg'],
        optionSelectedBg: soft,
        optionSelectedColor: accentText,
      },
      Modal: { ...overlay, contentBg: elevated, headerBg: elevated, footerBg: elevated, boxShadow: floatShadow },
      Drawer: drawer,
      Dropdown: overlay,
      Popover: arrowOverlay,
      Tooltip: { ...arrowOverlay, colorBgSpotlight: elevated, colorTextLightSolid: text },
      Tabs: {
        ...radii,
        cardBg: subtle,
        inkBarColor: accent,
        itemColor: skin['--pd-text-secondary'],
        itemActiveColor: accentText,
        itemHoverColor: accentText,
        itemSelectedColor: accentText,
      },
      Table: {
        ...radii,
        headerBorderRadius: radii.borderRadiusLG,
        headerBg: subtle,
        headerColor: text,
        borderColor: border,
        rowHoverBg: skin['--pd-hover-bg'],
        rowSelectedBg: soft,
        rowSelectedHoverBg: softHover,
      },
    },
  };
}
