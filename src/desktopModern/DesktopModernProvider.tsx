import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties, PropsWithChildren } from 'react';
import { ConfigProvider } from 'antd';
import { MotionConfig } from 'motion/react';
import AntdConfigProvider from 'src/common/providers/theme/AntdConfigProvider';
import { AntdThemeResolverContext } from 'src/common/theme/antdThemeResolver';
import {
  AppearancePanelBridgeContext,
  UserDrawerThemeExtraContext,
} from 'src/common/theme/appearancePanelSlot';
import type { AppearancePanelBridge, UserDrawerThemeExtraProps } from 'src/common/theme/appearancePanelSlot';
import { currentThemeMode, currentThemeSeed } from 'src/common/theme/applyThemeVars';
import { antdTheme, buildThemeVars, PLATFORM_PRIMARY } from 'src/common/theme/palette';
import type { ThemeMode } from 'src/common/theme/palette';
import {
  registerStandaloneRootAdapter,
  StandaloneCssVarsContext,
  subscribeThemeAccountContext,
} from 'src/common/theme/standaloneRootHost';
import { TableDimensionAdapterContext } from 'src/common/theme/tableDensityContext';
import { IconRendererContext } from 'src/ming-ui/components/IconRendererContext';
import { buildDesktopAntdTheme } from './antdBridge';
import {
  APPEARANCE_PANEL_OPEN_EVENT,
  AppearancePanelDrawer,
  AppearanceTriggerItem,
} from './AppearancePanel';
import { renderDesktopLucideIcon } from './lucideIconMap';
import { readDesktopPrefs, resolveEffectiveDesktopSkin, subscribeDesktopPrefs } from './preferences';
import type { DesktopAppearancePrefs } from './preferences';
import { resolveCurrentPrefsScope } from './skinRuntime';
import { buildDesktopSkinVars, resolveCuratedSkinAccent } from './skins';
import { createDesktopTableDimensionAdapter } from './tableDensity';
import 'src/common/mdcss/fonts.css';

const DESKTOP_MODERN_ATTR = 'data-pd-desktop';
const REDUCED_MOTION_MEDIA_QUERY = '(prefers-reduced-motion: reduce)';

interface DesktopModernState {
  active: boolean;
  mode: ThemeMode;
  seed: string;
}

function readSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(window.matchMedia(REDUCED_MOTION_MEDIA_QUERY)?.matches);
  } catch {
    return false;
  }
}

function subscribeSystemReducedMotion(onChange: (matches: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  let mql: MediaQueryList | null = null;
  try {
    mql = window.matchMedia(REDUCED_MOTION_MEDIA_QUERY);
  } catch {
    return () => {};
  }
  if (!mql) {
    return () => {};
  }
  onChange(Boolean(mql.matches));
  const listener = (event: MediaQueryListEvent) => {
    onChange(Boolean(event.matches));
  };
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', listener);
    return () => {
      mql?.removeEventListener?.('change', listener);
    };
  }
  if (typeof mql.addListener === 'function') {
    mql.addListener(listener);
    return () => {
      mql?.removeListener?.(listener);
    };
  }
  return () => {};
}

function isSamePrefs(a: DesktopAppearancePrefs, b: DesktopAppearancePrefs): boolean {
  return a.skin === b.skin && a.density === b.density && a.radius === b.radius && a.motion === b.motion;
}

function safeCurrentSeed(): string {
  try {
    return currentThemeSeed();
  } catch {
    return '';
  }
}

function isDesktopModernDomActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement?.getAttribute(DESKTOP_MODERN_ATTR) === '1';
}

function readDesktopModernState(): DesktopModernState {
  if (typeof document === 'undefined' || !document.documentElement) {
    return { active: false, mode: 'light', seed: '' };
  }
  const active = isDesktopModernDomActive();
  const mode = currentThemeMode();
  return { active, mode, seed: safeCurrentSeed() };
}

interface StandaloneRootProps extends PropsWithChildren {
  snapshotSeed?: string | null | undefined;
}

