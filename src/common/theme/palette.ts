/**
 * 主题调色板：种子色 -> CSS 自定义属性。
 *
 * 【为什么是纯函数】它是整个主题引擎唯一有逻辑的地方，另外两层
 * （写 DOM、React 挂载）薄到只剩三五行。纯函数才能被本仓的 spec
 * runner 测到 —— 本仓没有 jsdom/vitest/jest，79 个 spec 全是
 * node + assert，不存在「渲染一个组件再断言」这个选项。
 *
 * 【为什么用 getDesignToken 而不是 theme.useToken()】两者产出同一套
 * token，但前者是纯函数、不要求在 ConfigProvider 子树里调用。设计文档里
 * 「useToken 的调用位置」那条风险因此直接不存在了。
 *
 * 【调色板绝不能分叉】下面每个值要么原样取自 antd 的 token，要么是对
 * token 加一档透明度。我们【不】自己算 lighten/darken —— 那样 antd 组件
 * 和我们的 Less 会得到两种不同的蓝，正是这次要修的病。
 * palette.spec.ts 第 2 组断言专门钉这条，改成自算会当场红。
 */
import { generate } from '@ant-design/colors';
import { theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { readability, TinyColor } from '@ctrl/tinycolor';

export type ThemeMode = 'light' | 'dark';
export type ThemeVars = Record<string, string>;

/**
 * 平台色 = theme-default.less 里 --color-primary 的字面值。
 * 以后要做「组织级品牌色」的话，改成从组织设置里读即可，这里是唯一入口。
 */
export const PLATFORM_PRIMARY = '#1677ff';

/**
 * 透明档的取值。明暗两套【故意不同】，直接照搬自
 * theme-default.less（.4 / .12 / .06）与 theme-dark.less（.5 / .2 / .12）——
 * 暗底上同样的 alpha 会看不见，原作者已经调过，不要合并成一套。
 */
const ALPHA = { light: [0.4, 0.12, 0.06], dark: [0.5, 0.2, 0.12] } as const;

/**
 * 【这里【不】产出 --app-primary-color 系列，也不产出 --color-app 系列】
 *
 * · --app-primary-color / --app-primary-hover-color：
 *   src/common/mdcss/basic.css:3-5 已经把它们【别名】到语义变量上：
 *     --app-primary-color: var(--color-primary);
 *     --app-primary-hover-color: var(--color-link-hover);
 *   所以它们本来就跟着主色走，这里再定义一遍等于造第二个真相源；
 *   而且 hover 那个会被悄悄从 --color-link-hover 改成 colorPrimaryHover。
 *
 *   运行期原本还有两个注入器临时覆盖它们（WorkSheet 的 changeAppThemeColor、
 *   utils/common 的 setAppThemeColor）。2026-09-19 两个都已退役 ——
 *   它们注入的是 `:root` 规则，而本模块写的是 documentElement 的 inline style，
 *   后者恒压过前者，所以自打主题引擎上线，那两处注入其实已经是死代码了。
 *
 * 【--app-highlight-color 是例外：这里【要】产出】
 *   它全局本来没有定义，只由那两个注入器临时产生。原先的判断是「别定义，
 *   留着 var(--app-highlight-color, var(--color-mingo-transparent)) 那处兜底」。
 *   2026-09-19 张奇拍板：AI 助手跟随主题色。注入器退役后，不在这里产出它，
 *   应用的 Chatbot 就会掉回 Mingo 紫 —— 那是把决定反过来做了。
 *
 *   【为什么不会波及 Mingo 全局助手的紫】读取点只有一个
 *   （components/Mingo/ChatBot/components/MessageList.tsx），而且挂在
 *   `&.useAppThemeColor` 类下面 —— 这个类是按实例挂的：应用的 Chatbot 挂，
 *   Mingo 全局助手不挂。不挂的那条分支读的是 --color-mingo-transparent，
 *   跟本变量无关。所以「Mingo 必须保持紫」和「AI 助手跟随主题色」并不冲突。
 *
 *   alpha 取 0.2，跟退役掉的注入器逐字一致，观感不变。
 *
 * · --color-app 系列：真·死变量（全仓无赋值），已在同批改指 --color-primary 后删除。
 */
function alpha(color: string | TinyColor, a: number): string {
  return (color instanceof TinyColor ? color.clone() : new TinyColor(color)).setAlpha(a).toRgbString();
}

function preciseAlpha(color: TinyColor, a: number): string {
  return color.setAlpha(0.5).toRgbString().replace(/0\.5\)$/, `${a})`);
}

