import { applyDesktopSkin, clearDesktopSkin } from './skinRuntime';
import type { DesktopSkinTarget } from './skinRuntime';

export const DESKTOP_MODERN_ATTR = 'data-pd-desktop';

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
  hash?: string | undefined;
  customSubPath?: string | undefined;
  isMingDaoApp: boolean;
  isMobile: boolean;
  isPortal: boolean;
  isPublicApp: boolean;
  isInIframe: boolean;
}

interface DesktopModernRuntimeWindow {
  isMingDaoApp?: boolean | undefined;
  isPublicApp?: boolean | undefined;
  subPath?: string | undefined;
  __customSubPath__?: string | undefined;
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
  const hasMobileToken = /\bmobile\b/.test(ua);
  // Keep the UA checks in sync with the first-paint guard in index.html.
  return (
    /mingdao application|miniprogram|feishu ttwebview/.test(ua) ||
    /iphone|ipod|midp|rv:1\.2\.3\.4|ucweb|windows ce|windows mobile|mobile huaweibrowser/.test(ua) ||
    (hasMobileToken && (ua.includes('android') || !/ipad|\btablet\b/.test(ua))) ||
    (ua.includes('openharmony') && !/\(\s*(?:pc|tablet)\s*;/.test(ua))
  );
}

export function isPublicAppHash(hash: string): boolean {
  return (hash || '').toLowerCase().includes('#publicapp');
}

export function isProtectedDesktopPath(pathname: string, customSubPath?: string): boolean {
  const normalized = normalizeDesktopPathname(pathname, customSubPath);
  if (normalized.includes('/tpauthportal')) return true;
  return PROTECTED_PATH_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

export function shouldEnableDesktopModern(input: DesktopModernInput): boolean {
  if (input.isMingDaoApp || input.isMobile || input.isPortal || input.isPublicApp || input.isInIframe) {
    return false;
  }
  if (isPublicAppHash(input.hash || '')) {
    return false;
  }
  return !isProtectedDesktopPath(input.pathname, input.customSubPath);
}

function clearLegacyDesktopCookie(doc: Document): void {
  try {
    if (/(?:^|;\s*)pd_classic_ui=1(?:\s*;|$)/.test(doc.cookie)) {
      doc.cookie = 'pd_classic_ui=; path=/; max-age=0; SameSite=Lax';
    }
  } catch {
    // Cookie access can be blocked by the host.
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

export function syncDesktopModernScope(pathname?: string, hash?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  clearLegacyDesktopCookie(document);
  const win = window as unknown as DesktopModernRuntimeWindow;
  const rawPathname = pathname ?? win.location?.pathname ?? '/';
  const rawHash = hash ?? win.location?.hash ?? '';
  const customSubPath = typeof win.__customSubPath__ === 'string' ? win.__customSubPath__ : '';
  const userAgent =
    win.navigator?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '') ?? '';
  const isMingDaoApp = Boolean(win.isMingDaoApp) || userAgent.toLowerCase().includes('mingdao application');
  const isMobile = isMingDaoApp || isMobileUserAgent(userAgent);
  const isPortal =
    Boolean(win.md?.global?.Account?.isPortal) ||
    (typeof win.subPath === 'string' && win.subPath.toLowerCase().endsWith('/portal'));
  const isInIframe = detectInIframe(win);

  const enabled = shouldEnableDesktopModern({
    pathname: rawPathname,
    hash: rawHash,
    customSubPath,
    isMingDaoApp,
    isMobile,
    isPortal,
    isPublicApp: Boolean(win.isPublicApp),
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
