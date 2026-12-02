import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import { isMobileUserAgent, syncDesktopModernScope } from './scope';

interface EntryNormalizeWindow {
  __customSubPath__?: string | undefined;
  isMingDaoApp?: boolean | undefined;
  location?: {
    pathname?: string | undefined;
    search?: string | undefined;
    hash?: string | undefined;
    replace?: (url: string) => void;
  };
  history?: {
    replaceState?: (data: unknown, unused: string, url?: string | URL | null) => void;
  };
  navigator?: { userAgent?: string | undefined };
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

const DESKTOP_MODERN_ENTRY_RE = /^\/desktop-modern(?:\.html)?\/?$/i;

export function normalizeDesktopModernEntryUrl(): boolean {
  if (typeof window === 'undefined') return false;

  const win = window as unknown as EntryNormalizeWindow;
  const rawPathname = (win.location?.pathname ?? '/').trim();
  const pathname = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;
  const rawSub = (typeof win.__customSubPath__ === 'string' ? win.__customSubPath__ : '').trim();

  let basePrefix = '';
  let strippedPath = pathname;

  if (rawSub) {
    let sub = rawSub.startsWith('/') ? rawSub : `/${rawSub}`;
    while (sub.length > 1 && sub.endsWith('/')) {
      sub = sub.slice(0, -1);
    }
    if (sub.length > 1 && pathname.toLowerCase().startsWith(`${sub.toLowerCase()}/`)) {
      basePrefix = pathname.slice(0, sub.length);
      strippedPath = pathname.slice(sub.length) || '/';
    }
  }

  if (!DESKTOP_MODERN_ENTRY_RE.test(strippedPath)) {
    return false;
  }

  const search = win.location?.search ?? '';
  const hash = win.location?.hash ?? '';
  if (win.isMingDaoApp || isMobileUserAgent(win.navigator?.userAgent ?? '')) {
    win.location?.replace?.(`${basePrefix}/mobile/dashboard${search}${hash}`);
  } else {
    win.history?.replaceState?.(null, '', `${basePrefix}/dashboard${search}${hash}`);
  }
  return true;
}

/**
 * 挂载在 `<Router>` 内部的桌面现代化路由观察器。
 *
 * 【为什么用 useLocation() 而不是 history.listen()】
 * React Router 8.4.0 的 `createBrowserHistory` 严格限定单监听器
 * （第二次调 `history.listen` 会直接抛 `A history only accepts one active listener`），
 * 而 `unstable_HistoryRouter` 自己已经占用了唯一监听器。放在 `<Router>` 内部通过
 * `useLocation()` 跟随路由变化，既零冲突又能响应每一次 SPA 导航。
 */
export function DesktopModernScopeObserver(): null {
  const location = useLocation();

  useLayoutEffect(() => {
    syncDesktopModernScope(location.pathname, location.hash);
  }, [location.pathname, location.hash]);

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const win = window as unknown as EntryNormalizeWindow;
    const handleHashChange = () => {
      syncDesktopModernScope();
    };
    win.addEventListener?.('hashchange', handleHashChange);
    return () => {
      win.removeEventListener?.('hashchange', handleHashChange);
    };
  }, []);

  return null;
}