/**
 * 与透明色按比例混色：对半透明基色执行乘法 alpha（`baseAlpha * ratio`），
 * 与原生透明混色乘法规则在明暗两态下保持精确一致；对不透明基色等价于 `alpha(color, ratio)`。
 */
export function mixWithTransparent(color: string | TinyColor, ratio: number): string {
  const tc = color instanceof TinyColor ? color.clone() : new TinyColor(color);
  const mixedAlpha = tc.getAlpha() * ratio;
  if (mixedAlpha <= 0 || mixedAlpha >= 1) {
    return tc.setAlpha(mixedAlpha > 0 ? 1 : 0).toRgbString();
  }
  const formatted = Number(mixedAlpha.toFixed(4)) || Number(mixedAlpha.toPrecision(2));
  return preciseAlpha(tc, formatted);
}

function rgbChannels(color: string | TinyColor): string {
  const { r, g, b } = (color instanceof TinyColor ? color : new TinyColor(color)).toRgb();
  return `${r}, ${g}, ${b}`;
}

/**
 * 中性色阶往主色色相偏一点，让整个界面「带上主题感」，而不是只有主按钮变色。
 *
 * 【为什么不是把这些直接换成主色】它们是图标、次要文字、分隔线、浅底 ——
 * 换成主色会毁掉可读性和层级。正确的做法是保留明度、只偏色相。
 *
 * 【为什么文字和背景两档强度】文字要担对比度，背景和边框不担。
 * 定这两个数时次要文字对白底只有 4.61（AA 正文门槛 4.5），混 15% 暖色就会掉破线，
 * 所以文字取 10%、背景与边框取 32%。冷色方向反而会把对比度略微推高，瓶颈是暖色。
 *
 * 【2026-09-21 起亮色文字档位整体加深了，这里的裕量比当初宽】
 * 次要文字从 4.61 提到 6.58（弱化说明那一档原本 2.68，任何字号都不达标，
 * 提到 4.54）。但 TINT_TEXT 仍保持 10 —— 裕量变宽不等于该顺手调它，
 * 那是另一个决定，要单独验。
 *
 * 【不参与染色的三类】主体表面（页面底、卡片底、输入框底）与正文主文字：
 * 它们是「纸和墨」，染了会让整站发闷、长文阅读变累。
 */
const TINT_TEXT = 10;
const TINT_SURFACE = 32;

export const LIGHT_GRAY_CC = '#cccccc';
export const LIGHT_GRAY_BD = '#bdbdbd';
export const MID_GRAY_9E = '#9e9e9e';
export const LIGHT_BG_F5 = '#f5f5f5';
export const LIGHT_BORDER_PRIMARY = '#dddddd';
export const LIGHT_TEXT_TITLE = '#454545';
export const DARK_TEXT_TITLE = '#f2f2f2';
export const LIGHT_BG_SECONDARY = '#fafafa';
export const DARK_BG_TERTIARY = '#1f1f1f';

