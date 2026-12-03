import type { ThemeMode } from '../common/theme/palette';

export type DesktopSkinId = 'pure-minimal' | 'deep-space' | 'warm-paper' | 'translucent-frost';
export type DesktopSkinPreference = 'auto' | DesktopSkinId;
export type DesktopDensity = 'compact' | 'default' | 'comfortable';
export type DesktopRadiusScale = 'sharp' | 'default' | 'rounded';
export type DesktopMotionPreference = 'full' | 'reduced';

export const CURRENT_DESKTOP_PREFS_VERSION = 2;

export interface DesktopAppearancePrefs {
  version: typeof CURRENT_DESKTOP_PREFS_VERSION;
  skin: DesktopSkinPreference;
  density: DesktopDensity;
  radius: DesktopRadiusScale;
  motion: DesktopMotionPreference;
}

export interface DesktopPrefsScope {
  subPath?: string | undefined;
  accountId?: string | null | undefined;
}

export const DEFAULT_DESKTOP_PREFS: Readonly<DesktopAppearancePrefs> = Object.freeze({
  version: CURRENT_DESKTOP_PREFS_VERSION,
  skin: 'auto',
  density: 'default',
  radius: 'default',
  motion: 'full',
});
export const DESKTOP_PREFS_STORAGE_PREFIX = 'pd_desktop_prefs_v1:';
export const DESKTOP_PREFS_SESSION_PREFIX = 'pd_desktop_prefs_session_v1:';

function readObject(raw: unknown): Record<string, unknown> | undefined {
  try {
    const value: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const prefs = value as Record<string, unknown>;
      const version = prefs['version'];
      if (version === undefined || version === 1 || version === CURRENT_DESKTOP_PREFS_VERSION) return prefs;
    }
  } catch {
    // A malformed stored value is equivalent to a missing preference.
  }
  return undefined;
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find(option => option === value) ?? fallback;
}

export function normalizeDesktopPrefs(raw: unknown): DesktopAppearancePrefs {
  const value = readObject(raw);
  if (!value) return { ...DEFAULT_DESKTOP_PREFS };
  const rawSkin = enumValue(
    value['skin'],
    ['auto', 'pure-minimal', 'deep-space', 'warm-paper', 'translucent-frost'],
    'auto',
  );
  const migrateSkin =
    value['version'] !== CURRENT_DESKTOP_PREFS_VERSION && (rawSkin === 'warm-paper' || rawSkin === 'auto');
  return {
    version: CURRENT_DESKTOP_PREFS_VERSION,
    skin: migrateSkin ? 'translucent-frost' : rawSkin,
    density: enumValue(value['density'], ['compact', 'default', 'comfortable'], 'default'),
    radius: enumValue(value['radius'], ['sharp', 'default', 'rounded'], 'default'),
    motion: enumValue(value['motion'], ['full', 'reduced'], 'full'),
  };
}

export function resolveEffectiveDesktopSkin(mode: ThemeMode, skinPref?: DesktopSkinPreference): DesktopSkinId {
  if (!skinPref || skinPref === 'auto' || skinPref === 'translucent-frost') return 'translucent-frost';
  if (mode === 'dark') return 'deep-space';
  if (skinPref === 'pure-minimal' || skinPref === 'warm-paper') return skinPref;
  return 'translucent-frost';
}

export function resolvePreferredThemeModeForSkin(skinPref: DesktopSkinPreference, currentMode: ThemeMode): ThemeMode {
  if (skinPref === 'pure-minimal' || skinPref === 'warm-paper') return 'light';
  if (skinPref === 'deep-space') return 'dark';
  return currentMode;
}

function normalizeSubPath(subPath?: string): string {
  const path = subPath
    ?.trim()
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
  return path ? `/${path}` : '/';
}

export function buildDesktopPrefsStorageKey(scope?: DesktopPrefsScope): string | null {
  const accountId = scope?.accountId?.trim();
  if (!accountId) return null;
  return `${DESKTOP_PREFS_STORAGE_PREFIX}${normalizeSubPath(scope?.subPath)}:${encodeURIComponent(accountId)}`;
}

export function buildDesktopPrefsSessionKey(subPath?: string): string {
  return `${DESKTOP_PREFS_SESSION_PREFIX}${normalizeSubPath(subPath)}`;
}

interface PrefsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

type StorageKind = 'localStorage' | 'sessionStorage';
type Listener = (prefs: DesktopAppearancePrefs, scope?: DesktopPrefsScope) => void;
const listeners = new Set<Listener>();

function withStorage<T>(kind: StorageKind, action: (storage: PrefsStorage) => T): T | undefined {
  try {
    const storage = Reflect.get(globalThis, kind) as PrefsStorage | undefined;
    return storage && action(storage);
  } catch {
    // Storage can be unavailable or disabled for the current document.
    return undefined;
  }
}

export function readDesktopPrefs(scope?: DesktopPrefsScope): DesktopAppearancePrefs {
  const accountId = scope?.accountId?.trim() || null;
  const sessionKey = buildDesktopPrefsSessionKey(scope?.subPath);
  const hint = readObject(withStorage('sessionStorage', storage => storage.getItem(sessionKey)));
  const storageKey = buildDesktopPrefsStorageKey(scope);
  if (!storageKey) {
    const hintAccount = hint?.['accountId'];
    const anonymousHint = hintAccount == null || (typeof hintAccount === 'string' && !hintAccount.trim());
    return normalizeDesktopPrefs(anonymousHint ? hint : undefined);
  }

  const stored = readObject(withStorage('localStorage', storage => storage.getItem(storageKey)));
  const prefs = normalizeDesktopPrefs(stored ?? (hint?.['accountId'] === accountId ? hint : undefined));
  if (stored && stored['version'] !== CURRENT_DESKTOP_PREFS_VERSION) {
    withStorage('localStorage', storage => storage.setItem(storageKey, JSON.stringify(prefs)));
  }
  withStorage('sessionStorage', storage => storage.setItem(sessionKey, JSON.stringify({ ...prefs, accountId })));
  return prefs;
}

export function writeDesktopPrefs(prefs: DesktopAppearancePrefs, scope?: DesktopPrefsScope): void {
  const value = normalizeDesktopPrefs(prefs);
  const accountId = scope?.accountId?.trim() || null;
  const storageKey = buildDesktopPrefsStorageKey(scope);
  if (storageKey) withStorage('localStorage', storage => storage.setItem(storageKey, JSON.stringify(value)));
  withStorage('sessionStorage', storage =>
    storage.setItem(buildDesktopPrefsSessionKey(scope?.subPath), JSON.stringify({ ...value, accountId })),
  );
  notifyDesktopPrefsChanged(value, scope);
}

export function notifyDesktopPrefsChanged(prefs: DesktopAppearancePrefs, scope?: DesktopPrefsScope): void {
  for (const listener of [...listeners]) listener(prefs, scope);
}

export function clearDesktopPrefsSessionHint(subPath?: string): void {
  withStorage('sessionStorage', storage => storage.removeItem(buildDesktopPrefsSessionKey(subPath)));
}

export function subscribeDesktopPrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
