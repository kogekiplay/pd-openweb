import { syncThemeFromLocation } from 'src/common/theme/AppThemeScope';
import { currentThemeMode, installPlatformTheme } from 'src/common/theme/applyThemeVars';
import type { ElementLike } from 'src/common/theme/applyThemeVars';
import { buildThemeVars } from 'src/common/theme/palette';
import type { ThemeMode } from 'src/common/theme/palette';
import { subscribeThemeAccountContext } from 'src/common/theme/standaloneRootHost';
import {
  normalizeDesktopPrefs,
  notifyDesktopPrefsChanged,
  readDesktopPrefs,
  resolveEffectiveDesktopSkin,
  subscribeDesktopPrefs,
} from './preferences';
import type { DesktopAppearancePrefs, DesktopPrefsScope } from './preferences';
import { buildDesktopSkinVars, DESKTOP_SKIN_VAR_KEYS, resolveCuratedSkinAccent } from './skins';

const DESKTOP_MODERN_ATTR = 'data-pd-desktop';
export const DESKTOP_SKIN_ATTR = 'data-pd-skin';
export const DESKTOP_DENSITY_ATTR = 'data-pd-density';
export const DESKTOP_RADIUS_ATTR = 'data-pd-radius';
export const DESKTOP_MOTION_ATTR = 'data-pd-motion';
export const DESKTOP_SKIN_SWITCHING_ATTR = 'data-pd-skin-switching';

export const DESKTOP_OBSERVED_ATTRS = [
  'data-theme',
  DESKTOP_MODERN_ATTR,
  DESKTOP_SKIN_ATTR,
  DESKTOP_DENSITY_ATTR,
  DESKTOP_RADIUS_ATTR,
  DESKTOP_MOTION_ATTR,
  'style',
] as const;

export interface DesktopSkinTarget extends Omit<ElementLike, 'style'> {
  style?:
    | {
        setProperty(key: string, value: string): void;
        removeProperty(key: string): void;
        getPropertyValue?(key: string): string;
      }
    | undefined;
  getAttribute?(name: string): string | null;
  setAttribute?(name: string, value: string): void;
  removeAttribute?(name: string): void;
}

interface PrefsScopeWindow {
  __customSubPath__?: string | undefined;
  md?: {
    global?: {
      Account?: {
        accountId?: string | undefined;
      };
    };
  };
  matchMedia?: ((query: string) => { matches: boolean }) | undefined;
}

interface ViewTransitionLike {
  updateCallbackDone?: Promise<unknown> | undefined;
  ready?: Promise<unknown> | undefined;
  finished?: Promise<unknown> | undefined;
}

interface ViewTransitionDocument {
  documentElement?: DesktopSkinTarget | null;
  startViewTransition?: ((callback: () => void) => ViewTransitionLike | undefined) | undefined;
}

let isSyncingSkin = false;
let activeObserver: MutationObserver | null = null;
let lastAppliedSignature: string | null = null;
let activeViewTransitionId = 0;

function prefsSignature(scope: DesktopPrefsScope, prefs: DesktopAppearancePrefs): string {
  return `${scope.subPath ?? ''}|${scope.accountId ?? ''}|${prefs.skin}|${prefs.density}|${prefs.radius}|${prefs.motion}`;
}

export function resolveCurrentPrefsScope(): DesktopPrefsScope {
  if (typeof window === 'undefined') return {};
  const win = window as unknown as PrefsScopeWindow;
  const subPath = typeof win.__customSubPath__ === 'string' ? win.__customSubPath__ : '';
  const accountId =
    typeof win.md?.global?.Account?.accountId === 'string' ? win.md.global.Account.accountId : null;
  return { subPath, accountId };
}

function resolveTarget(el?: DesktopSkinTarget): DesktopSkinTarget | null {
  if (el) return el;
  if (typeof document === 'undefined' || !document.documentElement) return null;
  return document.documentElement as unknown as DesktopSkinTarget;
}

function isDocumentElement(target: DesktopSkinTarget): boolean {
  return typeof document !== 'undefined' && target === (document.documentElement as unknown as DesktopSkinTarget);
}

function resolveMode(target: DesktopSkinTarget): ThemeMode {
  if (typeof target.getAttribute === 'function') {
    return target.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    return currentThemeMode();
  }
  return 'light';
}

