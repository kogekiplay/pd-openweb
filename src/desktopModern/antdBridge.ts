import { theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { readability, TinyColor } from '@ctrl/tinycolor';
import type { ThemeMode } from 'src/common/theme';
import { buildThemeVars, mixWithTransparent } from 'src/common/theme/palette';
import { resolveEffectiveDesktopSkin } from './preferences';
import type { DesktopAppearancePrefs } from './preferences';
import { buildDesktopSkinVars, resolveCuratedSkinAccent } from './skins';

const FONT_FAMILY = [
  "'Inter'",
  '-apple-system',
  'BlinkMacSystemFont',
  "'SF Pro Text'",
  "'PingFang SC'",
  "'HarmonyOS Sans SC'",
  "'Microsoft YaHei UI'",
  'sans-serif',
].join(', ');

export function buildDesktopAntdTheme(
  mode: ThemeMode,
  appSeed?: string | null,
  prefs?: DesktopAppearancePrefs,
  systemReducedMotion = false,
): ThemeConfig {
  const skinId = resolveEffectiveDesktopSkin(mode, prefs?.skin);
  const safeSeed = appSeed && new TinyColor(appSeed).isValid ? appSeed : resolveCuratedSkinAccent(skinId, mode);
  const skin = buildDesktopSkinVars(mode, safeSeed, prefs);
  const dark = mode === 'dark';
  const radii = {
    borderRadiusXS: Number.parseInt(skin['--pd-radius-xs'], 10),
    borderRadiusSM: Number.parseInt(skin['--pd-radius-sm'], 10),
    borderRadius: Number.parseInt(skin['--pd-radius-md'], 10),
    borderRadiusLG: Number.parseInt(skin['--pd-radius-lg'], 10),
  };
  const control = {
    controlHeightSM: Number.parseInt(skin['--pd-control-height-sm'], 10),
    controlHeight: Number.parseInt(skin['--pd-control-height'], 10),
    controlHeightLG: Number.parseInt(skin['--pd-control-height-lg'], 10),
  };
  const navItemHeight = Number.parseInt(skin['--pd-nav-item-height'], 10);
  const cardPadding = Number.parseInt(skin['--pd-card-padding'], 10);
  const surface = skin['--pd-surface-bg'];
  const subtle = skin['--pd-subtle-bg'];
  const hover = skin['--pd-hover-bg'];
  const inputBg = skin['--color-background-input'];
  const inputBorder = skin['--pd-input-border'];
  const focus = skin['--pd-focus-ring'];
  const elevated = skin['--pd-elevated-bg'];
  const text = skin['--pd-text-primary'];
  const border = skin['--pd-border-subtle'];
  const accentText = skin['--pd-accent-text'];
  const soft = skin['--pd-accent-soft'];
  const softHover = skin['--pd-accent-soft-hover'];
  const buttonColor = skin['--pd-accent-solid'];
  const buttonText = skin['--pd-accent-on-solid'];
  const floatShadow = skin['--pd-shadow-float'];

  const sharedHover = dark ? '' : buildThemeVars(safeSeed, mode)['--color-primary-solid-hover'];
  const buttonBase = new TinyColor(buttonColor);
  const buttonTone = new TinyColor(buttonText).isLight()
    ? new TinyColor({ r: 0, g: 0, b: 0 })
    : new TinyColor({ r: 255, g: 255, b: 255 });
  const buttonHover =
    sharedHover && sharedHover !== buttonColor && readability(sharedHover, buttonText) >= 4.5
      ? sharedHover
      : buttonBase.mix(buttonTone, 9).toHexString();
  const buttonActive = buttonBase.mix(buttonTone, 17).toHexString();
  const solidControl = { colorPrimary: buttonColor, colorPrimaryHover: buttonHover, colorPrimaryActive: buttonActive };
  const field = {
    ...radii,
    colorBgContainer: inputBg,
    colorBorder: inputBorder,
    activeBorderColor: focus,
    hoverBorderColor: focus,
  };
  const inputStates = { activeBg: inputBg, hoverBg: inputBg, activeShadow: `0 0 0 2px ${focus}` };
  const overlay = { ...radii, colorBgElevated: elevated, boxShadowSecondary: floatShadow };
  const menuPopupRadius = Math.min(radii.borderRadiusLG, 12);
  const menuItemRadius = Math.max(menuPopupRadius - 4, 2);
  const menuOverlay = { ...overlay, borderRadiusLG: menuPopupRadius, borderRadiusSM: menuItemRadius };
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
      // ConfigProvider takes the original seed and derives the mode-specific primary from it.
      colorPrimary: safeSeed,
      colorLink: accentText,
      colorLinkHover: focus,
      colorLinkActive: accentText,
      colorTextLightSolid: buttonText,
      colorBgBase: skin['--pd-shell-bg'],
      colorBgContainer: surface,
      colorBgElevated: elevated,
      colorBgLayout: skin['--pd-shell-bg'],
      colorBorder: border,
      colorBorderSecondary: skin['--pd-border-hairline'],
      controlItemBgHover: hover,
      controlItemBgActive: soft,
      controlItemBgActiveHover: softHover,
      colorText: text,
      colorTextSecondary: skin['--pd-text-secondary'],
      colorTextTertiary: skin['--pd-text-tertiary'],
      ...radii,
      ...control,
      ...(prefs?.motion === 'reduced' || systemReducedMotion
        ? { motion: false, motionDurationFast: '0s', motionDurationMid: '0s', motionDurationSlow: '0s' }
        : {}),
      boxShadowSecondary: floatShadow,
      fontFamily: FONT_FAMILY,
    },
    components: {
      Button: {
        ...radii,
        ...solidControl,
        primaryColor: buttonText,
        solidTextColor: buttonText,
      },
      Input: { ...field, ...inputStates },
      InputNumber: {
        ...field,
        ...inputStates,
        handleBg: surface,
        handleBorderColor: inputBorder,
        handleHoverColor: accentText,
      },
      Select: {
        ...field,
        ...menuOverlay,
        selectorBg: inputBg,
        activeOutlineColor: focus,
        controlItemBgActiveHover: softHover,
        optionActiveBg: hover,
        optionSelectedBg: soft,
        optionSelectedColor: accentText,
      },
      DatePicker: {
        ...field,
        ...overlay,
        ...inputStates,
        ...solidControl,
        cellHoverBg: hover,
        cellActiveWithRangeBg: soft,
        cellHoverWithRangeBg: softHover,
        cellRangeBorderColor: focus,
        controlItemBgActive: soft,
      },
      Checkbox: {
        ...radii,
        borderRadiusXS: Math.min(radii.borderRadiusXS, 2),
        borderRadiusSM: Math.min(radii.borderRadiusSM, 4),
        borderRadius: Math.min(radii.borderRadius, 4),
        ...solidControl,
        colorBgContainer: inputBg,
        colorBorder: inputBorder,
        colorWhite: buttonText,
      },
      Radio: {
        ...radii,
        ...solidControl,
        colorBorder: inputBorder,
        buttonBg: inputBg,
        buttonCheckedBg: soft,
        buttonColor: text,
        buttonSolidCheckedColor: buttonText,
        buttonSolidCheckedBg: buttonColor,
        buttonSolidCheckedHoverBg: buttonHover,
        buttonSolidCheckedActiveBg: buttonActive,
      },
      Switch: { ...solidControl, colorTextLightSolid: buttonText, handleBg: buttonText },
      Tag: { ...radii, defaultBg: subtle, defaultColor: accentText, solidTextColor: buttonText },
      Modal: { ...overlay, contentBg: elevated, headerBg: elevated, footerBg: elevated, boxShadow: floatShadow },
      Drawer: drawer,
      Dropdown: menuOverlay,
      Popover: arrowOverlay,
      Tooltip: { ...arrowOverlay, colorBgSpotlight: elevated, colorTextLightSolid: text },
      Menu: {
        ...overlay,
        itemBg: surface,
        itemColor: text,
        itemBorderRadius: menuItemRadius,
        itemHeight: navItemHeight,
        itemHoverBg: hover,
        itemSelectedBg: soft,
        itemSelectedColor: accentText,
        darkItemBg: surface,
        darkItemHoverBg: hover,
        darkItemSelectedBg: soft,
        darkItemSelectedColor: accentText,
      },
      Tree: {
        ...radii,
        colorBgContainer: surface,
        titleHeight: navItemHeight,
        nodeHoverBg: hover,
        nodeSelectedBg: soft,
        nodeSelectedColor: accentText,
        directoryNodeSelectedBg: soft,
        directoryNodeSelectedColor: accentText,
      },
      Tabs: {
        ...radii,
        cardBg: subtle,
        inkBarColor: focus,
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
        rowHoverBg: hover,
        rowSelectedBg: soft,
        rowSelectedHoverBg: softHover,
      },
      Pagination: {
        ...radii,
        colorPrimary: focus,
        colorPrimaryHover: accentText,
        itemSize: control.controlHeight,
        itemSizeSM: control.controlHeightSM,
        itemSizeLG: control.controlHeightLG,
        itemBg: surface,
        itemInputBg: inputBg,
        itemActiveBg: soft,
        itemActiveColor: accentText,
        itemActiveColorHover: accentText,
      },
      Collapse: {
        ...radii,
        headerBg: subtle,
        contentBg: surface,
        contentPadding: cardPadding,
      },
      Message: { ...overlay, contentBg: elevated, contentPadding: cardPadding },
      Notification: { ...overlay, progressBg: focus },
      Slider: {
        railBg: skin['--pd-border-strong'],
        railHoverBg: inputBorder,
        trackBg: focus,
        trackHoverBg: accentText,
        handleColor: focus,
        handleActiveColor: accentText,
        handleActiveOutlineColor: focus,
      },
    },
  };
}