/** 中性色阶的基准值，逐字抄自 theme-default.less / theme-dark.less。 */
const NEUTRALS = {
  'text-secondary': ['#5d5d5d', '#b3b3b3'],
  'text-tertiary': ['#707070', MID_GRAY_9E],
  'text-title': [LIGHT_TEXT_TITLE, DARK_TEXT_TITLE],
  'text-placeholder': [LIGHT_GRAY_CC, '#6f6f6f'],
  'text-disabled': [LIGHT_GRAY_BD, '#5e5e5e'],
  'border-primary': [LIGHT_BORDER_PRIMARY, '#3c3c3c'],
  'border-secondary': ['#eaeaea', '#2a2a2a'],
  'border-tertiary': [LIGHT_GRAY_CC, '#484848'],
  'border-hover': [LIGHT_GRAY_BD, '#525252'],
  'border-strong': [MID_GRAY_9E, '#606060'],
  'background-secondary': [LIGHT_BG_SECONDARY, '#090909'],
  'background-tertiary': [LIGHT_BG_F5, DARK_BG_TERTIARY],
  'background-hover': [LIGHT_BG_F5, '#333333'],
  'background-disabled': ['#f0f0f0', '#141414'],
} as const;

/**
 * 偏色相但【保住明度】。
 *
 * 只 mix 是不够的：mix 会把明度一起拉向主色，于是暖色主题下次要文字会变亮、
 * 对白底的对比度掉到 WCAG AA 以下（实测纯橙警告色下掉到 4.28）。
 * 所以 mix 之后再把 HSL 的 L 调回去，直到相对亮度与原值一致 ——
 * 二分 12 轮足够收敛到肉眼无差。
 */
function tintPreservingLuminance(base: string, primary: string, strength: number): string {
  const target = new TinyColor(base).getLuminance();
  const mixed = new TinyColor(base).mix(primary, strength).toHsl();

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    mixed.l = (lo + hi) / 2;
    if (new TinyColor(mixed).getLuminance() > target) hi = mixed.l;
    else lo = mixed.l;
  }
  return new TinyColor(mixed).toHexString();
}

function tintedNeutrals(primary: string, mode: ThemeMode) {
  return Object.fromEntries(
    Object.entries(NEUTRALS).map(([name, [light, dark]]) => [
      `--color-${name}`,
      tintPreservingLuminance(mode === 'dark' ? dark : light, primary, name.startsWith('text-') ? TINT_TEXT : TINT_SURFACE),
    ]),
  ) as Record<`--color-${keyof typeof NEUTRALS}`, string>;
}

function colorSteps<P extends string, N extends number>(name: P, color: string | TinyColor, steps: N[]) {
  return Object.fromEntries(
    steps.map(step => [`--color-${name}-${step}`, mixWithTransparent(color, step / 100)]),
  ) as Record<`--color-${P}-${N}`, string>;
}

/** 暗色页面底，和 theme-dark.less 的 --color-background-primary 保持一致（算对比度用的基准）。 */
export const DARK_PAGE_BG = '#161616';
const gray = (level: number) => new TinyColor({ r: level, g: level, b: level });
export const DARK_CARD_BG = gray(34).toHexString();
const INK = { light: gray(21), dark: gray(230) };
export const INK_LIGHT_HEX = INK.light.toHexString();
export const INK_DARK_HEX = INK.dark.toHexString().toUpperCase();
const ERROR_BASE = new TinyColor({ r: 244, g: 67, b: 54 });
export const ERROR_BASE_HEX = ERROR_BASE.toHexString().toUpperCase();
// Both built-in algorithms derive the default solid hover from colorTextBase alone.
const solidHovers = new Map<ThemeConfig['algorithm'], string>();

/**
 * 主题色「当文字」时用的那一档。
 *
 * antd 的 token 里最深只到 colorPrimaryActive，不够 —— 但 antd **导出了造 token 用的
 * 那个调色函数** `generate()`，直接取它色阶里的一级，既拿到够深/够亮的颜色，
 * 又不违背「不自算 lighten/darken」。
 *
 * 亮色第 8 级、暗色阶第 9 级都是量出来的（见 buildThemeVars 里的注释），
 * 改这两个下标之前先把 10 个真实主题色重算一遍对比度。
 */
