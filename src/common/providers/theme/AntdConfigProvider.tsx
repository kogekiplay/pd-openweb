import { createContext, useContext, useEffect, useMemo, useReducer, useSyncExternalStore } from 'react';
import type { PropsWithChildren } from 'react';
import { StyleProvider, autoPrefixTransformer } from '@ant-design/cssinjs';
import type { StyleProviderProps } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import type { ThemeConfig } from 'antd';
import {
  compactBorderTransformer,
  ensureAntdLocale,
  getAntdConfigProviderProps,
  getAntdLocale,
  getCurrentAntdLanguage,
  pendingAntdLocale,
} from 'src/common/config/theme/antdConfig';
import { getAntdThemeConfig } from 'src/common/config/theme/antdTheme';
import { getThemeSnapshot, subscribeThemeSnapshot } from 'src/common/theme/applyThemeVars';
import type { ThemeSnapshot } from 'src/common/theme/applyThemeVars';
import type { ThemeMode } from 'src/common/theme/palette';

/**
 * 官方 7.5.4 新增 `src/common/config/theme/antdStyle.js`（sha256 168253c7d0d7384350e4ac17bcc2b924d0a08edbce4406bc88c2a9f9ec562415）的 typed 移植。
 * Chrome 111 与 iOS Safari 17.0 已支持 CSS 逻辑属性。支持 :where() 时沿用低权重选择器。
 */
const transformers = [autoPrefixTransformer, compactBorderTransformer];
type StyleCompatibilityProps = Pick<StyleProviderProps, 'hashPriority' | 'transformers'>;

export const getAntdStyleProviderProps = (): StyleCompatibilityProps => {
  return { hashPriority: globalThis.CSS?.supports?.('selector(:where(*))') ? 'low' : 'high', transformers };
};

export { getAntdThemeConfig as getCurrentAntdThemeConfig };
const CompatibilityContext = createContext(false);

function AntdLocaleLoader({ lang, onLoad }: { lang: string; onLoad: () => void }) {
  useEffect(() => {
    let active = true;
    void ensureAntdLocale(lang).then(locale => {
      if (active && locale) onLoad();
    });
    return () => {
      active = false;
    };
  }, [lang, onLoad]);
  return null;
}

function ConfiguredProvider({ children, theme }: PropsWithChildren<{ theme: ThemeConfig }>) {
  const lang = getCurrentAntdLanguage();
  const locale = getAntdLocale(lang);
  const pending = pendingAntdLocale(lang);
  const [, refreshLocale] = useReducer((version: number) => version + 1, 0);
  const defaults = useMemo(() => getAntdConfigProviderProps(theme, locale), [theme, locale]);
  return (
    <CompatibilityContext value>
      <StyleProvider {...getAntdStyleProviderProps()}>
        <ConfigProvider {...defaults} theme={theme}>
          {children}
        </ConfigProvider>
      </StyleProvider>
      {pending && <AntdLocaleLoader lang={pending} onLoad={refreshLocale} />}
    </CompatibilityContext>
  );
}

const getMode = () => getThemeSnapshot().mode;

function SubscribedProvider({ children, seed }: PropsWithChildren<{ seed: string | null | undefined }>) {
  const getSnapshot = seed ? getMode : getThemeSnapshot;
  const snapshot = useSyncExternalStore<ThemeMode | ThemeSnapshot>(subscribeThemeSnapshot, getSnapshot, getSnapshot);
  const { mode, seed: currentSeed } = typeof snapshot === 'string' ? { mode: snapshot, seed: seed || undefined } : snapshot;
  const theme = useMemo(() => getAntdThemeConfig(mode, currentSeed), [mode, currentSeed]);
  return <ConfiguredProvider theme={theme}>{children}</ConfiguredProvider>;
}

export default function AntdConfigProvider({ children, theme, seed }: PropsWithChildren<{ theme?: ThemeConfig; seed?: string | null }>) {
  const hasProvider = useContext(CompatibilityContext);
  if (theme) return <ConfiguredProvider theme={theme}>{children}</ConfiguredProvider>;
  if (hasProvider && !seed) return children;
  return <SubscribedProvider seed={seed}>{children}</SubscribedProvider>;
}
