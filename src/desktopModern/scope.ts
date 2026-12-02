import { applyDesktopSkin, clearDesktopSkin } from './skinRuntime';
import type { DesktopSkinTarget } from './skinRuntime';

export const DESKTOP_MODERN_ATTR = 'data-pd-desktop';
export const DESKTOP_MODERN_STORAGE_KEY = 'pd_desktop_modern';
export const CLASSIC_UI_COOKIE_NAME = 'pd_classic_ui';

const CLASSIC_UI_COOKIE_RE = /(?:^|;\s*)pd_classic_ui=1(?:\s*;|$)/;

const PROTECTED_PATH_PREFIXES = [
  '/mobile',
  '/print',
  '/portal',
  '/public',
  '/embed',
  '/viewembed',
  '/sso',
  '/auth',
] as const;

export interface DesktopModernInput {
  pathname: string;
  search: string;
  hash?: string | undefined;
  customSubPath?: string | undefined;
  storageValue: string | null;
  classicUiCookie?: boolean | undefined;
  globalFlag?: boolean | undefined;
  isMingDaoApp: boolean;
  isMobile: boolean;
  isPortal: boolean;
  isInIframe: boolean;
}

interface DesktopModernRuntimeWindow {
  isMingDaoApp?: boolean | undefined;
  isPublicApp?: boolean | undefined;
  subPath?: string | undefined;
  __customSubPath__?: string | undefined;
  __PD_DESKTOP_MODERN_ENABLED__?: boolean | undefined;
  md?: {
    global?: {
      Account?: {
        isPortal?: boolean | undefined;
      };
    };
  };
  self?: unknown;
  top?: unknown;
  location?: {
    pathname?: string | undefined;
    search?: string | undefined;
    hash?: string | undefined;
  };
  navigator?: {
    userAgent?: string | undefined;
  };
}

export function normalizeDesktopPathname(pathname: string, customSubPath?: string): string {
  const raw = (pathname || '/').trim().toLowerCase();
  let normalized = raw.startsWith('/') ? raw : `/${raw}`;

  const rawSub = (customSubPath || '').trim().toLowerCase();
  if (rawSub) {
    let sub = rawSub.startsWith('/') ? rawSub : `/${rawSub}`;
    while (sub.length > 1 && sub.endsWith('/')) {
      sub = sub.slice(0, -1);
    }
    if (sub.length > 1) {
      if (normalized === sub) {
        normalized = '/';
      } else if (normalized.startsWith(`${sub}/`)) {
        normalized = normalized.slice(sub.length) || '/';
      }
    }
  }

  return normalized;
}

