import { useSyncExternalStore } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import cx from 'classnames';
import { Icon, SvgIcon } from 'ming-ui';
import { resolveAppIconVisual } from 'src/utils/domain/app/appIconPalette';
import { normalizeFileUrl } from 'src/utils/fileUrl';
import './index.less';

export interface AppIconTileProps {
  icon?: string | null | undefined;
  iconUrl?: string | null | undefined;
  iconColor?: string | null | undefined;
  size?: number | undefined;
  iconSize?: number | undefined;
  radiusToken?: 'sm' | 'md' | 'lg' | 'xl' | undefined;
  variant?: 'app' | 'item' | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  children?: ReactNode;
}

const themeAttributes = ['data-theme', 'data-pd-skin'];
const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (
    !observer &&
    typeof document !== 'undefined' &&
    document.documentElement &&
    typeof MutationObserver !== 'undefined'
  ) {
    observer = new MutationObserver(() => listeners.forEach(notify => notify()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: themeAttributes });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

const serverSnapshot = () => '|';

function getSnapshot() {
  if (typeof document === 'undefined' || !document.documentElement) return serverSnapshot();
  const root = document.documentElement;
  return `${root.getAttribute('data-theme') ?? ''}|${root.getAttribute('data-pd-skin') ?? ''}`;
}

function getIconUrl(icon: string | null | undefined) {
  if (!icon || typeof md === 'undefined') return undefined;
  const host = md?.global?.FileStoreConfig?.pubHost;
  if (typeof host !== 'string' || !host.trim()) return undefined;
  return `${host.trim().replace(/\/+$/, '')}/customIcon/${encodeURIComponent(icon)}${icon.endsWith('.svg') ? '' : '.svg'}`;
}

export default function AppIconTile({
  icon,
  iconUrl,
  iconColor,
  size = 64,
  iconSize = Math.round(size * 0.52),
  radiusToken = size >= 52 ? 'xl' : size >= 30 ? 'md' : 'sm',
  variant = 'app',
  className,
  style,
  children,
}: AppIconTileProps) {
  const [theme, skin = ''] = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot).split('|');
  const url = iconUrl?.trim() || getIconUrl(icon);
  const visual = resolveAppIconVisual({
    icon,
    iconUrl: url,
    iconColor,
    mode: theme === 'dark' ? 'dark' : 'light',
    skin,
    variant,
  });
  const { background, boxShadow, iconFill, isPreserve } = visual;
  let artwork = <Icon icon="widgets" style={{ fontSize: iconSize, color: iconFill }} />;
  if (url) {
    // SvgIcon 依靠文件名保留填色。自定义地址只有图标键带标记时，通过原图保留填色。
    artwork =
      isPreserve && !url.includes('_preserve.svg') ? (
        <img src={normalizeFileUrl(url)} width={iconSize} height={iconSize} alt="" />
      ) : (
        <SvgIcon url={url} fill={isPreserve ? undefined : iconFill} size={iconSize} />
      );
  }
  return (
    <div className={cx('pd-app-icon-tile', className)} style={{ width: size, height: size, ...style }}>
      <div
        className="pd-app-icon-tile-surface"
        aria-hidden="true"
        style={{ background, boxShadow, borderRadius: `var(--radius-${radiusToken})` }}
      >
        {artwork}
      </div>
      {children}
    </div>
  );
}

export { AppIconTile };
