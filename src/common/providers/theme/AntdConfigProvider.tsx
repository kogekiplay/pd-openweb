import { createContext, useContext } from 'react';
import type { PropsWithChildren } from 'react';
import { StyleProvider, autoPrefixTransformer } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import type { ThemeConfig } from 'antd';
import { getAntdConfigProviderProps } from 'src/common/config/theme/antdConfig';
import { getAntdThemeConfig } from 'src/common/config/theme/antdTheme';

/**
 * 官方 7.5.4 新增 `src/common/config/theme/antdStyle.js`（sha256 168253c7d0d7384350e4ac17bcc2b924d0a08edbce4406bc88c2a9f9ec562415）的 typed 移植。
 * Chrome 111 与 iOS Safari 17.0 已支持 CSS 逻辑属性。支持 :where() 时沿用低权重选择器。
 */
const PREFIX_TRANSFORMERS = [autoPrefixTransformer];
type StyleCompatibilityProps = { hashPriority: 'low' | 'high'; transformers?: typeof PREFIX_TRANSFORMERS };
const MODERN_STYLE_PROPS: StyleCompatibilityProps = { hashPriority: 'low' };
const SELECTOR_FALLBACK_STYLE_PROPS: StyleCompatibilityProps = { hashPriority: 'high', transformers: PREFIX_TRANSFORMERS };

export const getAntdStyleProviderProps = (): StyleCompatibilityProps => {
  const canCheckSupport = typeof CSS !== 'undefined' && typeof CSS.supports === 'function';
  const supportsWhere = canCheckSupport && CSS.supports('selector(:where(*))');
  return supportsWhere ? MODERN_STYLE_PROPS : SELECTOR_FALLBACK_STYLE_PROPS;
};

export const getCurrentAntdThemeConfig = getAntdThemeConfig;
const compatibilityContext = createContext(false);

export default function AntdConfigProvider({ children, theme }: PropsWithChildren<{ theme?: ThemeConfig }>) {
  const hasProvider = useContext(compatibilityContext);
  if (hasProvider && !theme) return <>{children}</>;

  return (
    <compatibilityContext.Provider value>
      <StyleProvider {...getAntdStyleProviderProps()}>
        <ConfigProvider {...getAntdConfigProviderProps()} theme={theme || getCurrentAntdThemeConfig()}>
          {children}
        </ConfigProvider>
      </StyleProvider>
    </compatibilityContext.Provider>
  );
}