const SHARED_PRIMARY_VAR_PREFIXES = ['--color-primary', '--color-link', '--app-highlight-color'] as const;

function buildCuratedSharedPrimaryVars(curatedSeed: string, mode: ThemeMode): Record<string, string> {
  const palette = buildThemeVars(curatedSeed, mode);
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette)) {
    if (SHARED_PRIMARY_VAR_PREFIXES.some(prefix => key.startsWith(prefix))) {
      out[key] = value;
    }
  }
  return out;
}

function watchConfigurableProperty(
  target: Record<string, unknown>,
  key: string,
  onChange: (nextValue: unknown) => void,
): () => void {
  const desc = Object.getOwnPropertyDescriptor(target, key);
  if (desc && !desc.configurable) return () => {};
  if (!desc && !Object.isExtensible(target)) return () => {};

  if (desc && (typeof desc.get === 'function' || typeof desc.set === 'function')) {
    const origGet = desc.get;
    const origSet = desc.set;
    try {
      Object.defineProperty(target, key, {
        configurable: true,
        enumerable: desc.enumerable ?? true,
        get() {
          return origGet ? origGet.call(this) : undefined;
        },
        set(next: unknown) {
          const prev = origGet ? origGet.call(this) : undefined;
          if (origSet) origSet.call(this, next);
          if (next !== prev) onChange(next);
        },
      });
    } catch {
      return () => {};
    }
    return () => {
      try {
        Object.defineProperty(target, key, desc);
      } catch {
        // 忽略只读宿主对象还原失败
      }
    };
  }

  let currentValue: unknown = target[key];
  const hadOwn = Boolean(desc);
  const origWritable = desc?.writable ?? true;
  const origEnumerable = desc?.enumerable ?? true;

  try {
    Object.defineProperty(target, key, {
      configurable: true,
      enumerable: origEnumerable,
      get() {
        return currentValue;
      },
      set(next: unknown) {
        const changed = next !== currentValue;
        currentValue = next;
        if (changed) onChange(next);
      },
    });
  } catch {
    return () => {};
  }

  return () => {
    try {
      if (!hadOwn && currentValue === undefined) {
        delete target[key];
      } else {
        Object.defineProperty(target, key, {
          value: currentValue,
          writable: origWritable,
          enumerable: origEnumerable,
          configurable: true,
        });
      }
    } catch {
      // 忽略只读宿主对象还原失败
    }
  };
}

function installAccountMetadataWatcher(onAccountChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as unknown as Record<string, unknown>;

  let disposeAccountId: (() => void) | null = null;
  let disposeAccountObj: (() => void) | null = null;
  let disposeGlobalObj: (() => void) | null = null;
  let disposeMdObj: (() => void) | null = null;

  const isObj = (val: unknown): val is Record<string, unknown> => Boolean(val && typeof val === 'object');

  const attachAccountId = (accountObj: unknown) => {
    disposeAccountId?.();
    disposeAccountId = null;
    if (isObj(accountObj)) {
      disposeAccountId = watchConfigurableProperty(accountObj, 'accountId', () => {
        onAccountChange();
      });
    }
  };

  const attachAccount = (globalObj: unknown) => {
    disposeAccountObj?.();
    disposeAccountObj = null;
    disposeAccountId?.();
    disposeAccountId = null;
    if (isObj(globalObj)) {
      attachAccountId(globalObj['Account']);
      disposeAccountObj = watchConfigurableProperty(globalObj, 'Account', nextAccount => {
        attachAccountId(nextAccount);
        onAccountChange();
      });
    }
  };

  const attachGlobal = (mdObj: unknown) => {
    disposeGlobalObj?.();
    disposeGlobalObj = null;
    disposeAccountObj?.();
    disposeAccountObj = null;
    disposeAccountId?.();
    disposeAccountId = null;
    if (isObj(mdObj)) {
      attachAccount(mdObj['global']);
      disposeGlobalObj = watchConfigurableProperty(mdObj, 'global', nextGlobal => {
        attachAccount(nextGlobal);
        onAccountChange();
      });
    }
  };

  attachGlobal(win['md']);
  disposeMdObj = watchConfigurableProperty(win, 'md', nextMd => {
    attachGlobal(nextMd);
    onAccountChange();
  });

  return () => {
    disposeAccountId?.();
    disposeAccountObj?.();
    disposeGlobalObj?.();
    disposeMdObj?.();
    disposeAccountId = null;
    disposeAccountObj = null;
    disposeGlobalObj = null;
    disposeMdObj = null;
  };
}

