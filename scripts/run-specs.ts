#!/usr/bin/env node
/**
 * Behaviour-spec runner for the *.spec.js files under src/, scripts/ and CI/.
 *
 * Zero new dependencies by design: each spec is a plain Node script using the
 * built-in `assert`, run in its own child process. This runner only needs to
 * start processes, collect exit codes, and buffer output. That is ~100 lines --
 * adding jest/vitest would cost the suite its main property (no new deps) and
 * would fight the repo's .babelrc. See scripts/spec-harness.js.
 *
 * Usage:
 *   node scripts/run-specs.js                  # all specs, parallel
 *   node scripts/run-specs.ts --filter router  # only paths containing "router"
 *   node scripts/run-specs.ts --filter "router|gate-cache" # either literal substring
 *   node scripts/run-specs.js --concurrency 1  # serial (readable interleaving)
 *   node scripts/run-specs.ts --slowest 10     # show the 10 longest spec durations
 *   SKIP_TESTS=1 node scripts/run-specs.js     # opt out (mirrors SKIP_TYPECHECK)
 */

const fs: typeof import('node:fs') = require('fs');
const os: typeof import('node:os') = require('os');
const path: typeof import('node:path') = require('path');
const { execFile }: typeof import('node:child_process') = require('child_process');
// chalk 5+ 是纯 ESM（package.json 里 "type": "module"、exports 没有 CJS 条件）。
// Node 22 起 require(esm) 已稳定，本仓 engines 要求 >=26.8.1，所以 require 本身没问题——
// 但拿到的是 ESM 命名空间对象，具名导出在 .default 上，直接 chalk.gray 是 undefined
//（表现为 `chalk.gray is not a function`，而不是 require 报错，所以别误判成「装错了」）。
const chalk: typeof import('chalk').default = require('chalk').default;

const ROOT = path.resolve(__dirname, '..');
// CI：构建/dev-server 那套脚本也归这里管（CI/serve.spec.js 守的是代理配置的成对性）。
const SEARCH_DIRS = ['src', 'scripts', 'CI'];

// 单个 spec 的墙钟上限。实测最慢的 spec < 3s，30s 是很宽的余量。
// 没有这道保险时，任何一个留下未关闭句柄（定时器、监听器）的 spec 会让
// pre-push 和 release 无限期挂起，且不给任何诊断信息 —— 比失败更难查。
// 已知有 spec 真的在跑定时器：SearchInput 用真实 setTimeout，CountDown 打桩 setInterval。
const DEFAULT_TIMEOUT_MS = 30000;
// Specs can start their own child processes (BtnTd tests native rejection exits).
// Using every logical CPU oversubscribes the host and can exhaust the unchanged
// per-spec wall-clock limit. Bound the default; explicit --concurrency still works.
const DEFAULT_CONCURRENCY = Math.min(4, os.availableParallelism());
const slowSpecs = new Set([
  'src/pages/worksheet/common/PrintQrBarCode/vectorLabel.spec.ts',
  'src/pages/FormSet/components/BtnTd.spec.ts',
  'src/pages/FormSet/containers/FunctionalSwitch/index.spec.ts',
  'src/pages/FormSet/containers/Print/PrintSortableItem.spec.ts',
  'src/pages/FormSet/containers/Print/index.spec.ts',
  'src/pages/FormSet/containers/Share/index.spec.ts',
  'src/pages/FormSet/containers/Share/ShareCardSet/index.spec.ts',
  'src/pages/FormSet/components/EditPrint.spec.ts',
  'src/pages/FormSet/index.spec.ts',
  'scripts/run-specs.spec.ts',
]);

// These type-contract specs predate the runner's external scratch directory.
const TYPE_FIXTURE_CACHE = path.join(ROOT, 'node_modules/.cache');
const TYPE_FIXTURE_SPECS = new Set([
  'src/components/Agent/agentEventBus.spec.ts',
  'src/components/Agent/AppBuilder/fileStore.spec.ts',
  'src/components/Agent/AppBuilder/previewNavigation.spec.ts',
  'src/ming-ui/components/Checkbox.spec.ts',
  'src/ming-ui/components/DatePicker/Calendar.spec.ts',
  'src/ming-ui/components/Dropdown.spec.ts',
  'src/ming-ui/components/Menu.spec.ts',
  'src/ming-ui/components/NewDateTimePicker/date-time-range-picker/index.spec.ts',
  'src/ming-ui/components/PositionContainer.spec.ts',
  'src/ming-ui/components/Radio.spec.ts',
  'src/ming-ui/components/TimePicker/TimePicker.spec.ts',
]);