export function isMobileUserAgent(userAgent: string): boolean {
  const ua = (userAgent || '').toLowerCase();
  if (!ua) return false;
  if (
    ua.includes('mingdao application') ||
    /iphone|ipad|ipod|android|midp|rv:1\.2\.3\.4|ucweb|windows ce|windows mobile|miniprogram|mobile huaweibrowser|\bmobile\b/i.test(
      ua,
    )
  ) {
    return true;
  }
  if (ua.includes('openharmony') && !/\(\s*pc\s*;/i.test(ua)) {
    return true;
  }
  return false;
}

export function isPublicAppHash(hash: string): boolean {
  return (hash || '').toLowerCase().includes('#publicapp');
}

export function isProtectedDesktopPath(pathname: string, customSubPath?: string): boolean {
  const normalized = normalizeDesktopPathname(pathname, customSubPath);
  if (normalized.includes('/tpauthportal')) return true;
  return PROTECTED_PATH_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

export function hasClassicUiCookie(cookieString?: string): boolean {
  if (!cookieString) return false;
  return CLASSIC_UI_COOKIE_RE.test(cookieString);
}

/**
 * 专属入口 desktop-modern.html 的开关判定：
 * - query `pd_modern=0` 强制关闭（优先级最高）
 * - query `pd_modern=1` 强制开启（高于 Cookie 与 localStorage=0）
 * - Cookie `pd_classic_ui=1` 手动切回经典版关闭
 * - localStorage `pd_desktop_modern=0` 关闭
 * - globalFlag === false 关闭
 * - 其余情况在专属桌面现代入口默认开启
 */
export function isDesktopModernFlagEnabled(
  search: string,
  storageValue: string | null,
  globalFlag?: boolean,
  classicUiCookie?: boolean,
): boolean {
  const rawSearch = (search || '').trim();
  if (rawSearch) {
    const query = rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch;
    const params = new URLSearchParams(query);
    const queryFlag = params.get('pd_modern');
    if (queryFlag === '0') return false;
    if (queryFlag === '1') return true;
  }
  if (classicUiCookie) return false;
  if (storageValue === '0') return false;
  if (storageValue === '1') return true;
  if (globalFlag === false) return false;
  return true;
}

export function shouldEnableDesktopModern(input: DesktopModernInput): boolean {
  if (input.isMingDaoApp || input.isMobile || input.isPortal || input.isInIframe) {
    return false;
  }
  if (isPublicAppHash(input.hash || '')) {
    return false;
  }
  if (isProtectedDesktopPath(input.pathname, input.customSubPath)) {
    return false;
  }
  return isDesktopModernFlagEnabled(input.search, input.storageValue, input.globalFlag, input.classicUiCookie);
}

function readStorageFlag(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(DESKTOP_MODERN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function readClassicUiCookie(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    return hasClassicUiCookie(document.cookie);
  } catch {
    return false;
  }
}

function detectInIframe(win: DesktopModernRuntimeWindow): boolean {
  try {
    return win.self !== win.top;
  } catch {
    return true;
  }
}

function cleanupDesktopModernDom(doc: Document): void {
  const docEl = doc.documentElement;
  if (!docEl) return;

  docEl.removeAttribute(DESKTOP_MODERN_ATTR);
  if (typeof docEl.getAttributeNames === 'function') {
    for (const attr of docEl.getAttributeNames()) {
      if (attr.startsWith('data-pd-')) {
        docEl.removeAttribute(attr);
      }
    }
  } else if (docEl.attributes) {
    const toRemove: string[] = [];
    for (let i = 0; i < docEl.attributes.length; i += 1) {
      const attr = docEl.attributes[i];
      if (attr && attr.name.startsWith('data-pd-')) {
        toRemove.push(attr.name);
      }
    }
    for (const name of toRemove) {
      docEl.removeAttribute(name);
    }
  }
  clearDesktopSkin(docEl as unknown as DesktopSkinTarget);
}

export function syncDesktopModernScope(pathname?: string, search?: string, hash?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const win = window as unknown as DesktopModernRuntimeWindow;
  const rawPathname = pathname ?? win.location?.pathname ?? '/';
  const rawSearch = search ?? win.location?.search ?? '';
  const rawHash = hash ?? win.location?.hash ?? '';
  const customSubPath = typeof win.__customSubPath__ === 'string' ? win.__customSubPath__ : '';
  const userAgent =
    win.navigator?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '') ?? '';
  const isMingDaoApp = Boolean(win.isMingDaoApp) || userAgent.toLowerCase().includes('mingdao application');
  const isMobile = isMobileUserAgent(userAgent);
  const isPortal =
    Boolean(win.md?.global?.Account?.isPortal) ||
    Boolean(win.isPublicApp) ||
    (typeof win.subPath === 'string' && win.subPath.toLowerCase().endsWith('/portal'));
  const isInIframe = detectInIframe(win);

  const enabled = shouldEnableDesktopModern({
    pathname: rawPathname,
    search: rawSearch,
    hash: rawHash,
    customSubPath,
    storageValue: readStorageFlag(),
    classicUiCookie: readClassicUiCookie(),
    globalFlag: win.__PD_DESKTOP_MODERN_ENABLED__,
    isMingDaoApp,
    isMobile,
    isPortal,
    isInIframe,
  });

  if (enabled) {
    document.documentElement?.setAttribute(DESKTOP_MODERN_ATTR, '1');
    applyDesktopSkin(document.documentElement as unknown as DesktopSkinTarget);
  } else {
    cleanupDesktopModernDom(document);
  }

  return enabled;
}

export function setDesktopModernEnabled(enabled: boolean): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DESKTOP_MODERN_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // 隐私模式或禁用本地存储时静默降级
  }
  return syncDesktopModernScope();
}