export function applyDesktopSkin(el?: DesktopSkinTarget, prefsOverride?: DesktopAppearancePrefs): void {
  const target = resolveTarget(el);
  if (!target) return;

  if (typeof target.getAttribute === 'function' && target.getAttribute(DESKTOP_MODERN_ATTR) !== '1') {
    clearDesktopSkin(target);
    return;
  }

  const mode = resolveMode(target);
  const prefs = prefsOverride
    ? normalizeDesktopPrefs(prefsOverride)
    : readDesktopPrefs(resolveCurrentPrefsScope());
  const skinId = resolveEffectiveDesktopSkin(mode, prefs.skin);
  const curatedSeed = resolveCuratedSkinAccent(skinId, mode);
  const sharedPrimaryVars = buildCuratedSharedPrimaryVars(curatedSeed, mode);
  const skinVars = buildDesktopSkinVars(mode, curatedSeed, prefs);
  const vars: Record<string, string> = { ...sharedPrimaryVars, ...skinVars };
  const signature = `${skinId}|${mode}|${curatedSeed}|${prefs.density}|${prefs.radius}|${prefs.motion}`;
  const isDocEl = isDocumentElement(target);

  if (isDocEl && lastAppliedSignature === signature) {
    const attrsIntact =
      !target.getAttribute ||
      (target.getAttribute(DESKTOP_SKIN_ATTR) === skinId &&
        target.getAttribute(DESKTOP_DENSITY_ATTR) === prefs.density &&
        target.getAttribute(DESKTOP_RADIUS_ATTR) === prefs.radius &&
        target.getAttribute(DESKTOP_MOTION_ATTR) === prefs.motion);
    const readProp = target.style?.getPropertyValue?.bind(target.style);
    const varsIntact =
      !readProp || Object.entries(vars).every(([key, value]) => readProp(key).trim() === value);
    if (attrsIntact && varsIntact) {
      return;
    }
  }

  const prevSyncing = isSyncingSkin;
  isSyncingSkin = true;
  try {
    target.setAttribute?.(DESKTOP_SKIN_ATTR, skinId);
    target.setAttribute?.(DESKTOP_DENSITY_ATTR, prefs.density);
    target.setAttribute?.(DESKTOP_RADIUS_ATTR, prefs.radius);
    target.setAttribute?.(DESKTOP_MOTION_ATTR, prefs.motion);
    if (target.style && typeof target.style.setProperty === 'function') {
      for (const [key, value] of Object.entries(vars)) {
        target.style.setProperty(key, value);
      }
    }
    if (isDocEl) {
      lastAppliedSignature = signature;
    }
  } finally {
    activeObserver?.takeRecords?.();
    isSyncingSkin = prevSyncing;
  }
}

export function clearDesktopSkin(el?: DesktopSkinTarget): void {
  const target = resolveTarget(el);
  if (!target) return;

  const isDocEl = isDocumentElement(target);
  const prevSyncing = isSyncingSkin;
  isSyncingSkin = true;
  try {
    target.removeAttribute?.(DESKTOP_SKIN_ATTR);
    target.removeAttribute?.(DESKTOP_DENSITY_ATTR);
    target.removeAttribute?.(DESKTOP_RADIUS_ATTR);
    target.removeAttribute?.(DESKTOP_MOTION_ATTR);
    target.removeAttribute?.(DESKTOP_SKIN_SWITCHING_ATTR);
    if (isDocEl) {
      ++activeViewTransitionId;
    }
    if (target.style && typeof target.style.removeProperty === 'function') {
      for (const key of DESKTOP_SKIN_VAR_KEYS) {
        target.style.removeProperty(key);
      }
    }
    if (isDocEl) {
      lastAppliedSignature = null;
      if (target.style && typeof target.style.setProperty === 'function') {
        if (typeof window !== 'undefined' && window.location) {
          try {
            syncThemeFromLocation();
          } catch {
            installPlatformTheme();
          }
        } else {
          installPlatformTheme();
        }
      }
    }
  } finally {
    activeObserver?.takeRecords?.();
    isSyncingSkin = prevSyncing;
  }
}

