import type { Context, CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const {
  AlarmClock,
  AlertCircle,
  AlertTriangle,
  AlignCenterVertical,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AppWindow,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowDownAZ,
  ArrowDownToLine,
  ArrowDownUp,
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpNarrowWide,
  ArrowUpToLine,
  AtSign,
  Award,
  BadgeJapaneseYen,
  Ban,
  Banknote,
  BarChart3,
  BarChartHorizontal,
  BarChartHorizontalBig,
  Bell,
  BellOff,
  BellRing,
  Binary,
  Blocks,
  BookOpen,
  BookOpenCheck,
  BookUser,
  Bookmark,
  Bot,
  Boxes,
  Braces,
  Brain,
  Bug,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CalendarRange,
  CalendarSync,
  CaseSensitive,
  ChartGantt,
  ChartSpline,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsDownUp,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  CircleCheck,
  CircleChevronDown,
  CircleDot,
  CircleHelp,
  CircleMinus,
  CirclePlus,
  CircleSlash,
  CircleUser,
  CircleX,
  ClipboardCheck,
  ClipboardList,
  ClipboardPaste,
  Clock,
  ClockAlert,
  Cloud,
  CloudCheck,
  CloudCog,
  CloudDownload,
  CloudUpload,
  Columns2,
  Columns3,
  Columns4,
  Compass,
  Contact,
  Copy,
  CornerRightDown,
  CornerUpLeft,
  CornerUpRight,
  CreditCard,
  Crosshair,
  Crown,
  Database,
  DatabaseZap,
  Download,
  Ellipsis,
  EllipsisVertical,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  File,
  FileCheck,
  FileCheck2,
  FileDown,
  FileInput,
  FileOutput,
  FilePenLine,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileUp,
  Files,
  Filter,
  FilterX,
  Flag,
  FlaskConical,
  FlipHorizontal2,
  Folder,
  FolderHeart,
  FolderInput,
  FolderKanban,
  FolderLock,
  FolderOpen,
  FolderOutput,
  FolderPlus,
  FolderSearch,
  FolderSymlink,
  FolderUp,
  FolderX,
  Forward,
  GalleryVertical,
  Gauge,
  Gift,
  GitBranch,
  GitFork,
  GitMerge,
  Globe,
  GraduationCap,
  Grid2x2,
  GripHorizontal,
  GripVertical,
  Handshake,
  Hash,
  Heading1,
  Headset,
  Heart,
  Highlighter,
  History,
  Home,
  IdCard,
  Image,
  ImagePlus,
  ImageUp,
  Import,
  Inbox,
  Info,
  Kanban,
  KeyRound,
  Keyboard,
  Languages,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LayoutList,
  Lightbulb,
  Link,
  Link2,
  Link2Off,
  ListChecks,
  ListFilter,
  ListOrdered,
  ListPlus,
  ListTree,
  ListX,
  Loader2,
  LocateFixed,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MapPinOff,
  MapPinned,
  Maximize,
  Maximize2,
  Megaphone,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  MessageSquareText,
  MessagesSquare,
  Mic,
  Minimize,
  Minimize2,
  Minus,
  MinusCircle,
  MinusSquare,
  Monitor,
  MonitorOff,
  MonitorSmartphone,
  Moon,
  MousePointerClick,
  Move,
  MoveHorizontal,
  MoveVertical,
  Navigation,
  Network,
  PackagePlus,
  PaintBucket,
  PaintRoller,
  Paintbrush,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelLeftClose,
  PanelRightClose,
  PanelRightOpen,
  PanelTopClose,
  Paperclip,
  PauseCircle,
  Pencil,
  Phone,
  PieChart,
  Pill,
  Pin,
  Play,
  PlayCircle,
  Presentation,
  Printer,
  Puzzle,
  QrCode,
  Quote,
  Radar,
  ReceiptText,
  RectangleHorizontal,
  RectangleVertical,
  Redo2,
  RefreshCw,
  Repeat,
  Reply,
  ReplyAll,
  RotateCcw,
  Rows2,
  Rows3,
  Rss,
  Save,
  ScatterChart,
  Search,
  SearchX,
  Send,
  Settings,
  Settings2,
  Shapes,
  Share2,
  Shield,
  ShieldCheck,
  Sigma,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  Square,
  SquareDashed,
  SquareFunction,
  Stamp,
  Star,
  StarHalf,
  StopCircle,
  Store,
  StretchHorizontal,
  Strikethrough,
  Sun,
  Table,
  Table2,
  TableProperties,
  TabletSmartphone,
  Tag,
  Tags,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  ToggleLeft,
  ToggleRight,
  Trash2,
  TrendingUp,
  Truck,
  Type,
  Underline,
  Upload,
  User,
  UserCheck,
  UserCog,
  UserPen,
  UserPlus,
  UserRound,
  UserSearch,
  UserX,
  Users,
  UsersRound,
  Video,
  Volume2,
  Vote,
  Wallet,
  Webhook,
  WifiOff,
  Workflow,
  Wrench,
  X,
  XCircle,
  Zap,
  ZoomIn,
  ZoomOut,
}: typeof import('lucide-react') = require('lucide-react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { installRequireHook } = require('../../scripts/spec-harness.ts') as { installRequireHook: () => void };

installRequireHook();

interface IconRendererParamsLike {
  icon?: string | undefined;
  hint?: string | undefined;
  fontClass: string;
  prefix: string;
  type: string;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  title?: string | undefined;
  otherProps: Record<string, unknown>;
}

type IconRendererLike = (params: IconRendererParamsLike) => ReactNode | null | undefined;
type SvgComponentLike = React.ComponentType<Record<string, unknown>>;

interface IconPropsLike extends HTMLAttributes<HTMLElement> {
  icon?: string | undefined;
  hint?: string | undefined;
  fontClass?: string | undefined;
  prefix?: string | undefined;
  type?: string | undefined;
}

const { IconRendererContext } = require('../ming-ui/components/IconRendererContext.ts') as {
  IconRendererContext: Context<IconRendererLike | null>;
};
const Icon = (
  require('../ming-ui/components/Icon.tsx') as { default: React.ComponentType<IconPropsLike> }
).default;
const { LUCIDE_ICON_MAP, getDesktopLucideIcon, renderDesktopLucideIcon } = require('./lucideIconMap.tsx') as {
  LUCIDE_ICON_MAP: Readonly<Record<string, SvgComponentLike>>;
  getDesktopLucideIcon: (icon?: string) => SvgComponentLike | null;
  renderDesktopLucideIcon: IconRendererLike;
};

// 1. 包体红线：lucideIconMap.tsx 严禁 import * from 'lucide-react'
const mapSource = fs.readFileSync(path.join(__dirname, 'lucideIconMap.tsx'), 'utf8');
assert.equal(
  /import\s+\*\s+as\s+\w+\s+from\s+['"]lucide-react['"]/.test(mapSource),
  false,
  'lucideIconMap.tsx 禁止通配导入 lucide-react',
);

// 2. Top 高频壳层与工具栏图标均映射到有效的 Lucide 组件，且总映射键数达到 200+
const allEntries = Object.entries(LUCIDE_ICON_MAP);
assert.ok(allEntries.length >= 200, `LUCIDE_ICON_MAP 键数应 >= 200，实际为 ${allEntries.length}`);
for (const [name, comp] of allEntries) {
  assert.ok(comp, `图标 ${name} 映射值不得为空/undefined`);
  const compType = typeof comp;
  assert.ok(
    compType === 'function' || (compType === 'object' && comp !== null),
    `图标 ${name} 必须为有效 React 组件`,
  );
  const svgHtml = renderToStaticMarkup(React.createElement(comp, { width: '1em', height: '1em' }));
  assert.match(svgHtml, /^<svg\b/, `图标 ${name} 必须渲染为有效 <svg>`);
}

// 严禁映射业务品牌图标或应用自选品牌标
for (const forbiddenBrandIcon of ['wechat_pay', 'invite-ding', 'order-alipay', 'mdy', 'hap']) {
  assert.equal(getDesktopLucideIcon(forbiddenBrandIcon), null, `禁止映射业务品牌图标: ${forbiddenBrandIcon}`);
}

const requiredIcons = [
  'search',
  'add',
  'close',
  'more_horiz',
  'more_vert',
  'settings',
  'setting',
  'filter',
  'swap_vert',
  'arrow-down-border',
  'arrow-right-border',
  'arrow-left-border',
  'arrow-up-border',
  'fullscreen',
  'exit_full_screen',
  'content_copy',
  'copy',
  'copy_all',
  'trash',
  'delete2',
  'delete',
  'edit',
  'star',
  'star_hollow',
  'help',
  'notifications',
  'event',
  'sidebar_calendar',
  'home',
  'refresh',
  'download',
  'upload',
  'eye',
  'visibility_off',
  'done',
  'ok',
  'info',
  'error1',
  'task-new-detail',
  'external_link',
  'launch',
  'link2',
  'menu_left',
  'menu_right',
  'apps',
  'workflow',
  'worksheet',
  // Wave 1 新增高频图标
  'expand_more',
  'cancel',
  'backspace',
  'drag',
  'arrow-right-tip',
  'moreop',
  'person',
  'check_circle',
  'expand_less',
  'content-copy',
  'link1',
  'swap_horiz',
  'attachment',
  'share',
  'auto_awesome',
  'custom_store',
  'merchant',
  'cooperation',
  'extension_black1',
  'grid_view',
  'rename_input',
  'navigate_next',
  'h5_search',
  'print',
  'workflow_cancel',
  'minus',
  'group',
  'connect',
  'arrow_forward',
  'hr_ok',
  'delete1',
  'import_export',
  'access_time',
  'language',
  'arrow_down',
  'key1',
  'bellSchedule',
  'navigate_before',
  'department',
  'admin_panel_settings',
  'business',
  'color_lens',
  'hr_delete',
  'dashboard',
  'location',
  'add1',
  'delete_12',
  'manage',
  'new_excel',
  'formula',
  'add_circle_outline',
  'insert_photo_21',
  'qr_code_19',
  'play_circle_filled',
  'lock',
];

for (const name of requiredIcons) {
  const comp = getDesktopLucideIcon(name);
  assert.ok(comp, `缺少高频图标映射: ${name}`);
}
assert.equal(getDesktopLucideIcon('auto_awesome'), Sparkles);
assert.equal(getDesktopLucideIcon('custom_store'), Store);
assert.equal(getDesktopLucideIcon('merchant'), Store);
assert.equal(getDesktopLucideIcon('cooperation'), Boxes);
assert.equal(getDesktopLucideIcon('extension_black1'), Puzzle);
assert.equal(getDesktopLucideIcon('grid_view'), LayoutGrid);

// 用户抽屉与顶栏入口图标语义区分：组织管理 / 我的组织 / 外观偏好各自命中且互不重复
const adminPanelIcon = getDesktopLucideIcon('admin_panel_settings');
const businessIcon = getDesktopLucideIcon('business');
const colorLensIcon = getDesktopLucideIcon('color_lens');
assert.equal(adminPanelIcon, ShieldCheck);
assert.equal(businessIcon, Building2);
assert.equal(colorLensIcon, Palette);
assert.equal(
  new Set([adminPanelIcon, businessIcon, colorLensIcon]).size,
  3,
  'admin_panel_settings、business、color_lens 必须各自命中且互不重复',
);

// 3. 未命中映射表与自定义 fontClass/prefix 返回 null
assert.equal(getDesktopLucideIcon('nonexistent_ming_glyph_xyz'), null);
assert.equal(getDesktopLucideIcon(''), null);
assert.equal(getDesktopLucideIcon(undefined), null);
assert.equal(
  renderDesktopLucideIcon({
    icon: 'nonexistent_ming_glyph_xyz',
    fontClass: 'icon',
    prefix: 'icon-',
    type: 'default',
    otherProps: {},
  }),
  null,
);
assert.equal(
  renderDesktopLucideIcon({
    icon: 'search',
    fontClass: 'custom-font',
    prefix: 'custom-font-',
    type: 'default',
    otherProps: {},
  }),
  null,
);

// 4. 无 Provider 时 Icon 输出原 <i>（0 SVG），100% 保持经典行为
const classicHtml = renderToStaticMarkup(
  React.createElement(Icon, {
    icon: 'search',
    className: 'Red Font16',
    hint: '全局搜索',
    style: { opacity: 0.9 },
  }),
);
assert.equal(classicHtml.includes('<svg'), false, '无 Provider 时绝不能渲染 SVG');
assert.match(classicHtml, /^<i\b[^>]*class="ming Icon icon-default icon icon-search Red Font16"/);
assert.match(classicHtml, /title="全局搜索"/);
assert.match(classicHtml, /opacity:0\.9/);

// 5. 有 Provider 时：命中图标输出 <i class="... pd-lucide-icon ..."><svg .../></i> 并透传 className / title / onClick
let clicked = 0;
const handleClick = () => {
  clicked += 1;
};
const modernEl = renderDesktopLucideIcon({
  icon: 'search',
  hint: '搜索',
  fontClass: 'icon',
  prefix: 'icon-',
  type: 'default',
  className: 'Red Font18',
  style: { marginRight: 4 },
  title: '搜索',
  otherProps: { onClick: handleClick, 'data-testid': 'search-icon' },
}) as ReactElement<Record<string, unknown>>;
assert.ok(React.isValidElement<Record<string, unknown>>(modernEl));
assert.equal(modernEl.type, 'i');
assert.equal(modernEl.props['onClick'], handleClick);
assert.equal(modernEl.props['data-testid'], 'search-icon');
(modernEl.props['onClick'] as () => void)();
assert.equal(clicked, 1, '点击事件必须透传到外层 <i>');

const modernHtml = renderToStaticMarkup(
  React.createElement(
    IconRendererContext.Provider,
    { value: renderDesktopLucideIcon },
    React.createElement(Icon, {
      icon: 'search',
      className: 'Red Font18',
      hint: '搜索工作台',
      title: '被覆盖的标题',
      style: { marginRight: 4 },
    }),
  ),
);
assert.match(modernHtml, /^<i\b[^>]*class="ming Icon pd-lucide-icon icon-default icon icon-search Red Font18"/);
assert.match(modernHtml, /title="搜索工作台"/);
assert.match(modernHtml, /<svg\b[^>]*width="1em"[^>]*height="1em"/);
assert.match(modernHtml, /stroke-width="1\.75"/);
assert.match(modernHtml, /pointer-events:none/);
assert.match(modernHtml, /aria-hidden="true"/);

const modernSvgChild = modernEl.props['children'] as ReactElement<{ style?: CSSProperties }>;
assert.ok(React.isValidElement(modernSvgChild), '外层 <i> 内必须渲染 Lucide SVG 子元素');
assert.equal(modernSvgChild.props.style?.pointerEvents, 'none', 'Lucide SVG 必须设置 pointerEvents: none');

// 6. star / star_3 / task-star 实心与 star_hollow / star-hollow / star_outline 空心语义区分
for (const filledIcon of ['star', 'star_3', 'task-star']) {
  const html = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(Icon, { icon: filledIcon }),
    ),
  );
  assert.match(html, /fill="currentColor"/, `收藏实心图标 ${filledIcon} 必须使用 fill="currentColor"`);
  assert.match(html, /pointer-events:none/, `图标 ${filledIcon} 内部 SVG 必须透传 pointer-events:none`);
}
for (const hollowIcon of ['star_hollow', 'star-hollow', 'star_outline']) {
  const html = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(Icon, { icon: hollowIcon }),
    ),
  );
  assert.match(html, /fill="none"/, `未收藏空心图标 ${hollowIcon} 必须使用 fill="none"`);
}

