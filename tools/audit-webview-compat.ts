/**
 * Chrome 103 WebView 兼容及桌面现代化边界门禁。
 *
 * 默认检查源码业务混色和受保护入口，产物存在时同时执行核心 CSS 和三端直连预算。
 * --dist-core 检查核心 CSS、受保护入口的直接样式表、产物 CSS 嵌套和业务混色。
 * --dist 完整检查产物 CSS，并报告已核对的上游 CKEditor 选择器。
 */
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const { createHash }: typeof import('node:crypto') = require('node:crypto');

interface Issue {
  filename: string;
  message: string;
  line?: number;
  snippet?: string;
}

interface Result {
  fileCount: number;
  issues: Issue[];
  desktopEntrySize?: string;
  protectedEntrySizes?: Record<string, string>;
  upstreamCkeditorSelectors?: number;
}

const REQUIRED_ENTRIES = [
  'mobile.html',
  'mobileChart.html',
  'mobileFlowChart.html',
  'mobileGunter.html',
  'mobileLog.html',
  'nativeEmbedCustomWidget.html',
  'viewembed.html',
  'custompageembed.html',
  'chartembed.html',
  'chatbotembed.html',
  'recordshare.html',
  'workflowrecordshare.html',
  'custompageshare.html',
  'viewshare.html',
  'publicQuery.html',
  'publicworksheet.html',
  'chatbotshare.html',
  'calendar-share.html',
  'mingoshare.html',
  'statisticschartshare.html',
  'kcshare.html',
  'kcsharefolder.html',
  'excelfile.html',
  'portalLogin.html',
  'portalFindPassWord.html',
  'privacyOrAgreen.html',
  'recordfileupload.html',
];
const DESKTOP_MARKER = /desktopModern|desktop-modern|__PD_(?:SYNC_)?DESKTOP_[\w-]*|data-pd-desktop/i;
const DESKTOP_IMPORT = /(?:^|[\\/])(?:desktopModern|desktop-modern)(?=$|[\\/.?#])/i;
const DESKTOP_TEMPLATE = 'index.html';
const DESKTOP_ENTRY_KEY = /^index-[0-9a-f]+$/;
const DESKTOP_STARTUP_VALUE = /(?:^|[^\w-])data-pd-desktop(?![\w-])/;
const MIN_DESKTOP_JS_BYTES = 500;
const KIB = 1024;
// Wave 13 联合 release/publish 产物按 HTML 直接引用逐文件统计 gzip，JS 含静态语言脚本。
// 各入口预算取实测 102% 向下取整，并以 Wave 12 上限封顶。
const ENTRY_BUDGET_BYTES = {
  'index.html': { js: 695_058, css: 64_664 },
  'mobile.html': { js: 548_538, css: 35_695 },
  'publicworksheet.html': { js: 469_020, css: 35_653 },
} as const;
type EntryBudget = Readonly<{ js: number; css: number }>;
const PROTECTED_ENTRY_BUDGETS = new Map<string, EntryBudget>([
  ['mobile.html', ENTRY_BUDGET_BYTES['mobile.html']],
  ['publicworksheet.html', ENTRY_BUDGET_BYTES['publicworksheet.html']],
]);
// 三个编译目录内是字节相同的 CKEditor 上游 CSS。只接受该文件已有的 14 条 :has。
const CKEDITOR_CSS_COMPAT_SHA256 = 'e7cee134df2e78a95a371d1c22931f52fc04f5e6162fabc8c05c1e46522a5799';
const CKEDITOR_NORMALIZED_CSS_SHA256 = '2268efafe90731c9c599c217877217b3faa6b6142450d442410ab0cc3b254077';
const CKEDITOR_HAS_LIMIT = 14;
// FullCalendar 的上游主题含一对互补的 @supports，保留 Chrome 103 的伪元素回退。
const CALENDAR_COLOR_MIX_WITH_FALLBACK =
  '@supports (color:color-mix(in lab,red,red)){.fc-classic-hsC{background-color:color-mix(in oklab,var(--fc-event-color) var(--fc-classic-background-event-opacity),transparent)}}' +
  '@supports not (color:color-mix(in lab,red,red)){.fc-classic-hsC{isolation:isolate;position:relative}.fc-classic-hsC:before{background-color:var(--fc-event-color);content:"";inset:0;opacity:var(--fc-classic-background-event-opacity);position:absolute;z-index:-1}}';
const COLOR_MIX_COMPAT_PROBE = 'color-mix(in srgb, red 50%, blue)';
const JAVASCRIPT_MIME =
  /^(?:application\/(?:x-)?(?:ecmascript|javascript)|text\/(?:(?:x-)?(?:ecmascript|javascript)|javascript1\.[0-5]|jscript|livescript))$/i;
const ASSET_ORIGIN = 'https://build.invalid';
const DIST_VARIANTS = ['', 'single', 'singleExtractModules'];

const CSS_STRING = String.raw`"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'`;
const CSS_URL = String.raw`(?<![\w-])url\(\s*(?:${CSS_STRING}|(?:\\[\s\S]|[^"'()\\])*)\)`;
const CSS_ESCAPE = String.raw`\\(?:[0-9a-f]{1,6}(?:\r\n|[ \t\r\n\f])?|[^\r\n\f0-9a-f])`;
const CSS_TOKENS = String.raw`${CSS_URL}|${CSS_STRING}|/\*[\s\S]*?(?:\*/|$)|${CSS_ESCAPE}`;
const CSS_COLOR = String.raw`(?<![\w\u0080-\uFFFF-])(?:color-mix|oklch|oklab|color|light-dark)\(`;
const COLOR_MIX_CALL = /(?<![\w\u0080-\uFFFF-])color-mix\s*\(/gi;
const DYNAMIC_VIEWPORT = /(?<![\w.-])(\d+(?:\.\d+)?)(?:dv|sv|lv)([hw])\b/gi;
const INDIVIDUAL_TRANSFORM = /^(?:translate|scale|rotate)$/;
const MEDIA_RANGE = /\([^()]*?(?:<=?|>=?|=)[^()]*?\)/;
const CHROME_103_CSS = /(?:light-dark|oklch|oklab)\(|:has\(|@container\b|@media[^{};]*[<>=]|\b(?:translate|scale|rotate|backdrop-filter)\s*:|(?:dv|sv|lv)[hw]\b/i;
const CSS_FEATURE = new RegExp(
  String.raw`${CSS_COLOR}|:has\(|(?<![\w\u0080-\uFFFF-])@property(?![\w\u0080-\uFFFF-])`,
  'gi',
);

function cssTokens(less: boolean) {
  return new RegExp(less ? String.raw`${CSS_TOKENS}|//[^\r\n]*` : CSS_TOKENS, 'giu');
}

/** 遮住注释和可选的值，保持原始偏移供 @import 提取使用。 */
function maskCss(css: string, less: boolean, keepValues = false): string {
  return css.replace(cssTokens(less), value => {
    if (value.startsWith('\\')) return value;
    if (keepValues && !value.startsWith('/*') && !value.startsWith('//')) return value;
    return value.replace(/[^\r\n]/g, ' ');
  });
}

function decodeCssEscape(value: string): string {
  const hex = /^\\([0-9a-f]{1,6})/i.exec(value)?.[1];
  if (!hex) return value.slice(1);
  const codePoint = Number.parseInt(hex, 16);
  if (!codePoint || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) return '\ufffd';
  return String.fromCodePoint(codePoint);
}

function prepareCss(css: string, less: boolean) {
  // 转义可消费跨行的空白。保留偏移变化点，将诊断定位回原始文本。
  const shifts: Array<{ end: number; removed: number }> = [];
  let removed = 0;
  const syntax = css.replace(cssTokens(less), (value, offset: number) => {
    if (!value.startsWith('\\')) return value.replace(/[^\r\n]/g, ' ');
    const decoded = decodeCssEscape(value);
    // 转义的括号、大括号与分号仍属于标识符，不能作为语法分隔符。
    const replacement = /[()[\]{};]/.test(decoded) ? '\ufffd' : decoded;
    const end = offset - removed + replacement.length;
    removed += value.length - replacement.length;
    shifts.push({ end, removed });
    return replacement;
  });
  function originalOffset(offset: number) {
    let lo = 0;
    let hi = shifts.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (shifts[mid].end <= offset) lo = mid + 1;
      else hi = mid;
    }
    return offset + (shifts[lo - 1]?.removed ?? 0);
  }
  return { syntax, originalOffset };
}

/** or 的每个分支都必须保证该特性支持，not 分支不能作为正向检测。 */
function supportedFeatures(condition: string): Set<string> {
  condition = condition.trim();
  if (/^not\b/i.test(condition)) return new Set();

  let depth = 0;
  let start = 0;
  let firstClose: number | undefined;
  let hasOr = false;
  const clauses: Set<string>[] = [];
  for (const token of condition.matchAll(/\(|\)|\s+(and|or)\s+/gi)) {
    if (token[0] === '(') depth++;
    else if (token[0] === ')') {
      if (--depth === 0) firstClose ??= token.index;
    } else if (depth === 0) {
      clauses.push(supportedFeatures(condition.slice(start, token.index)));
      start = token.index + token[0].length;
      hasOr ||= token[1].toLowerCase() === 'or';
    }
  }
  if (clauses.length) {
    clauses.push(supportedFeatures(condition.slice(start)));
    if (hasOr) return new Set([...clauses[0]].filter(feature => clauses.every(clause => clause.has(feature))));
    return new Set(clauses.flatMap(clause => [...clause]));
  }

  const atRule = /^(?:@property|at-rule\(\s*(@property|@container)\s*\))$/i.exec(condition);
  if (atRule) return new Set([(atRule[1] ?? '@property').toLowerCase()]);
  if (firstClose !== condition.length - 1 || depth !== 0) return new Set();
  if (/^selector\([\s\S]*:has\(/i.test(condition)) return new Set([':has']);

  if (condition.startsWith('(')) {
    const inside = condition.slice(1, -1).trim();
    const declaration = /^(?!--)([\w-]+)\s*:\s*([\s\S]+)$/.exec(inside);
    if (declaration) {
      // 变量替换可让浏览器延迟验证整个声明，无法借此证明颜色函数受支持。
      const [, property, value] = declaration;
      if (/(?<![\w-])(?:var|env)\(/i.test(value)) return new Set();
      const features = new Set(
        Array.from(value.matchAll(new RegExp(CSS_COLOR, 'gi')), match => match[0].slice(0, -1).toLowerCase()),
      );
      if (INDIVIDUAL_TRANSFORM.test(property.toLowerCase())) features.add(property.toLowerCase());
      if (property.toLowerCase() === 'container-type' && /^(?:inline-size|size)$/i.test(value.trim())) {
        features.add('@container');
      }
      for (const match of value.matchAll(DYNAMIC_VIEWPORT)) features.add(match[0].toLowerCase());
      return features;
    }
    return supportedFeatures(inside);
  }
  return new Set();
}

function lineLocator(text: string): (offset: number) => number {
  const starts = [0];
  for (const end of text.matchAll(/\r\n|[\r\n]/g)) starts.push(end.index + end[0].length);
  return offset => {
    let lo = 0;
    let hi = starts.length;
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (starts[mid] <= offset) lo = mid;
      else hi = mid;
    }
    return lo + 1;
  };
}

interface CssBlock {
  insideSelector: boolean;
  keyframes: boolean;
  customPropertyValue: boolean;
  features: ReadonlySet<string>;
  declarations: Map<string, Set<string>>;
  scope: string;
  negativeTransform: string | undefined;
}

function checkCssTextCompat(
  css: string,
  filename: string,
  mode: 'full' | 'nesting' | 'color-mix-only' | 'chrome103' = 'full',
  colorMixRatchet?: 'source' | 'dist',
): Issue[] {
  const less = path.extname(filename).toLowerCase() === '.less' || mode === 'chrome103';
  const checkFeatures = mode === 'full';
  const checkSelectedFeatures = mode === 'color-mix-only' || mode === 'chrome103';
  const { syntax, originalOffset } = prepareCss(css, less);
  const checkChrome103 = CHROME_103_CSS.test(syntax);
  const issues: Issue[] = [];
  let lineAt: ReturnType<typeof lineLocator>;
  const blocks: CssBlock[] = [];
  const noFeatures = new Set<string>();
  const transformFallbacks = new Map<string, Set<string>>();
  const pendingTransforms: Array<{ offset: number; scope: string; property: string }> = [];
  let parens = 0;
  let brackets = 0;
  let start = 0;

  function report(offset: number, message: string) {
    lineAt ??= lineLocator(css);
    const sourceOffset = originalOffset(offset);
    issues.push({
      filename,
      line: lineAt(sourceOffset),
      message,
      snippet: css.slice(sourceOffset, sourceOffset + 100).split(/[\r\n]/)[0],
    });
  }

  function inspect(statement: string, parent: CssBlock | undefined) {
    for (const match of statement.matchAll(CSS_FEATURE)) {
      const feature = match[0].replace(/\($/, '').toLowerCase();
      if (!checkFeatures && ![':has', 'light-dark', 'oklch', 'oklab'].includes(feature)) continue;
      if (less && feature === '@property') continue;
      if (colorMixRatchet && feature === 'color-mix') continue;
      if (!parent?.features.has(feature)) report(start + match.index, `${match[0]} 缺少 @supports 特性保护`);
    }
  }

  function inspectDeclaration(statement: string, parent: CssBlock | undefined) {
    if (!checkChrome103 || !parent || parent.customPropertyValue) return;
    const match = /^\s*((?:--)?[\w-]+)\s*:\s*([\s\S]+)$/.exec(statement);
    if (!match) return;
    const [, name, rawValue] = match;
    const property = name.toLowerCase();
    const value = rawValue.toLowerCase().replace(/\s+/g, '').replace(/!important$/, '');
    const offset = start + statement.indexOf(name);
    if (mode !== 'nesting' && property === 'backdrop-filter') {
      const declaration = rawValue.replace(/\s+/g, '');
      if (!parent.declarations.get('-webkit-backdrop-filter')?.has(declaration)) {
        report(offset, 'backdrop-filter 缺少同值的前置 -webkit-backdrop-filter');
      }
    }
    if (INDIVIDUAL_TRANSFORM.test(property) && !parent.features.has(property)) {
      const fallback = new RegExp(`(?:^|\\))${property}(?:[xyz]|3d)?\\(`, 'i');
      if (![...(parent.declarations.get('transform') ?? [])].some(transform => fallback.test(transform))) {
        pendingTransforms.push({ offset, scope: parent.scope, property });
      }
    }
    if (property === 'transform' && parent.negativeTransform) {
      const feature = parent.negativeTransform;
      if (new RegExp(`(?:^|\\))${feature}(?:[xyz]|3d)?\\(`).test(value)) {
        const fallback = transformFallbacks.get(parent.scope) ?? new Set<string>();
        fallback.add(feature);
        transformFallbacks.set(parent.scope, fallback);
      }
    }
    // Replace units before stripping whitespace so calc subtraction cannot hide a token.
    const fallbackValue = rawValue.toLowerCase().replace(DYNAMIC_VIEWPORT, '$1v$2').replace(/\s+/g, '').replace(/!important$/, '');
    for (const unit of rawValue.matchAll(DYNAMIC_VIEWPORT)) {
      if (!parent.declarations.get(property)?.has(fallbackValue)) {
        report(offset, `${unit[0]} 缺少同一属性的前置 ${unit[1]}v${unit[2].toLowerCase()} 回退`);
      }
    }
    const declarations = parent.declarations.get(property) ?? new Set<string>();
    declarations.add(property === '-webkit-backdrop-filter' ? rawValue.replace(/\s+/g, '') : value);
    parent.declarations.set(property, declarations);
  }

  if (colorMixRatchet) {
    const calendarStart = colorMixRatchet === 'dist' ? css.indexOf(CALENDAR_COLOR_MIX_WITH_FALLBACK) : -1;
    for (const match of syntax.matchAll(COLOR_MIX_CALL)) {
      const offset = originalOffset(match.index);
      if (calendarStart >= 0 && offset >= calendarStart && offset < calendarStart + CALENDAR_COLOR_MIX_WITH_FALLBACK.length) {
        continue;
      }
      report(match.index, 'color-mix() 超出业务样式零基线');
    }
  }
  if (mode === 'color-mix-only' && !checkChrome103) return issues;

  for (const token of syntax.matchAll(/[()[\]{};]/g)) {
    const char = token[0];
    if (char === '(') parens++;
    else if (char === ')') parens--;
    else if (char === '[') brackets++;
    else if (char === ']') brackets--;
    if (parens > 0 || brackets > 0 || !/[{};]/.test(char)) continue;

    const parent = blocks.at(-1);
    const statement = syntax.slice(start, token.index);
    const prelude = statement.trimStart();
    const atRule = /^@([\w-]+)/.exec(prelude)?.[1].toLowerCase();
    // @supports 规则头部本身是特性探针。
    if ((checkFeatures || checkSelectedFeatures) && atRule !== 'supports') {
      inspect(statement, parent);
      if (atRule === 'container' && !parent?.features.has('@container')) {
        report(start + statement.indexOf(prelude), '@container 缺少 @supports 特性保护');
      }
      if (atRule === 'media' && MEDIA_RANGE.test(prelude)) {
        report(start + statement.indexOf(prelude), '@media 范围比较语法不兼容，请使用 min-/max- 查询');
      }
    }
    if (char !== '{') inspectDeclaration(statement, parent);

    if (char === '{') {
      const keyframes = atRule === 'keyframes' || atRule === '-webkit-keyframes';
      const frame = parent?.keyframes;
      const customPropertyValue = !!parent?.customPropertyValue || /^--[\w-]+\s*:/.test(prelude);
      if (!less && mode !== 'color-mix-only' && parent?.insideSelector && !frame && !customPropertyValue) {
        const nested = atRule ? '规则' : '选择器';
        report(start + statement.length - prelude.length, `CSS 存在未展平的嵌套${nested}`);
      }
      const features = parent?.features ?? noFeatures;
      const condition = atRule === 'supports' ? prelude.slice('@supports'.length).trim() : '';
      const negativeTransform = /^not\s*\(\s*(translate|scale|rotate)\s*:[^()]*\)$/i.exec(condition)?.[1]?.toLowerCase();
      blocks.push({
        insideSelector: !keyframes && !frame && !customPropertyValue && (!atRule || !!parent?.insideSelector),
        keyframes,
        customPropertyValue,
        features: condition ? new Set([...features, ...supportedFeatures(condition)]) : features,
        declarations: new Map(),
        scope: negativeTransform ? parent?.scope ?? '' : `${parent?.scope ?? ''}\n${prelude.trim().replace(/\s+/g, ' ')}`,
        negativeTransform: negativeTransform ?? parent?.negativeTransform,
      });
    } else if (char === '}') {
      blocks.pop();
    }
    start = token.index + 1;
  }
  if (checkFeatures || checkSelectedFeatures) inspect(syntax.slice(start), blocks.at(-1));
  for (const { offset, scope, property } of pendingTransforms) {
    if (!transformFallbacks.get(scope)?.has(property)) report(offset, `独立 ${property}: 缺少 @supports 特性保护或 transform 回退`);
  }
  return issues;
}

function filesUnder(dir: string, accept: (name: string) => boolean, recursive = true): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive, withFileTypes: true })
    .filter(file => file.isFile() && accept(file.name))
    .map(file => path.join(file.parentPath, file.name))
    .sort();
}

function assetUrl(reference: string, base: string): URL | undefined {
  try {
    const url = new URL(reference, base);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url;
  } catch {
    // 无效 URL 不能映射到构建目录。
  }
}

function decodeUrl(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isFile(filename: string): boolean {
  return !!fs.statSync(filename, { throwIfNoEntry: false })?.isFile();
}

function buildAssetPath(buildDir: string, url: URL | undefined) {
  if (!url) return { filename: undefined, expected: false };
  const pathname = path.posix.normalize('/' + decodeUrl(url.pathname).replaceAll('\\', '/')).slice(1);
  const mount = /(?:^|\/)(dist|staticfiles|files)\/(.+)$/.exec(pathname);
  const pack = /(?:^|\/)((?:(?:single|singleExtractModules)\/)?pack\/.+)$/.exec(pathname);
  const dist = /(?:^|\/)(dist\/(?:(?:single|singleExtractModules)\/)?pack\/.+)$/.exec(pathname);
  const candidates = [path.join(buildDir, 'files', pathname), path.join(buildDir, pathname)];
  if (mount) {
    const [, directory, suffix] = mount;
    const served = directory === 'staticfiles' ? path.join('files', directory) : directory;
    candidates.unshift(path.join(buildDir, served, suffix));
  } else if (pack) {
    candidates.unshift(path.join(buildDir, 'dist', pack[1]));
  }
  if (dist) candidates.unshift(path.join(buildDir, dist[1]));
  return { filename: candidates.find(isFile), expected: !!(mount || pack) || url.origin === ASSET_ORIGIN };
}

function manifestAssetFiles(buildDir: string, variant: string, reference: string): string[] {
  const base = `${ASSET_ORIGIN}/dist/${variant ? `${variant}/` : ''}`;
  return [assetUrl(reference, `${base}pack/`), assetUrl(reference, base)]
    .map(url => buildAssetPath(buildDir, url).filename)
    .filter(Boolean);
}

function manifestEntryAsset(buildDir: string, variant: string, entry: unknown, kind: 'js' | 'css') {
  const reference = entry && typeof entry === 'object' && kind in entry ? entry[kind] : undefined;
  const extension = kind === 'js' ? /\.js(?:[?#]|$)/i : /\.css(?:[?#]|$)/i;
  if (typeof reference !== 'string' || !extension.test(reference)) return {};
  const [asset] = manifestAssetFiles(buildDir, variant, reference);
  const filename = asset && path.extname(asset).toLowerCase() === `.${kind}` ? asset : undefined;
  return { reference, filename };
}

function protectedEntryNames(buildDir: string): Map<string, boolean> {
  const names = new Map(REQUIRED_ENTRIES.map(entry => [entry, true]));
  for (const optional of ['portal.html', 'sso.html', 'browser.html']) names.set(optional, false);
  for (const config of ['rewrite.setting', 'portal.rewrite.setting']) {
    const filename = path.join(buildDir, '..', 'docker', config);
    if (!isFile(filename)) continue;
    const rewrites = fs.readFileSync(filename, 'utf8');
    for (const match of rewrites.matchAll(/^\s*rewrite[ \t]+[^\r\n]+[ \t]+\/([\w./-]+\.html)[ \t]+break;/gm)) {
      const entry = match[1];
      if (entry !== DESKTOP_TEMPLATE && !names.has(entry)) names.set(entry, false);
    }
  }
  return names;
}

interface EntryAsset {
  reference: string;
  filename?: string;
  expected: boolean;
  script: boolean;
}

interface ProtectedEntry {
  name: string;
  filename: string;
  html: string;
  assets: EntryAsset[];
}

function isExecutableScript(attrs: Record<string, string>): boolean {
  const type = attrs.type ?? (attrs.language ? `text/${attrs.language}` : '');
  if (/^module$/i.test(type)) return true;
  const classicType = attrs.type === undefined ? type : type.replace(/^[ \t\r\n\f]+|[ \t\r\n\f]+$/g, '');
  if (Object.hasOwn(attrs, 'nomodule') || (type && !JAVASCRIPT_MIME.test(classicType))) return false;
  return (
    attrs.event === undefined ||
    attrs.for === undefined ||
    (/^window$/i.test(attrs.for.trim()) && /^onload(?:\(\))?$/i.test(attrs.event.trim()))
  );
}

function expectsLocalDirectAsset(reference: string, url: URL | undefined): boolean {
  if (!/^(?:[a-z][a-z\d+.-]*:|[/\\]{2})/i.test(reference)) return true;
  return !url && /^(?:https?:|[/\\]{2})/i.test(reference);
}

function inInertHtml(element: import('domhandler').Element): boolean {
  // parse5 在 template 和内容之间插入文档片段，须沿原始父节点穿过片段。
  for (let node = element.parent; node; node = node.parent) {
    if ('name' in node && (node.name === 'template' || node.name === 'noscript')) return true;
  }
  return false;
}

function entryAssets(
  buildDir: string,
  name: string,
  html: string,
  mode: 'all' | 'styles' | 'desktop' | 'direct',
): EntryAsset[] {
  const { load }: typeof import('cheerio') = require('cheerio');
  const desktop = mode === 'desktop';
  const direct = mode === 'direct';
  const $ = load(html, { sourceCodeLocationInfo: desktop });
  const head = desktop ? $('html > head').get(0)?.sourceCodeLocation : undefined;
  const entryUrl = new URL(name, ASSET_ORIGIN);
  const baseHref = $('html base[href]')
    .filter((_, element) => !inInertHtml(element))
    .first()
    .attr('href');
  const base = (baseHref && assetUrl(baseHref, entryUrl.href)) || entryUrl;
  const assets: EntryAsset[] = [];

  // 模板内容在独立文档片段中，不是实际加载的样式表。
  const selector = desktop
    ? 'html > head link[href], html script[src]'
    : mode === 'styles'
      ? 'html link[href]'
      : 'script[src], link[href]';
  for (const element of $(selector).toArray()) {
    if (direct && inInertHtml(element)) continue;
    const script = element.name === 'script';
    const attrs = element.attribs;
    const reference = attrs[script ? 'src' : 'href'];
    const rel = (attrs.rel ?? '').toLowerCase().split(/[ \t\r\n\f]+/);
    const as = attrs.as?.trim().toLowerCase();
    const stylesheet = !script && rel.includes('stylesheet');
    const preload = rel.includes('preload');
    const preloadedScript = !script && (rel.includes('modulepreload') || (preload && as === 'script'));
    const preloadedStyle = !script && preload && as === 'style';
    if (mode === 'styles' && !stylesheet) continue;
    if (direct && (script ? !isExecutableScript(attrs) : !stylesheet && !preloadedScript && !preloadedStyle)) {
      continue;
    }
    if (desktop && script) {
      if (
        element.namespace !== 'http://www.w3.org/1999/xhtml' ||
        !element.sourceCodeLocation?.endTag ||
        !isExecutableScript(attrs)
      )
        continue;
    } else if (desktop) {
      const location = element.sourceCodeLocation;
      if (
        !stylesheet ||
        !head?.startTag ||
        !head.endTag ||
        !location ||
        location.startOffset < head.startTag.endOffset ||
        location.endOffset > head.endTag.startOffset ||
        rel.includes('preload') ||
        rel.includes('alternate') ||
        Object.hasOwn(attrs, 'disabled') ||
        Object.hasOwn(attrs, 'onload') ||
        !/^[ \t\r\n\f]*(?:all|screen)?[ \t\r\n\f]*$/i.test(attrs.media ?? '')
      )
        continue;
    }
    const trimmed = reference.trim();
    const url = trimmed ? assetUrl(trimmed, base.href) : undefined;
    const pathname = url && decodeUrl(url.pathname);
    const scriptOrStyle =
      stylesheet || script || preloadedScript || preloadedStyle || /\.(?:css|[cm]?js)$/i.test(pathname);
    if (scriptOrStyle || DESKTOP_MARKER.test(decodeUrl(reference))) {
      const { filename, expected } = buildAssetPath(buildDir, url);
      const asset = { reference, filename, expected: expected || (direct && expectsLocalDirectAsset(trimmed, url)) };
      if (direct && !script) {
        if (preloadedScript) assets.push({ ...asset, script: true });
        if (stylesheet || preloadedStyle) assets.push({ ...asset, script: false });
      } else {
        assets.push({ ...asset, script });
      }
    }
  }
  return assets;
}

function readProtectedEntries(buildDir: string, issues: Issue[], cssOnly = false): ProtectedEntry[] {
  const entries: ProtectedEntry[] = [];
  for (const [name, required] of protectedEntryNames(buildDir)) {
    if (cssOnly && !required && !/^(?:mobile|public)|share|embed/i.test(name)) {
      continue;
    }
    const filename = path.join(buildDir, 'files', name);
    if (!isFile(filename)) {
      if (required) issues.push({ filename, message: '缺少必检受保护入口' });
      continue;
    }
    const html = fs.readFileSync(filename, 'utf8');
    const assets = entryAssets(buildDir, name, html, cssOnly ? 'styles' : 'all');
    entries.push({ name, filename, html, assets });
  }
  return entries;
}

function checkProtectedEntries(buildDir: string): Result {
  const result: Result = { fileCount: 0, issues: [] };
  const desktopAssets = new Set<string>();
  for (const variant of DIST_VARIANTS) {
    const filename = path.join(buildDir, 'dist', variant, 'manifest.json');
    if (!isFile(filename)) {
      if (variant) result.issues.push({ filename, message: '缺少受保护构建的 manifest' });
      continue;
    }
    result.fileCount++;

    function visit(value: unknown, keyPath: string, desktopEntry = false) {
      if (typeof value === 'string') {
        const desktopValue = DESKTOP_MARKER.test(decodeUrl(value));
        if (!desktopEntry && desktopValue && variant) {
          result.issues.push({
            filename,
            message: `受保护构建的 manifest 包含桌面资产条目 ${keyPath}`,
            snippet: value,
          });
        }
        if (desktopEntry || desktopValue) {
          for (const asset of manifestAssetFiles(buildDir, variant, value)) desktopAssets.add(asset);
        }
      } else if (value && typeof value === 'object') {
        for (const [key, asset] of Object.entries(value)) {
          const entryPath = keyPath ? `${keyPath}.${key}` : key;
          const desktopKey = DESKTOP_MARKER.test(key) || (!keyPath && DESKTOP_ENTRY_KEY.test(key));
          if (!desktopEntry && desktopKey && variant) {
            result.issues.push({ filename, message: `受保护构建的 manifest 包含桌面资产条目 ${entryPath}` });
          }
          visit(asset, entryPath, desktopEntry || desktopKey);
        }
      }
    }

    try {
      visit(JSON.parse(fs.readFileSync(filename, 'utf8')), '');
    } catch (error) {
      result.issues.push({ filename, message: `无法解析 manifest：${error.message}` });
    }
  }

  const scannedAssets = new Map<string, string | undefined>();
  for (const { name, filename, html, assets } of readProtectedEntries(buildDir, result.issues)) {
    result.fileCount++;
    const marker = DESKTOP_MARKER.exec(html);
    if (marker) {
      result.issues.push({
        filename,
        line: lineLocator(html)(marker.index),
        message: `受保护入口包含桌面标记 ${marker[0]}`,
      });
    }

    for (const { reference, filename: asset, expected } of assets) {
      if (DESKTOP_MARKER.test(decodeUrl(reference)) || desktopAssets.has(asset)) {
        result.issues.push({ filename, message: '受保护入口直接引用桌面 CSS/JS 产物', snippet: reference });
      }
      if (!asset) {
        if (expected)
          result.issues.push({ filename, message: '受保护入口直接引用的 CSS/JS 产物不存在', snippet: reference });
        continue;
      }
      if (!scannedAssets.has(asset)) {
        scannedAssets.set(asset, DESKTOP_MARKER.exec(fs.readFileSync(asset, 'utf8'))?.[0]);
      }
      const assetMarker = scannedAssets.get(asset);
      if (assetMarker) {
        result.issues.push({
          filename: asset,
          message: `受保护入口 ${name} 的直接资产包含桌面标记 ${assetMarker}`,
          snippet: reference,
        });
      }
    }
  }
  result.fileCount += scannedAssets.size;
  return result;
}

function scriptImports(text: string, filename: string): Array<{ specifier: string; index: number }> {
  const ts: typeof import('typescript') = require('typescript');
  const source = ts.createSourceFile(filename, text, ts.ScriptTarget.Latest);
  const imports: Array<{ specifier: string; index: number }> = [];

  function visit(node: import('typescript').Node) {
    let specifier: import('typescript').Node | undefined;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (ts.isExternalModuleReference(node)) {
      specifier = node.expression;
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      specifier = node.argument.literal;
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const direct =
        callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require');
      const member =
        ts.isPropertyAccessExpression(callee) &&
        ts.isIdentifier(callee.expression) &&
        ((callee.expression.text === 'require' && callee.name.text === 'resolve') ||
          (callee.expression.text === 'module' && callee.name.text === 'require'));
      if (direct || member) {
        specifier = node.arguments[0];
      }
    }

    if (specifier && ts.isStringLiteralLike(specifier)) {
      imports.push({ specifier: specifier.text, index: specifier.getStart(source) });
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return imports;
}

const CSS_IMPORT = new RegExp(
  String.raw`@import(?![\w-])\s*(?:\([^()]*\)\s*)?(?:url\(\s*(${CSS_STRING}|[^\s)'"]+)\s*\)|(${CSS_STRING}))`,
  'iy',
);

function styleImports(text: string, less: boolean): Array<{ specifier: string; index: number }> {
  const syntax = maskCss(text, less);
  const source = maskCss(text, less, true);
  const imports: Array<{ specifier: string; index: number }> = [];
  for (const token of syntax.matchAll(/(?<![\w-])@import(?![\w-])/gi)) {
    CSS_IMPORT.lastIndex = token.index;
    const match = CSS_IMPORT.exec(source);
    if (!match) continue;
    const specifier = (match[1] ?? match[2]).replace(/^["']|["']$/g, '');
    imports.push({ specifier, index: token.index });
  }
  return imports;
}

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.less', '.css'];
const STYLE_FILE = /\.(?:less|css)$/;
const EXCLUDED_SOURCE = /(?:^|[/\\])node_modules(?:[/\\]|$)|\.spec\.[^/\\]+$/;
const SOURCE_ALIASES = new Map([
  ['src', 'src'],
  ['ming-ui', 'src/ming-ui'],
  ['worksheet', 'src/pages/worksheet'],
  ['mobile', 'src/pages/Mobile'],
  ['statistics', 'src/pages/Statistics'],
]);

function sourceImportBases(rootDir: string, filename: string, specifier: string, stylesheet: boolean): string[] {
  if (/^\.\.?([/\\]|$)/.test(specifier)) return [path.resolve(path.dirname(filename), specifier)];
  if (/^(?:[a-z]+:|\/|#)/i.test(specifier)) return [];
  const [prefix, ...rest] = specifier.split('/');
  const alias = SOURCE_ALIASES.get(prefix);
  if (alias) return [path.join(rootDir, alias, ...rest)];
  // LESS 允许省略同目录文件的 ./。其他裸路径按 webpack 的 resolve.modules 顺序解析。
  const bases = [path.join(rootDir, specifier), path.join(rootDir, 'src', specifier)];
  if (stylesheet) bases.unshift(path.join(path.dirname(filename), specifier));
  return bases;
}

function sourceCandidates(base: string, stylesheet: boolean): string[] {
  const extension = path.extname(base);
  if (extension === '.js' || extension === '.jsx') {
    const aliases = extension === '.js' ? ['.ts', '.tsx', '.js'] : ['.ts', '.tsx', '.jsx'];
    return aliases.map(suffix => base.slice(0, -extension.length) + suffix);
  }
  if (SOURCE_EXTENSIONS.includes(extension)) return [base];
  if (/(?:^|[/\\])[^/\\]+\.(?:svg|png|gif|jpe?g|json|woff2?|ttf|md|html|txt|webp|ico)$/i.test(base)) {
    return [];
  }
  const extensions = stylesheet ? ['.less', '.css'] : SOURCE_EXTENSIONS;
  return [...extensions.map(suffix => base + suffix), ...extensions.map(suffix => path.join(base, 'index' + suffix))];
}

function sharedSourceRoots(rootDir: string): string[] {
  const files = ['src/common/preall.tsx', 'src/utils/common.ts'].map(file => path.join(rootDir, file)).filter(isFile);
  for (const dir of ['src/ming-ui', 'src/components/Form/core', 'src/pages/Mobile']) {
    files.push(
      ...filesUnder(path.join(rootDir, dir), name => SOURCE_EXTENSIONS.includes(path.extname(name))).filter(
        file => !EXCLUDED_SOURCE.test(file),
      ),
    );
  }
  return files;
}

function protectedTemplateSourceRoots(rootDir: string, desktopRoot: string, issues: Issue[]): string[] {
  const { load }: typeof import('cheerio') = require('cheerio');
  const templates = filesUnder(path.join(rootDir, 'src/html-templates'), name => name.endsWith('.html'), false);
  return templates.flatMap(filename => {
    if (path.basename(filename) === DESKTOP_TEMPLATE) return [];
    const $ = load(fs.readFileSync(filename, 'utf8'));
    return $('script[src]').toArray().flatMap(element => {
      const entry = /^webpack\[(?:index|single|singleExtractModules)\]\?(src\/[\w./-]+)$/.exec(element.attribs.src)?.[1];
      if (!entry) return [];
      const source = sourceCandidates(path.resolve(rootDir, entry), false).find(isFile);
      if (source === desktopRoot || DESKTOP_IMPORT.test(entry)) {
        issues.push({ filename, message: '受保护模板引用桌面入口或桌面模块', snippet: entry });
        return [];
      }
      return source ? [source] : [];
    });
  });
}

function scanSourceGraph(rootDir: string) {
  rootDir = fs.realpathSync(rootDir);
  const sharedRoots = sharedSourceRoots(rootDir);
  const desktopRoot = path.join(rootDir, 'src/router/index.tsx');
  const appRoot = path.join(rootDir, 'src/router/mountApp.tsx');
  const issues: Issue[] = [];
  const roots = [...sharedRoots, ...protectedTemplateSourceRoots(rootDir, desktopRoot, issues)];
  if (isFile(appRoot)) roots.push(appRoot);
  const parents = new Map<string, string | undefined>(roots.map(file => [file, undefined]));
  const dependencies = new Map<string, string[]>();
  const resolved = new Map<string, string | undefined>();
  const relative = (filename: string) => path.relative(rootDir, filename).split(path.sep).join('/');

  function projectSource(filename: string) {
    const rel = path.relative(rootDir, filename);
    return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel) && !EXCLUDED_SOURCE.test(rel);
  }

  function resolveSource(base: string, stylesheet: boolean) {
    if (!projectSource(base)) return undefined;
    const key = `${stylesheet ? 'style' : 'source'}:${base}`;
    if (!resolved.has(key)) {
      let match: string | undefined;
      for (const candidate of sourceCandidates(base, stylesheet)) {
        if (!projectSource(candidate) || !isFile(candidate)) continue;
        const real = fs.realpathSync(candidate);
        if (projectSource(real)) {
          match = real;
          break;
        }
      }
      resolved.set(key, match);
    }
    return resolved.get(key);
  }

  // Map 保留插入顺序，遍历时插入尚未访问的节点即为多源 BFS。
  for (const filename of parents.keys()) {
    const text = fs.readFileSync(filename, 'utf8');
    const stylesheet = STYLE_FILE.test(filename);
    const imports = stylesheet ? styleImports(text, filename.endsWith('.less')) : scriptImports(text, filename);
    const linked: string[] = [];
    dependencies.set(filename, linked);
    let lineAt: ReturnType<typeof lineLocator>;
    for (const { specifier, index } of imports) {
      const request = specifier.split('!').at(-1).replace(/^~/, '').split(/[?#]/, 1)[0];
      if (!request || EXCLUDED_SOURCE.test(request)) continue;
      const bases = sourceImportBases(rootDir, filename, request, stylesheet);
      let target: string | undefined;
      for (const base of bases) {
        target = resolveSource(base, stylesheet);
        if (target) break;
      }
      if (target === desktopRoot || DESKTOP_IMPORT.test(request) || (target && DESKTOP_IMPORT.test(relative(target)))) {
        const intended = target ?? bases.find(projectSource);
        const chain = [intended ? relative(intended) : request];
        for (let importer = filename; importer; importer = parents.get(importer)) chain.push(relative(importer));
        lineAt ??= lineLocator(text);
        issues.push({
          filename,
          line: lineAt(index),
          message: '受保护源码反向依赖桌面入口或桌面模块',
          snippet: chain.reverse().join(' -> '),
        });
      } else if (target) {
        linked.push(target);
        if (!parents.has(target)) parents.set(target, filename);
      }
    }
  }
  return { fileCount: parents.size, issues, sharedRoots, dependencies };
}

function checkUnidirectionalImports(rootDir: string): Result {
  const { fileCount, issues } = scanSourceGraph(rootDir);
  return { fileCount, issues };
}

const LOOKBEHIND = /\(\?<[=!]/;
function hasLookbehindLiteral(literal: string): boolean {
  const delimiter = literal.lastIndexOf('/');
  const unicodeSets = literal.slice(delimiter + 1).includes('v');
  let classDepth = 0;
  for (let index = 1; index < delimiter; index++) {
    const token = literal[index];
    if (token === '\\') index++;
    else if (token === '[' && (classDepth === 0 || unicodeSets)) classDepth++;
    else if (token === ']' && classDepth) classDepth--;
    else if (classDepth === 0 && token === '(' && LOOKBEHIND.test(literal.slice(index, index + 4))) return true;
  }
  return false;
}

function checkScriptCompat(source: string, filename: string, allowProbe = false): Issue[] {
  const incompatibleApi = /\b(?:checkVisibility|requestIdleCallback|findLast(?:Index)?|toSorted|toReversed|toSpliced|groupBy|withResolvers|instant)\b/;
  if (source.search(COLOR_MIX_CALL) < 0 && !CHROME_103_CSS.test(source) && !incompatibleApi.test(source) && !LOOKBEHIND.test(source)) {
    return [];
  }
  const ts: typeof import('typescript') = require('typescript');
  const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const lineAt = lineLocator(source);
  const issues: Issue[] = [];

  function unwrap(expression: import('typescript').Expression): import('typescript').Expression {
    while (ts.isParenthesizedExpression(expression) || ts.isAsExpression(expression) ||
           ts.isTypeAssertionExpression(expression) || ts.isNonNullExpression(expression)) {
      expression = expression.expression;
    }
    return expression;
  }

  function member(expression: import('typescript').Expression) {
    if (ts.isPropertyAccessExpression(expression)) {
      return { name: expression.name.text, receiver: unwrap(expression.expression).getText(tree) };
    }
    if (ts.isElementAccessExpression(expression) && ts.isStringLiteralLike(expression.argumentExpression)) {
      return { name: expression.argumentExpression.text, receiver: unwrap(expression.expression).getText(tree) };
    }
    return ts.isIdentifier(expression) ? { name: expression.text, receiver: '' } : undefined;
  }

  function guardedFunctionAccess(access: import('typescript').Expression) {
    const target = member(access);
    function testsFunction(condition: import('typescript').Expression): boolean | undefined {
      const comparison = unwrap(condition);
      if (!ts.isBinaryExpression(comparison)) return undefined;
      const { kind } = comparison.operatorToken;
      if (kind === ts.SyntaxKind.AmpersandAmpersandToken) {
        return testsFunction(comparison.left) === true || testsFunction(comparison.right) === true ? true : undefined;
      }
      if (kind === ts.SyntaxKind.BarBarToken) {
        return testsFunction(comparison.left) === false || testsFunction(comparison.right) === false ? false : undefined;
      }
      const equal = kind === ts.SyntaxKind.EqualsEqualsEqualsToken || kind === ts.SyntaxKind.EqualsEqualsToken;
      if (!equal && kind !== ts.SyntaxKind.ExclamationEqualsEqualsToken && kind !== ts.SyntaxKind.ExclamationEqualsToken) {
        return undefined;
      }
      const left = unwrap(comparison.left);
      const right = unwrap(comparison.right);
      const probe = ts.isTypeOfExpression(left) ? left : right;
      const expected = probe === left ? right : left;
      if (!ts.isTypeOfExpression(probe) || !ts.isStringLiteral(expected) || expected.text !== 'function') return undefined;
      const checked = member(unwrap(probe.expression));
      return checked && target && checked.name === target.name && checked.receiver === target.receiver ? equal : undefined;
    }

    let child: import('typescript').Node = access;
    for (let parent = access.parent; parent; child = parent, parent = parent.parent) {
      if (ts.isTypeOfExpression(parent)) return true;
      if (ts.isBlock(parent) && ts.isStatement(child)) {
        const previous = parent.statements[parent.statements.indexOf(child) - 1];
        if (previous && ts.isIfStatement(previous) && !previous.elseStatement && testsFunction(previous.expression) === false) {
          const exit = ts.isBlock(previous.thenStatement) ? previous.thenStatement.statements.at(-1) : previous.thenStatement;
          if (exit && (ts.isReturnStatement(exit) || ts.isThrowStatement(exit))) return true;
        }
      }
      if (ts.isIfStatement(parent) || ts.isConditionalExpression(parent)) {
        const positive = ts.isIfStatement(parent) ? parent.thenStatement : parent.whenTrue;
        const negative = ts.isIfStatement(parent) ? parent.elseStatement : parent.whenFalse;
        const condition = ts.isIfStatement(parent) ? parent.expression : parent.condition;
        const result = testsFunction(condition);
        if ((child === positive && result === true) || (child === negative && result === false)) return true;
      }
      if (ts.isBinaryExpression(parent) && child === parent.right) {
        const result = testsFunction(parent.left);
        if ((parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && result === true) ||
            (parent.operatorToken.kind === ts.SyntaxKind.BarBarToken && result === false)) return true;
      }
    }
    return false;
  }

  function isInlineStyle(node: import('typescript').Node): boolean {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (ts.isJsxAttribute(parent)) return parent.name.getText(tree) === 'style';
      if (ts.isJsxElement(parent) || ts.isJsxSelfClosingElement(parent)) return false;
    }
    return false;
  }

  function visit(node: import('typescript').Node) {
    function report(node: import('typescript').Node, message: string) {
      issues.push({
        filename,
        line: lineAt(node.getStart(tree)),
        message,
        snippet: node.getText(tree),
      });
    }
    if (ts.isRegularExpressionLiteral(node) && hasLookbehindLiteral(node.text)) {
      report(node, '正则 lookbehind 与 iOS 15 不兼容');
    }
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'checkVisibility' && !guardedFunctionAccess(node)) {
      report(node, 'Element.checkVisibility 缺少 typeof 特性检测');
    }
    if (ts.isCallExpression(node)) {
      const access = unwrap(node.expression);
      const target = member(access);
      if (target) {
        const { name, receiver } = target;
        if (name === 'requestIdleCallback' && !(receiver && node.questionDotToken) && !guardedFunctionAccess(access)) {
          report(access, 'requestIdleCallback 缺少 typeof 特性检测');
        }
        if (
          (receiver && receiver !== '_' && /^(?:findLast|findLastIndex|toSorted|toReversed|toSpliced)$/.test(name)) ||
          (name === 'groupBy' && /^(?:(?:globalThis|window|self)\.)?Object$/.test(receiver)) ||
          (name === 'withResolvers' && /^(?:(?:globalThis|window|self)\.)?Promise$/.test(receiver))
        ) {
          report(access, `${name} 运行时 API 不兼容`);
        }
        if (/^(?:scrollTo|scrollBy|scrollIntoView)$/.test(name)) {
          for (const arg of node.arguments) {
            const options = unwrap(arg);
            if (!ts.isObjectLiteralExpression(options)) continue;
            for (const property of options.properties) {
              if (!ts.isPropertyAssignment(property)) continue;
              const key = property.name;
              const value = unwrap(property.initializer);
              if ((ts.isIdentifier(key) || ts.isStringLiteralLike(key)) && key.text === 'behavior' &&
                  ts.isStringLiteralLike(value) && value.text === 'instant') {
                report(property, "滚动 behavior: 'instant' 不兼容，请使用 'auto'");
              }
            }
          }
        }
      }
    }
    if (ts.isTemplateExpression(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const start = node.getStart(tree) + 1;
      let end = start;
      let text = '';
      if (ts.isTemplateExpression(node)) {
        for (const span of node.templateSpans) {
          const interpolation = source.indexOf('${', end);
          const resume = span.literal.getStart(tree) + 1;
          text += source.slice(end, interpolation) + source.slice(interpolation, resume).replace(/[^\r\n]/g, ' ');
          end = resume;
        }
      }
      text += source.slice(end, node.end - 1);
      if (CHROME_103_CSS.test(text)) {
        for (const issue of checkCssTextCompat(`{${text}}`, filename, 'chrome103')) {
          issues.push({ ...issue, line: lineAt(start) + (issue.line ?? 1) - 1 });
        }
      }
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      const text = node.text;
      if ((text.search(DYNAMIC_VIEWPORT) >= 0 || /light-dark\(/i.test(text)) && isInlineStyle(node)) {
        const unit = text.match(DYNAMIC_VIEWPORT)?.[0];
        issues.push({
          filename,
          line: lineAt(node.getStart(tree)),
          message: unit ? `JSX 内联样式不支持 ${unit} 的 CSS 回退` : 'JSX 内联样式不支持 light-dark(',
          snippet: text,
        });
      }
      const isProbe =
        allowProbe && text === COLOR_MIX_COMPAT_PROBE &&
        ts.isVariableDeclaration(node.parent) && node.parent.name.getText(tree) === 'COLOR_MIX_SUPPORT_VALUE';
      if (!isProbe) {
        const syntax = maskCss(text, false);
        for (const match of syntax.matchAll(COLOR_MIX_CALL)) {
          issues.push({
            filename,
            line: lineAt(node.getStart(tree) + match.index),
            message: 'color-mix() 超出业务样式零基线',
            snippet: text.slice(match.index, match.index + 100).split(/[\r\n]/)[0],
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return issues;
}

function checkSourceCss(rootDir: string, graph: ReturnType<typeof scanSourceGraph>): Result {
  const files = new Set([
    ...filesUnder(path.join(rootDir, 'src/common/mdcss'), name => name.endsWith('.css')),
    ...filesUnder(path.join(rootDir, 'src/common/mdcss/themes'), name => name.endsWith('.less'), false),
  ]);
  // 主站共享路由参与依赖红线检查，共享或移动端可达的样式参与兼容检查。
  const shared = new Set(graph.sharedRoots);
  for (const file of shared) {
    if (STYLE_FILE.test(file)) files.add(file);
    for (const target of graph.dependencies.get(file) ?? []) shared.add(target);
  }
  const src = path.join(rootDir, 'src');
  const checkedFiles = new Set([
    ...files,
    ...filesUnder(src, name => SOURCE_EXTENSIONS.includes(path.extname(name)) && !EXCLUDED_SOURCE.test(name))
      .filter(filename => !filename.startsWith(path.join(src, 'library') + path.sep)),
  ]);
  const probe = path.join(src, 'utils/platform/theme/colorMix.ts');
  const issues = [...checkedFiles].flatMap(filename => {
    const source = fs.readFileSync(filename, 'utf8');
    return STYLE_FILE.test(filename)
      ? checkCssTextCompat(source, filename, files.has(filename) ? 'full' : 'color-mix-only', 'source')
      : checkScriptCompat(source, filename, filename === probe);
  });
  return { fileCount: checkedFiles.size, issues };
}

function checkDistCss(distDir: string): Result {
  const files = filesUnder(distDir, name => name.endsWith('.css'));
  const result: Result = { fileCount: files.length, issues: [], upstreamCkeditorSelectors: 0 };
  for (const filename of files) {
    const css = fs.readFileSync(filename, 'utf8');
    const issues = checkCssTextCompat(css, filename, 'full', 'dist');
    const isCkeditorHas = (issue: Issue) => issue.message === ':has( 缺少 @supports 特性保护';
    const ckeditorSelectors = issues.filter(isCkeditorHas);
    if (
      ckeditorSelectors.length > 0 &&
      ckeditorSelectors.length <= CKEDITOR_HAS_LIMIT &&
      [CKEDITOR_CSS_COMPAT_SHA256, CKEDITOR_NORMALIZED_CSS_SHA256].includes(createHash('sha256').update(css).digest('hex'))
    ) {
      result.upstreamCkeditorSelectors += ckeditorSelectors.length;
      result.issues.push(...issues.filter(issue => !isCkeditorHas(issue)));
    } else {
      result.issues.push(...issues);
    }
  }
  return result;
}

function hasDesktopStartup(filename: string, text: string): boolean {
  const ts: typeof import('typescript') = require('typescript');
  const script = ts.createSourceFile(filename, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);

  function visit(node: import('typescript').Node): true | undefined {
    const parent = node.parent;
    if (ts.isStringLiteralLike(node) || ts.isRegularExpressionLiteral(node)) {
      // 块名数组、对象键和独立字符串不能证明模块包含启动逻辑。
      if (
        !ts.isArrayLiteralExpression(parent) &&
        !ts.isExpressionStatement(parent) &&
        !(ts.isPropertyAssignment(parent) && parent.name === node) &&
        DESKTOP_STARTUP_VALUE.test(node.text)
      )
        return true;
    }
    return ts.forEachChild(node, visit);
  }

  return !!visit(script);
}

function checkDesktopScripts(
  buildDir: string,
  manifestFile: string,
  manifest: Record<string, unknown>,
  desktopKeys: string[],
  result: Result,
) {
  const checked = new Set<string>();
  for (const key of desktopKeys) {
    const { reference, filename } = manifestEntryAsset(buildDir, '', manifest[key], 'js');
    if (!reference) {
      result.issues.push({ filename: manifestFile, message: `桌面入口 ${key} 缺少有效的 JS 产物路径` });
      continue;
    }
    if (!filename) {
      result.issues.push({ filename: manifestFile, message: `桌面入口 ${key} 的 JS 产物不存在`, snippet: reference });
      continue;
    }
    if (checked.has(filename)) continue;
    checked.add(filename);
    result.fileCount++;
    const size = fs.statSync(filename).size;
    if (size <= MIN_DESKTOP_JS_BYTES) {
      result.issues.push({
        filename,
        message: `桌面 JS 入口产物仅 ${size} 字节，须大于 ${MIN_DESKTOP_JS_BYTES} 字节`,
      });
    } else if (!hasDesktopStartup(filename, fs.readFileSync(filename, 'utf8'))) {
      result.issues.push({ filename, message: '桌面 JS 入口产物缺少启动特征' });
    }
  }
  return checked;
}

function directEntryFiles(buildDir: string, name: string, html: string, result: Result) {
  const js = new Set<string>();
  const css = new Set<string>();
  for (const { filename, reference, expected, script } of entryAssets(buildDir, name, html, 'direct')) {
    if (filename) {
      (script ? js : css).add(filename);
    } else if (expected) {
      result.issues.push({
        filename: path.join(buildDir, 'files', name),
        message: `入口直接引用的本地 ${script ? 'JS' : 'CSS'} 资源无法映射到构建产物`,
        snippet: reference,
      });
    }
  }
  return { js, css };
}

function checkEntryBudget(
  buildDir: string,
  name: string,
  assets: ReturnType<typeof directEntryFiles>,
  budgets: EntryBudget,
  result: Result,
): string {
  return (['js', 'css'] as const)
    .map(kind => {
      const files = assets[kind];
      const size = [...files].reduce((bytes, file) => bytes + gzipSync(fs.readFileSync(file)).byteLength, 0);
      const budget = budgets[kind];
      const budgetKiB = budget / KIB;
      const label = kind.toUpperCase();
      if (size > budget) {
        result.issues.push({
          filename: path.join(buildDir, 'files', name),
          message: `入口直接资产的 ${label} gzip 总量 ${size} 字节超出预算 ${budgetKiB} KiB`,
        });
      }
      return `${label} ${(size / KIB).toFixed(1)} KiB gzip (预算 ≤${budgetKiB} KiB)`;
    })
    .join('，');
}

function checkDistCore(buildDir: string): Result {
  const distDir = path.join(buildDir, 'dist');
  const files = new Set(filesUnder(distDir, name => name.endsWith('.css')));
  const result: Result = { fileCount: 0, issues: [] };
  const coreFiles = new Set<string>();
  const mainCssFiles = new Set<string>();
  const desktopStyles = new Set<string>();
  let desktopScripts = new Set<string>();
  const budgetFiles = new Set<string>();

  for (const variant of DIST_VARIANTS) {
    const filename = path.join(distDir, variant, 'manifest.json');
    if (!fs.existsSync(filename)) {
      result.issues.push({ filename, message: '缺少构建 manifest，请先生成完整构建产物。' });
      continue;
    }
    result.fileCount++;

    let manifest: Record<string, unknown>;
    try {
      manifest = JSON.parse(fs.readFileSync(filename, 'utf8'));
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
        throw new TypeError('应为对象');
      }
    } catch (error) {
      result.issues.push({ filename, message: `无法解析 manifest：${error.message}` });
      continue;
    }

    const desktopKeys = Object.keys(manifest).filter(key => DESKTOP_ENTRY_KEY.test(key));
    if (!variant && desktopKeys.length !== 1) {
      result.issues.push({ filename, message: '主站 manifest 必须包含唯一 index-<hash> 入口' });
    }
    if (variant && desktopKeys.length) {
      result.issues.push({ filename, message: '独立页构建的 manifest 包含桌面 index-<hash> 入口' });
    }
    if (!variant) desktopScripts = checkDesktopScripts(buildDir, filename, manifest, desktopKeys, result);

    for (const key of ['css', ...desktopKeys]) {
      const { reference, filename: asset } = manifestEntryAsset(buildDir, variant, manifest[key], 'css');
      if (!reference) {
        result.issues.push({ filename, message: `核心入口 ${key} 缺少有效的 CSS 产物路径` });
        continue;
      }
      if (asset) {
        coreFiles.add(asset);
        if (key === 'css') mainCssFiles.add(asset);
        else if (!variant) desktopStyles.add(asset);
      } else {
        result.issues.push({ filename, message: `核心入口 ${key} 的 CSS 产物不存在`, snippet: reference });
      }
    }
  }

  const desktopHtml = path.join(buildDir, 'files', DESKTOP_TEMPLATE);
  if (isFile(desktopHtml)) {
    const issueCount = result.issues.length;
    result.fileCount++;
    const html = fs.readFileSync(desktopHtml, 'utf8');
    const assets = entryAssets(buildDir, DESKTOP_TEMPLATE, html, 'desktop');
    const linkedCss = new Set(assets.filter(asset => !asset.script).map(asset => asset.filename));
    for (const asset of desktopStyles) {
      if (linkedCss.has(asset)) continue;
      result.issues.push({
        filename: desktopHtml,
        message: '桌面入口缺少静态 <link rel="stylesheet"> 引用的 manifest CSS 产物',
        snippet: `${path.relative(buildDir, asset)}（须在 <head> 中生效，禁止 disabled、onload 及非屏幕 media）`,
      });
    }
    const linkedJs = new Set(assets.filter(asset => asset.script).map(asset => asset.filename));
    for (const asset of desktopScripts) {
      if (linkedJs.has(asset)) continue;
      result.issues.push({
        filename: desktopHtml,
        message: '桌面入口缺少引用 manifest JS 产物的可执行 <script src="...">',
        snippet: path.relative(buildDir, asset),
      });
    }
    const directFiles = directEntryFiles(buildDir, DESKTOP_TEMPLATE, html, result);
    if (desktopScripts.size && desktopStyles.size && result.issues.length === issueCount) {
      result.desktopEntrySize = checkEntryBudget(buildDir, DESKTOP_TEMPLATE, directFiles, ENTRY_BUDGET_BYTES[DESKTOP_TEMPLATE], result);
      for (const file of [...directFiles.js, ...directFiles.css]) budgetFiles.add(file);
    }
  } else {
    result.issues.push({ filename: desktopHtml, message: '缺少桌面 HTML 入口' });
  }

  let mobile: ProtectedEntry | undefined;
  for (const entry of readProtectedEntries(buildDir, result.issues, true)) {
    result.fileCount++;
    if (entry.name === 'mobile.html') mobile = entry;
    const budget = PROTECTED_ENTRY_BUDGETS.get(entry.name);
    if (budget) {
      const direct = directEntryFiles(buildDir, entry.name, entry.html, result);
      (result.protectedEntrySizes ??= {})[entry.name] = checkEntryBudget(buildDir, entry.name, direct, budget, result);
      for (const file of [...direct.js, ...direct.css]) budgetFiles.add(file);
    }
    for (const { filename, reference } of entry.assets) {
      if (filename) {
        coreFiles.add(filename);
      } else {
        result.issues.push({
          filename: entry.filename,
          message: '受保护入口的直接样式表无法映射到构建产物',
          snippet: reference,
        });
      }
    }
  }
  const mobileFirst = mobile?.assets[0]?.filename;
  if (mobile && !mainCssFiles.has(mobileFirst)) {
    result.issues.push({
      filename: mobile.filename,
      message: 'mobile.html 首个样式表必须是 manifest 的核心 css 入口',
      snippet: mobile.assets[0]?.reference,
    });
  }
  for (const filename of coreFiles) files.add(filename);
  for (const filename of files) {
    const mode = coreFiles.has(filename) ? 'full' : 'nesting';
    const css = fs.readFileSync(filename, 'utf8');
    if (filename === mobileFirst) {
      const syntax = maskCss(css, false);
      // basic.css 自带其他动画。fadeIn 专门验证 animate.css 仍与基础样式同包。
      if (!/\.adm-popup-body(?![\w-])/.test(syntax) || !/@(?:-webkit-)?keyframes\s+fadeIn(?![\w-])/.test(syntax)) {
        result.issues.push({
          filename,
          message: 'mobile.html 首个样式表缺少 basic.css 的 .adm-popup-body 或 animate.css 的 @keyframes fadeIn',
        });
      }
    }
    for (const issue of checkCssTextCompat(css, filename, mode, 'dist')) result.issues.push(issue);
  }
  result.fileCount += files.size + [...budgetFiles].filter(file => !files.has(file) && !desktopScripts.has(file)).length;
  return result;
}

function main(args: string[], rootDir: string): number {
  const validFlags = ['--source-protected', '--unidirectional', '--protected-entries', '--dist-core', '--dist'];
  const unknown = args.find(arg => !validFlags.includes(arg));
  if (unknown) {
    console.error(`未知选项 ${unknown}。可组合选项：${validFlags.join(' ')}`);
    return 1;
  }

  const hasDir = (dir: string) => fs.statSync(path.join(rootDir, dir), { throwIfNoEntry: false })?.isDirectory();
  const missingBuild = ['build/files', 'build/dist'].filter(dir => !hasDir(dir));
  const missingDist = missingBuild.filter(dir => dir === 'build/dist');
  const flags = new Set(args);
  if (args.length === 0) {
    flags.add('--source-protected').add('--unidirectional');
    if (!missingBuild.length) flags.add('--protected-entries').add('--dist-core');
  }

  let graph: ReturnType<typeof scanSourceGraph>;
  const sources = () => (graph ??= scanSourceGraph(rootDir));
  const buildDir = path.join(rootDir, 'build');
  const distDir = path.join(buildDir, 'dist');
  const checks: Array<[string, () => Result, string[]?]> = [
    ['--source-protected', () => checkSourceCss(rootDir, sources())],
    ['--unidirectional', sources],
    ['--protected-entries', () => checkProtectedEntries(buildDir), missingBuild],
    ['--dist-core', () => checkDistCore(buildDir), missingBuild],
    ['--dist', () => checkDistCss(distDir), missingDist],
  ];
  let failed = false;
  for (const [flag, run, missing] of checks) {
    if (!flags.has(flag)) continue;
    const result: Result = missing?.length
      ? {
          fileCount: 0,
          issues: missing.map(filename => ({ filename, message: '构建产物目录不存在，请先生成构建产物。' })),
        }
      : run();
    const { fileCount, issues } = result;
    console.log(`${flag} ${issues.length ? '失败' : '通过'}，检查 ${fileCount} 个文件，发现 ${issues.length} 处问题。`);
    if (flag === '--dist-core') {
      console.log(`  桌面入口总量：${result.desktopEntrySize ?? '无法计算，请检查主站 manifest 和入口产物。'}`);
      for (const [name, size] of Object.entries(result.protectedEntrySizes ?? {})) console.log(`  ${name} 入口总量：${size}`);
    }
    if (result.upstreamCkeditorSelectors) console.log(`  保留已核对的上游 CKEditor :has() ${result.upstreamCkeditorSelectors} 处。`);
    for (const { filename, line, message, snippet } of issues) {
      const location = path.isAbsolute(filename) ? path.relative(rootDir, filename) : filename;
      console.error(`  ${location}${line ? `:${line}` : ''} ${message}${snippet ? ` — ${snippet}` : ''}`);
    }
    failed ||= issues.length > 0;
  }
  return failed ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2), path.resolve(__dirname, '..'));

module.exports = { ENTRY_BUDGET_BYTES, checkCssTextCompat, checkProtectedEntries, checkScriptCompat, checkUnidirectionalImports };
export type WebviewCompatExports = {
  ENTRY_BUDGET_BYTES: typeof ENTRY_BUDGET_BYTES;
  checkCssTextCompat: typeof checkCssTextCompat;
  checkProtectedEntries: typeof checkProtectedEntries;
  checkScriptCompat: typeof checkScriptCompat;
  checkUnidirectionalImports: typeof checkUnidirectionalImports;
};
