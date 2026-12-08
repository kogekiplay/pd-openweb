/**
 * Less 专有语法静态防回流门禁。
 *
 * 结合仓库已安装的 less.parse(src, { processImports: false }) AST 与去注释词法扫描器，
 * 检测 10 类 Less 专有语法（变量定义/引用/插值、Mixin 定义/调用、&:extend、
 * Less 内置函数与双参 rgba、~'...' 转义串与反引号内联 JS、脱离 calc/min/max/clamp
 * 的编译期裸算术、when 守卫、选择器块内嵌 @import / @import (options) / @import '~...'）。
 *
 * 用法：
 *   node tools/audit-less-features.ts --check
 *   node tools/audit-less-features.ts --check --scope src/ming-ui,src/components,src/common,src/desktopModern
 *   node tools/audit-less-features.ts --stats
 */
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const less = require('less');

export type LessFeatureKind =
  | 'var-def'
  | 'var-ref'
  | 'var-interpolation'
  | 'mixin-def'
  | 'mixin-call'
  | 'extend'
  | 'less-function'
  | 'escaped-or-js'
  | 'bare-arithmetic'
  | 'guard'
  | 'nested-import'
  | 'import-options'
  | 'import-tilde'
  | 'parse-error';

export interface LessFeatureIssue {
  filename: string;
  line: number;
  kind: LessFeatureKind;
  message: string;
  snippet?: string;
}

export interface LessAuditResult {
  fileCount: number;
  issues: LessFeatureIssue[];
  byKind: Record<string, number>;
  affectedFiles: number;
}

const SKIP_DIRS: ReadonlySet<string> = new Set(['node_modules', 'dist', 'build', 'library', '.git']);

const DEFAULT_SHARED_SCOPES: readonly string[] = [
  'src/ming-ui',
  'src/components',
  'src/common',
  'src/desktopModern',
];

const STANDARD_CSS_AT_RULES: ReadonlySet<string> = new Set([
  '@charset',
  '@import',
  '@namespace',
  '@media',
  '@supports',
  '@document',
  '@-moz-document',
  '@page',
  '@font-face',
  '@keyframes',
  '@-webkit-keyframes',
  '@-moz-keyframes',
  '@-o-keyframes',
  '@viewport',
  '@-ms-viewport',
  '@counter-style',
  '@font-feature-values',
  '@property',
  '@layer',
  '@container',
  '@scope',
  '@starting-style',
  '@position-try',
  '@view-transition',
  '@color-profile',
  '@font-palette-values',
  '@custom-media',
]);

const CSS_MATH_FUNCS: ReadonlySet<string> = new Set(['calc', 'min', 'max', 'clamp']);

const CSS_COLOR_FUNCS: ReadonlySet<string> = new Set([
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'color-mix',
]);

const CSS_FILTER_PROPS: ReadonlySet<string> = new Set([
  'filter',
  '-webkit-filter',
  'backdrop-filter',
  '-webkit-backdrop-filter',
]);

const CSS_FILTER_OVERLAP_FUNCS: ReadonlySet<string> = new Set([
  'saturate',
  'opacity',
  'grayscale',
  'invert',
  'contrast',
]);

const LESS_BUILTIN_FUNCS: ReadonlySet<string> = new Set([
  // Logical / List / String / Type / Misc
  'if',
  'boolean',
  'escape',
  'e',
  '%',
  'replace',
  'length',
  'extract',
  'range',
  'each',
  'isnumber',
  'isstring',
  'iscolor',
  'iskeyword',
  'isurl',
  'ispixel',
  'isem',
  'ispercentage',
  'isunit',
  'isruleset',
  'isdefined',
  'color',
  'image-size',
  'image-width',
  'image-height',
  'convert',
  'data-uri',
  'default',
  'unit',
  'get-unit',
  'svg-gradient',
  'percentage',
  'ceil',
  'floor',
  // Color definition / channel / operation / blending (Less-only)
  'hsv',
  'hsva',
  'hue',
  'saturation',
  'lightness',
  'hsvhue',
  'hsvsaturation',
  'hsvvalue',
  'red',
  'green',
  'blue',
  'alpha',
  'luma',
  'luminance',
  'desaturate',
  'lighten',
  'darken',
  'fadein',
  'fadeout',
  'fade',
  'spin',
  'mix',
  'tint',
  'shade',
  'greyscale',
  'multiply',
  'screen',
  'overlay',
  'softlight',
  'hardlight',
  'difference',
  'exclusion',
  'average',
  'negation',
]);