// 7. 有 Provider 但未命中映射表时，Icon 自动回退经典 iconfont <i>（0 SVG）
const fallbackHtml = renderToStaticMarkup(
  React.createElement(
    IconRendererContext.Provider,
    { value: renderDesktopLucideIcon },
    React.createElement(Icon, { icon: 'legacy_only_glyph', className: 'Font14', title: '经典图标' }),
  ),
);
assert.equal(fallbackHtml.includes('<svg'), false, '未命中映射表必须回退经典 <i>');
assert.equal(fallbackHtml.includes('pd-lucide-icon'), false);
assert.match(fallbackHtml, /class="ming Icon icon-default icon icon-legacy_only_glyph Font14"/);
assert.match(fallbackHtml, /title="经典图标"/);

// 8. 永久防退化守卫：全仓 src/（排除 library 与 spec）中所有 icon={cond ? 'A' : 'B'} 三元切换图标禁止出现单边映射
{
  const srcRoot = path.resolve(__dirname, '..');
  const oneSided: string[] = [];
  const ternaryRe = /\bicon=\{\s*[^?{}]+\?\s*['"]([a-zA-Z0-9_-]+)['"]\s*:\s*['"]([a-zA-Z0-9_-]+)['"]\s*\}/g;

  const scanDir = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name === 'library' || entry.name === 'node_modules') continue;
        scanDir(path.join(dir, entry.name));
        continue;
      }
      if (!/\.(?:tsx|jsx|ts|js)$/.test(entry.name) || /\.spec\./.test(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      const text = fs.readFileSync(fullPath, 'utf8');
      for (const match of text.matchAll(ternaryRe)) {
        const a = match[1];
        const b = match[2];
        if (!a || !b) continue;
        const hasA = getDesktopLucideIcon(a) !== null;
        const hasB = getDesktopLucideIcon(b) !== null;
        if (hasA !== hasB) {
          const rel = path.relative(srcRoot, fullPath);
          oneSided.push(`${rel}: ${a} (${hasA ? 'mapped' : 'missing'}) <-> ${b} (${hasB ? 'mapped' : 'missing'})`);
        }
      }
    }
  };
  scanDir(srcRoot);
  assert.deepEqual(
    oneSided,
    [],
    `发现单边映射的三元切换图标（会导致展开/收起时 Lucide 与老 Iconfont 跳变）：\n  ${oneSided.join('\n  ')}`,
  );
}

// 9. SheetHeader 顶栏操作图标 + ChatList/Toolbar & SessionListDrawer 图标全部命中 Lucide
for (const sheetIcon of [
  'search',
  'worksheet_filter',
  'close',
  'worksheet_column_chart',
  'discussion',
  'worksheet_import',
  'drafts_approval',
  'plus',
]) {
  assert.ok(getDesktopLucideIcon(sheetIcon), `SheetHeader 顶栏图标未命中 Lucide: ${sheetIcon}`);
}

