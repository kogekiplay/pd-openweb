#!/usr/bin/env node
/**
 * strict 欠债闸门：默认全仓 strict，只有【明确记在欠债清单里的存量文件】可以不干净。
 *
 * 【2026-09-23 从「白名单」翻转成「欠债清单」】
 * 原来记的是「已达标」的文件（671 个），名单外不管。方向是反的，两个后果：
 *   - **新文件天生在管辖之外**，得有人记得跑 --widen 才进来，漏了没人知道；
 *   - 数字越涨越像进度，实际上分母（未受管文件）才是风险所在。
 * 翻转之后默认值变成「必须 strict 干净」，清单是**存量欠债**、只许变短。
 * 清单归零时这个文件和它守的那份 json 一起删掉，tsconfig.json 里直接写 strict:true。
 *
 * 【口径 = 终点配置（2026-09-23 起）】不只是 strict + noImplicitAny，而是 tsconfig 终点要开的
 * 全部严格开关（见 TARGET_FLAGS）。清单外的文件在切换那一刻已经全部按终点口径清干净，
 * 所以切换没有往清单里加任何文件。之后新写的文件一上来就要满足终点配置，不会再攒出一批
 * 「strict 干净、终点下却是脏的」文件 —— 为了切换，先分几批清掉了这样的 34 个文件 / 238 条。
 *
 * 判据
 * ----
 *   - 清单【外】的任何文件出现 strict 诊断 -> 失败。新文件、新目录、
 *     以及原本干净的文件退化，全都落在这一条里。
 *   - 清单【内】的文件按 TS 诊断码分别限额，只允许持平或减少。
 *   - 清单里的文件已经不存在 -> 失败，要求清理，避免清单里攒死条目。
 *   - 清单里的文件已经达标 -> 提示可以跑 --shrink 把它踢出去（不强制失败，
 *     免得一次大范围修复变成「必须同时改清单」的连锁）。
 *
 * 为什么必须跑【全量】tsc 而不是只编译清单外的文件
 * ------------------------------------------------
 * 一个文件的诊断取决于它 import 进来的类型。只把部分文件喂给 tsc，
 * 那些没被显式列出的依赖会走 node_modules 解析或干脆解析失败，
 * 得到的诊断与真实构建不一致 —— 既可能漏报，也可能凭空多出 TS2307。
 * 所以这里编译整个 program，只在【报告】阶段按清单过滤。
 *
 * 用法：
 *   node scripts/typecheck/tsc-strict-gate.ts            # 校验
 *   node scripts/typecheck/tsc-strict-gate.ts --shrink   # 把已达标的文件移出清单（棘轮收紧）
 *   node scripts/typecheck/tsc-strict-gate.ts --shrink --bootstrap-from <诊断输出> # 从原始基线迁移旧清单
 *   node scripts/typecheck/tsc-strict-gate.ts --stats    # 打印全仓 strict 进度
 *   STRICT_DEBT_BASE_REF=<目标分支或提交> ...             # 同时校验清单配额没有被调高
 *   SKIP_TYPECHECK=1 ...                                 # 与既有闸门一致的跳过开关
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const chalk = require('chalk').default;

const ROOT = path.resolve(__dirname, '../..');
const DEBT = path.join(__dirname, 'strict-debt.json');

const args = process.argv.slice(2);
const SHRINK = args.includes('--shrink');
const STATS = args.includes('--stats');
const BOOTSTRAP = args.indexOf('--bootstrap-from');
const FLOOR = 1000;

// 与 tsc-gate.js 同款的诊断头行解析。缩进行是同一条诊断的展开说明，不单独计数。
const HEAD = /^(\S[^(]*)\((\d+),(\d+)\): (error|warning) (TS\d+): (.*)$/;
const GLOBAL_DIAGNOSTIC = /^(?:error|warning) TS\d+:/m;

// tsconfig.json 里还没打开、但终点配置要开的严格开关。某个开关在 tsconfig.json 里永久打开后，
// 从这里删掉即可（留着也无害，只是重复）。
const TARGET_FLAGS = [
  '--strict',
  '--noImplicitAny',
  '--noUncheckedIndexedAccess',
  '--exactOptionalPropertyTypes',
  '--noPropertyAccessFromIndexSignature',
];

type Diagnostic = { code: string; line: string };
type DiagnosticMap = Map<string, Diagnostic[]>;
type CodeCounts = Record<string, number>;
type Debt = { files: string[]; counts?: Record<string, CodeCounts> };

function normalizeFile(file: string) {
  const normalized = file.replace(/\\/g, '/');
  return path.posix.normalize(path.isAbsolute(normalized) ? path.relative(ROOT, normalized) : normalized);
}

function countCodes(diagnostics: Diagnostic[]): CodeCounts {
  const counts: CodeCounts = {};
  for (const { code } of diagnostics) counts[code] = (counts[code] ?? 0) + 1;
  return counts;
}

function readDebt(raw: string): Debt {
  const { files, counts } = JSON.parse(raw) as Debt;
  if (!Array.isArray(files) || files.some(file => typeof file !== 'string' || !file || file !== normalizeFile(file)) ||
      new Set(files).size !== files.length) {
    throw new Error('欠债文件清单无效');
  }
  if (counts !== undefined && (
    !counts || typeof counts !== 'object' || Array.isArray(counts) || Object.keys(counts).length !== files.length ||
    files.some(file => {
      const codes = counts[file];
      return !Object.hasOwn(counts, file) || !codes || typeof codes !== 'object' || Array.isArray(codes) ||
        !Object.keys(codes).length || Object.entries(codes).some(([code, count]) =>
          !/^TS\d+$/.test(code) || !Number.isSafeInteger(count) || count <= 0,
        );
    })
  )) {
    throw new Error('逐码配额无效或与欠债文件清单不一致');
  }
  return counts === undefined ? { files } : { files, counts };
}

function countDebt(files: string[], diagnostics: DiagnosticMap): Debt {
  return { files, counts: Object.fromEntries(files.map(file => [file, countCodes(diagnostics.get(file) ?? [])])) };
}

function quotaRegressions(current: Debt, baseline: Debt): string[] {
  const listed = new Set(baseline.files);
  return current.files.flatMap(file => {
    if (!listed.has(file)) return [`${file} 不在欠债清单里`];
    if (!baseline.counts) return [];
    return Object.entries(current.counts?.[file] ?? {}).flatMap(([code, count]) => {
      const maximum = baseline.counts?.[file]?.[code] ?? 0;
      return count > maximum ? [`${file} ${code}: ${maximum} -> ${count}`] : [];
    });
  });
}

function writeDebt(debt: Debt) {
  const dir = fs.mkdtempSync(path.join(path.dirname(DEBT), '.strict-debt-'));
  try {
    const file = path.join(dir, 'strict-debt.json');
    fs.writeFileSync(file, `${JSON.stringify(debt, null, 2)}\n`);
    fs.renameSync(file, DEBT);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

interface StrictRunResult {
  out: string;
  ms: number;
}

function runStrictTsc(): StrictRunResult {
  const started = Date.now();
  // 【不能用 npx】npx 找的是 registry / 全局，不是工作区里的那个 tsc。
  // 2026-09-15 换 nodeLinker 时就是它静默失败、输出为空，而下面把「0 条诊断」
  // 读成了「全仓 strict 干净」—— 棘轮直接失明。
  const tsc = path.join(path.dirname(require.resolve('@typescript/native/package.json')), 'bin/tsc');
  const res = spawnSync(process.execPath, [tsc, '--noEmit', '--pretty', 'false', ...TARGET_FLAGS], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  const out = `${res.stdout || ''}\n${res.stderr || ''}`;
  // Native tsc returns 1 for ordinary diagnostics when running with --noEmit.
  if (res.error || res.signal || (res.status !== 0 && res.status !== 1) || res.stderr?.trim()) {
    console.error(`strict 编译未正常退出（${res.error?.message || res.signal || `退出码 ${res.status}`}）。`);
    console.error((res.stderr || res.stdout || '').slice(0, 1000));
    process.exit(2);
  }
  if (GLOBAL_DIAGNOSTIC.test(out)) {
    console.error('strict 编译出现无法归属到文件的全局诊断：');
    out.split('\n').filter(line => GLOBAL_DIAGNOSTIC.test(line)).slice(0, 20).forEach(line => console.error(line));
    process.exit(2);
  }
  return { out, ms: Date.now() - started };
}

function parse(out: string): DiagnosticMap {
  const byFile: DiagnosticMap = new Map();

  for (const line of out.split('\n')) {
    const m = line.match(HEAD);
    if (!m) continue;
    const [, filename, , , , code] = m;
    if (!filename || !code) continue;
    const file = normalizeFile(filename);
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file)?.push({ code, line });
  }

  return byFile;
}

// 参与编译且【应当】被闸门管理的文件。
// src/library 是预打包压缩产物（与 tsc-gate.js 的噪声定义保持一致），不纳入。
function allCompiledFiles() {
  /* 【--others --exclude-standard 不能去掉】光用 git ls-files 只列【已跟踪】的文件，
     于是「新建但还没 git add 的文件」整个落在管辖之外 —— 本地跑闸门显示通过，
     等到 pre-push（那时文件已被跟踪）才当场失败。
     翻转成欠债清单的全部意义就是「新文件默认受管」，漏掉未跟踪文件等于没翻转。
     实测过：新建一个 export function bad(x) { return x.whatever } 放在 src 下，
     不加这两个参数时闸门一声不吭。
     --exclude-standard 让 .gitignore 照常生效，构建产物不会被卷进来。 */
  const res = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src', 'types'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (res.error || res.status !== 0) {
    console.error(`strict 无法列出工作区文件（${res.error?.message || res.signal || `退出码 ${res.status}`}）。`);
    process.exit(2);
  }
  // --cached 与 --others 理论上不重叠，去重只是保险；泛型必须写，否则推成 Set<unknown>
  return (
    [...new Set<string>(String(res.stdout || '').split('\n').map(normalizeFile))]
      // 【两个后缀都要排】spec 是测试脚手架不是产品代码，口径要和差分门禁
      //（tsconfig.gate.json 的 exclude）一致。2026-09-15 把 69 个 spec 改成 .ts
      // 时这里还只排 .spec.js，它们整批混进来，把「strict-clean 605/4252」
      // 一夜刷成「674/4321」——进度数字凭空虚高 69，而产品代码一行没改。
      // 它们由 tsconfig.tools.json 的零容忍门禁负责。
      .filter((f: string) => /\.tsx?$/.test(f) && !f.startsWith('src/library/') && !/\.spec\.(js|ts)$/.test(f) && fs.existsSync(path.join(ROOT, f)))
  );
}

