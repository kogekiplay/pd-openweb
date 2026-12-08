import { createElement } from 'react';
import type { CSSProperties } from 'react';
import type { Transformer } from '@ant-design/cssinjs';
import { theme } from 'antd';
import type { CheckboxProps, ConfigProviderProps, RadioProps, ThemeConfig } from 'antd';
import en from 'antd/es/locale/en_US';
import zhCN from 'antd/es/locale/zh_CN';
import Icon from 'ming-ui/components/Icon';
import { getCompactBorderValue } from 'src/common/theme/palette';
import { BUTTON_ICON_SIZES, getCurrentAntdThemeMode } from './antdTheme';

const localeLoaders = {
  ja: () => import(/* webpackChunkName: "antd-locale-ja" */ 'antd/es/locale/ja_JP'),
  'zh-Hant': () => import(/* webpackChunkName: "antd-locale-zh-tw" */ 'antd/es/locale/zh_TW'),
};
type LazyLocale = keyof typeof localeLoaders;
type AntdLocale = typeof en;
const locales: Partial<Record<LazyLocale, AntdLocale>> = {};
const inFlight: Partial<Record<LazyLocale, Promise<AntdLocale | undefined>>> = {};

export function getCurrentAntdLanguage(): string {
  return typeof window === 'undefined' ? 'en' : window.getCurrentLang?.() || window.getDefaultLangKey?.() || 'en';
}

export function getAntdLocale(lang: string): AntdLocale {
  if (lang === 'zh-Hant') return locales[lang] ?? zhCN;
  if (lang === 'ja') return locales[lang] ?? en;
  return lang === 'zh-Hans' ? zhCN : en;
}

export function pendingAntdLocale(lang: string): LazyLocale | undefined {
  return (lang === 'ja' || lang === 'zh-Hant') && !locales[lang] ? lang : undefined;
}

export function ensureAntdLocale(lang: string): Promise<AntdLocale | undefined> {
  const pending = pendingAntdLocale(lang);
  if (!pending) return Promise.resolve(getAntdLocale(lang));
  return inFlight[pending] ??= localeLoaders[pending]().then(
    ({ default: locale }) => {
      delete inFlight[pending];
      return (locales[pending] = locale);
    },
    () => {
      delete inFlight[pending];
      return undefined;
    },
  );
}

const compactColor = '--ant-btn-compact-connect-border-color';
const compactValue = '--hap-compact-border-value';

export const compactBorderTransformer: Transformer = {
  visit(css) {
    const value = css[compactColor];
    return typeof value === 'string' && /^color-mix\s*\(/.test(value)
      ? { ...css, [compactColor]: `var(${compactValue}, var(--ant-btn-bg-color-hover))` }
      : css;
  },
};

const textColor = 'var(--color-text-primary)';
const borderColor = 'var(--color-border-primary)';
const cardColor = 'var(--color-background-card)';
const shadowStyles = { container: { boxShadow: 'var(--shadow-lg)' } };
const primaryColor = 'var(--color-primary)';
const disabledChoice = { root: { color: textColor, opacity: 0.6 }, label: { color: textColor } };
const disabledIcon = {
  '--ant-color-text-disabled': 'var(--color-white)',
  '--ant-radio-dot-color-disabled': 'var(--color-white)',
};
const choiceStyles = (checkbox: boolean) => ({ props: { disabled, checked } }: { props: CheckboxProps | RadioProps }) => ({
  ...(disabled && disabledChoice),
  icon: {
    ...(disabled && disabledIcon),
    backgroundColor: !checkbox ? 'var(--color-background-input)' : disabled ? 'var(--color-background-secondary)' : undefined,
    borderColor: checked && (checkbox || disabled) ? primaryColor : disabled ? borderColor : undefined,
  },
});

const mask = { blur: false };
const maskStyles = { backdropFilter: 'none', WebkitBackdropFilter: 'none' };
const componentDefaults: ConfigProviderProps = {
  badge: { styles: { indicator: { boxShadow: 'none' } } },
  checkbox: { styles: choiceStyles(true) },
  drawer: {
    mask,
    styles: ({ props }) => ({
      mask: maskStyles,
      header: { borderBottom: 'none', backgroundColor: cardColor },
      wrapper: props.open && (!props.placement || props.placement === 'right') ? { boxShadow: 'var(--shadow-xl)' } : {},
    }),
  },
  dropdown: { styles: { item: { color: textColor }, itemIcon: { marginInlineEnd: 8 } } },
  menu: {
    styles: ({ props }) =>
      props.mode === 'inline' || props.mode === 'vertical' ? { root: { borderColor } } : {},
  },
  modal: {
    mask,
    styles: {
      mask: maskStyles,
      close: { outline: 'none' },
      header: { borderColor },
      footer: { borderColor },
      container: { overflow: 'hidden' },
    },
  },
  popover: { styles: shadowStyles },
  radio: { styles: choiceStyles(false) },
  select: { styles: { content: { opacity: 1 } } },
  switch: {
    styles: ({ props }) =>
      props.disabled
        ? { root: { opacity: 0.6, ...(props.checked && { backgroundColor: primaryColor }) } }
        : {},
  },
  tag: { closeIcon: createElement(Icon, { icon: 'close' }), styles: { root: { fontSize: 12 } } },
  textArea: { styles: ({ props }) => (props.variant === 'borderless' ? { root: { outline: 'none' } } : {}) },
  wave: { disabled: true },
};

export function getAntdConfigProviderProps(
  config: ThemeConfig = {},
  locale = getAntdLocale(getCurrentAntdLanguage()),
): ConfigProviderProps {
  const algorithm = config.algorithm;
  const dark = algorithm ? [algorithm].flat().includes(theme.darkAlgorithm) : getCurrentAntdThemeMode() === 'dark';
  const compactBorder = getCompactBorderValue(config);
  return {
    ...componentDefaults,
    locale,
    ...(dark && { tooltip: { styles: shadowStyles } }),
    button: {
      autoInsertSpace: false,
      styles: ({ props }) => ({
        icon: { fontSize: BUTTON_ICON_SIZES[props.size === 'small' || props.size === 'large' ? props.size : 'default'] },
        ...(compactBorder && props.color === 'default' && props.variant === 'solid'
          ? { root: { [compactValue]: compactBorder } as CSSProperties }
          : {}),
      }),
    },
  };
}
