export const GLOBAL_SEARCH_HISTORY_KEY = 'pd_global_search_history_v1';
export const MAX_SEARCH_HISTORY = 5;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface PaletteQuickCommand {
  id: string;
  label: string;
  description: string;
  icon: string;
  kind: 'navigate' | 'theme';
  path?: string;
  nextThemeMode?: 'light' | 'dark';
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readSearchHistory(storage?: StorageLike | null): string[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(GLOBAL_SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      result.push(trimmed);
      if (result.length >= MAX_SEARCH_HISTORY) break;
    }
    return result;
  } catch {
    return [];
  }
}

export function saveSearchHistory(keyword: string, storage?: StorageLike | null): string[] {
  const trimmed = typeof keyword === 'string' ? keyword.trim() : '';
  const current = readSearchHistory(storage);
  if (!trimmed) return current;
  const next = [trimmed, ...current.filter(item => item !== trimmed)].slice(0, MAX_SEARCH_HISTORY);
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.setItem(GLOBAL_SEARCH_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / private-mode storage errors.
    }
  }
  return next;
}

export function clearSearchHistory(storage?: StorageLike | null): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(GLOBAL_SEARCH_HISTORY_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function buildQuickCommands(
  themeMode: 'light' | 'dark' = 'light',
  translate: (text: string) => string = text => text,
): PaletteQuickCommand[] {
  const nextThemeMode: 'light' | 'dark' = themeMode === 'dark' ? 'light' : 'dark';
  return [
    {
      id: 'dashboard',
      label: translate('工作台'),
      description: translate('返回工作台首页'),
      icon: 'home_page',
      kind: 'navigate',
      path: '/dashboard',
    },
    {
      id: 'my-apps',
      label: translate('我的应用'),
      description: translate('浏览与管理全部应用'),
      icon: 'widgets',
      kind: 'navigate',
      path: '/app/my',
    },
    {
      id: 'my-process',
      label: translate('流程待办'),
      description: translate('查看待审批与我的流程'),
      icon: 'task_alt',
      kind: 'navigate',
      path: '/myprocess',
    },
    {
      id: 'toggle-theme',
      label: nextThemeMode === 'dark' ? translate('切换深色模式') : translate('切换浅色模式'),
      description: nextThemeMode === 'dark' ? translate('切换为深色外观') : translate('切换为明亮外观'),
      icon: 'dark-mode',
      kind: 'theme',
      nextThemeMode,
    },
  ];
}

export function stepActiveIndex(currentIndex: number, total: number, direction: 'next' | 'prev'): number {
  if (total <= 0) return -1;
  if (direction === 'next') {
    if (currentIndex < 0 || currentIndex >= total - 1) return 0;
    return currentIndex + 1;
  }
  if (currentIndex <= 0 || currentIndex >= total) return total - 1;
  return currentIndex - 1;
}

export function shouldCommitSearchOnInput(isComposing: boolean): boolean {
  return !isComposing;
}

export function isMacPlatform(platformOrUa?: string): boolean {
  const source =
    platformOrUa !== undefined
      ? platformOrUa
      : typeof navigator !== 'undefined'
        ? `${navigator.platform || ''} ${navigator.userAgent || ''}`
        : '';
  return /mac|iphone|ipad|ipod/i.test(source);
}
