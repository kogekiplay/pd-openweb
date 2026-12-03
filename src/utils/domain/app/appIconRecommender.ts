import { generate } from '@ant-design/colors';
import { TinyColor } from '@ctrl/tinycolor';

export interface CuratedAppColor {
  id: string;
  name: string;
  color: string;
}

export interface AppVisualRecommendation {
  icon: string;
  iconColor: string;
  lightColor: string;
  navColor: string;
  candidateIcons: string[];
  matchedDomain: string | null;
}

const colors = {
  indigo: ['靛蓝', 79, 91, 163],
  ocean: ['海蓝', 49, 102, 155],
  sky: ['晴空青', 40, 114, 148],
  teal: ['松石青', 32, 116, 108],
  emerald: ['翡翠绿', 49, 119, 78],
  sage: ['鼠尾草绿', 96, 120, 89],
  amber: ['琥珀金', 155, 105, 45],
  coral: ['暖珊瑚', 167, 88, 71],
  rose: ['绯红玫瑰', 160, 74, 105],
  berry: ['浆果紫', 134, 77, 142],
  iris: ['鸢尾紫', 111, 84, 161],
  slate: ['岩板蓝灰', 79, 99, 123],
} as const;

type ColorId = keyof typeof colors;
export const MODERN_CURATED_COLORS: readonly CuratedAppColor[] = Object.entries(colors).map(
  ([id, [name, r, g, b]]) => ({
    id,
    name,
    color: new TinyColor({ r, g, b }).toHexString(),
  }),
);

const domains = [
  [
    'dining',
    'coral',
    '报饭 餐饮 订餐 用餐 食堂 菜单 catering meal canteen restaurant',
    'sys_rice_food sys_recipe-book_food sys_temperature_food sys_drink-list_food',
  ],
  [
    'manufacturing',
    'teal',
    '生产管理 生产 制造 车间 工厂 工艺 mom mes manufacturing production factory',
    'sys_18_2_factory sys_gear1_office sys_progress_symbol sys_measurement_activity',
  ],
  [
    'operations',
    'ocean',
    '设备 运维 工单 维修 巡检 it maintenance operations ticket',
    'sys_11_2_maintenance sys_router2_office sys_gear1_office sys_laptop_office',
  ],
  [
    'logistics',
    'amber',
    '仓储 仓库 物流 供应商 配送 库存 wms warehouse logistics inventory supplier',
    'sys_18_5_warehouse sys_delivery1_traffic sys_delivery-fast_traffic sys_delivery-time_traffic',
  ],
  [
    'legal',
    'iris',
    '合同 法务 盖章 评审 审批 legal contract signature review',
    'sys_signature_symbol sys_certificate_object sys_folder-check_office sys_1_6_document',
  ],
  [
    'finance',
    'emerald',
    '财务 采购 报销 账单 对账 发票 finance procurement expense invoice billing',
    'sys_bill_finance sys_wallet_finance sys_bank-statement_finance sys_1_4_calculator',
  ],
  [
    'hr',
    'rose',
    '人事 人力资源 考勤 员工 招聘 hr attendance recruiting',
    'sys_badge2_office sys_6_1_user_group sys_4_1_calendar sys_5_4_contact_card',
  ],
  [
    'crm',
    'berry',
    '客户 销售 商机 营销 客服 crm sales customer',
    'sys_contacts_office sys_1_8_online_support sys_5_4_contact_card sys_chart-growth_finance',
  ],
  [
    'projects',
    'indigo',
    '项目 任务 看板 进度 project task kanban',
    'sys_board2_object sys_todo_office sys_timeline_symbol sys_progress_symbol',
  ],
  [
    'documents',
    'sage',
    '文档 知识 文库 档案 扫描 文件 document knowledge scan wiki',
    'sys_1_6_document sys_folder-vector_office sys_saved-items_office sys_15_11_qr_code',
  ],
  [
    'analytics',
    'sky',
    '数据分析 统计分析 报表 统计 分析 仪表盘 report statistics analytics dashboard',
    'sys_2_1_bar_chart sys_dashboard sys_chart-pie_office sys_2_3_statistics',
  ],
  [
    'ai',
    'slate',
    '智能助手 人工智能 智能体 门户 助手 ai assistant agent portal',
    'sys_nodes_symbol sys_sidebar_office sys_buzz_object sys_connect_symbol',
  ],
] as const satisfies readonly (readonly [string, ColorId, string, string])[];