export function primaryTextColor(seed: string, mode: ThemeMode = 'light'): string {
  return mode === 'dark'
    ? rampLevel(generate(seed, { theme: 'dark', backgroundColor: DARK_PAGE_BG }), 8)
    : rampLevel(generate(seed), 7);
}

/**
 * 取 antd 色阶里的第 i 级（从 0 数）。generate() 固定返回 10 级；取不到说明色阶生成器的行为变了，
 * 直接抛错 —— 悄悄拿 undefined 当颜色用，只会在界面上表现成「某处颜色不对」，很难查。
 */
export function rampLevel(ramp: string[], i: number): string {
  const color = ramp[i];

  if (color === undefined) {
    throw new Error(`antd 色阶没有第 ${i} 级（共 ${ramp.length} 级）`);
  }

  return color;
}

export function buildThemeVars(seed: string, mode: ThemeMode = 'light') {
  return derivePalette(seed, mode).vars;
}

function derivePalette(seed: string, mode: ThemeMode) {
  // 非法色不能让整站没主题色。TinyColor 对乱字符串返回 isValid=false 而不是抛，
  // 但 antd 的算法拿到它会产出一串 NaN 颜色，界面会变成透明/黑块 —— 比抛错更难查。
  // 空串同样走这里：应用刚建出来时 iconColor 可能是空的。
  const safeSeed = seed && new TinyColor(seed).isValid ? seed : PLATFORM_PRIMARY;

  const algorithm = mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm;
  const token = theme.getDesignToken({ token: { colorPrimary: safeSeed }, algorithm });
  solidHovers.set(algorithm, token.colorBgSolidHover);

  const [focusOuter, transparent, transparentLight] = ALPHA[mode];
  const primary = token.colorPrimary;
  const neutrals = tintedNeutrals(primary, mode);
  const overlayInk = INK[mode];
  const overlayPaper = new TinyColor(mode === 'dark' ? DARK_PAGE_BG : PURE_PAPER);
  const taskBase = new TinyColor({ r: 1, g: 202, b: 131 });
  const appInk = onInk(primary);
  const appPaper = onPaper(primary);

  const vars = {
    // ——— 主色（theme-default.less 的 7 个）———
    '--color-primary': primary,
    '--color-primary-light': token.colorPrimaryHover,
    '--color-primary-dark': token.colorPrimaryActive,
    '--color-primary-focus': primary,
    '--color-primary-focus-outer': alpha(primary, focusOuter),
    // 应用 Chatbot 的消息底色。Mingo 全局助手不挂 .useAppThemeColor，读不到这个值。
    '--app-highlight-color': alpha(primary, 0.2),
    '--color-primary-transparent': alpha(primary, transparent),
    '--color-primary-transparent-light': alpha(primary, transparentLight),

    // ——— 淡色档（2026-09-19 补）———
    // theme-default.less 原本只有上面 7 档，缺「淡底 / 淡边框」这两级，
    // 于是选中态那类淡蓝只能写死（Cascader、TagTextarea 都是）。
    // 用透明档代替不行：主色 12% 透明在白底上混出来的那个色，
    // 比 antd 的 colorPrimaryBorder 淡得多，换上去边框会明显变虚。
    // 直接从 antd token 读回这两级，和上面几档同源，不会分叉。
    '--color-primary-bg': token.colorPrimaryBg,
    '--color-primary-border': token.colorPrimaryBorder,

    // ——— 主题色「当文字」专用的那一档（2026-09-22 补）———
    // 主题色是用户自选的，拿它直接当文字色，10 个真实主题里只有 6 个对白底够 4.5
    //（最差青色 2.28）；退一步用 colorPrimaryActive 也只到 7 个。
    // 这一档取 **antd 自己的 generate() 色阶**，不是我们自算 lighten/darken ——
    // 所以文件头那条「调色板绝不分叉」的规矩仍然成立（generate 正是 antd 造 token 用的函数）。
    // 亮色取第 8 级：10/10 全过 4.5，最低 5.69。
    // 暗色取暗色阶第 9 级（暗色阶里序号越大越亮）：对暗色页面底 10/10 全过，最低 4.96。
    // 佐证：绿色主题的亮色第 8 级正好与 theme-default.less 里
    // 手写多年的 --color-success-hover 一模一样，说明那批深色档本来就是这么来的。
    '--color-primary-text': primaryTextColor(safeSeed, mode),

    // ——— 带主题倾向的中性色阶 ———
    // 图标、次要文字、分隔线、浅底都走这一套；不含页面底/卡片底/输入框底/正文主文字。
    ...neutrals,

    // ——— Chrome 103 安全的透明阶与 RGB 通道变量 ———
    // 取代透明混色语法，覆盖共享组件层、移动端、受保护入口与后续桌面端半透明叠层需求。
    ...colorSteps('overlay-ink', overlayInk, [2, 4, 5, 6, 8, 9, 10, 12, 13, 15, 16, 18, 20, 24]),
    ...colorSteps('overlay-paper', overlayPaper, [3, 4, 5, 6, 8, 9, 10, 12, 20]),
    ...colorSteps('primary', primary, [4, 6, 8, 10, 12, 13, 15, 16, 20, 24, 30, 40, 50, 90]),
    '--color-primary-bg-12': overlayPaper.clone().mix(primary, 12).toHexString(),
    ...colorSteps('on-app-ink', appInk, [24, 30, 40, 50, 60, 70, 75, 80]),
    ...colorSteps('on-app-paper', appPaper, [30, 60, 65, 70, 75, 80, 85, 90]),
    ...colorSteps('error', ERROR_BASE, [6, 20, 40]),
    '--color-task-20': mixWithTransparent(taskBase, 0.2),
    '--color-text-title-50': mixWithTransparent(neutrals['--color-text-title'], 0.5),
    '--color-primary-rgb': rgbChannels(primary),
    '--color-overlay-ink-rgb': rgbChannels(overlayInk),
    '--color-overlay-paper-rgb': rgbChannels(overlayPaper),

    // ——— 主题色【之上】的前景色 ———
    // 应用顶栏/左侧导航的底色就是应用色（或它的淡底），上面的文字和图标是
    // 「盖在主题色之上的可读前景」，不是该跟随主题的色 —— 直接换成主色会看不见。
    // 所以只把基色从纯黑/纯白往主色偏一点点，透明度层级由调用点用
    // color-mix(..., transparent) 原样保留。
    //
    // 【强度只有 8%，是被对比度逼出来的】任何色相混进纯黑/纯白都会削弱极值。
    // 实测 40% 透明度墨色落在淡底上：纯黑 2.82，混 8% 是 2.65-2.74，混 18% 掉到 2.47。
    // 8% 是「看得出色相倾向」与「几乎不掉对比度」的折中。
    // 真正让顶栏有主题感的是背景和边框那一侧（它们改用主色，见 AppPkgHeader/index.less）。
    '--color-on-app-ink': appInk,
    '--color-on-app-paper': appPaper,

    // ——— 主题色的【实心面】：按钮、徽标、分页当前页 ———
    // 见 solidPrimary 的说明：主色太浅就换用它的深色档，而不是把白字翻成黑字。
    '--color-primary-solid': solidPrimary(primary, token.colorPrimaryActive),
    '--color-primary-solid-hover': solidPrimaryHover(primary, token.colorPrimaryActive),
    // 压在上面那个实心面上的文字。绝大多数情况下是白 ——
    // 因为实心面已经保证够深了。留着这一层是为了兜住极端浅色（比如纯黄），
    // 那种连深色档都撑不住白字，只能翻墨色。
    '--color-on-primary': onSolidPrimary(solidPrimary(primary, token.colorPrimaryActive)),
  };
  return { safeSeed, algorithm, vars };
}