const CSS_SLASH_PROPS: ReadonlySet<string> = new Set([
  'font',
  'grid',
  'grid-column',
  'grid-row',
  'grid-area',
  'grid-template',
  'aspect-ratio',
  'min-aspect-ratio',
  'max-aspect-ratio',
  'device-aspect-ratio',
  'min-device-aspect-ratio',
  'max-device-aspect-ratio',
  'border-radius',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'background',
  'mask',
  'border-image',
  'border-image-slice',
  'border-image-width',
  'border-image-outset',
  'column-rule',
]);

function buildLineStarts(src: string): number[] {
  const starts: number[] = [0];
  for (let i = 0; i < src.length; i++) {
    if (src.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function indexToLine(lineStarts: number[], index: number): number {
  if (index <= 0) return 1;
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= index) lo = mid + 1;
    else hi = mid - 1;
  }
  return Math.max(1, hi + 1);
}

function lineSnippet(src: string, lineStarts: number[], line: number): string {
  const start = lineStarts[line - 1] ?? 0;
  const nextStart = lineStarts[line] ?? src.length;
  return src.slice(start, nextStart).trim().slice(0, 120);
}

/**
 * 剥离 Less 源码中的 /* ... *\/ 与 // 单行注释，保留换行与字符偏移不变。
 * 正确跳过字符串字面量与 url(...) 未加引号协议头（如 url(http://...)），
 * 避免把协议双斜杠误当作注释，也避免把注释中的 @{var} 误当作插值。
 */
function stripLessComments(src: string): string {
  const out: string[] = [];
  const len = src.length;
  let i = 0;

  while (i < len) {
    const ch = src[i];
    const next = i + 1 < len ? src[i + 1] : '';

    // 块注释 /* ... */
    if (ch === '/' && next === '*') {
      out.push(' ', ' ');
      i += 2;
      while (i < len) {
        if (src[i] === '*' && i + 1 < len && src[i + 1] === '/') {
          out.push(' ', ' ');
          i += 2;
          break;
        }
        out.push(src[i] === '\n' ? '\n' : ' ');
        i++;
      }
      continue;
    }

    // 单行注释 // ...
    if (ch === '/' && next === '/') {
      while (i < len && src[i] !== '\n') {
        out.push(' ');
        i++;
      }
      continue;
    }

    // 字符串字面量 '...' / "..."（保留原文以便检测字符串内 @{var} 插值）
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out.push(ch);
      i++;
      while (i < len) {
        const c = src[i];
        out.push(c);
        i++;
        if (c === '\\' && i < len) {
          out.push(src[i]);
          i++;
          continue;
        }
        if (c === quote) break;
      }
      continue;
    }

    // url(...) 未加引号内容（如 url(http://...)，保留原文防误吞 //）
    if (
      (ch === 'u' || ch === 'U') &&
      src.slice(i, i + 4).toLowerCase() === 'url(' &&
      (i === 0 || !/[\w-]/.test(src[i - 1]))
    ) {
      out.push(src.slice(i, i + 4));
      i += 4;
      while (i < len && /\s/.test(src[i])) {
        out.push(src[i]);
        i++;
      }
      if (i < len && src[i] !== '"' && src[i] !== "'") {
        while (i < len) {
          const c = src[i];
          out.push(c);
          i++;
          if (c === '\\' && i < len) {
            out.push(src[i]);
            i++;
            continue;
          }
          if (c === ')') break;
        }
      }
      continue;
    }

    out.push(ch);
    i++;
  }

  return out.join('');
}

interface AstNode {
  type?: string;
  name?: string | AstNode[];
  variable?: boolean | string;
  escaped?: boolean;
  quote?: string;
  value?: unknown;
  op?: string;
  args?: AstNode[];
  operands?: AstNode[];
  rules?: AstNode[];
  selectors?: AstNode[];
  root?: boolean;
  options?: Record<string, unknown>;
  path?: AstNode;
  condition?: AstNode;
  _index?: number;
  [key: string]: unknown;
}

function getDeclarationPropName(node: AstNode): string {
  if (typeof node.name === 'string') return node.name.toLowerCase();
  if (Array.isArray(node.name)) {
    return node.name
      .map(part => (typeof part?.value === 'string' ? part.value : ''))
      .join('')
      .toLowerCase();
  }
  return '';
}

function findFirstIndex(node: unknown, fallback: number): number {
  if (!node || typeof node !== 'object') return fallback;
  if (Array.isArray(node)) {
    for (const item of node) {
      const idx = findFirstIndex(item, -1);
      if (idx >= 0) return idx;
    }
    return fallback;
  }
  const n = node as AstNode;
  if (typeof n._index === 'number' && n._index >= 0) return n._index;
  for (const key of Object.keys(n)) {
    if (key === 'parent' || key === '_fileInfo' || key === 'fileInfo' || key === 'currentFileInfo') continue;
    const idx = findFirstIndex(n[key], -1);
    if (idx >= 0) return idx;
  }
  return fallback;
}