if (process.env['SKIP_TYPECHECK'] === '1') {
  console.log(chalk.yellow('SKIP_TYPECHECK=1 —— strict 欠债闸门已跳过。'));
  process.exit(0);
}

const { out, ms } = runStrictTsc();
const byFile = parse(out);
const compiled = allCompiledFiles();
// 未定义标识符由 tsc 接管 ESLint no-undef 的职责，欠债清单不能豁免。
const undefinedNames = compiled.flatMap((f: string) =>
  (byFile.get(f) || []).filter(({ code }) => /^TS(?:2304|2552|18004|2662|2663)$/.test(code)),
);
if (undefinedNames.length) {
  console.error(`未定义标识符门禁失败：${undefinedNames.length} 条，strict 欠债清单不能豁免。`);
  undefinedNames.slice(0, 40).forEach(({ line }) => console.error(`  ${line}`));
  process.exit(1);
}
const dirty = compiled.filter((f: string) => byFile.has(f));
const clean = compiled.filter((f: string) => !byFile.has(f));

// ── 安全网：诊断数异常地少 = 编译器塌了，不是全仓变干净了 ──────────────────
// 差分门禁早就有这道网（"剔噪后不足预期 50% 就拒绝执行"），这边一直没有。
// 2026-09-15 换 nodeLinker 时 npx 静默失败、输出为空，这个脚本把「0 条诊断」
// 读成了「4252/4252 全部 strict-clean」并【通过】—— 闸门彻底失明，
// 而且当时的 --widen 会把全仓写进名单，之后再也报不出回退。
// 阈值取 1000：本仓 strict 全量长期在 5 万条以上，跌到四位数以下一定是出事了。
// 【等欠债真的快清完时记得下调这个阈值】它到那时会从安全网变成绊脚石。
const totalDiagnostics = [...byFile.values()].reduce((a, l) => a + l.length, 0);
if (totalDiagnostics < FLOOR) {
  console.error(
    chalk.red(
      `\n拒绝执行：strict 全量诊断只有 ${totalDiagnostics} 条（下限 ${FLOOR}），` +
        '这几乎一定是 tsc 没跑起来，而不是代码变干净了。',
    ),
  );
  console.error(chalk.gray('  tsc 的原始输出（前 400 字）：'));
  console.error(chalk.gray(`  ${(out || '(空)').slice(0, 400)}`));
  process.exit(2);
}