interface RunnerArgs {
  filter: string | null | undefined;
  concurrency: number;
  timeout: number;
  slowest: number;
}
interface SpecResult {
  spec: string;
  ok: boolean;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  ms: number;
}
function parseArgs(argv: string[]): RunnerArgs {
  const args: RunnerArgs = { filter: null, concurrency: DEFAULT_CONCURRENCY, timeout: DEFAULT_TIMEOUT_MS, slowest: 0 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--filter') args.filter = argv[++i];
    else if (argv[i] === '--concurrency') args.concurrency = Math.max(1, parseInt(String(argv[++i]), 10) || 1);
    else if (argv[i] === '--timeout')
      args.timeout = Math.max(1000, parseInt(String(argv[++i]), 10) || DEFAULT_TIMEOUT_MS);
    else if (argv[i] === '--slowest') args.slowest = Math.max(0, parseInt(String(argv[++i]), 10) || 0);
  }
  return args;
}

// suffix 可以是单个字符串，也可以是一组（.spec.js / .spec.ts 两种都要发现）。
// 【为什么要收 .ts】全仓在往 TypeScript 迁，spec 也会跟着改名。如果这里只认 .js，
// 改名的那一刻那条 spec 就【静默消失】——门禁数字从 72 掉到 71，没有任何报错。
const SPEC_SUFFIXES = ['.spec.js', '.spec.ts'];
const TEST_SUFFIXES = ['.test.js', '.test.ts'];

function discover(dir: string, out: string[], suffix: string | string[]): string[] {
  const suffixes = Array.isArray(suffix) ? suffix : [suffix];
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const entry of fs.readdirSync(abs, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !suffixes.some(x => entry.name.endsWith(x))) continue;
    out.push(path.relative(ROOT, path.join(entry.parentPath, entry.name)));
  }
  return out;
}

function runOne(spec: string, timeoutMs: number): Promise<SpecResult> {
  return new Promise<SpecResult>(resolve => {
    const started = performance.now();
    const args = [path.join(ROOT, spec)];
    const scratch = TYPE_FIXTURE_SPECS.has(spec) ? fs.mkdtempSync('/tmp/openweb-type-spec-') : undefined;
    const env = { ...process.env };
    if (env['NODE_COMPILE_CACHE'] === undefined && fs.existsSync(path.join(ROOT, 'node_modules'))) {
      env['NODE_COMPILE_CACHE'] = path.join(ROOT, 'node_modules/.cache/openweb-node-compile');
    }
    if (scratch) {
      fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(scratch, 'node_modules'), 'dir');
      env['OPENWEB_TYPE_SPEC_DIR'] = scratch;
      args.unshift('--require', __filename);
    }
    execFile(
      process.execPath,
      args,
      { cwd: ROOT, env, maxBuffer: 16 * 1024 * 1024, timeout: timeoutMs, killSignal: 'SIGKILL' },
      (err, stdout, stderr) => {
        if (scratch) fs.rmSync(scratch, { recursive: true, force: true });
        // execFile 超时杀进程时 err.killed 为 true。把它和普通断言失败分开，
        // 否则「挂住」会伪装成「断言不过」，排查方向完全跑偏。
        const timedOut = !!(err && err.killed);
        resolve({ spec, ok: !err, timedOut, stdout, stderr, ms: performance.now() - started });
      },
    );
  });
}

async function pool<Item, Result>(
  items: Item[],
  limit: number,
  worker: (item: Item) => Promise<Result>,
): Promise<Result[]> {
  const results: Result[] = [];
  const pending = items.values();
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (true) {
        const item = pending.next();
        if (item.done) break;
        results.push(await worker(item.value));
      }
    }),
  );
  return results;
}

