import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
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
import {
  currentThemeMode,
  currentThemeSeed,
  getThemeSnapshot,
  subscribeThemeSnapshot,
} from 'src/common/theme/applyThemeVars';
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

const getThemeMode = (): ThemeMode => getThemeSnapshot().mode;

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

function isDesktopModernDomActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement?.getAttribute(DESKTOP_MODERN_ATTR) === '1';
}

interface StandaloneRootProps extends PropsWithChildren {
  snapshotSeed?: string | null | undefined;
}

function StandaloneDesktopRootWrapper({ children, snapshotSeed }: StandaloneRootProps) {
  const lockedSeed = snapshotSeed || PLATFORM_PRIMARY;
  const [active, setActive] = useState(isDesktopModernDomActive);
  const mode = useSyncExternalStore(subscribeThemeSnapshot, getThemeMode, getThemeMode);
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
      setActive(isDesktopModernDomActive());
      refreshPrefs();
    };

    syncEnv();
    const observer = new MutationObserver(syncEnv);
    observer.observe(docEl, {
      attributes: true,
      attributeFilter: [DESKTOP_MODERN_ATTR],
    });

    return () => {
      unsubscribePrefs();
      unsubscribeAccount();
      unsubscribeReducedMotion();
      observer.disconnect();
    };
  }, []);

  const curatedSeed = useMemo(
    () => resolveCuratedSkinAccent(resolveEffectiveDesktopSkin(mode, prefs.skin), mode),
    [mode, prefs.skin],
  );

  const resolveAntdTheme = useCallback(
    (seed?: string | null) =>
      active ? buildDesktopAntdTheme(mode, curatedSeed, prefs, systemReducedMotion) : antdTheme(seed || lockedSeed, mode),
    [active, mode, curatedSeed, lockedSeed, prefs, systemReducedMotion],
  );

  const resolvedTheme = useMemo(() => resolveAntdTheme(lockedSeed), [resolveAntdTheme, lockedSeed]);

  const snapshotCssVars = useMemo<Record<string, string>>(
    () =>
      active
        ? { ...buildThemeVars(curatedSeed, mode), ...buildDesktopSkinVars(mode, curatedSeed, prefs) }
        : buildThemeVars(lockedSeed, mode),
    [active, mode, curatedSeed, lockedSeed, prefs],
  );
  const snapshotStyle = snapshotCssVars as CSSProperties;
  const tableDimensionAdapter = active ? createDesktopTableDimensionAdapter(prefs.density) : null;
  const reducedMotion = (active && prefs.motion === 'reduced') || systemReducedMotion;
  const mask = { blur: !reducedMotion };
  const focusable = { trap: false };

  return (
    <MotionConfig reducedMotion={active && prefs.motion === 'reduced' ? 'always' : 'user'}>
      <IconRendererContext.Provider value={active ? renderDesktopLucideIcon : null}>
        <AntdThemeResolverContext.Provider value={resolveAntdTheme}>
          <StandaloneCssVarsContext.Provider value={snapshotCssVars}>
            <TableDimensionAdapterContext.Provider value={tableDimensionAdapter}>
              <AntdConfigProvider theme={resolvedTheme}>
                <ConfigProvider
                  modal={{ styles: { wrapper: snapshotStyle, container: snapshotStyle }, mask, focusable }}
                  drawer={{ styles: { wrapper: snapshotStyle, section: snapshotStyle }, mask, focusable }}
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
  const [active, setActive] = useState(isDesktopModernDomActive);
  const { seed, mode } = useSyncExternalStore(subscribeThemeSnapshot, getThemeSnapshot, getThemeSnapshot);
  const classicSeed = active ? null : seed;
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
        const activeMode = currentThemeMode();
        if (!isDesktopModernDomActive()) {
          return antdTheme(seed || currentThemeSeed(), activeMode);
        }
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
        setActive(isDesktopModernDomActive());
        refreshPrefs();
      };
      update();

      if (typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(update);
        observer.observe(docEl, {
          attributes: true,
          attributeFilter: [DESKTOP_MODERN_ATTR],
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
      active
        ? (triggerProps: UserDrawerThemeExtraProps) => <AppearanceTriggerItem {...triggerProps} />
        : null,
    [active],
  );

  const appearancePanelBridge = useMemo<AppearancePanelBridge | null>(
    () =>
      active
        ? {
            open: () => setPanelOpen(true),
          }
        : null,
    [active],
  );

  const curatedSeed = useMemo(
    () => resolveCuratedSkinAccent(resolveEffectiveDesktopSkin(mode, prefs.skin), mode),
    [mode, prefs.skin],
  );

  // 始终传入非空 ThemeConfig 并保持固定 Provider 拓扑与 children 位置，
  // 避免在退出/重入桌面作用域、切换偏好或开关面板时卸载重挂下层 Router / Application 子树。
  const resolveAntdTheme = useCallback(
    (seed?: string | null) =>
      active
        ? buildDesktopAntdTheme(mode, curatedSeed, prefs, systemReducedMotion)
        : antdTheme(seed || classicSeed || PLATFORM_PRIMARY, mode),
    [active, mode, classicSeed, curatedSeed, prefs, systemReducedMotion],
  );

  const resolvedAntdTheme = useMemo(() => resolveAntdTheme(), [resolveAntdTheme]);
  const tableDimensionAdapter = active ? createDesktopTableDimensionAdapter(prefs.density) : null;

  return (
    <MotionConfig reducedMotion={active && prefs.motion === 'reduced' ? 'always' : 'user'}>
      <IconRendererContext.Provider value={active ? renderDesktopLucideIcon : null}>
        <AntdThemeResolverContext.Provider value={resolveAntdTheme}>
          <UserDrawerThemeExtraContext.Provider value={renderAppearanceTrigger}>
            <AppearancePanelBridgeContext.Provider value={appearancePanelBridge}>
              <TableDimensionAdapterContext.Provider value={tableDimensionAdapter}>
                <AntdConfigProvider theme={resolvedAntdTheme}>
                  {children}
                  <AppearancePanelDrawer
                    open={active && panelOpen}
                    onClose={handleClosePanel}
                    mode={mode}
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