if (STATS) {
  console.log(chalk.cyan(`strict 全量诊断 ${totalDiagnostics} 条，涉及 ${byFile.size} 个文件`));
  console.log(
    chalk.cyan(
      `已 strict-clean ${clean.length} / ${compiled.length} 个文件（${((clean.length / compiled.length) * 100).toFixed(1)}%）`,
    ),
  );
  const codes = countCodes([...byFile.values()].flat());
  console.log(chalk.gray('  Top 错误码：'));
  Object.entries(codes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .forEach(([c, n]) => console.log(chalk.gray(`    ${c}  ${n}`)));
  process.exit(0);
}

let debt: Debt;
let comparison: Debt | undefined;
let bootstrap: Debt | undefined;
try {
  debt = readDebt(fs.readFileSync(DEBT, 'utf8'));
  if (BOOTSTRAP !== -1) {
    const source = args[BOOTSTRAP + 1];
    if (!SHRINK || debt.counts || !source || source.startsWith('--')) {
      throw new Error('--bootstrap-from 仅在旧清单首次 --shrink 时接收基线编译输出');
    }
    const raw: string = fs.readFileSync(source, 'utf8');
    const baseline = parse(raw);
    if (GLOBAL_DIAGNOSTIC.test(raw) || [...baseline.values()].reduce((total, lines) => total + lines.length, 0) < FLOOR ||
        debt.files.some(file => !baseline.has(file))) {
      throw new Error('基线编译输出不完整，必须覆盖旧清单中的每个文件');
    }
    bootstrap = countDebt(debt.files, baseline);
  } else if (SHRINK && !debt.counts) {
    throw new Error('首次收紧需要 --bootstrap-from 和原始基线的 strict 编译输出');
  }

  const ref = process.env['STRICT_DEBT_BASE_REF'];
  if (ref) {
    const result = spawnSync('git', ['show', `${ref}:scripts/typecheck/strict-debt.json`], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024,
    });
    if (result.error || result.status !== 0) throw new Error(`无法读取 ${ref} 的 strict 欠债清单`);
    comparison = readDebt(result.stdout);
    if (comparison.counts && !debt.counts) throw new Error('不能从逐码清单回退为旧文件清单');
  }
} catch (error) {
  console.error(chalk.red(`strict 欠债清单读取失败：${String(error)}`));
  process.exit(2);
}

