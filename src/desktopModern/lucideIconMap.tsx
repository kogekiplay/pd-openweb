import cx from 'classnames';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleHelp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Files,
  Home,
  Info,
  LayoutGrid,
  Link2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  MoreVertical,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Star,
  Table2,
  Trash2,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { IconRenderer, IconRendererParams } from 'src/ming-ui/components/IconRendererContext';

export const LUCIDE_ICON_MAP: Readonly<Record<string, LucideIcon>> = Object.freeze({
  search: Search,
  add: Plus,
  plus: Plus,
  close: X,
  clear: X,
  more_horiz: MoreHorizontal,
  more_vert: MoreVertical,
  settings: Settings,
  setting: Settings,
  home_set: Settings,
  filter: SlidersHorizontal,
  worksheet_filter: SlidersHorizontal,
  swap_vert: ArrowUpDown,
  sort: ArrowUpDown,
  'arrow-down-border': ChevronDown,
  'arrow-down': ChevronDown,
  'arrow-right-border': ChevronRight,
  'arrow-right': ChevronRight,
  'arrow-left-border': ChevronLeft,
  'arrow-left': ChevronLeft,
  'arrow-up-border': ChevronUp,
  'arrow-up': ChevronUp,
  fullscreen: Maximize2,
  open_in_full: Maximize2,
  exit_full_screen: Minimize2,
  close_fullscreen: Minimize2,
  content_copy: Copy,
  copy: Copy,
  copy_all: Files,
  trash: Trash2,
  delete2: Trash2,
  delete: Trash2,
  'task-new-delete': Trash2,
  edit: Pencil,
  hr_edit: Pencil,
  star: Star,
  star_hollow: Star,
  'task-star': Star,
  help: CircleHelp,
  'knowledge-message': CircleHelp,
  notifications: Bell,
  hr_message_reminder: Bell,
  event: Calendar,
  sidebar_calendar: Calendar,
  calendar: Calendar,
  home: Home,
  home_page: Home,
  home_page_fill: Home,
  refresh: RefreshCw,
  refresh1: RefreshCw,
  'task-later': RefreshCw,
  download: Download,
  file_download: Download,
  upload: Upload,
  file_upload: Upload,
  eye: Eye,
  visibility: Eye,
  visibility_off: EyeOff,
  eye_off: EyeOff,
  done: Check,
  ok: Check,
  check: Check,
  info: Info,
  info_outline: Info,
  error1: AlertTriangle,
  warning: AlertTriangle,
  'task-new-detail': AlertCircle,
  error: AlertCircle,
  external_link: ExternalLink,
  launch: ExternalLink,
  'task-new-open': ExternalLink,
  link2: Link2,
  link_record: Link2,
  sidebar: PanelLeft,
  menu: PanelLeft,
  menu_left: PanelLeftClose,
  back_to_left: PanelLeftClose,
  menu_right: PanelLeftOpen,
  open_in_right: PanelLeftOpen,
  apps: LayoutGrid,
  widgets: LayoutGrid,
  view_grid: LayoutGrid,
  workflow: Workflow,
  hub: Workflow,
  worksheet: Table2,
  table: Table2,
});

const FILLED_ICONS = new Set(['star', 'home_page_fill']);

export function getDesktopLucideIcon(icon?: string): LucideIcon | null {
  if (!icon) return null;
  return Object.prototype.hasOwnProperty.call(LUCIDE_ICON_MAP, icon) ? (LUCIDE_ICON_MAP[icon] ?? null) : null;
}

export const renderDesktopLucideIcon: IconRenderer = (params: IconRendererParams) => {
  if (!params.icon || params.fontClass !== 'icon' || params.prefix !== 'icon-') {
    return null;
  }

  const LucideComponent = getDesktopLucideIcon(params.icon);
  if (!LucideComponent) {
    return null;
  }

  const { fontClass: _fontClass, prefix: _prefix, hint: _hint, ...domProps } = params.otherProps;

  return (
    <i
      {...domProps}
      style={params.style}
      className={cx(
        'ming Icon pd-lucide-icon',
        `icon-${params.type}`,
        params.fontClass,
        params.prefix + params.icon,
        params.className,
      )}
      title={params.title}
    >
      <LucideComponent
        width="1em"
        height="1em"
        strokeWidth={1.75}
        fill={FILLED_ICONS.has(params.icon) ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
    </i>
  );
};