for (const chatIcon of [
  'chat-full',
  'chat-line',
  'search',
  'fav-full',
  'fav-line',
  'home_page',
  'set_top',
  'unpin',
  'clean',
  'clean_all',
  'launch',
  'close',
  'contacts-book',
  'notifications',
  'notifications_off',
  'chat1',
  'task-reply-msg',
  'group',
]) {
  assert.ok(getDesktopLucideIcon(chatIcon), `ChatList/SessionListDrawer 图标未命中 Lucide: ${chatIcon}`);
}

// 10. 组织管理左侧导航一级分组与收起/展开图标全部命中 Lucide
for (const adminMenuIcon of [
  'home_page',
  'group',
  'business',
  'widgets',
  'worksheet_public',
  'payment3',
  'device_hub',
  'security',
  'wysiwyg',
  'back-02',
  'next-02',
  'arrow-up-border',
  'arrow-down-border',
]) {
  assert.ok(getDesktopLucideIcon(adminMenuIcon), `组织管理左侧导航图标未命中 Lucide: ${adminMenuIcon}`);
}

// 11. Wave 5 Track 5B：Top 10 高频焦点裸 <i> 收口新增映射与排序箭头语义回归
for (const track5bIcon of [
  'descending-order2',
  'ascending-order2',
  'score-up',
  'score-down',
  'task-color',
  'sheets_rtl',
  'table_convert',
  'task-responsible',
  'invite',
  'group_add',
  'chat-bell-nopush',
  'sidebar-start',
  'drop_down_menu',
  'maximizing_a',
  'local_file',
  'smilingFace',
  'chat-at',
  'chat-shake',
  'outil_capture',
]) {
  assert.ok(getDesktopLucideIcon(track5bIcon), `Wave 5B 高频收口图标未命中 Lucide: ${track5bIcon}`);
}
assert.equal(getDesktopLucideIcon('score-up'), ArrowUp, 'score-up 应映射为升序/升级箭头 ArrowUp');
assert.equal(getDesktopLucideIcon('score-down'), ArrowDown, 'score-down 应映射为降序箭头 ArrowDown');

// 12. Wave 6 Track 6B：IndexSide 顶部 4 个原生入口图标映射回归
for (const indexSideIcon of ['dynamic-empty', 'task_basic_application', 'sidebar_knowledge', 'hr_home']) {
  assert.ok(getDesktopLucideIcon(indexSideIcon), `IndexSide 顶部入口图标未命中 Lucide: ${indexSideIcon}`);
}

// 13. Wave 7 Track 7D：审批工作流、显隐列、讨论筛选、大小写敏感与二维码高频图标映射回归
const wave7dIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
  ['sp_post_exchange_white', ArrowLeftRight],
  ['person_add', UserPlus],
  ['countersign', UserPlus],
  ['save1', Save],
  ['start_time', Clock],
  ['workflow_ea', FileCheck],
  ['send', Send],
  ['table_eye', Eye],
  ['filter_list', SlidersHorizontal],
  ['Subtable_Collapse', ArrowDownWideNarrow],
  ['Subtable_Expand', ArrowUpNarrowWide],
  ['case', CaseSensitive],
  ['qr_code', QrCode],
];
for (const [iconName, expected] of wave7dIcons) {
  assert.equal(
    getDesktopLucideIcon(iconName),
    expected,
    `Wave 7D 高频图标 ${iconName} 必须映射到预期 Lucide 组件`,
  );
}

// 14. Wave 8 Track 8C：空格类名透传、icon- 双前缀归一化 + 37 枚字段与配置侧栏图标回归
{
  const wave8FieldIcons = [
    'text_bold2',
    'call',
    'email',
    'looks_six',
    'id_number',
    'amount_rmb',
    'arrow_drop_down_circle',
    'multi_select',
    'divider',
    'amount_capital',
    'lookup',
    'category',
    'auto_number',
    'checkbox_01',
    'task_functions',
    'location_on',
    'rich_text',
    'gesture',
    'cascade_selection',
    'ocr',
    'code',
    'a-barcode',
    'api',
    'Worksheet_query',
    'custom-01',
  ];
  const wave8ConfigIcons = [
    'ic_toggle_off',
    'ic_toggle_on',
    'smart_button_black_24dp',
    'background_color',
    'phone',
    'group_navigation',
    'sys_12_4_puzzle',
    'sp_payment_white',
    'Invoice',
    'parameter',
    'circle_three',
    'call_to_action_on',
    'zendeskHelp-qrcode',
    'preview',
    'play_circle_outline',
    'Collection',
  ];
  for (const name of [...wave8FieldIcons, ...wave8ConfigIcons]) {
    assert.ok(getDesktopLucideIcon(name), `Wave 8C 图标未命中 Lucide: ${name}`);
  }

  // 空格类名拆分与尾随工具类无损透传
  assert.equal(getDesktopLucideIcon('arrow-down-border Font14'), getDesktopLucideIcon('arrow-down-border'));
  assert.equal(getDesktopLucideIcon('  close   Font14 mRight8  '), getDesktopLucideIcon('close'));
  assert.equal(getDesktopLucideIcon('   '), null);

  const spacedHtml = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(Icon, {
        icon: 'arrow-down-border Font14 mRight8',
        className: 'Gray_9e',
      }),
    ),
  );
  assert.match(
    spacedHtml,
    /^<i\b[^>]*class="ming Icon pd-lucide-icon icon-default icon icon-arrow-down-border Font14 mRight8 Gray_9e"/,
    '空格类名必须归一化首词并无损透传尾随工具类到外层 <i>',
  );
  assert.match(spacedHtml, /<svg\b/, '空格类名命中后必须渲染 Lucide SVG');

  // 实心图标带尾随空格工具类时仍保持 fill="currentColor"
  const spacedFilledHtml = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(Icon, { icon: 'star Font16' }),
    ),
  );
  assert.match(spacedFilledHtml, /fill="currentColor"/, '实心图标附带空格类名时仍应保留 fill="currentColor"');

  // icon- 双前缀归一化与透传
  assert.equal(getDesktopLucideIcon('icon-search'), getDesktopLucideIcon('search'));
  assert.equal(getDesktopLucideIcon('icon-link2 mRight8'), getDesktopLucideIcon('link2'));
  assert.equal(getDesktopLucideIcon('icon-'), null);
  assert.equal(getDesktopLucideIcon('icon-nonexistent_xyz'), null);

  const prefixedHtml = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(Icon, {
        icon: 'icon-backspace mRight8',
        className: 'Font16',
      }),
    ),
  );
  assert.match(
    prefixedHtml,
    /^<i\b[^>]*class="ming Icon pd-lucide-icon icon-default icon icon-backspace mRight8 Font16"/,
    'icon- 前缀图标必须归一化去掉双前缀并透传尾随工具类',
  );
  assert.equal(prefixedHtml.includes('icon-icon-'), false, '归一化后禁止输出 icon-icon- 双前缀');
  assert.match(prefixedHtml, /<svg\b/, 'icon- 前缀图标命中后必须渲染 Lucide SVG');
}

// 15. Wave 9 Track 9C：任务中心 / 工作流与协同 26 项高频业务语义图标映射回归（且排除品牌 Logo）
{
  const wave9cIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['task-card', ClipboardCheck],
    ['color', Palette],
    ['pbc', Boxes],
    ['calendar-check', CalendarCheck2],
    ['task_custom_today', CalendarClock],
    ['reply1', Reply],
    ['upload_pictures', ImageUp],
    ['charger', UserCheck],
    ['calendar-nocheck', Calendar],
    ['subprocess', GitFork],
    ['hover-color', Paintbrush],
    ['workflow_webhook', Webhook],
    ['ai1', Bot],
    ['approval', FileCheck2],
    ['workflow_update', FilePenLine],
    ['playlist_add', ListPlus],
    ['workflow_email', Mail],
    ['tune', SlidersHorizontal],
    ['volume_up', Volume2],
    ['forum', MessagesSquare],
    ['arrow_loop', Repeat],
    ['new_chat', MessageSquarePlus],
    ['custom_add_circle', CirclePlus],
    ['sending', Send],
    ['hr_structure', Network],
    ['link-worksheet', TableProperties],
  ];
  assert.equal(wave9cIcons.length, 26, 'Wave 9C 必须覆盖全部 26 项高频语义图标');
  for (const [iconName, expected] of wave9cIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 9C 高频图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  const wave9cTernaryPartners: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['input', FileInput],
    ['output', FileOutput],
    ['interface_push', Megaphone],
    ['inbox', Inbox],
  ];
  for (const [iconName, expected] of wave9cTernaryPartners) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 9C 三元配对图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const brandIcon of ['wechat', 'chatgpt', 'deepseek', 'Qwen']) {
    assert.equal(getDesktopLucideIcon(brandIcon), null, `Wave 9C 禁止映射第三方品牌图标: ${brandIcon}`);
  }
}