function StandaloneDesktopRootWrapper({ children, snapshotSeed }: StandaloneRootProps) {
  const lockedSeed = snapshotSeed || PLATFORM_PRIMARY;
  const [env, setEnv] = useState<{ active: boolean; mode: ThemeMode }>(() => {
    const current = readDesktopModernState();
    return { active: current.active, mode: current.mode };
  });
  const [prefs, setPrefs] = useState<DesktopAppearancePrefs>(() => readDesktopPrefs(resolveCurrentPrefsScope()));
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(readSystemReducedMotion);

  useEffect(() => {
    const refreshPrefs = (nextPrefs?: DesktopAppearancePrefs) => {
      const candidate = nextPrefs ?? readDesktopPrefs(resolveCurrentPrefsScope());
      setPrefs(prev => (isSamePrefs(prev, candidate) ? prev : candidate));
    };

    const unsubscribePrefs = subscribeDesktopPrefs(nextPrefs => {
      refreshPrefs(nextPrefs);
    });
    const unsubscribeAccount = subscribeThemeAccountContext(() => {
      refreshPrefs();
    });
    const unsubscribeReducedMotion = subscribeSystemReducedMotion(matches => {
      setSystemReducedMotion(prev => (prev === matches ? prev : matches));
    });

    if (typeof document === 'undefined' || !document.documentElement || typeof MutationObserver === 'undefined') {
      return () => {
        unsubscribePrefs();
        unsubscribeAccount();
        unsubscribeReducedMotion();
      };
    }

    const docEl = document.documentElement;
    const syncEnv = () => {
      const active = isDesktopModernDomActive();
      const mode = currentThemeMode();
      setEnv(prev => (prev.active === active && prev.mode === mode ? prev : { active, mode }));
      refreshPrefs();
    };

    syncEnv();
    const observer = new MutationObserver(syncEnv);
    observer.observe(docEl, {
      attributes: true,
      attributeFilter: ['data-theme', DESKTOP_MODERN_ATTR],
    });

    return () => {
      unsubscribePrefs();
      unsubscribeAccount();
      unsubscribeReducedMotion();
      observer.disconnect();
    };
  }, []);

  const curatedSeed = useMemo(
    () => resolveCuratedSkinAccent(resolveEffectiveDesktopSkin(env.mode, prefs.skin), env.mode),
    [env.mode, prefs.skin],
  );

  const resolveAntdTheme = useCallback(
    (seed?: string | null) =>
      env.active
        ? buildDesktopAntdTheme(env.mode, curatedSeed, prefs, systemReducedMotion)
        : antdTheme(seed || lockedSeed),
    [env.active, env.mode, curatedSeed, lockedSeed, prefs, systemReducedMotion],
  );

  const resolvedTheme = useMemo(() => resolveAntdTheme(lockedSeed), [resolveAntdTheme, lockedSeed]);

  const snapshotCssVars = useMemo<Record<string, string>>(
    () =>
      env.active
        ? { ...buildThemeVars(curatedSeed, env.mode), ...buildDesktopSkinVars(env.mode, curatedSeed, prefs) }
        : buildThemeVars(lockedSeed, env.mode),
    [env.active, env.mode, curatedSeed, lockedSeed, prefs],
  );
  const snapshotStyle = snapshotCssVars as CSSProperties;
  const tableDimensionAdapter = env.active ? createDesktopTableDimensionAdapter(prefs.density) : null;

  return (
    <MotionConfig reducedMotion={env.active && prefs.motion === 'reduced' ? 'always' : 'user'}>
      <IconRendererContext.Provider value={env.active ? renderDesktopLucideIcon : null}>
        <AntdThemeResolverContext.Provider value={resolveAntdTheme}>
          <StandaloneCssVarsContext.Provider value={snapshotCssVars}>
            <TableDimensionAdapterContext.Provider value={tableDimensionAdapter}>
              <AntdConfigProvider theme={resolvedTheme}>
                <ConfigProvider
                  modal={{ styles: { wrapper: snapshotStyle, container: snapshotStyle } }}
                  drawer={{ styles: { wrapper: snapshotStyle, section: snapshotStyle } }}
                  popover={{ styles: { root: snapshotStyle } }}
                  dropdown={{ styles: { root: snapshotStyle } }}
                  select={{ styles: { popup: { root: snapshotStyle } } }}
                >
                  <div style={{ display: 'contents', ...snapshotStyle }} data-pd-snapshot-root="1">
                    {children}
                  </div>
                </ConfigProvider>
              </AntdConfigProvider>
            </TableDimensionAdapterContext.Provider>
          </StandaloneCssVarsContext.Provider>
        </AntdThemeResolverContext.Provider>
      </IconRendererContext.Provider>
    </MotionConfig>
  );
}

