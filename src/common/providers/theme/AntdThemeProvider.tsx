import { useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { getAntdThemeConfig, getCurrentAntdThemeMode } from 'src/common/config/theme/antdTheme';
import AntdConfigProvider from './AntdConfigProvider';

export default function AntdThemeProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState(getCurrentAntdThemeMode);
  useEffect(() => {
    const observer = new MutationObserver(() => setMode(getCurrentAntdThemeMode()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return <AntdConfigProvider theme={getAntdThemeConfig(mode)}>{children}</AntdConfigProvider>;
}