async function main(): Promise<void> {
  if (process.env['SKIP_TESTS'] === '1') {
    console.log(chalk.yellow('SKIP_TESTS=1 -- behaviour specs skipped.'));
    return;
  }

  // Naming guard. .gitignore once carried a bare `*.test.js` pattern (added by
  // the same 7.4.1 commit that deleted these tests), which silently swallowed
  // any test file so it never appeared in `git status`. *.spec.js is the only
  // supported name; fail loudly rather than let a file vanish again.
  const strays = discover('src', discover('scripts', [], TEST_SUFFIXES), TEST_SUFFIXES);
  if (strays.length) {
    console.error(chalk.red(`Found ${strays.length} *.test.{js,ts} file(s). Rename to *.spec.{js,ts}:`));
    strays.forEach(f => console.error(`  ${f}`));
    process.exitCode = 1;
    return;
  }

  const args = parseArgs(process.argv.slice(2));
  let specs = SEARCH_DIRS.reduce<string[]>((acc, d) => discover(d, acc, SPEC_SUFFIXES), []).sort();
  const filter = args.filter;
  if (filter) {
    const literal = specs.filter(spec => spec.includes(filter));
    const alternatives = filter.split('|').filter(Boolean);
    specs = literal.length || alternatives.length < 2
      ? literal
      : specs.filter(spec => alternatives.some(alternative => spec.includes(alternative)));
  } else {
    specs.sort((a, b) => Number(slowSpecs.has(b)) - Number(slowSpecs.has(a)));
  }

  if (!specs.length) {
    console.error(chalk.red(args.filter ? `No specs match "${args.filter}".` : 'No specs found.'));
    process.exitCode = 1;
    return;
  }

  console.log(chalk.gray(`Running ${specs.length} spec(s), concurrency ${args.concurrency}...`));
  const started = Date.now();
  // Output is fully buffered per spec: with concurrency > 1, streaming child
  // stdout straight through would interleave into nonsense.
  const results = await pool(specs, args.concurrency, s => runOne(s, args.timeout));
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  const failed = results.filter(r => !r.ok);
  const timedOut = results.filter(r => r.timedOut);
  const warned = results.filter(r => r.ok && r.stderr.includes('[known-failure]'));

  for (const r of timedOut) {
    console.log(chalk.red(`TIMEOUT  ${r.spec}  (>${args.timeout}ms，已 SIGKILL)`));
    console.log(chalk.gray('         多半是留了未关闭的句柄（定时器/监听器）。用 --timeout 调整上限。'));
  }

  for (const r of warned) {
    console.log(chalk.yellow(`known-failure  ${r.spec}`));
    r.stderr
      .split('\n')
      .filter(l => l.includes('[known-failure]'))
      .forEach(l => console.log(chalk.yellow(`  ${l.trim()}`)));
  }

  for (const r of failed) {
    console.log(chalk.red(`\nFAIL  ${r.spec}`));
    const out = `${r.stdout}${r.stderr}`.trimEnd().split('\n');
    out.slice(-25).forEach(l => console.log(`      ${l}`));
  }

  if (args.slowest) {
    const slowest = [...results].sort((a, b) => b.ms - a.ms || a.spec.localeCompare(b.spec)).slice(0, args.slowest);
    console.log(chalk.gray(`\nSlowest ${slowest.length} spec(s):`));
    for (const { ms, spec } of slowest) console.log(chalk.gray(`  ${Math.round(ms)} ms  ${spec}`));
  }

  const line = `${results.length - failed.length}/${results.length} passed in ${seconds}s`;
  console.log(failed.length ? chalk.red(`\n${line} -- ${failed.length} failed`) : chalk.green(`\n${line}`));
  if (warned.length) console.log(chalk.yellow(`${warned.length} spec(s) contain quarantined known-failures.`));
  if (failed.length) process.exitCode = 1;
}

function isolateTypeFixtures(scratch: string) {
  const { mkdtempSync, writeFileSync } = fs;
  const redirectMkdtemp = (prefix: string, options?: Parameters<typeof mkdtempSync>[1]) =>
    mkdtempSync(
      path.dirname(prefix) === TYPE_FIXTURE_CACHE ? path.join(scratch, path.basename(prefix)) : prefix,
      options,
    );
  Object.assign(fs, { mkdtempSync: redirectMkdtemp });
  fs.writeFileSync = (file, data, options) => {
    if (
      typeof file === 'string' &&
      path.dirname(path.dirname(file)) === scratch &&
      path.basename(file) === 'tsconfig.json' &&
      typeof data === 'string'
    ) {
      const config: { compilerOptions?: { rootDir?: string; noEmit?: boolean } } = JSON.parse(data);
      if (config.compilerOptions?.noEmit && config.compilerOptions.rootDir === ROOT) {
        config.compilerOptions.rootDir = path.parse(ROOT).root;
        data = JSON.stringify(config);
      }
    }
    writeFileSync(file, data, options);
  };
}

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
} else if (process.env['OPENWEB_TYPE_SPEC_DIR']) {
  isolateTypeFixtures(process.env['OPENWEB_TYPE_SPEC_DIR']);
}
export type SpecRunner = {
  parseArgs: typeof parseArgs;
  discover: typeof discover;
  runOne: typeof runOne;
  pool: typeof pool;
  main: typeof main;
};