const current = countDebt(dirty.sort(), byFile);
const offenders = quotaRegressions(current, bootstrap ?? debt);
if (comparison) offenders.push(...quotaRegressions(debt, comparison));
if (offenders.length) {
  console.error(chalk.red(`\nstrict 欠债闸门失败：${offenders.length} 项欠债超出基线`));
  offenders.slice(0, 20).forEach(message => console.error(`  ${message}`));
  process.exit(1);
}

if (SHRINK) {
  writeDebt(current);
  console.log(chalk.green(`欠债清单已收紧：${debt.files.length} -> ${dirty.length}（移出 ${debt.files.length - dirty.length}）`));
  console.log(chalk.gray(`  当前 strict-clean ${clean.length} / ${compiled.length} 个文件`));
  process.exit(0);
}

const compiledSet = new Set(compiled);
const stale = debt.files.filter(file => !compiledSet.has(file));
if (stale.length) {
  console.error(chalk.red(`\n欠债清单里有 ${stale.length} 个文件已经不存在了，请从清单里删掉：\n`));
  stale.slice(0, 20).forEach(file => console.error(`  ${file}`));
  process.exit(1);
}

console.log(chalk.green(
  `strict 欠债闸门通过：清单 ${debt.files.length} 个文件 | 全仓 strict-clean ${clean.length}/${compiled.length} | tsc ${(ms / 1000).toFixed(1)}s`,
));
if (!debt.counts) console.log(chalk.yellow('当前为旧版文件清单，尚未锁定各 TS 诊断码次数。'));
if (debt.files.length > dirty.length) {
  console.log(chalk.gray(`  清单里有 ${debt.files.length - dirty.length} 个文件已达标，可跑 --shrink 把它们移出去。`));
}
process.exit(0);