function isColorOrVarNode(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false;
  const n = node as AstNode;
  if (n.type === 'Color' || n.type === 'Variable' || n.type === 'Call') return true;
  if (n.type === 'Expression' && Array.isArray(n.value) && n.value.length === 1) {
    return isColorOrVarNode(n.value[0]);
  }
  return false;
}

function extractImportPath(node: AstNode): string {
  const p = node.path;
  if (!p) return '';
  if (typeof p.value === 'string') return p.value;
  if (p.type === 'Url' && p.value && typeof (p.value as AstNode).value === 'string') {
    return (p.value as AstNode).value as string;
  }
  return '';
}

interface WalkContext {
  nestedDepth: number;
  inCssMathDepth: number;
  inCssColorFuncDepth: number;
  inConditionDepth: number;
  currentProp: string;
  lastIndex: number;
}

function parseLessAst(src: string, filename: string): Promise<AstNode> {
  return new Promise((resolve, reject) => {
    less.parse(
      src,
      { filename, processImports: false, javascriptEnabled: true },
      (err: Error | null, root: AstNode) => {
        if (err) reject(err);
        else resolve(root);
      },
    );
  });
}

async function auditLessSource(rawSrc: string, filename = '<memory>.less'): Promise<LessFeatureIssue[]> {
  // less.parse 内部会剥离 UTF-8 BOM 并归一化换行，预先对齐源码使 node._index 偏移严格精确
  const src = rawSrc.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const issues: LessFeatureIssue[] = [];
  const lineStarts = buildLineStarts(src);

  const push = (index: number, kind: LessFeatureKind, message: string): void => {
    const line = indexToLine(lineStarts, index);
    issues.push({
      filename,
      line,
      kind,
      message,
      snippet: lineSnippet(src, lineStarts, line),
    });
  };

  // 词法扫描（已剔除块注释与单行注释）：捕获所有 @{var} 插值（含选择器、属性名、字符串/URL 内插值）
  const stripped = stripLessComments(src);
  const interpRe = /@\{[\w-]+\}/g;
  let interpMatch: RegExpExecArray | null;
  while ((interpMatch = interpRe.exec(stripped)) !== null) {
    push(interpMatch.index, 'var-interpolation', `禁止使用 Less 变量插值 ${interpMatch[0]}`);
  }

  let root: AstNode;
  try {
    root = await parseLessAst(src, filename);
  } catch (err) {
    const e = err as { line?: number; message?: string };
    const line = typeof e?.line === 'number' && e.line > 0 ? e.line : 1;
    issues.push({
      filename,
      line,
      kind: 'parse-error',
      message: `Less 解析失败: ${e?.message ?? String(err)}`,
      snippet: lineSnippet(src, lineStarts, line),
    });
    return issues;
  }

  const visited = new WeakSet<object>();

  const walk = (node: unknown, ctx: WalkContext): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item, ctx);
      return;
    }
    if (visited.has(node)) return;
    visited.add(node);

    const n = node as AstNode;
    const nodeIndex = typeof n._index === 'number' && n._index >= 0 ? n._index : ctx.lastIndex;
    const nextCtx: WalkContext = { ...ctx, lastIndex: nodeIndex };

    switch (n.type) {
      case 'Ruleset': {
        if (!n.root) nextCtx.nestedDepth = ctx.nestedDepth + 1;
        break;
      }
      case 'Media':
      case 'Container': {
        nextCtx.nestedDepth = ctx.nestedDepth + 1;
        break;
      }
      case 'AtRule': {
        const atName = typeof n.name === 'string' ? n.name.toLowerCase() : '';
        if (atName.startsWith('@') && !STANDARD_CSS_AT_RULES.has(atName)) {
          push(nodeIndex, 'var-ref', `禁止使用非标准 At-Rule / Less 变量语法 ${n.name}`);
        }
        nextCtx.nestedDepth = ctx.nestedDepth + 1;
        break;
      }
      case 'Declaration': {
        if (n.variable === true) {
          push(nodeIndex, 'var-def', `禁止定义 Less 变量 ${String(n.name ?? '')}`);
        } else {
          nextCtx.currentProp = getDeclarationPropName(n);
        }
        break;
      }
      case 'Variable': {
        // 避免与词法扫描捕获的 @{var} 插值重复计数
        const isInterpolation = typeof n._index === 'number' && src.slice(n._index, n._index + 2) === '@{';
        if (!isInterpolation) {
          push(nodeIndex, 'var-ref', `禁止引用 Less 变量 ${String(n.name ?? '')}`);
        }
        break;
      }
      case 'VariableCall': {
        push(nodeIndex, 'var-ref', `禁止调用 Less 分离规则集变量 ${String(n.variable ?? '')}`);
        break;
      }
      case 'MixinDefinition': {
        const idx = findFirstIndex(n, nodeIndex);
        push(idx, 'mixin-def', `禁止定义 Less Mixin ${String(n.name ?? '')}`);
        nextCtx.nestedDepth = ctx.nestedDepth + 1;
        break;
      }
      case 'MixinCall': {
        const idx = findFirstIndex(n, nodeIndex);
        push(idx, 'mixin-call', '禁止调用 Less Mixin');
        break;
      }
      case 'Extend': {
        push(nodeIndex, 'extend', '禁止使用 Less &:extend / :extend');
        break;
      }
      case 'Call': {
        const fnName = typeof n.name === 'string' ? n.name.toLowerCase() : '';
        const args = Array.isArray(n.args) ? n.args : [];
        if (CSS_MATH_FUNCS.has(fnName)) {
          nextCtx.inCssMathDepth = ctx.inCssMathDepth + 1;
        }
        if (CSS_COLOR_FUNCS.has(fnName)) {
          nextCtx.inCssColorFuncDepth = ctx.inCssColorFuncDepth + 1;
        }
        if ((fnName === 'rgba' || fnName === 'rgb') && args.length === 2) {
          push(nodeIndex, 'less-function', `禁止使用 Less 双参颜色函数 ${n.name}(color, alpha)`);
        } else if (CSS_FILTER_OVERLAP_FUNCS.has(fnName)) {
          const isCssFilter =
            args.length === 1 && (CSS_FILTER_PROPS.has(ctx.currentProp) || !isColorOrVarNode(args[0]));
          if (!isCssFilter) {
            push(nodeIndex, 'less-function', `禁止使用 Less 颜色内置函数 ${n.name}()`);
          }
        } else if (LESS_BUILTIN_FUNCS.has(fnName)) {
          push(nodeIndex, 'less-function', `禁止使用 Less 内置函数 ${n.name}()`);
        }
        break;
      }
      case 'Quoted': {
        if (n.escaped === true && typeof n._index === 'number' && src[n._index] === '~') {
          push(n._index, 'escaped-or-js', "禁止使用 Less ~'...' / ~\"...\" 转义字符串");
        }
        break;
      }
      case 'JavaScript': {
        push(nodeIndex, 'escaped-or-js', '禁止使用 Less 反引号内联 JavaScript');
        break;
      }
      case 'Operation': {
        if (ctx.inCssMathDepth === 0) {
          const isCssSlash =
            n.op === '/' && (CSS_SLASH_PROPS.has(ctx.currentProp) || ctx.inCssColorFuncDepth > 0);
          if (!isCssSlash) {
            const idx = findFirstIndex(n, nodeIndex);
            push(idx, 'bare-arithmetic', `禁止脱离 calc/min/max/clamp 的编译期算术 (${String(n.op ?? '')})`);
          }
        }
        break;
      }
      case 'Condition': {
        if (ctx.inConditionDepth === 0) {
          const idx = findFirstIndex(n, nodeIndex);
          push(idx, 'guard', '禁止使用 Less when (...) 守卫表达式');
        }
        nextCtx.inConditionDepth = ctx.inConditionDepth + 1;
        break;
      }
      case 'Import': {
        if (ctx.nestedDepth > 0) {
          push(nodeIndex, 'nested-import', '禁止在选择器或规则块内部嵌套 @import');
        }
        if (n.options && Object.keys(n.options).length > 0) {
          push(nodeIndex, 'import-options', `禁止使用 Less @import (${Object.keys(n.options).join(', ')}) 选项`);
        }
        const importPath = extractImportPath(n);
        if (importPath.startsWith('~')) {
          push(nodeIndex, 'import-tilde', `禁止使用 Less @import '${importPath}' 波浪号路径`);
        }
        break;
      }
      default:
        break;
    }

    for (const key of Object.keys(n)) {
      if (
        key === 'parent' ||
        key === '_fileInfo' ||
        key === 'fileInfo' ||
        key === 'currentFileInfo' ||
        key === 'evaldCondition'
      ) {
        continue;
      }
      walk(n[key], nextCtx);
    }
  };

  walk(root, {
    nestedDepth: 0,
    inCssMathDepth: 0,
    inCssColorFuncDepth: 0,
    inConditionDepth: 0,
    currentProp: '',
    lastIndex: 0,
  });

  issues.sort((a, b) => a.line - b.line || a.kind.localeCompare(b.kind));
  return issues;
}

