import { currentThemeMode, currentThemeSeed, installPlatformTheme } from 'src/common/theme/applyThemeVars';
import type { ElementLike } from 'src/common/theme/applyThemeVars';
import type { ThemeMode } from 'src/common/theme/palette';
import { buildDesktopSkinVars, DESKTOP_SKIN_VAR_KEYS, resolveDesktopSkinId } from './skins';

const DESKTOP_MODERN_ATTR = 'data-pd-desktop';
export const DESKTOP_SKIN_ATTR = 'data-pd-skin';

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

let isSyncingSkin = false;
let activeObserver: MutationObserver | null = null;
let lastAppliedSignature: string | null = null;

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

function safeCurrentSeed(): string | null {
  try {
    return currentThemeSeed();
  } catch {
    return null;
  }
}

export function applyDesktopSkin(el?: DesktopSkinTarget): void {
  const target = resolveTarget(el);
  if (!target) return;

  if (typeof target.getAttribute === 'function' && target.getAttribute(DESKTOP_MODERN_ATTR) !== '1') {
    clearDesktopSkin(target);
    return;
  }

  const mode = resolveMode(target);
  const seed = safeCurrentSeed();
  const skinId = resolveDesktopSkinId(mode);
  const vars = buildDesktopSkinVars(mode, seed);
  const signature = `${skinId}|${mode}|${seed ?? ''}`;
  const isDocEl = isDocumentElement(target);

  if (isDocEl && lastAppliedSignature === signature) {
    const currentSkinAttr = target.getAttribute?.(DESKTOP_SKIN_ATTR);
    const readProp = target.style?.getPropertyValue?.bind(target.style);
    const varsIntact =
      !readProp || Object.entries(vars).every(([key, value]) => readProp(key).trim() === value);
    if (currentSkinAttr === skinId && varsIntact) {
      return;
    }
  }

  const prevSyncing = isSyncingSkin;
  isSyncingSkin = true;
  try {
    target.setAttribute?.(DESKTOP_SKIN_ATTR, skinId);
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
    if (target.style && typeof target.style.removeProperty === 'function') {
      for (const key of DESKTOP_SKIN_VAR_KEYS) {
        target.style.removeProperty(key);
      }
    }
    if (isDocEl) {
      lastAppliedSignature = null;
      if (target.style && typeof target.style.setProperty === 'function') {
        installPlatformTheme();
      }
    }
  } finally {
    activeObserver?.takeRecords?.();
    isSyncingSkin = prevSyncing;
  }
}

export function installDesktopSkinSync(): () => void {
  if (typeof document === 'undefined' || !document.documentElement) {
    return () => {};
  }

  const docEl = document.documentElement;
  const syncNow = () => {
    if (isSyncingSkin) return;
    if (docEl.getAttribute(DESKTOP_MODERN_ATTR) === '1') {
      applyDesktopSkin(docEl);
    } else if (
      lastAppliedSignature !== null ||
      docEl.getAttribute(DESKTOP_SKIN_ATTR) !== null ||
      DESKTOP_SKIN_VAR_KEYS.some(key => key.startsWith('--pd-') && Boolean(docEl.style?.getPropertyValue?.(key)))
    ) {
      clearDesktopSkin(docEl);
    }
  };

  syncNow();

  if (typeof MutationObserver === 'undefined') {
    return () => {};
  }

  const observer = new MutationObserver(() => {
    syncNow();
  });
  activeObserver = observer;
  observer.observe(docEl, {
    attributes: true,
    attributeFilter: ['data-theme', DESKTOP_MODERN_ATTR, 'style'],
  });

  return () => {
    observer.disconnect();
    if (activeObserver === observer) {
      activeObserver = null;
    }
  };
}