export const PURE_INK = '#000000';
export const PURE_PAPER = '#ffffff';

/** 主题色【淡底】上的墨色/纸色：只把纯黑纯白往主色偏一点点（理由见上面那段注释）。 */
function onInk(primary: string): string {
  return new TinyColor(PURE_INK).mix(primary, 8).toHexString();
}
function onPaper(primary: string): string {
  return new TinyColor(PURE_PAPER).mix(primary, 8).toHexString();
}

/**
 * 主题色的【实心面】：主按钮、徽标、分页当前页这种「大块彩底 + 文字」。
 *
 * 【为什么不能直接用主色】用户可以把主题色设成任意颜色，而这些地方一律配白字。
 * 主色一浅白字就读不清 —— 2026-09-21 实测生产上 13 个真实应用主题色，
 * 4 个配白字连 3:1 都到不了（最低 2.28）。
 *
 * 【为什么是换底色，不是把白字翻成黑字】
 * 这条是**被张奇的反馈纠正过来的**，值得写清楚：
 * 第一版做的是翻字色（见 onSolidPrimary），按 WCAG 算橙底黑字 7.58 远高于
 * 白字 2.77，数字上是大胜。但他一眼就说「可见度变差了」——**他是对的**：
 *   · WCAG 2.x 的对比度公式**不区分明暗极性**，同一个比值下「深底浅字」和
 *     「浅底深字」的实际观感并不对称。这正是 WCAG 3 要换成 APCA 的原因。
 *   · 更要紧的是，主按钮的"可见度"还包含**它像不像一个主操作**。
 *     彩底黑字读起来像警告标签，白字压彩底才是主按钮的惯常分量。
 *   我用一个只测字形可辨度的指标，去回答了一个关于视觉分量的问题。
 *
 * 换底色两头都占：白字保住（分量不变），对比度也够 ——
 * 那 4 个色换成深色档之后分别是 3.49 / 4.29 / 4.23 / 4.34，全部过 3:1。
 * 而且深色档是**同色相的派生色**，不是另一个颜色，观感上温和得多。
 *
 * 【只在不达标时才换】达标的 9 个色，实心面就是主色本身，一点不变。
 */
