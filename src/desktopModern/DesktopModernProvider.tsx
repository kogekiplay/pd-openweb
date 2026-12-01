import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { MotionConfig } from 'motion/react';
import AntdConfigProvider from 'src/common/providers/theme/AntdConfigProvider';
import { AntdThemeResolverContext } from 'src/common/theme/antdThemeResolver';
import { currentThemeMode, currentThemeSeed } from 'src/common/theme/applyThemeVars';
import { antdTheme, PLATFORM_PRIMARY } from 'src/common/theme/palette';
import type { ThemeMode } from 'src/common/theme/palette';
import { IconRendererContext } from 'src/ming-ui/components/IconRendererContext';
import { buildDesktopAntdTheme } from './antdBridge';
import { renderDesktopLucideIcon } from './lucideIconMap';

const DESKTOP_MODERN_ATTR = 'data-pd-desktop';

interface DesktopModernState {
  active: boolean;
  mode: ThemeMode;
  seed: string;
}

function readDesktopModernState(): DesktopModernState {
  if (typeof document === 'undefined' || !document.documentElement) {
    return { active: false, mode: 'light', seed: '' };
  }
  const docEl = document.documentElement;
  const active = docEl.getAttribute(DESKTOP_MODERN_ATTR) === '1';
  const mode = currentThemeMode();
  let seed = '';
  try {
    seed = currentThemeSeed();
  } catch {
    seed = '';
  }
  return { active, mode, seed };
}

export default function DesktopModernProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<DesktopModernState>(readDesktopModernState);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.documentElement) return undefined;
    const docEl = document.documentElement;

    const update = () => {
      const next = readDesktopModernState();
      setState(prev =>
        prev.active === next.active && prev.mode === next.mode && prev.seed === next.seed ? prev : next,
      );
    };

    update();

    if (typeof MutationObserver === 'undefined') return undefined;
    const observer = new MutationObserver(update);
    observer.observe(docEl, {
      attributes: true,
      attributeFilter: ['data-theme', DESKTOP_MODERN_ATTR, 'style'],
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  // 始终传入非空 ThemeConfig 并保持固定 4 层 Provider 拓扑，
  // 避免在退出/重入桌面作用域时卸载重挂下层 Router / Application 子树。
  const resolveAntdTheme = useCallback(
    (seed?: string | null) =>
      state.active
        ? buildDesktopAntdTheme(state.mode, seed || state.seed || undefined)
        : antdTheme(seed || state.seed || PLATFORM_PRIMARY),
    [state.active, state.mode, state.seed],
  );

  const resolvedAntdTheme = useMemo(() => resolveAntdTheme(), [resolveAntdTheme]);

  return (
    <MotionConfig reducedMotion="user">
      <IconRendererContext.Provider value={state.active ? renderDesktopLucideIcon : null}>
        <AntdThemeResolverContext.Provider value={resolveAntdTheme}>
          <AntdConfigProvider theme={resolvedAntdTheme}>{children}</AntdConfigProvider>
        </AntdThemeResolverContext.Provider>
      </IconRendererContext.Provider>
    </MotionConfig>
  );
}
