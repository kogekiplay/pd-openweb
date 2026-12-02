import { Fragment, useEffect, useMemo, useState } from 'react';
import { Button, Drawer } from 'antd';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import type { UserDrawerThemeExtraProps } from 'src/common/theme/appearancePanelSlot';
import type { ThemeMode } from 'src/common/theme/palette';
import { emitter, getDefaultThemeMode, setBodyThemeMode } from 'src/utils/common';
import { getStoredThemeMode, setStoredThemeMode } from 'src/utils/platform/theme/themeStorage';
import {
  DEFAULT_DESKTOP_PREFS,
  resolveEffectiveDesktopSkin,
  resolvePreferredThemeModeForSkin,
  writeDesktopPrefs,
} from './preferences';
import type {
  DesktopAppearancePrefs,
  DesktopDensity,
  DesktopMotionPreference,
  DesktopRadiusScale,
  DesktopSkinId,
} from './preferences';
import { resolveCurrentPrefsScope, runWithViewTransition } from './skinRuntime';
import { buildDesktopSkinVars, resolveCuratedSkinAccent } from './skins';

export const APPEARANCE_PANEL_OPEN_EVENT = 'pd:open-appearance-panel';
export const CLASSIC_UI_COOKIE_SET = 'pd_classic_ui=1; path=/; max-age=31536000; SameSite=Lax';

export type ThemeModePreference = 'light' | 'dark' | 'system';

export function buildUrlWithoutModernParam(href: string): string {
  try {
    const url = new URL(href);
    if (!url.searchParams.has('pd_modern')) return href;
    url.searchParams.delete('pd_modern');
    return url.toString();
  } catch {
    return href;
  }
}

export function switchToClassicUi(env?: {
  doc?: { cookie: string };
  loc?: { href: string; replace: (url: string) => void; reload: () => void };
}): string {
  const doc = env?.doc ?? (typeof document !== 'undefined' ? document : undefined);
  const loc = env?.loc ?? (typeof window !== 'undefined' ? window.location : undefined);
  if (doc) {
    try {
      doc.cookie = CLASSIC_UI_COOKIE_SET;
    } catch {
      // 受限上下文禁止写入 Cookie 时静默降级
    }
  }
  if (!loc) return '';
  const currentHref = loc.href || '';
  const nextHref = buildUrlWithoutModernParam(currentHref);
  if (nextHref && nextHref !== currentHref) {
    loc.replace(nextHref);
  } else {
    loc.reload();
  }
  return nextHref;
}

function readStoredThemeModePreference(fallback: ThemeMode): ThemeModePreference {
  try {
    const stored = getStoredThemeMode(typeof getDefaultThemeMode === 'function' ? getDefaultThemeMode() : fallback);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // 忽略测试环境或受限存储读取失败
  }
  return fallback;
}

function resolveEffectiveModeForPreference(pref: ThemeModePreference): ThemeMode {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

interface SkinCardOption {
  id: DesktopSkinId;
  title: string;
  subtitle: string;
  previewMode?: ThemeMode | undefined;
}

const THEME_MODE_OPTIONS: ReadonlyArray<{ id: ThemeModePreference; label: string }> = [
  { id: 'light', label: '浅色' },
  { id: 'dark', label: '深色' },
  { id: 'system', label: '跟随系统' },
];

const SKIN_OPTIONS: readonly SkinCardOption[] = [
  { id: 'warm-paper', title: '温润纸感', subtitle: 'Warm Paper · 默认', previewMode: 'light' },
  { id: 'pure-minimal', title: '纯净极简白', subtitle: 'Pure Minimal · 清透干练', previewMode: 'light' },
  { id: 'deep-space', title: '深空护眼暗', subtitle: 'Deep Space · 低眩光暗色', previewMode: 'dark' },
  { id: 'translucent-frost', title: '微透质感', subtitle: 'Translucent Frost · 轻透玻璃' },
];

const DENSITY_OPTIONS: ReadonlyArray<{ id: DesktopDensity; label: string }> = [
  { id: 'compact', label: '紧凑' },
  { id: 'default', label: '标准' },
  { id: 'comfortable', label: '舒展' },
];

const RADIUS_OPTIONS: ReadonlyArray<{ id: DesktopRadiusScale; label: string }> = [
  { id: 'sharp', label: '锐利' },
  { id: 'default', label: '标准' },
  { id: 'rounded', label: '圆润' },
];

const MOTION_OPTIONS: ReadonlyArray<{ id: DesktopMotionPreference; label: string }> = [
  { id: 'full', label: '标准动效' },
  { id: 'reduced', label: '减弱动效' },
];

export function AppearanceTriggerItem({ onClose }: UserDrawerThemeExtraProps) {
  const handleOpen = () => {
    onClose();
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event(APPEARANCE_PANEL_OPEN_EVENT));
    }
  };

  const handleSwitchClassic = () => {
    onClose();
    switchToClassicUi();
  };

  return (
    <Fragment>
      <div
        role="button"
        tabIndex={0}
        className="flexRow alignItemsCenter pointer itemWrap pd-appearance-trigger"
        onClick={handleOpen}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpen();
          }
        }}
      >
        <Icon className="textTertiary Font22" icon="apps" />
        <div className="flex mLeft15">外观偏好</div>
        <Icon className="textTertiary Font12" icon="arrow-right-border" />
      </div>
      <div
        role="button"
        tabIndex={0}
        className="flexRow alignItemsCenter pointer itemWrap pd-classic-switch-trigger"
        onClick={handleSwitchClassic}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSwitchClassic();
          }
        }}
      >
        <Icon className="textTertiary Font22" icon="refresh" />
        <div className="flex mLeft15">切换经典界面</div>
      </div>
    </Fragment>
  );
}