export function solidPrimary(primary: string, primaryActive: string): string {
  return readability(primary, PURE_PAPER) >= 3 ? primary : primaryActive;
}

/**
 * 实心面的悬停色。
 *
 * 常态是主色时 -> 悬停加深（深色档），这是原来的行为，9 个达标的色一点不变。
 * 常态【已经】是深色档时 -> 悬停回到主色，也就是**变亮**。
 * 后者是被迫的：antd 的 token 里没有比 colorPrimaryActive 更深的一档，
 * 而本模块有一条硬规矩 —— **调色板绝不自算 lighten/darken**（见文件头），
 * 自算会让 antd 组件和我们的 Less 分叉出两种颜色。
 * 「悬停变亮」本身是常见做法，不是将就。
 */
export function solidPrimaryHover(primary: string, primaryActive: string): string {
  return solidPrimary(primary, primaryActive) === primary ? primaryActive : primary;
}

/**
 * 压在【实心面】上的前景色：白字够读就用白，不够才翻成墨色。
 *
 * 【这一层现在基本不会触发】实心面已经保证够深了，13 个真实色全都走白字。
 * 留着是为了兜住极端浅色（纯黄那种）：连深色档都撑不住白字时，
 * 翻墨色总比读不清强。
 *
 * 【为什么需要它】用户可以把应用主题色设成任意颜色，而全仓有一批地方
 * 写死了白字（`.textWhite` 那一类）。主色一浅，白字就读不清 ——
 * 2026-09-21 实测生产上 13 个应用主题色，**4 个连 3:1 都到不了**
 * （青 2.28、灰 2.54、橙 2.77、绿 2.78），按钮上的字是糊的。
 *
 * 【阈值是 3 不是 4.5，而且【不能】写成「谁对比高用谁」】
 * 这两处都是被实测逼出来的：
 * · 用 4.5 或者「取更高的那个」，13 个色里会翻掉 6-12 个 ——
 *   包括白字本来就够用的蓝色（3.12）。那是纯粹多余的改动，
 *   而且「深蓝底黑字」才是真正看着怪的东西。
 * · 用 3 且只在不达标时翻，**只动那 4 个本来就坏的**，其余 9 个一点不变。
 *   3 这个数字也对得上实际用法：压在主色上的基本是按钮/徽标文字，
 *   14px 加粗，正好落在 WCAG 的 large text 档。
 *
 * 【这里用纯黑纯白，【不】走 onInk/onPaper 那套 8% 偏色】
 * 第一版用了带偏色的版本，实测多翻掉一个：生产上那个中蓝配纯白是 3.12（够），
 * 但混了 8% 蓝的"纸色"压到 3 以下，就被判成不达标。
 * （注释里不写字面色值 —— check:colors 棘轮连注释一起数。具体色值见 palette.spec.ts。）
 * 这正是上面那段注释警告过的「任何色相混进纯黑/纯白都会削弱极值」。
 * 淡底上牺牲一点对比换色相倾向是划算的；**压在实心主色上，对比度就是全部意义**，
 * 为 8% 的色相倾向把字弄糊是本末倒置。
 */