function collectLessFiles(rootDir: string, scopes: readonly string[] = ['src']): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  const visit = (target: string): void => {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.isFile()) {
      if (target.endsWith('.less') && !seen.has(target)) {
        seen.add(target);
        out.push(target);
      }
      return;
    }
    if (!stat.isDirectory()) return;
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        visit(path.join(target, entry.name));
      } else if (entry.isFile() && entry.name.endsWith('.less')) {
        const full = path.join(target, entry.name);
        if (!seen.has(full)) {
          seen.add(full);
          out.push(full);
        }
      }
    }
  };

  for (const scope of scopes) {
    const abs = path.isAbsolute(scope) ? scope : path.resolve(rootDir, scope);
    visit(abs);
  }
  out.sort();
  return out;
}

async function auditLessFile(filePath: string, rootDir?: string): Promise<LessFeatureIssue[]> {
  const src = fs.readFileSync(filePath, 'utf8');
  const displayName = rootDir ? path.relative(rootDir, filePath).split(path.sep).join('/') : filePath;
  return auditLessSource(src, displayName);
}

async function auditLessScope(
  rootDir: string,
  scopes: readonly string[] = ['src'],
): Promise<LessAuditResult> {
  const files = collectLessFiles(rootDir, scopes);
  const allIssues: LessFeatureIssue[] = [];
  const byKind: Record<string, number> = {};
  const affected = new Set<string>();

  for (const file of files) {
    const issues = await auditLessFile(file, rootDir);
    if (issues.length > 0) affected.add(file);
    for (const issue of issues) {
      allIssues.push(issue);
      byKind[issue.kind] = (byKind[issue.kind] || 0) + 1;
    }
  }

  return {
    fileCount: files.length,
    issues: allIssues,
    byKind,
    affectedFiles: affected.size,
  };
}