// 16. Wave 10 Track 10D：5 项成对状态切换键 + 20 项高频通用语义图标映射回归
{
  const wave10dPairedIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['desktop', Monitor],
    ['desktop_off', MonitorOff],
    ['mobile_off', TabletSmartphone],
    ['goprev', ArrowUp],
    ['gonext', ArrowDown],
    ['arrow-down-tip', ChevronDown],
  ];
  for (const [iconName, expected] of wave10dPairedIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 10D 成对切换图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  // 确认与已有 mobile 构成完整状态切换配对
  assert.ok(getDesktopLucideIcon('mobile'), 'mobile 必须已映射以与 mobile_off 构成成对切换');

  const wave10dSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['url', Link],
    ['loading', Loader2],
    ['system', Settings2],
    ['workflow_delayed', ClockAlert],
    ['unarchive', ArchiveRestore],
    ['support_agent', Headset],
    ['wait', Clock],
    ['info1', Info],
    ['ic_attachment_black', Paperclip],
    ['microphone', Mic],
    ['copy_custom', Copy],
    ['restart', RotateCcw],
    ['picture', Image],
    ['synchronization', RefreshCw],
    ['gantt', ChartGantt],
    ['sp_account_balance_wallet_white', Wallet],
    ['tune_new', SlidersHorizontal],
    ['task-new-copy', Copy],
    ['delete_out', Trash2],
    ['workflow_function', SquareFunction],
  ];
  assert.equal(wave10dSemanticIcons.length, 20, 'Wave 10D 必须覆盖全部 20 项高频通用语义图标');
  for (const [iconName, expected] of wave10dSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 10D 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const forbiddenBrandIcon of ['mingdao', 'wechat', 'alipay', 'ding', 'deepseek']) {
    assert.equal(
      getDesktopLucideIcon(forbiddenBrandIcon),
      null,
      `Wave 10D 禁止映射品牌图标: ${forbiddenBrandIcon}`,
    );
  }
}

// 17. Wave 11 Track 11C：16 项消跳变成对状态键 + 16 项高频通用语义图标映射回归
{
  const wave11cPairedIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['call_to_action_off', PanelTopClose],
    ['folder-open', FolderOpen],
    ['folder-private', FolderLock],
    ['home-navigation', LayoutGrid],
    ['global', Globe],
    ['add-member3', UserPlus],
    ['mailbox', Mail],
    ['tel', Phone],
    ['image', Image],
    ['new_word', FileText],
    ['flow', Workflow],
    ['text', Type],
    ['zoom_in2', ZoomIn],
    ['zoom_out', ZoomOut],
    ['unfold_less', ChevronsDownUp],
    ['unfold_more', ChevronsUpDown],
  ];
  assert.equal(wave11cPairedIcons.length, 16, 'Wave 11C 必须覆盖全部 16 项成对状态切换图标');
  for (const [iconName, expected] of wave11cPairedIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 11C 成对切换图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }

  const wave11cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['light_mode', Sun],
    ['dark_mode', Moon],
    ['task-pigeonhole', Archive],
    ['cloud_download', CloudDownload],
    ['label', Tag],
    ['task-label', Tag],
    ['groupExit', LogOut],
    ['airplane', Send],
    ['workflow_cycle', Repeat],
    ['workflow_branch', GitBranch],
    ['cleaning_services', Eraser],
    ['settings_overscan', Maximize],
    ['network_disconnection', WifiOff],
    ['sync1', RefreshCw],
    ['ic_refresh_black', RefreshCw],
    ['update', RefreshCw],
  ];
  assert.equal(wave11cSemanticIcons.length, 16, 'Wave 11C 必须覆盖全部 16 项高频通用语义图标');
  for (const [iconName, expected] of wave11cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 11C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
}

