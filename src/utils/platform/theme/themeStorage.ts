const THEME_MODE_STORAGE_KEY = 'themeMode';
let sessionThemeMode: string | null = null;
let storageWriteFailed = false;

function readRawStoredThemeMode(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const value = localStorage.getItem(THEME_MODE_STORAGE_KEY);
    return value || null;
  } catch {
    return null;
  }
}

export function hasStoredThemeMode(): boolean {
  if (storageWriteFailed) {
    return sessionThemeMode !== null;
  }
  return readRawStoredThemeMode() !== null || sessionThemeMode !== null;
}

export function getStoredThemeMode(fallbackMode = 'light'): string {
  if (storageWriteFailed && sessionThemeMode !== null) {
    return sessionThemeMode;
  }
  return readRawStoredThemeMode() || sessionThemeMode || fallbackMode;
}

export function setStoredThemeMode(value: string): void {
  sessionThemeMode = value;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_MODE_STORAGE_KEY, value);
      storageWriteFailed = false;
    }
  } catch {
    storageWriteFailed = true;
  }
}

export function resetThemeModeSessionForTest(): void {
  sessionThemeMode = null;
  storageWriteFailed = false;
}