function parseScopeArg(argv: string[]): string[] {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--scope' && i + 1 < argv.length) {
      return argv[i + 1]
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    }
    if (arg.startsWith('--scope=')) {
      return arg
        .slice('--scope='.length)
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    }
  }
  return ['src'];
}

async function main(argv: string[], rootDir = path.resolve(__dirname, '..')): Promise<number> {
  const scopes = parseScopeArg(argv);
  const check = argv.includes('--check') || (!argv.includes('--stats') && argv.length === 0);
  const stats = argv.includes('--stats');

  const result = await auditLessScope(rootDir, scopes);

  if (stats) {
    console.log(
      `扫描范围: ${scopes.join(', ')}（${result.fileCount} 个 .less 文件，命中 ${result.affectedFiles} 个文件，共 ${result.issues.length} 处）`,
    );
    const rows = Object.entries(result.byKind).sort((a, b) => b[1] - a[1]);
    for (const [kind, count] of rows) {
      console.log(String(count).padStart(6), kind);
    }
  }

  if (check) {
    if (result.issues.length === 0) {
      console.log(`audit-less-features 通过：检查 ${result.fileCount} 个 .less 文件，发现 0 处 Less 专有语法。`);
      return 0;
    }
    console.error(
      `audit-less-features 失败：检查 ${result.fileCount} 个 .less 文件，在 ${result.affectedFiles} 个文件中发现 ${result.issues.length} 处 Less 专有语法：`,
    );
    for (const issue of result.issues) {
      console.error(
        `  ${issue.filename}:${issue.line} [${issue.kind}] ${issue.message}${issue.snippet ? ` — ${issue.snippet}` : ''}`,
      );
    }
    return 1;
  }

  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2)).then(
    code => {
      process.exitCode = code;
    },
    err => {
      console.error(err);
      process.exitCode = 1;
    },
  );
}

module.exports = {
  DEFAULT_SHARED_SCOPES,
  auditLessFile,
  auditLessScope,
  auditLessSource,
  collectLessFiles,
  main,
  stripLessComments,
};

export type AuditLessFeaturesExports = {
  DEFAULT_SHARED_SCOPES: typeof DEFAULT_SHARED_SCOPES;
  auditLessFile: typeof auditLessFile;
  auditLessScope: typeof auditLessScope;
  auditLessSource: typeof auditLessSource;
  collectLessFiles: typeof collectLessFiles;
  main: typeof main;
  stripLessComments: typeof stripLessComments;
};