export function runWithViewTransition(
  applyFn: () => void,
  prefs?: Pick<DesktopAppearancePrefs, 'motion'>,
): void {
  if (typeof document === 'undefined' || !document.documentElement || prefs?.motion === 'reduced') {
    applyFn();
    return;
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof (window as unknown as PrefsScopeWindow).matchMedia === 'function' &&
    Boolean((window as unknown as PrefsScopeWindow).matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  const vtDoc = document as unknown as ViewTransitionDocument;
  if (prefersReduced || typeof vtDoc.startViewTransition !== 'function') {
    applyFn();
    return;
  }

  const docEl = document.documentElement;
  const transitionId = ++activeViewTransitionId;
  let applied = false;
  docEl.setAttribute(DESKTOP_SKIN_SWITCHING_ATTR, '1');
  try {
    const vt = vtDoc.startViewTransition(() => {
      applied = true;
      applyFn();
    });
    vt?.updateCallbackDone?.catch?.(() => {});
    vt?.ready?.catch?.(() => {});
    Promise.resolve(vt?.finished)
      .catch(() => {})
      .finally(() => {
        if (activeViewTransitionId === transitionId) {
          docEl.removeAttribute(DESKTOP_SKIN_SWITCHING_ATTR);
        }
      });
  } catch {
    if (activeViewTransitionId === transitionId) {
      docEl.removeAttribute(DESKTOP_SKIN_SWITCHING_ATTR);
    }
    if (!applied) {
      applyFn();
    }
  }
}

export function installDesktopSkinSync(): () => void {
  if (typeof document === 'undefined' || !document.documentElement) {
    return () => {};
  }

  const docEl = document.documentElement;
  let lastNotifiedPrefsKey = '';
  let isNotifyingPrefs = false;

  const syncNow = (prefsOverride?: DesktopAppearancePrefs, broadcastOnChange = false) => {
    if (isSyncingSkin) return;
    const scope = resolveCurrentPrefsScope();
    const resolvedPrefs = prefsOverride ? normalizeDesktopPrefs(prefsOverride) : readDesktopPrefs(scope);
    const nextPrefsKey = prefsSignature(scope, resolvedPrefs);

    if (docEl.getAttribute(DESKTOP_MODERN_ATTR) === '1') {
      applyDesktopSkin(docEl, resolvedPrefs);
    } else if (
      lastAppliedSignature !== null ||
      docEl.getAttribute(DESKTOP_SKIN_ATTR) !== null ||
      docEl.getAttribute(DESKTOP_DENSITY_ATTR) !== null ||
      docEl.getAttribute(DESKTOP_RADIUS_ATTR) !== null ||
      docEl.getAttribute(DESKTOP_MOTION_ATTR) !== null ||
      DESKTOP_SKIN_VAR_KEYS.some(key => key.startsWith('--pd-') && Boolean(docEl.style?.getPropertyValue?.(key)))
    ) {
      clearDesktopSkin(docEl);
    }

    const prefsChanged = nextPrefsKey !== lastNotifiedPrefsKey;
    lastNotifiedPrefsKey = nextPrefsKey;
    if (broadcastOnChange && prefsChanged && !isNotifyingPrefs) {
      isNotifyingPrefs = true;
      try {
        notifyDesktopPrefsChanged(resolvedPrefs, scope);
      } finally {
        isNotifyingPrefs = false;
      }
    }
  };

  syncNow();

  const unsubscribePrefs = subscribeDesktopPrefs(nextPrefs => {
    if (isNotifyingPrefs) return;
    syncNow(nextPrefs, false);
  });

  const handleAccountContextChange = () => {
    syncNow(undefined, true);
  };

  const unsubscribeAccount = subscribeThemeAccountContext(handleAccountContextChange);
  const disposeAccountWatcher = installAccountMetadataWatcher(handleAccountContextChange);

  if (typeof MutationObserver === 'undefined') {
    return () => {
      unsubscribePrefs();
      unsubscribeAccount();
      disposeAccountWatcher();
    };
  }

  const observer = new MutationObserver(() => {
    syncNow(undefined, true);
  });
  activeObserver = observer;
  observer.observe(docEl, {
    attributes: true,
    attributeFilter: [...DESKTOP_OBSERVED_ATTRS],
  });

  return () => {
    unsubscribePrefs();
    unsubscribeAccount();
    disposeAccountWatcher();
    observer.disconnect();
    if (activeObserver === observer) {
      activeObserver = null;
    }
  };
}