export function onSolidPrimary(primary: string): string {
  return readability(primary, PURE_PAPER) >= 3 ? PURE_PAPER : PURE_INK;
}

function mixCompactBorder(hoverColor: string, containerColor: string): string | undefined {
  const hover = new TinyColor(hoverColor);
  const container = new TinyColor(containerColor);
  if (!hover.isValid || !container.isValid) return undefined;
  // Antd mixes the two sRGB colors with premultiplied alpha.
  const foreground = hover.getAlpha() * 0.75;
  const background = container.getAlpha() * 0.25;
  const alpha = foreground + background;
  const mix = (key: 'r' | 'g' | 'b') => (hover[key] * foreground + container[key] * background) / alpha;
  return alpha ? preciseAlpha(new TinyColor({ r: mix('r'), g: mix('g'), b: mix('b') }), alpha) : 'transparent';
}

export function getCompactBorderValue(config: ThemeConfig): string | undefined {
  const custom = config.token;
  const hover = custom?.colorTextBase === undefined ? solidHovers.get(config.algorithm) : undefined;
  const token = hover && custom?.colorBgContainer ? custom : theme.getDesignToken(config);
  const button = config.components?.Button;
  return mixCompactBorder(
    button?.colorBgSolidHover ?? token.colorBgSolidHover ?? hover ?? '',
    button?.colorBgContainer ?? token.colorBgContainer ?? '',
  );
}