const genericIcons = [
  'sys_ayout-grid_symbol',
  'sys_sidebar_office',
  'sys_dashboard',
  'sys_table',
  'sys_board2_object',
  'sys_folder-starred_office',
];
const keywords = domains
  .flatMap(domain =>
    domain[2].split(' ').map(word => ({
      domain,
      word,
      pattern: /^[a-z]/.test(word) ? new RegExp(`(?:^|[^a-z0-9])${word}(?![a-z0-9])`) : undefined,
    })),
  )
  .sort((a, b) => b.word.length - a.word.length);

const normalizeName = (name: string) => name.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
const findDomain = (text: string) =>
  keywords.find(({ word, pattern }) => (pattern ? pattern.test(text) : text.includes(word)))?.domain;

function hashName(name: string): number {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(name)) {
    hash = Math.imul(hash ^ byte, 16777619);
  }
  return hash >>> 0;
}

function validColors(colors: readonly string[]) {
  return colors.map(color => new TinyColor(color)).filter(color => color.isValid && color.getAlpha() > 0);
}

function colorDistance(left: TinyColor, right: TinyColor) {
  const a = left.toRgb();
  const b = right.toRgb();
  return 2 * (a.r - b.r) ** 2 + 4 * (a.g - b.g) ** 2 + 3 * (a.b - b.b) ** 2;
}

export function resolveThemeAwareSeedColor(targetHex: string, allowedColors?: readonly string[] | null): string {
  const [fallback] = MODERN_CURATED_COLORS;
  const parsed = validColors([targetHex])[0];
  const target = parsed ?? new TinyColor(fallback?.color);
  let closest = target;
  let bestDistance = Infinity;
  for (const allowed of validColors(allowedColors ?? [])) {
    const distance = colorDistance(target, allowed);
    if (distance < bestDistance) {
      closest = allowed;
      bestDistance = distance;
    }
  }
  return closest.toHexString();
}

function rotate<T>(values: readonly T[], offset: number): T[] {
  const index = offset % values.length;
  return [...values.slice(index), ...values.slice(0, index)];
}

function pickIcons(preferred: readonly string[], allowed?: readonly string[]): string[] {
  if (!allowed) return [...preferred];

  const available = new Set(allowed);
  const matches = [...preferred, ...genericIcons].flatMap(icon => {
    if (available.has(icon)) return [icon];
    if (available.has(`${icon}_line`)) return [`${icon}_line`];
    return [];
  });
  const candidates = [...new Set([...matches, ...allowed.filter(icon => /^sys_[\w-]+$/.test(icon))])].slice(0, 6);
  return candidates.length ? candidates : ['0_lego'];
}

function pickGenericColor(hash: number, existing: readonly string[], allowed?: readonly string[]): string {
  const curated = rotate(MODERN_CURATED_COLORS, hash);
  const recent = validColors(existing);
  const candidates = curated.map(({ color }) => resolveThemeAwareSeedColor(color, allowed));
  const unused = candidates.filter(color => recent.every(previous => color !== previous.toHexString()));
  return (
    unused.find(color => {
      const seed = new TinyColor(color);
      return recent.every(previous => colorDistance(seed, previous) >= 24 ** 2);
    }) ??
    unused[0] ??
    candidates[0]!
  );
}

export function recommendAppVisual(
  name: string,
  options: {
    description?: string;
    existingColors?: readonly string[];
    allowedColors?: readonly string[];
    availableIcons?: readonly string[];
  } = {},
): AppVisualRecommendation {
  const normalized = normalizeName(name);
  const domain = findDomain(normalized) ?? findDomain(normalizeName(options.description ?? ''));
  const hash = hashName(normalized);
  const matchedColor = MODERN_CURATED_COLORS.find(({ id }) => id === domain?.[1])?.color;
  const iconColor = matchedColor
    ? resolveThemeAwareSeedColor(matchedColor, options.allowedColors)
    : pickGenericColor(hash, options.existingColors ?? [], options.allowedColors);
  const lightColor = generate(iconColor)[0] ?? iconColor;
  const candidateIcons = pickIcons(domain?.[3].split(' ') ?? rotate(genericIcons, hash >>> 8), options.availableIcons);
  return {
    icon: candidateIcons[0] ?? '0_lego',
    iconColor,
    lightColor,
    navColor: lightColor,
    candidateIcons,
    matchedDomain: domain?.[0] ?? null,
  };
}
