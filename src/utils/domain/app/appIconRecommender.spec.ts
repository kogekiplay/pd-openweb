const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { resolve }: typeof import('node:path') = require('node:path');
const { generate }: typeof import('@ant-design/colors') = require('@ant-design/colors');
const { TinyColor }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');
const {
  MODERN_CURATED_COLORS,
  recommendAppVisual,
  resolveThemeAwareSeedColor,
}: typeof import('./appIconRecommender') = require('./appIconRecommender.ts');

const config = readFileSync(
  resolve(__dirname, '../../../components/Mingo/modules/AppInfoOptimizationBot/config.ts'),
  'utf8',
);
const knownIcons = new Set([...config.matchAll(/^(sys_[\w-]+)\s*→/gm)].map(match => match[1]));
const curated = new Set(MODERN_CURATED_COLORS.map(({ color }) => color));
assert.equal(MODERN_CURATED_COLORS.length, 12);
assert.equal(curated.size, 12);
assert.equal(new Set(MODERN_CURATED_COLORS.map(({ id }) => id)).size, 12);

for (const [name, domain] of [
  ['报饭登记', 'dining'],
  ['MOM 权限工作台', 'manufacturing'],
  ['合同评审', 'legal'],
  ['杨铜电气报表', 'analytics'],
  ['IT运维', 'operations'],
  ['生产管理', 'manufacturing'],
  ['杨铜AI助手', 'ai'],
  ['企业文档中心', 'documents'],
  ['WMS供应商', 'logistics'],
  ['财务采购', 'finance'],
  ['HR考勤', 'hr'],
  ['客户销售', 'crm'],
  ['项目任务', 'projects'],
  ['未命名测试', null],
] as const) {
  const visual = recommendAppVisual(name);
  assert.equal(visual.matchedDomain, domain, name);
  assert.equal(visual.icon, visual.candidateIcons[0]);
  assert.ok(visual.candidateIcons.length >= 4 && visual.candidateIcons.length <= 6);
  for (const candidate of visual.candidateIcons) assert.ok(knownIcons.has(candidate), `${candidate} 缺少目录登记`);
  assert.match(visual.iconColor, /^#[0-9a-f]{6}$/);
  assert.ok(curated.has(visual.iconColor));
  assert.equal(visual.lightColor, generate(visual.iconColor)[0]);
  assert.equal(visual.navColor, visual.lightColor);
  assert.deepEqual(recommendAppVisual(name), visual);
}

assert.equal(recommendAppVisual('工厂生产管理报表').matchedDomain, 'manufacturing');
assert.equal(recommendAppVisual('email audit').matchedDomain, null);
assert.equal(recommendAppVisual('门户', { description: '报饭登记' }).matchedDomain, 'ai');
assert.equal(recommendAppVisual('未命名', { description: '内容适用于 WMS 仓储' }).matchedDomain, 'logistics');
assert.deepEqual(recommendAppVisual('ＭＯＭ　权限工作台'), recommendAppVisual('mom 权限工作台'));

const base = recommendAppVisual('未命名测试');
const repeated = recommendAppVisual('未命名测试', { existingColors: [base.iconColor.toUpperCase()] });
assert.notEqual(repeated.iconColor, base.iconColor);
assert.equal(repeated.icon, base.icon);

const color = (r: number, g: number, b: number) => new TinyColor({ r, g, b }).toHexString();
const teal = color(34, 115, 105);
const red = color(200, 30, 45);
assert.equal(resolveThemeAwareSeedColor(color(32, 116, 108), ['invalid', red, teal.toUpperCase()]), teal);
assert.equal(resolveThemeAwareSeedColor(teal, null), teal);
assert.equal(recommendAppVisual('生产管理', { allowedColors: [red, teal] }).iconColor, teal);
assert.equal(
  recommendAppVisual('另一个未命名测试', { allowedColors: [teal, red], existingColors: [teal] }).iconColor,
  red,
);

const availableIcons = ['sys_gear1_office', 'sys_18_2_factory_line', 'sys_dashboard'];
const filtered = recommendAppVisual('生产管理', { availableIcons });
assert.equal(filtered.icon, 'sys_18_2_factory_line');
assert.deepEqual(filtered.candidateIcons, ['sys_18_2_factory_line', 'sys_gear1_office', 'sys_dashboard']);
assert.equal(recommendAppVisual('生产管理', { availableIcons: [] }).icon, '0_lego');
console.log(
  'PASS app icon recommendations across 12 domains, verified icon keys, organization colors, and deterministic fallbacks',
);