export default function DesktopModernProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<DesktopModernState>(readDesktopModernState);
  const [prefs, setPrefs] = useState<DesktopAppearancePrefs>(() => readDesktopPrefs(resolveCurrentPrefsScope()));
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(readSystemReducedMotion);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    const refreshPrefs = (nextPrefs?: DesktopAppearancePrefs) => {
      const candidate = nextPrefs ?? readDesktopPrefs(resolveCurrentPrefsScope());
      setPrefs(prev => (isSamePrefs(prev, candidate) ? prev : candidate));
    };

    const unsubscribePrefs = subscribeDesktopPrefs(nextPrefs => {
      refreshPrefs(nextPrefs);
    });
    const unsubscribeAccount = subscribeThemeAccountContext(() => {
      refreshPrefs();
    });
    const unsubscribeReducedMotion = subscribeSystemReducedMotion(matches => {
      setSystemReducedMotion(prev => (prev === matches ? prev : matches));
    });

    const handleOpenPanel = () => {
      setPanelOpen(true);
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener(APPEARANCE_PANEL_OPEN_EVENT, handleOpenPanel);
    }

    const unregisterStandalone = registerStandaloneRootAdapter({
      isActive: isDesktopModernDomActive,
      resolveAntdTheme: (seed?: string | null) => {
        if (!isDesktopModernDomActive()) {
          return antdTheme(seed || PLATFORM_PRIMARY);
        }
        const activeMode = currentThemeMode();
        const activePrefs = readDesktopPrefs(resolveCurrentPrefsScope());
        const activeCuratedSeed = resolveCuratedSkinAccent(
          resolveEffectiveDesktopSkin(activeMode, activePrefs.skin),
          activeMode,
        );
        return buildDesktopAntdTheme(activeMode, activeCuratedSeed, activePrefs, readSystemReducedMotion());
      },
      wrapStandaloneTree: (tree, snapshotSeed) => (
        <StandaloneDesktopRootWrapper snapshotSeed={snapshotSeed}>{tree}</StandaloneDesktopRootWrapper>
      ),
    });

    let observer: MutationObserver | null = null;
    if (typeof document !== 'undefined' && document.documentElement) {
      const docEl = document.documentElement;
      const update = () => {
        const next = readDesktopModernState();
        setState(prev =>
          prev.active === next.active && prev.mode === next.mode && prev.seed === next.seed ? prev : next,
        );
        refreshPrefs();
      };
      update();

      if (typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(update);
        observer.observe(docEl, {
          attributes: true,
          attributeFilter: ['data-theme', DESKTOP_MODERN_ATTR, 'style'],
        });
      }
    }

    return () => {
      unsubscribePrefs();
      unsubscribeAccount();
      unsubscribeReducedMotion();
      unregisterStandalone();
      observer?.disconnect();
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener(APPEARANCE_PANEL_OPEN_EVENT, handleOpenPanel);
      }
    };
  }, []);

  const handleClosePanel = useCallback(() => {
    setPanelOpen(false);
  }, []);

  const renderAppearanceTrigger = useMemo(
    () =>
      state.active
        ? (triggerProps: UserDrawerThemeExtraProps) => <AppearanceTriggerItem {...triggerProps} />
        : null,
    [state.active],
  );

  const appearancePanelBridge = useMemo<AppearancePanelBridge | null>(
    () =>
      state.active
        ? {
            open: () => setPanelOpen(true),
          }
        : null,
    [state.active],
  );

  const curatedSeed = useMemo(
    () => resolveCuratedSkinAccent(resolveEffectiveDesktopSkin(state.mode, prefs.skin), state.mode),
    [state.mode, prefs.skin],
  );

  // 始终传入非空 ThemeConfig 并保持固定 Provider 拓扑与 children 位置，
  // 避免在退出/重入桌面作用域、切换偏好或开关面板时卸载重挂下层 Router / Application 子树。
  const resolveAntdTheme = useCallback(
    (seed?: string | null) =>
      state.active
        ? buildDesktopAntdTheme(state.mode, curatedSeed, prefs, systemReducedMotion)
        : antdTheme(seed || state.seed || PLATFORM_PRIMARY),
    [state.active, state.mode, state.seed, curatedSeed, prefs, systemReducedMotion],
  );

  const resolvedAntdTheme = useMemo(() => resolveAntdTheme(), [resolveAntdTheme]);
  const tableDimensionAdapter = state.active ? createDesktopTableDimensionAdapter(prefs.density) : null;

  return (
    <MotionConfig reducedMotion={state.active && prefs.motion === 'reduced' ? 'always' : 'user'}>
      <IconRendererContext.Provider value={state.active ? renderDesktopLucideIcon : null}>
        <AntdThemeResolverContext.Provider value={resolveAntdTheme}>
          <UserDrawerThemeExtraContext.Provider value={renderAppearanceTrigger}>
            <AppearancePanelBridgeContext.Provider value={appearancePanelBridge}>
              <TableDimensionAdapterContext.Provider value={tableDimensionAdapter}>
                <AntdConfigProvider theme={resolvedAntdTheme}>
                  {children}
                  <AppearancePanelDrawer
                    open={state.active && panelOpen}
                    onClose={handleClosePanel}
                    mode={state.mode}
                    seed={curatedSeed}
                    prefs={prefs}
                  />
                </AntdConfigProvider>
              </TableDimensionAdapterContext.Provider>
            </AppearancePanelBridgeContext.Provider>
          </UserDrawerThemeExtraContext.Provider>
        </AntdThemeResolverContext.Provider>
      </IconRendererContext.Provider>
    </MotionConfig>
  );
}