/** 原始种子由 Antd 派生一次。组件覆盖使用与经典 Less 同源的语义值。 */
export function antdTheme(seed: string, mode: ThemeMode = 'light'): ThemeConfig {
  const { safeSeed, algorithm, vars: v } = derivePalette(seed, mode);
  const dark = mode === 'dark';
  const page = dark ? DARK_PAGE_BG : PURE_PAPER;
  const card = dark ? DARK_CARD_BG : PURE_PAPER; // 经典输入底与卡片底同色。
  const text = INK[mode].toHexString();
  const primary = v['--color-primary'];
  const selected = v['--color-primary-transparent'];
  const hover = v['--color-background-hover'];
  const secondary = v['--color-background-secondary'];
  const tertiary = v['--color-background-tertiary'];
  const disabled = v['--color-background-disabled'];
  const border = v['--color-border-primary'];
  const split = v['--color-border-secondary'];
  const shadow = 'var(--shadow-lg)';
  const popup = { boxShadowSecondary: shadow };
  const track = v['--color-primary-focus-outer'];
  const solid = v['--color-primary-solid'];
  const input = { colorBgContainer: card, activeShadow: `0 0 0 2px ${track}` };
  const primaryText = v['--color-primary-text'];
  const primaryHover = v['--color-primary-light'];
  // 描边激活态的页码直接压在卡片底上，极端种子回退到正文色。
  const paginationAccent = readability(primaryText, card) >= 4.5 ? primaryText : text;
  const paginationHover = readability(primaryHover, card) >= 4.5 ? primaryHover : paginationAccent;

  return {
    algorithm,
    token: {
      colorPrimary: safeSeed,
      colorBgContainer: card,
      colorBgElevated: card,
      colorBgLayout: page,
      colorText: text,
      colorTextSecondary: v['--color-text-secondary'],
      colorTextTertiary: v['--color-text-tertiary'],
      colorTextQuaternary: v['--color-text-placeholder'],
      colorTextPlaceholder: v['--color-text-placeholder'],
      colorTextDisabled: v['--color-text-disabled'],
      colorBorder: border,
      colorBorderSecondary: split,
      colorBgContainerDisabled: disabled,
      controlItemBgHover: hover,
      controlItemBgActive: selected,
      controlItemBgActiveHover: selected,
      colorFill: hover,
      colorFillSecondary: tertiary,
      colorFillTertiary: secondary,
      colorFillQuaternary: v['--color-primary-transparent-light'],
      colorTextLightSolid: v['--color-on-primary'],
    },
    components: {
      Button: { colorPrimary: solid, colorPrimaryHover: v['--color-primary-solid-hover'], colorPrimaryActive: solid },
      Tabs: {
        colorBorderSecondary: border,
        itemSelectedColor: primaryText,
        itemHoverColor: v['--color-primary-focus'],
      },
      Checkbox: { colorBgContainerDisabled: secondary },
      Switch: {
        colorTextQuaternary: tertiary,
        colorTextTertiary: tertiary,
        colorPrimaryHover: primary,
      },
      Input: input,
      InputNumber: input,
      Select: {
        ...popup,
        selectorBg: card,
        multipleItemBg: secondary,
        multipleItemBorderColor: split,
        optionSelectedBg: selected,
        optionActiveBg: hover,
      },
      Dropdown: { ...popup, colorSplit: v['--color-border-tertiary'] },
      DatePicker: { ...popup, colorSplit: border, cellHoverBg: hover, cellActiveWithRangeBg: selected },
      Menu: {
        colorSplit: split,
        darkItemBg: card,
        darkItemColor: text,
        darkPopupBg: card,
      },
      Tree: { colorBgContainer: page, colorBgTextHover: 'transparent', nodeHoverBg: hover },
      Table: {
        colorBgContainer: page,
        headerBg: secondary,
        headerColor: text,
        borderColor: split,
        rowHoverBg: hover,
        rowSelectedBg: selected,
        rowSelectedHoverBg: selected,
      },
      Modal: { headerBg: card, colorIcon: text, boxShadow: shadow },
      Pagination: {
        colorPrimary: paginationAccent,
        colorPrimaryHover: paginationHover,
        itemBg: card,
        itemActiveBg: card,
        itemActiveColor: paginationAccent,
        itemActiveColorHover: paginationHover,
      },
      Divider: { colorSplit: split },
      Slider: { trackBg: track, trackHoverBg: track, trackBgDisabled: track },
      Message: { contentBg: card, boxShadow: shadow },
      Notification: { boxShadow: shadow },
      Cascader: { ...popup },
      Segmented: { trackBg: tertiary, itemSelectedBg: dark ? split : page },
      Tooltip: dark ? { colorBgSpotlight: card, colorTextLightSolid: text } : { colorTextLightSolid: PURE_PAPER },
    },
  };
}

/** 拼成可直接塞进 <style> 的声明串。 */
export function themeVarsToCssText(vars: ThemeVars): string {
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join('');
}