export interface AppearancePanelDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: ThemeMode;
  seed?: string | undefined;
  prefs: DesktopAppearancePrefs;
}

export function AppearancePanelDrawer({ open, onClose, mode, prefs }: AppearancePanelDrawerProps) {
  const activeSkin = resolveEffectiveDesktopSkin(mode, prefs.skin);
  const [themeModePref, setThemeModePref] = useState<ThemeModePreference>(() => readStoredThemeModePreference(mode));

  useEffect(() => {
    setThemeModePref(readStoredThemeModePreference(mode));
  }, [open, mode]);

  const skinSwatches = useMemo(
    () =>
      SKIN_OPTIONS.map(option => {
        const previewMode = option.previewMode ?? mode;
        const curatedSeed = resolveCuratedSkinAccent(option.id, previewMode);
        const vars = buildDesktopSkinVars(previewMode, curatedSeed, { ...prefs, skin: option.id });
        return {
          ...option,
          shellBg: vars['--pd-shell-bg'],
          surfaceBg: vars['--pd-surface-bg'],
          subtleBg: vars['--pd-subtle-bg'],
          accentBg: vars['--pd-accent-solid'],
          accentSoft: vars['--pd-accent-soft'],
          borderColor: vars['--pd-border-subtle'],
        };
      }),
    [mode, prefs],
  );

  const commitThemeModePreference = (nextModePref: ThemeModePreference) => {
    setThemeModePref(nextModePref);
    setBodyThemeMode(nextModePref);
    if (typeof window !== 'undefined') {
      (window as unknown as { themeMode?: ThemeModePreference }).themeMode = nextModePref;
    }
    setStoredThemeMode(nextModePref);
    emitter.emit('CHANGE_THEME_MODE', resolveEffectiveModeForPreference(nextModePref));
  };

  const applyPrefsChange = (nextPrefs: DesktopAppearancePrefs, syncMode?: ThemeModePreference) => {
    const scope = resolveCurrentPrefsScope();
    runWithViewTransition(() => {
      if (syncMode) {
        commitThemeModePreference(syncMode);
      }
      writeDesktopPrefs(nextPrefs, scope);
    }, nextPrefs);
  };

  const handleSelectThemeMode = (nextModePref: ThemeModePreference) => {
    runWithViewTransition(() => {
      commitThemeModePreference(nextModePref);
    }, prefs);
  };

  const handleSelectSkin = (skinId: DesktopSkinId) => {
    const nextPrefs: DesktopAppearancePrefs = { ...prefs, skin: skinId };
    const preferredMode = resolvePreferredThemeModeForSkin(skinId, mode);
    const shouldSyncMode = skinId !== 'translucent-frost' && (preferredMode !== mode || themeModePref === 'system');
    applyPrefsChange(nextPrefs, shouldSyncMode ? preferredMode : undefined);
  };

  const handleReset = () => {
    const scope = resolveCurrentPrefsScope();
    runWithViewTransition(() => {
      commitThemeModePreference('light');
      writeDesktopPrefs({ ...DEFAULT_DESKTOP_PREFS }, scope);
    }, DEFAULT_DESKTOP_PREFS);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={380}
      title="外观偏好"
      className="pd-appearance-drawer"
      extra={
        <Button size="small" onClick={handleReset}>
          恢复默认
        </Button>
      }
    >
      <div className="pd-appearance-section">
        <div className="pd-appearance-section-title">明暗模式</div>
        <div className="pd-segment-group" role="radiogroup" aria-label="明暗模式">
          {THEME_MODE_OPTIONS.map(option => {
            const selected = themeModePref === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-pressed={selected}
                className={cx('pd-segment-btn', { 'is-active': selected })}
                onClick={() => handleSelectThemeMode(option.id)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pd-appearance-section">
        <div className="pd-appearance-section-title">界面主题</div>
        <div className="pd-skin-grid" role="radiogroup" aria-label="界面主题">
          {skinSwatches.map(item => {
            const selected = activeSkin === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-pressed={selected}
                className={cx('pd-skin-card', { 'is-active': selected })}
                onClick={() => handleSelectSkin(item.id)}
              >
                <span
                  className="pd-skin-swatch"
                  style={{ background: item.shellBg, borderColor: item.borderColor }}
                  aria-hidden="true"
                >
                  <span
                    className="pd-skin-swatch-nav"
                    style={{ background: item.shellBg, borderRight: `1px solid ${item.borderColor}` }}
                  >
                    <span className="pd-skin-swatch-pill" style={{ background: item.accentSoft }} />
                    <span className="pd-skin-swatch-line" style={{ background: item.subtleBg }} />
                  </span>
                  <span className="pd-skin-swatch-canvas" style={{ background: item.surfaceBg }}>
                    <span className="pd-skin-swatch-bar" style={{ background: item.subtleBg }} />
                    <span className="pd-skin-swatch-accent" style={{ background: item.accentBg }} />
                  </span>
                </span>
                <span className="Font13 bold pd-skin-title">{item.title}</span>
                <span className="Font12 textTertiary pd-skin-subtitle">{item.subtitle}</span>
              </button>
            );
          })}
        </div>
        <div className="pd-appearance-section-desc">每套主题已锁定和谐配色，保持全站视觉舒适统一</div>
      </div>

      <div className="pd-appearance-section">
        <div className="pd-appearance-section-title">界面密度</div>
        <div className="pd-segment-group" role="radiogroup" aria-label="界面密度">
          {DENSITY_OPTIONS.map(option => {
            const selected = prefs.density === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-pressed={selected}
                className={cx('pd-segment-btn', { 'is-active': selected })}
                onClick={() => applyPrefsChange({ ...prefs, density: option.id })}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="pd-appearance-section-desc">
          {_l('同步作用于导航、卡片、表单、后台表格与工作表网格行高（紧凑 32px / 标准 38px / 舒展 44px）')}
        </div>
      </div>

      <div className="pd-appearance-section">
        <div className="pd-appearance-section-title">圆角与动效</div>
        <div className="pd-appearance-subblock">
          <div className="pd-appearance-sublabel">圆角风格</div>
          <div className="pd-segment-group" role="radiogroup" aria-label="圆角风格">
            {RADIUS_OPTIONS.map(option => {
              const selected = prefs.radius === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-pressed={selected}
                  className={cx('pd-segment-btn', { 'is-active': selected })}
                  onClick={() => applyPrefsChange({ ...prefs, radius: option.id })}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="pd-appearance-subblock">
          <div className="pd-appearance-sublabel">动效模式</div>
          <div className="pd-segment-group" role="radiogroup" aria-label="动效模式">
            {MOTION_OPTIONS.map(option => {
              const selected = prefs.motion === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-pressed={selected}
                  className={cx('pd-segment-btn', { 'is-active': selected })}
                  onClick={() => applyPrefsChange({ ...prefs, motion: option.id })}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pd-appearance-section">
        <div className="pd-appearance-section-title">界面版本</div>
        <Button
          block
          className="pd-classic-switch-btn"
          onClick={() => {
            onClose();
            switchToClassicUi();
          }}
        >
          切换经典界面
        </Button>
        <div className="pd-appearance-section-desc">切回经典界面后，可随时在个人抽屉中一键切回新版。</div>
      </div>
    </Drawer>
  );
}
