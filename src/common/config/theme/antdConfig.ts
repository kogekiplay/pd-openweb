import { createElement } from 'react';
import type { CheckboxProps, ConfigProviderProps, RadioProps } from 'antd';
import en from 'antd/es/locale/en_US';
import ja from 'antd/es/locale/ja_JP';
import zhCN from 'antd/es/locale/zh_CN';
import zhTW from 'antd/es/locale/zh_TW';
import Icon from 'ming-ui/components/Icon';
import { BUTTON_ICON_SIZES } from './antdTheme';

const locales: Partial<Record<string, typeof en>> = { en, ja, 'zh-Hans': zhCN, 'zh-Hant': zhTW };

const getDisabledChoiceStyles = ({ props }: { props: CheckboxProps | RadioProps }) =>
  props.disabled
    ? {
        root: { color: 'var(--color-text-primary)', opacity: 0.6 },
        icon: {
          '--ant-color-text-disabled': 'var(--color-white)',
          '--ant-radio-dot-color-disabled': 'var(--color-white)',
          backgroundColor: props.checked ? 'var(--color-primary)' : 'var(--color-background-primary)',
          borderColor: props.checked ? 'var(--color-primary)' : 'var(--color-border-primary)',
        },
        label: { color: 'var(--color-text-primary)' },
      }
    : {};

const mask = { blur: false };
const maskStyles = { backdropFilter: 'none', WebkitBackdropFilter: 'none' };
const componentDefaults: ConfigProviderProps = {
  badge: { styles: { indicator: { boxShadow: 'none' } } },
  button: {
    autoInsertSpace: false,
    styles: ({ props }) => ({
      icon: { fontSize: BUTTON_ICON_SIZES[props.size === 'small' || props.size === 'large' ? props.size : 'default'] },
    }),
  },
  checkbox: { styles: getDisabledChoiceStyles },
  drawer: { mask, styles: { mask: maskStyles, header: { borderBottom: 'none' } } },
  dropdown: { styles: { itemIcon: { marginInlineEnd: 8 } } },
  modal: { mask, styles: { mask: maskStyles, close: { outline: 'none' } } },
  popover: { styles: { container: { boxShadow: 'var(--shadow-lg)' } } },
  radio: { styles: getDisabledChoiceStyles },
  select: { styles: { content: { opacity: 1 } } },
  switch: {
    styles: ({ props }) =>
      props.disabled
        ? { root: { opacity: 0.6, ...(props.checked ? { backgroundColor: 'var(--color-primary)' } : {}) } }
        : {},
  },
  tag: { closeIcon: createElement(Icon, { icon: 'close' }), styles: { root: { fontSize: 12 } } },
  textArea: { styles: ({ props }) => (props.variant === 'borderless' ? { root: { outline: 'none' } } : {}) },
  wave: { disabled: true },
};

export function getAntdConfigProviderProps(): ConfigProviderProps {
  const lang = typeof window === 'undefined' ? 'en' : window.getCurrentLang?.() || window.getDefaultLangKey?.() || 'en';
  return { ...componentDefaults, locale: locales[lang] || en };
}