// 18. Wave 12 Track 12C：6 项消跳变成对状态键 + 24 项高频通用语义图标映射回归（495 -> 525）
{
  const wave12cPairedIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['score', Award],
    ['check_box', Square],
    ['right', Check],
    ['block', Ban],
    ['workflow_ok', CircleCheck],
    ['all_run2', GitMerge],
  ];
  assert.equal(wave12cPairedIcons.length, 6, 'Wave 12C 必须覆盖全部 6 项成对状态切换图标');
  for (const [iconName, expected] of wave12cPairedIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 12C 成对切换图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const partnerKey of ['db_index', 'title', 'ok', 'sync1', 'subheader', 'workflow_other', 'clear_bold']) {
    assert.ok(getDesktopLucideIcon(partnerKey), `配对键 ${partnerKey} 必须已映射以消除半边跳变`);
  }

  const wave12cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['task_custom_polymer', Braces],
    ['architecture', Boxes],
    ['construction', Wrench],
    ['myUpload', CloudUpload],
    ['access_alarm', AlarmClock],
    ['votenobg', Vote],
    ['transport', Truck],
    ['content_paste2', ClipboardPaste],
    ['link', Link],
    ['task_custom_ic_task_internet', Globe],
    ['Empty_data', FolderSearch],
    ['class', GraduationCap],
    ['partner', Handshake],
    ['rss_feed', Rss],
    ['calendartask', CalendarCheck],
    ['borg', Blocks],
    ['goto', ExternalLink],
    ['text_ai', Sparkles],
    ['people_alt_6', UsersRound],
    ['refund', RotateCcw],
    ['add_link', Link2],
    ['calculate', Sigma],
    ['loop', Repeat],
    ['cloud_sync', CloudCog],
  ];
  assert.equal(wave12cSemanticIcons.length, 24, 'Wave 12C 必须覆盖全部 24 项高频通用语义图标');
  for (const [iconName, expected] of wave12cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 12C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const brandIcon of ['deepseek', 'chatgpt', 'Qwen']) {
    assert.equal(getDesktopLucideIcon(brandIcon), null, `Wave 12C 禁止映射第三方品牌图标: ${brandIcon}`);
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 525,
    `LUCIDE_ICON_MAP 键数应 >= 525，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 19. Wave 13 Track 13C：6 项消跳变成对状态键 + 24 项高频通用语义图标映射回归（525 -> 555）
{
  const wave13cPairedIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['update_information', UserPen],
    ['invited_users', UserPlus],
    ['enlarge', Maximize2],
    ['Narrow', Minimize2],
    ['exit', LogOut],
    ['enter', LogIn],
  ];
  assert.equal(wave13cPairedIcons.length, 6, 'Wave 13C 必须覆盖全部 6 项成对状态切换图标');
  for (const [iconName, expected] of wave13cPairedIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 13C 成对切换图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }

  const wave13cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['file', File],
    ['defaultFile', File],
    ['quote-left', Quote],
    ['chat-inputer-post', Send],
    ['adds', CirclePlus],
    ['sp_filter_none_white', Layers],
    ['empty_member', UserX],
    ['official-group', Building2],
    ['AI_image', ImagePlus],
    ['person_search', UserSearch],
    ['individual_department', Network],
    ['external_users', UsersRound],
    ['multiple_user', Users],
    ['workflow_empty', Inbox],
    ['task-soon', ClockAlert],
    ['ocr_id_card', IdCard],
    ['ocr_invoice', ReceiptText],
    ['locate', LocateFixed],
    ['forward2', Forward],
    ['video2', Video],
    ['kanban', Kanban],
    ['hierarchy', GitFork],
    ['location_map', MapPinned],
    ['format_paint', PaintRoller],
  ];
  assert.equal(wave13cSemanticIcons.length, 24, 'Wave 13C 必须覆盖全部 24 项高频通用语义图标');
  for (const [iconName, expected] of wave13cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 13C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 555,
    `LUCIDE_ICON_MAP 键数应 >= 555，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 20. Wave 14 Track 14C：6 项消跳变成对状态键 + 33 项高频通用语义图标映射回归（555 -> 594）
{
  const wave14cPairedIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['notification_turn_on', BellRing],
    ['Silent', BellOff],
    ['get_bigger', Maximize2],
    ['put_away', Minimize2],
    ['week', CalendarRange],
    ['month', Calendar],
  ];
  assert.equal(wave14cPairedIcons.length, 6, 'Wave 14C 必须覆盖全部 6 项成对状态切换图标');
  for (const [iconName, expected] of wave14cPairedIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 14C 成对切换图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }

  const wave14cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['radio', CircleDot],
    ['zoom_out2', ZoomOut],
    ['exchange', ArrowLeftRight],
    ['folder-sort', FolderUp],
    ['live_help', CircleHelp],
    ['thumb_up_alt', ThumbsUp],
    ['chat-session', MessageSquare],
    ['export', FileUp],
    ['navigation_key', KeyRound],
    ['phonelink', MonitorSmartphone],
    ['account_balance_wallet', Wallet],
    ['offline', WifiOff],
    ['admin-apps', LayoutGrid],
    ['mobile_phone', Smartphone],
    ['school', GraduationCap],
    ['build', Wrench],
    ['how_to_reg', UserCheck],
    ['merge', GitMerge],
    ['classify', Tags],
    ['go_out', ExternalLink],
    ['project-new', FolderKanban],
    ['task-today', CalendarCheck2],
    ['fact_check_black', ClipboardCheck],
    ['worksheet_fall', GalleryVertical],
    ['milestone1', Flag],
    ['calendar-confirmed', CalendarCheck],
    ['calendar-synchro', CalendarSync],
    ['crown', Crown],
    ['kc-download', Download],
    ['task-show-tree', ListTree],
    ['gantt_chart', ChartGantt],
    ['compress_width', ArrowLeftRight],
    ['person_three', Users],
  ];
  assert.equal(wave14cSemanticIcons.length, 33, 'Wave 14C 必须覆盖全部 33 项高频通用语义图标');
  for (const [iconName, expected] of wave14cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 14C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 594,
    `LUCIDE_ICON_MAP 键数应 >= 594，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 21. Wave 15 Track 15C：46 项高频通用语义图标映射回归（594 -> 640，0 品牌标）
{
  const wave15cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['computer', Monitor],
    ['h5_external', ExternalLink],
    ['shareLink', Share2],
    ['task_custom_starred', Star],
    ['custom_style', Palette],
    ['ic-head', UserRound],
    ['Empty_Noposition', MapPinOff],
    ['supervisor_account', UsersRound],
    ['stamp', Stamp],
    ['fill', PaintBucket],
    ['dropdown', ChevronDown],
    ['workbench', LayoutGrid],
    ['table_rows', Rows3],
    ['tokc', FolderSymlink],
    ['hr_person_add', UserPlus],
    ['file-post', FileText],
    ['tab_page', AppWindow],
    ['page_card', CreditCard],
    ['join_inner', GitMerge],
    ['task-status-no', CircleSlash],
    ['align_vertical_center', AlignCenterVertical],
    ['ic-adjust-department', Network],
    ['card', IdCard],
    ['group_segment', Columns3],
    ['new', Sparkles],
    ['tile', LayoutGrid],
    ['turn-right', CornerUpRight],
    ['bofang', Play],
    ['get_help', CircleHelp],
    ['add_software', PackagePlus],
    ['createFolder', FolderPlus],
    ['custom_folder_2', Folder],
    ['layers', Layers],
    ['task_custom_mode_edit', Pencil],
    ['tab_move', ArrowLeftRight],
    ['shortMessage', MessageSquareText],
    ['credit-card', CreditCard],
    ['expand_all', ChevronsUpDown],
    ['import', Import],
    ['view_module', Grid2x2],
    ['exit_to_app', LogOut],
    ['succeed-one-o', CircleCheck],
    ['arrows_square', Maximize2],
    ['archive', Archive],
    ['earth', Globe],
    ['smart_button', MousePointerClick],
  ];
  assert.equal(wave15cSemanticIcons.length, 46, 'Wave 15C 必须覆盖全部 46 项高频通用语义图标');
  for (const [iconName, expected] of wave15cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 15C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 640,
    `LUCIDE_ICON_MAP 键数应 >= 640，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 22. Wave 16 Track 16C：42 项高频通用语义图标映射回归（640 -> 682，0 品牌标）
{
  const wave16cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['descending-order', ArrowDownWideNarrow],
    ['ascending-order', ArrowUpNarrowWide],
    ['arrow', ChevronRight],
    ['a-arrowback', ArrowLeft],
    ['forward1', Forward],
    ['leftmost', ChevronsLeft],
    ['rightmost', ChevronsRight],
    ['move_out', LogOut],
    ['stats_bar_chart', BarChart3],
    ['stats_bar_chart1', BarChartHorizontal],
    ['stats_biaxial_chart', ChartSpline],
    ['stats_ranking_list_chart', ListOrdered],
    ['stats_numerical_chart', Binary],
    ['stats_pie_chart', PieChart],
    ['stats_radar_chart', Radar],
    ['stats_funnel_chart', Filter],
    ['stats_bubble_chart', ScatterChart],
    ['stats_word_cloud_chart', Cloud],
    ['stats_instrument_panel_chart', Gauge],
    ['stats_progress_bar_chart', SlidersHorizontal],
    ['H1', Heading1],
    ['format_align_right', AlignRight],
    ['format_underlined', Underline],
    ['strikethrough_s', Strikethrough],
    ['richtext', FileText],
    ['Application_List', LayoutList],
    ['Application_Grid', LayoutGrid],
    ['slideshow', Presentation],
    ['resize_width', MoveHorizontal],
    ['drill_down', CornerRightDown],
    ['addto-folder', FolderInput],
    ['drive_file_move', FolderOutput],
    ['knowledge-open', BookOpenCheck],
    ['task-new-parent', GitMerge],
    ['task-new-print', Printer],
    ['workflow_suspend', PauseCircle],
    ['workflow_search', FileSearch],
    ['a-Data_integration1', DatabaseZap],
    ['data_mirroring', FlipHorizontal2],
    ['lightbulb_outline', Lightbulb],
    ['history_toggle_off', History],
    ['priority_high', AlertCircle],
  ];
  assert.equal(wave16cSemanticIcons.length, 42, 'Wave 16C 必须覆盖全部 42 项高频通用语义图标');
  for (const [iconName, expected] of wave16cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 16C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 680,
    `LUCIDE_ICON_MAP 键数应 >= 680，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 23. Wave 17 Track 17C：42 项高频通用语义图标映射回归（682 -> 724，0 品牌标）
{
  const wave17cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['Application_Bottom', PanelBottom],
    ['web_classic', AppWindow],
    ['web_group', FolderKanban],
    ['web_tree', ListTree],
    ['web_card', LayoutGrid],
    ['custom_navigation', Compass],
    ['view_quilt', LayoutDashboard],
    ['card_style', CreditCard],
    ['equal_division', Columns3],
    ['up_down', ArrowUpDown],
    ['left_right', ArrowLeftRight],
    ['Reposition-01', Crosshair],
    ['folder-top', Pin],
    ['filter_criteria', ListFilter],
    ['data_bar', BarChartHorizontalBig],
    ['stats_symmetric_graph_chart', AlignCenterVertical],
    ['dotted_line', Minus],
    ['align_vertical_top', AlignStartHorizontal],
    ['align_vertical_top1', AlignStartHorizontal],
    ['a-latlng', MapPin],
    ['custom-description', FileText],
    ['custom_insert_photo', ImagePlus],
    ['calendar-abstract', CalendarRange],
    ['task-all', ListChecks],
    ['task-stage', Kanban],
    ['task-quick-stage', Zap],
    ['task-have-in', Clock],
    ['task-extension', CalendarPlus],
    ['task-trust', UserCheck],
    ['task_set_administrator', UserCog],
    ['double-loop', Repeat],
    ['some-praise', ThumbsUp],
    ['play-circle', PlayCircle],
    ['wc-stop', StopCircle],
    ['test_workflow', FlaskConical],
    ['Thinking', Brain],
    ['configure', Sliders],
    ['platform_admin', ShieldCheck],
    ['external_users_01', UsersRound],
    ['account_box', Contact],
    ['keyboard', Keyboard],
    ['a-search_off_black_24dp1', SearchX],
  ];
  assert.equal(wave17cSemanticIcons.length, 42, 'Wave 17C 必须覆盖全部 42 项高频通用语义图标');
  for (const [iconName, expected] of wave17cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 17C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 720,
    `LUCIDE_ICON_MAP 键数应 >= 720，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 24. Wave 18 Track 18C：48 项高频通用语义图标映射回归（724 -> 772，0 品牌标）
{
  const wave18cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['gallery_view', LayoutGrid],
    ['custom_chrome_reader_mode', BookOpen],
    ['puzzle', Puzzle],
    ['menu-02', Menu],
    ['view', Eye],
    ['Vertical', ArrowDownUp],
    ['Horizontal', ArrowLeftRight],
    ['Mixed', GitFork],
    ['group_swipe', PanelLeft],
    ['grouping_columns', Columns2],
    ['folder_special_black_24dp', FolderHeart],
    ['gourup_default', Folder],
    ['group_inactive', FolderX],
    ['Rectangle', RectangleHorizontal],
    ['capsule', Pill],
    ['Empty', SquareDashed],
    ['Adaptive', Maximize2],
    ['looks_one', Rows2],
    ['horizontal-fieldvalue', AlignLeft],
    ['highlight-fieldvalue', Highlighter],
    ['score-flash', Zap],
    ['vertical1', RectangleVertical],
    ['horizontal2', RectangleHorizontal],
    ['list1', LayoutList],
    ['thumbnail', LayoutGrid],
    ['not_checked', Square],
    ['examination_approval_color', ClipboardCheck],
    ['ai', Sparkles],
    ['ai-l', Sparkles],
    ['novice-circle', CircleHelp],
    ['ads_click', MousePointerClick],
    ['reply', Reply],
    ['framework', Network],
    ['flag', Flag],
    ['left', ChevronLeft],
    ['bottom', ArrowDownToLine],
    ['screen_active', Minimize2],
    ['screen_normal', Maximize2],
    ['external_collaboration', UsersRound],
    ['sp_library_books_white', BookOpen],
    ['sp_store_mall_directory_white', Store],
    ['local_activity_black', Ticket],
    ['application', AppWindow],
    ['hr_custom', Shapes],
    ['portrait', CircleUser],
    ['Empty_nokey', KeyRound],
    ['create', Pencil],
    ['install_mobile-_terminal', Smartphone],
  ];
  assert.equal(wave18cSemanticIcons.length, 48, 'Wave 18C 必须覆盖全部 48 项高频通用语义图标');
  for (const [iconName, expected] of wave18cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 18C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 770,
    `LUCIDE_ICON_MAP 键数应 >= 770，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 25. Wave 19 Track 19C：52 项高频通用语义图标映射回归（772 -> 824，0 品牌标）
{
  const wave19cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['top', ArrowUpToLine],
    ['up', ChevronUp],
    ['left1', ArrowLeft],
    ['bottom1', ArrowDown],
    ['vertical', MoveVertical],
    ['horizontal', MoveHorizontal],
    ['horizontal1', StretchHorizontal],
    ['align-right', AlignRight],
    ['align_horizontal_left', AlignStartVertical],
    ['align_horizontal_center', AlignCenterVertical],
    ['align_horizontal_right', AlignEndVertical],
    ['expand', Maximize2],
    ['fold', Minimize2],
    ['compact', Rows3],
    ['more', Ellipsis],
    ['more_03', EllipsisVertical],
    ['more-actions', Ellipsis],
    ['move', Move],
    ['remove', MinusCircle],
    ['remove_circle', CircleMinus],
    ['clear_1', Eraser],
    ['clear_all', ListX],
    ['redo', Redo2],
    ['replay', RotateCcw],
    ['sync', RefreshCw],
    ['done_2', Check],
    ['done_all1', CheckCheck],
    ['succeed-circle', CircleCheck],
    ['message', MessageSquare],
    ['mail_9', Mail],
    ['send_8', Send],
    ['forward', Forward],
    ['reply_all', ReplyAll],
    ['favorite', Heart],
    ['favorite_outline', Heart],
    ['bookmark', Bookmark],
    ['bookmark_outline', Bookmark],
    ['thumb_up', ThumbsUp],
    ['thumb_down', ThumbsDown],
    ['notifications_none', Bell],
    ['account', CircleUser],
    ['people', Users],
    ['role', UserCog],
    ['admin', ShieldCheck],
    ['company', Building2],
    ['public', Globe],
    ['position', MapPin],
    ['tab', AppWindow],
    ['style', Palette],
    ['process', Workflow],
    ['relate', Link2],
    ['watermark', Stamp],
  ];
  assert.equal(wave19cSemanticIcons.length, 52, 'Wave 19C 必须覆盖全部 52 项高频通用语义图标');
  for (const [iconName, expected] of wave19cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 19C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const filledIcon of ['favorite', 'bookmark']) {
    const html = renderToStaticMarkup(
      React.createElement(
        IconRendererContext.Provider,
        { value: renderDesktopLucideIcon },
        React.createElement(Icon, { icon: filledIcon }),
      ),
    );
    assert.match(html, /fill="currentColor"/, `实心图标 ${filledIcon} 必须使用 fill="currentColor"`);
  }
  for (const hollowIcon of ['favorite_outline', 'bookmark_outline']) {
    const html = renderToStaticMarkup(
      React.createElement(
        IconRendererContext.Provider,
        { value: renderDesktopLucideIcon },
        React.createElement(Icon, { icon: hollowIcon }),
      ),
    );
    assert.match(html, /fill="none"/, `描边图标 ${hollowIcon} 必须使用 fill="none"`);
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 820,
    `LUCIDE_ICON_MAP 键数应 >= 820，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 26. Wave 20 Track 20C：60 项高频通用语义图标映射回归（824 -> 884，0 品牌标）
{
  const wave20cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['fullscreen_exit', Minimize],
    ['maximizing', Maximize2],
    ['maximizing_b', Maximize2],
    ['maximizing_a2', Maximize2],
    ['zoom_in', ZoomIn],
    ['zoom_out1', ZoomOut],
    ['navigation', Navigation],
    ['arrow-back', ArrowLeft],
    ['arrow-vertical', ArrowUpDown],
    ['arrow-vertical2', ArrowUpDown],
    ['ic-top', ArrowUpToLine],
    ['ic-bottom', ArrowDownToLine],
    ['the-bottom', ArrowDownToLine],
    ['sideslip_left', PanelLeftClose],
    ['sideslip_right', PanelRightClose],
    ['search1', Search],
    ['search-minus', ZoomOut],
    ['settings1', Settings],
    ['settings_b', Settings2],
    ['set_up', SlidersHorizontal],
    ['share1', Share2],
    ['cancel1', XCircle],
    ['close-border', CircleX],
    ['remove_circle_outline1', CircleMinus],
    ['refresh2', RefreshCw],
    ['save_alt', Download],
    ['upload1', Upload],
    ['play', Play],
    ['toggle_on', ToggleRight],
    ['toggle_off', ToggleLeft],
    ['folder_open', FolderOpen],
    ['folder_shared', FolderSymlink],
    ['shared_folder', FolderSymlink],
    ['file_save', FileDown],
    ['file_up', FileUp],
    ['file-list', Files],
    ['file-empty', File],
    ['attach_file', Paperclip],
    ['attachment1', Paperclip],
    ['cloud', Cloud],
    ['cloud_done', CloudCheck],
    ['bookmark1', Bookmark],
    ['favorite2', Heart],
    ['star_half', StarHalf],
    ['stars', Sparkles],
    ['home1', Home],
    ['home_dashboard', LayoutDashboard],
    ['dashboard_customize', LayoutGrid],
    ['person1', User],
    ['person_off', UserX],
    ['user_group', Users],
    ['group_add1', UserPlus],
    ['department1', Network],
    ['business1', Building2],
    ['account_tree', GitFork],
    ['shield', Shield],
    ['verified_user', ShieldCheck],
    ['notification_turn_off', BellOff],
    ['notifications_11', Bell],
    ['bug', Bug],
  ];
  assert.equal(wave20cSemanticIcons.length, 60, 'Wave 20C 必须覆盖全部 60 项高频通用语义图标');
  for (const [iconName, expected] of wave20cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 20C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 880,
    `LUCIDE_ICON_MAP 键数应 >= 880，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 27. Wave 21 Track 21C：64 项高频通用语义图标映射回归（884 -> 948，0 品牌标）
{
  const wave21cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['baseline_menu', Menu],
    ['newwindow', ExternalLink],
    ['nextpage', ChevronRight],
    ['arrow-left-border-tip', ChevronLeft],
    ['arrow-right-border-tip', ChevronRight],
    ['chat_open', PanelRightOpen],
    ['chat_retract', PanelRightClose],
    ['one_column', Square],
    ['two_column', Columns2],
    ['three_column', Columns3],
    ['four_column', Columns4],
    ['drag_indicator', GripVertical],
    ['drag-horizontal', GripHorizontal],
    ['flip_to_back', FlipHorizontal2],
    ['filter-none', FilterX],
    ['layers_clear', Layers],
    ['Single_Line', Minus],
    ['Multiple_Lines', AlignLeft],
    ['check_box1', CheckSquare],
    ['check_box_outline_blank', Square],
    ['indeterminate_check_box', MinusSquare],
    ['ic_indeterminate_check_box', MinusSquare],
    ['playlist_add_check', ListChecks],
    ['save_as_black_24dp', Save],
    ['button-edit', FilePenLine],
    ['translate', Languages],
    ['quote-right', Quote],
    ['a_z', ArrowDownAZ],
    ['sigma', Sigma],
    ['lightbulb1', Lightbulb],
    ['help2', CircleHelp],
    ['help_outline', CircleHelp],
    ['data-source', Database],
    ['data_merging', GitMerge],
    ['branch-exclusive', GitBranch],
    ['branch-parallel', GitFork],
    ['subtable', Table2],
    ['table_chart', Table],
    ['table_chart_horizontal', BarChartHorizontal],
    ['worksheet_pie_chart', PieChart],
    ['worksheet_polyline', ChartSpline],
    ['worksheet_rise', TrendingUp],
    ['worksheet_statistics', BarChart3],
    ['ic-statistics', BarChart3],
    ['ic-colwidth', MoveHorizontal],
    ['ic-worksheet-tag', Tag],
    ['workflow_add', CirclePlus],
    ['workflow_error', AlertCircle],
    ['addressbook', BookUser],
    ['account-setting', UserCog],
    ['myaccount', CircleUser],
    ['profile', User],
    ['personnel', Users],
    ['group-members', Users],
    ['invite_members', UserPlus],
    ['set_administrator', ShieldCheck],
    ['verified_black', ShieldCheck],
    ['unauthorized', Ban],
    ['calendar2', Calendar],
    ['calendar-synchronous', CalendarSync],
    ['inbox2', Inbox],
    ['new_mail', Mail],
    ['schedule_send', Send],
    ['notebook', BookOpen],
  ];
  assert.equal(wave21cSemanticIcons.length, 64, 'Wave 21C 必须覆盖全部 64 项高频通用语义图标');
  for (const [iconName, expected] of wave21cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 21C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 940,
    `LUCIDE_ICON_MAP 键数应 >= 940，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 28. Wave 22 Track 22C：64 项高频通用语义图标映射回归（948 -> 1,012，0 新增导入，0 品牌标）
{
  const wave22cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['sidebar_home_page', Home],
    ['sidebar_help', CircleHelp],
    ['sidebar_dynamic', Rss],
    ['sidebar_map', MapPin],
    ['sidebar_video_tutorial', PlayCircle],
    ['sidebar-more', Ellipsis],
    ['home-calender', Calendar],
    ['home-contacts', BookUser],
    ['home-knowledge', BookOpen],
    ['home-task', ListChecks],
    ['custom_dashboard', LayoutDashboard],
    ['custom_grid_on', LayoutGrid],
    ['custom_layers', Layers],
    ['custom_widgets', Blocks],
    ['Tree_shaped', ListTree],
    ['vertically', MoveVertical],
    ['Import-success', CircleCheck],
    ['Import-failure', CircleX],
    ['Export_user', FileOutput],
    ['batch_import', FileInput],
    ['adddoc', FileText],
    ['uploaddoc', FileUp],
    ['localUpload', Upload],
    ['uploadFlat', CloudUpload],
    ['allow-download', Download],
    ['not-download', Ban],
    ['custom_folder', Folder],
    ['custom_book', BookOpen],
    ['custom_label', Tag],
    ['custom_package', Boxes],
    ['package', Boxes],
    ['knowledge-cloud', Cloud],
    ['workflow_new', CirclePlus],
    ['workflow_find', Search],
    ['workflow_help', CircleHelp],
    ['workflow_info', Info],
    ['workflow_notice', Bell],
    ['workflow_role', UserCog],
    ['workflow_contacts', BookUser],
    ['workflow_task', ListChecks],
    ['workflow_failure1', AlertCircle],
    ['workflow_under_review', Clock],
    ['worksheet_column_chart_c', BarChart3],
    ['worksheet_transverse', BarChartHorizontal],
    ['worksheet_numerical', Binary],
    ['task-complete', CircleCheck],
    ['task-copy', Copy],
    ['task-filter', Filter],
    ['task_sort', ArrowUpDown],
    ['task-tag', Tag],
    ['task-zoom', ZoomIn],
    ['task-new-locked', Lock],
    ['admin-members', Users],
    ['admin-flag', Flag],
    ['admin-tool', Wrench],
    ['user_Review', UserCheck],
    ['user_activation', UserCheck],
    ['add-member22', UserPlus],
    ['change-member', UserCog],
    ['group-announcement', Megaphone],
    ['initiate_chat', MessageSquarePlus],
    ['all_reply', ReplyAll],
    ['resend', Send],
    ['tool-setting', Settings2],
  ];
  assert.equal(wave22cSemanticIcons.length, 64, 'Wave 22C 必须覆盖全部 64 项高频通用语义图标');
  for (const [iconName, expected] of wave22cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 22C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1012,
    `LUCIDE_ICON_MAP 键数应 >= 1012，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 29. Wave 23 Track 23C：64 项高频通用语义图标映射回归（1,012 -> 1,076，0 新增导入，0 品牌标）
{
  const wave23cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['0_Sideslip', PanelLeft],
    ['admin-main', LayoutDashboard],
    ['hr_workbench', LayoutDashboard],
    ['view_agenda', CalendarRange],
    ['tiling', LayoutGrid],
    ['floating-layer', Layers],
    ['multi_level', ListTree],
    ['open-border', ExternalLink],
    ['exit_to_app2', LogOut],
    ['move_in', FolderInput],
    ['addapplication', PackagePlus],
    ['addapplication2', PackagePlus],
    ['app_grouping', FolderKanban],
    ['widgets2', Blocks],
    ['now_widgets', Blocks],
    ['form-templates', FileSpreadsheet],
    ['process_template', Workflow],
    ['project_template', FolderKanban],
    ['project-add', FolderPlus],
    ['project-open', FolderOpen],
    ['all_run', PlayCircle],
    ['run_a', Play],
    ['interrupt_button', StopCircle],
    ['workflow_batch', Layers],
    ['workflow_field', TableProperties],
    ['workflow_sms', MessageSquareText],
    ['role-approval2', UserCheck],
    ['hr_examination_approval', ClipboardCheck],
    ['top-priority', ArrowUpToLine],
    ['low-priority', ArrowDownToLine],
    ['milestone', Flag],
    ['completion_time', CalendarCheck2],
    ['task-list', ClipboardList],
    ['task_summary', ClipboardList],
    ['add-contact-circle', UserPlus],
    ['addresslist-newfriend', UserPlus],
    ['import_contacts', BookUser],
    ['supervised_user_circle', UsersRound],
    ['hr_staff', UserRound],
    ['hr_staff_update', UserPen],
    ['hr_allocation', UserCog],
    ['hr_configure', Settings2],
    ['limit-manager', ShieldCheck],
    ['limit-othermember', Users],
    ['limit-visitors', UserX],
    ['visiting-card', IdCard],
    ['user_male', User],
    ['user_female', User],
    ['kc-view', Eye],
    ['kc-disable-download', Ban],
    ['knowledge-upload', CloudUpload],
    ['knowledge-return', CornerUpLeft],
    ['saveToKnowledge', BookOpenCheck],
    ['recently_viewed', History],
    ['dictionary', BookOpen],
    ['hr_statistics', BarChart3],
    ['hr_export', FileOutput],
    ['project_trending_up', TrendingUp],
    ['alternate_email', AtSign],
    ['at-all', AtSign],
    ['topic_conversation', MessagesSquare],
    ['private-letter', Mail],
    ['access_time_filled', Clock],
    ['wb_sunny', Sun],
  ];
  assert.equal(wave23cSemanticIcons.length, 64, 'Wave 23C 必须覆盖全部 64 项高频通用语义图标');
  for (const [iconName, expected] of wave23cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 23C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1076,
    `LUCIDE_ICON_MAP 键数应 >= 1076，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 30. Wave 24 Track 24C：64 项高频通用语义图标映射回归（1,076 -> 1,140，0 新增导入，0 品牌/格式标）
{
  const wave24cSemanticIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['waterfall', BarChart3],
    ['treemap', LayoutGrid],
    ['sankey', GitFork],
    ['rose', PieChart],
    ['trending', TrendingUp],
    ['comparison', ArrowLeftRight],
    ['table_c', Table],
    ['a-multiple_table_links', TableProperties],
    ['join_left', Columns2],
    ['join_right', Columns2],
    ['join_full', GitMerge],
    ['align_horizontal_center1', AlignCenterVertical],
    ['rectangle', RectangleHorizontal],
    ['drag_content_config', GripVertical],
    ['format_color', Palette],
    ['editor-font', Type],
    ['file-thumb', LayoutGrid],
    ['file-card', FileText],
    ['menu_book', BookOpen],
    ['reader', BookOpen],
    ['notes', FileText],
    ['pic', Image],
    ['photo', Image],
    ['crop_original', Image],
    ['empty_link', Link2Off],
    ['notShareLink', Link2Off],
    ['share-circle', Share2],
    ['share-folder-circle', FolderSymlink],
    ['relate-circle', Link2],
    ['trash-loop', Trash2],
    ['settings_copy-01', Copy],
    ['forword', Forward],
    ['task-a-to-z', ArrowDownAZ],
    ['task-state-pie', PieChart],
    ['mytasktoday', CalendarCheck],
    ['task-status-doing', Clock],
    ['task-status-today', CalendarCheck],
    ['task-filter2', ListFilter],
    ['task-switching', ArrowLeftRight],
    ['task-worksheet', Table2],
    ['task-listnew', ClipboardList],
    ['task-list-new', ClipboardList],
    ['task-circle', CircleCheck],
    ['task-update1', RefreshCw],
    ['task-new-project', FolderKanban],
    ['task-new-exit', LogOut],
    ['calendar-circle', Calendar],
    ['sync-schedule-circle', CalendarSync],
    ['organization_in', Building2],
    ['apartment_black', Building2],
    ['enterprise_network', Network],
    ['enterprise_tool', Wrench],
    ['network-circle', Globe],
    ['all-network', Globe],
    ['create-network', Building2],
    ['private-group', Lock],
    ['contact_support', Headset],
    ['problem_feedback', MessageSquareText],
    ['inquire', Search],
    ['invite-email', Mail],
    ['invite-phone', Phone],
    ['invite-link', Link],
    ['invite-qrcode', QrCode],
    ['download_client', Download],
  ];
  assert.equal(wave24cSemanticIcons.length, 64, 'Wave 24C 必须覆盖全部 64 项高频通用语义图标');
  for (const [iconName, expected] of wave24cSemanticIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 24C 高频语义图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1140,
    `LUCIDE_ICON_MAP 键数应 >= 1140，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 31. Wave 26 Track 26C：27 项动态配置通用 UI 图标缺口补齐回归（1,140 -> 1,167，0 新增导入）
{
  const wave26cDynamicIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['stamp_shallow', Stamp],
    ['fill_shallow', PaintBucket],
    ['sending_shallow', Send],
    ['adds_shallow', CirclePlus],
    ['looks_two', Columns2],
    ['looks_three', Columns3],
    ['looks_four', Columns4],
    ['looks_five', LayoutGrid],
    ['heart_4', Heart],
    ['shopping_7', Store],
    ['flag_10', Flag],
    ['lightning_13', Zap],
    ['thumb_up_14', ThumbsUp],
    ['attach_money_15', Banknote],
    ['build_16', Wrench],
    ['cloudy_18', Cloud],
    ['watch_latersvg_22', Clock],
    ['free_breakfast_23', Gift],
    ['insect_24', Bug],
    ['emoji_emotions_25', Smile],
    ['emoji_objects_26', Lightbulb],
    ['sentiment_very_satisfied', Smile],
    ['fire', Zap],
    ['emergency', AlertTriangle],
    ['flower', Sparkles],
    ['snow', Sparkles],
    ['padding', StretchHorizontal],
  ];
  assert.equal(wave26cDynamicIcons.length, 27, 'Wave 26C 必须覆盖全部 27 项动态配置 UI 图标缺口');
  for (const [iconName, expected] of wave26cDynamicIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 26C 动态配置图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  // App_Card1 / App_Card2 / App_Card3 为 MobileSet 带 scale(6) 的卡片布局线框插画字形，必须回退原 iconfont，禁止映射为 Lucide
  for (const wireframeCardGlyph of ['App_Card1', 'App_Card2', 'App_Card3']) {
    assert.equal(
      getDesktopLucideIcon(wireframeCardGlyph),
      null,
      `禁止将卡片线框插画字形 ${wireframeCardGlyph} 映射为 Lucide`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1167,
    `LUCIDE_ICON_MAP 键数应 >= 1167，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 32. Wave 27 Track 27C：13 项动态/通用 UI 图标缺口收官回归（1,167 -> 1,180，0 新增导入，修 5 处空白图标）
{
  const wave27cDynamicIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['bolt', Zap],
    ['touch_app', MousePointerClick],
    ['arrowDown', ChevronDown],
    ['gpsFixed', LocateFixed],
    ['help1', CircleHelp],
    ['hdp', DatabaseZap],
    ['pc-mac-circle', Monitor],
    ['beta1', FlaskConical],
    ['chatnetwork-type2', Building2],
    ['chatnetwork-type3', Building2],
    ['chatnetwork-type4', Building2],
    ['chatnetwork-type5', Building2],
    ['chatnetwork-type6', Building2],
  ];
  assert.equal(wave27cDynamicIcons.length, 13, 'Wave 27C 必须覆盖全部 13 项动态/通用 UI 图标缺口');
  for (const [iconName, expected] of wave27cDynamicIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 27C 动态图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1180,
    `LUCIDE_ICON_MAP 键数应 >= 1180，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 33. Wave 29 Track H1：页头返回箭头 backspace → ArrowLeft 与关闭叉号 delete → X 语义回归（垃圾桶类图标保持 Trash2）
{
  assert.equal(getDesktopLucideIcon('backspace'), ArrowLeft, 'backspace 在全仓页头均为左返回箭头，必须映射为 ArrowLeft');
  assert.equal(getDesktopLucideIcon('delete'), X, 'delete 在 HAP iconfont 中为关闭/移除叉号 ×，必须映射为 X');
  for (const trashIcon of ['trash', 'delete1', 'delete2', 'delete_12', 'hr_delete', 'task-new-delete', 'delete_out']) {
    assert.equal(getDesktopLucideIcon(trashIcon), Trash2, `垃圾桶图标 ${trashIcon} 必须继续映射为 Trash2`);
  }
  assert.equal(
    /\bDelete\b/.test(mapSource),
    false,
    'lucideIconMap.tsx 不应再引用键盘退格图标 Delete',
  );
}

// 34. Wave 30 Track 30C：38 项空白修复与高频历史控件/协作语义图标映射回归（1,180 -> 1,218，0 新增导入）
{
  const wave30cIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['android-apps', LayoutGrid],
    ['1_worksheet', Table],
    ['link_worksheet', TableProperties],
    ['task_custom_attachment', Paperclip],
    ['task_custom_checkbox', CheckSquare],
    ['task_custom_date_range', CalendarRange],
    ['task_custom_date_range2', CalendarRange],
    ['task_custom_date_range3', CalendarClock],
    ['task_custom_department', Building2],
    ['task_custom_event_note', CalendarCheck],
    ['task_custom_flag', Flag],
    ['task_custom_form', FileText],
    ['task_custom_form1', ClipboardList],
    ['task_custom_hash', Hash],
    ['task_custom_markunread', Mail],
    ['task_custom_phone', Phone],
    ['task_custom_pin_drop', MapPin],
    ['task_custom_subsection', Rows3],
    ['task_custom_text-box', Type],
    ['task_custom_watch_later', Clock],
    ['task_custom_amount_money', Banknote],
    ['calendar-annex', Paperclip],
    ['a-JobQueue', ListChecks],
    ['invite-email-circle', Mail],
    ['invite-phone-circle', Phone],
    ['invite-link-circle', Link],
    ['invite_others', UserPlus],
    ['inbox-calander', Calendar],
    ['inbox-sysmessage', Bell],
    ['knowledgeMessage', BookOpen],
    ['hr_phone', Phone],
    ['hr_time', Clock],
    ['hr_webpage', Globe],
    ['hr_batch_add', UserPlus],
    ['hr_merge', GitMerge],
    ['hr_education', GraduationCap],
    ['star-hollow2', Star],
    ['star-hollow3', Star],
  ];
  assert.equal(wave30cIcons.length, 38, 'Wave 30C 必须覆盖全部 38 项空白修复与历史控件/协作图标');
  for (const [iconName, expected] of wave30cIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 30C 图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  for (const hollowStar of ['star-hollow2', 'star-hollow3']) {
    const html = renderToStaticMarkup(
      React.createElement(
        IconRendererContext.Provider,
        { value: renderDesktopLucideIcon },
        React.createElement(Icon, { icon: hollowStar }),
      ),
    );
    assert.match(html, /fill="none"/, `空心星标 ${hollowStar} 必须使用 fill="none"`);
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1218,
    `LUCIDE_ICON_MAP 键数应 >= 1218，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 35. Wave 31 Track 31C：42 项缺字修复与历史控件/协作/H5/HR 语义图标映射回归（1,218 -> 1,260，0 新增导入）
{
  const wave31cIcons: ReadonlyArray<readonly [string, SvgComponentLike]> = [
    ['qa', MessageSquareText],
    ['vote', Vote],
    ['video', Video],
    ['8_4_folder', Folder],
    ['task_custom_phone_android', Smartphone],
    ['task_custom_phone_android1', Smartphone],
    ['task_custom_settings_phone', Phone],
    ['task_custom_settings_phone1', Phone],
    ['task_custom_salary', Banknote],
    ['task_custom_amount_money_capital', BadgeJapaneseYen],
    ['task_custom_excel_01', FileSpreadsheet],
    ['task_custom_assignment_ind', Contact],
    ['task_custom_position', MapPin],
    ['task_custom_ic_task_internet1', Globe],
    ['task_composite_text', FileText],
    ['task_custom_starred-gray', Star],
    ['tast_custom_btn_unfold', ChevronsDownUp],
    ['like', ThumbsUp],
    ['score-thumb-up', ThumbsUp],
    ['flash_on1', Zap],
    ['build1', Wrench],
    ['control_point', CirclePlus],
    ['arrow_drop_down_circle1', CircleChevronDown],
    ['preview_unsuccessful', EyeOff],
    ['custom_-page_delete', Trash2],
    ['h5_sort', ArrowUpDown],
    ['h5_reply', Reply],
    ['h5_star', Star],
    ['h5_time', Clock],
    ['phone2', Phone],
    ['event_note2', CalendarCheck],
    ['mailBox-1', Mail],
    ['emailCon', Mail],
    ['send-mobilemessage', Send],
    ['custom_assignment', ClipboardList],
    ['custom_assessment', BarChart3],
    ['custom_local_offer', Tag],
    ['custom_local_mall', Store],
    ['category-tags', Tags],
    ['bar_addressbook', BookUser],
    ['hr_wages', Banknote],
    ['hr_check_work_attendance', CalendarCheck2],
  ];
  assert.equal(wave31cIcons.length, 42, 'Wave 31C 必须覆盖全部 42 项缺字修复与历史控件/协作/H5/HR 图标');
  for (const [iconName, expected] of wave31cIcons) {
    assert.equal(
      getDesktopLucideIcon(iconName),
      expected,
      `Wave 31C 图标 ${iconName} 必须映射到预期 Lucide 组件`,
    );
  }
  assert.ok(
    Object.keys(LUCIDE_ICON_MAP).length >= 1260,
    `LUCIDE_ICON_MAP 键数应 >= 1260，实际为 ${Object.keys(LUCIDE_ICON_MAP).length}`,
  );
}

// 36. 后台人员抽屉部门/角色标签图标回归：task_add-02 为圆框加号，main-department 为星标且与 department 区分
{
  assert.equal(
    LUCIDE_ICON_MAP['task_add-02'],
    CirclePlus,
    'task_add-02 原版为圆框加号，必须映射为 CirclePlus',
  );
  assert.equal(
    LUCIDE_ICON_MAP['main-department'],
    Star,
    'main-department 原版为星标徽章，必须映射为 Star',
  );
  assert.notEqual(
    LUCIDE_ICON_MAP['main-department'],
    LUCIDE_ICON_MAP.department,
    'main-department 不得与 department 映射到同一图标',
  );
}

const uniqueComponents = new Set(Object.values(LUCIDE_ICON_MAP));
console.log(
  `desktopModern/lucideIconMap.spec: ${Object.keys(LUCIDE_ICON_MAP).length} 条映射（${uniqueComponents.size} 个具名 Lucide 图标）与 0 单边三元守卫全部通过`,
);
