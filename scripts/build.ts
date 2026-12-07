import type { GateCache } from './gate-cache';

const fs: typeof import('node:fs') = require('fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('path');
const childProcess: typeof import('node:child_process') = require('child_process');
const { execFile, fork, spawnSync } = childProcess;

// chalk 5+ 是纯 ESM。Node 22 起 require(esm) 已稳定（本仓 engines 要求 >=26.8.1），
// 所以 require 本身没问题，但拿到的是 ESM 命名空间对象，具名导出在 .default 上。
// 少写 .default 的表现是 `chalk.xxx is not a function`，不是 require 报错。
const chalk = require('chalk').default;
const { createGateCache, reportGateCacheHit }: GateCache = require('./gate-cache.ts');
const { ROOT_PATH } = require('./utils.ts');

const isProduction = process.env['NODE_ENV'] === 'production';
const blackWordList = [
  'http://hart-dev.com',
  'batheticrecords.com',
  'http://developer.yahoo.com/yui/license.html',
  'http://tybenz.com',
];
const sanitizedAssetExtensions = new Set(['.js', '.css']);
const keepAliveCommands = new Set(['dev', 'dev:main', 'server', 'server:production', 'watch', 'webpack:watch']);
type WebpackConfig = import('webpack').Configuration;
type BuildDone = (error?: Error | null) => void;
type BuildTask = (done: BuildDone) => void;
type BuildMark = [label: string, durationMs: number];
type CheckStep = [label: string, args: string[]];

/**
 * The historical command was wired to a helper that has never existed in CI/utils.
 * Keep the command name discoverable, but fail explicitly instead of calling an
 * undefined export after a costly bundle build.
 */
function uploadFunctionFileToWorksheet(_filePath: string, _callback: (error: Error) => void): never {
  throw new Error('upload-md-function is unavailable: no worksheet upload transport is configured');
}

// 拼接项目根目录下的绝对路径，避免命令执行目录影响文件定位。
function resolvePath(...segments: string[]): string {
  return path.join(ROOT_PATH, ...segments);
}

// 将普通字符串转成可安全放入 RegExp 的匹配片段。
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${Math.round(ms)}ms`;
  }

  const totalSeconds = Math.round(ms / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  const parts = [];

  if (hours) {
    parts.push(`${hours}h`);
  }

  if (hours || minutes) {
    parts.push(`${minutes}m`);
  }

  parts.push(`${seconds}s`);
  return parts.join(' ');
}

// 将 callback 风格任务包装成 Promise，方便按构建顺序串行执行。
function runTask(task: BuildTask): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;

    const done: BuildDone = err => {
      if (settled) return;

      settled = true;
      if (err) {
        reject(err instanceof Error ? err : new Error(String(err)));
      } else {
        resolve();
      }
    };

    try {
      task(done);
    } catch (err) {
      reject(err);
    }
  });
}

// 执行 webpack 构建任务，watch 模式会在首轮编译结束后 resolve。
function runWebpackTask(config: WebpackConfig, isWatch = false): Promise<void> {
  const { webpackTaskFactory } = require('../CI/utils.ts');
  return runTask(webpackTaskFactory(config, isWatch));
}

// 递归遍历目录下的文件，并对每个文件执行传入的处理函数。
function walkFiles(dirPath: string, handler: (filePath: string) => void): void {
  if (!fs.existsSync(dirPath)) return;

  fs.readdirSync(dirPath, { withFileTypes: true }).forEach(entry => {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      walkFiles(fullPath, handler);
      return;
    }

    if (entry.isFile()) {
      handler(fullPath);
    }
  });
}

// 递归复制目录内容，目标目录不存在时自动创建。
function copyDir(sourcePath: string, targetPath: string): void {
  if (!fs.existsSync(sourcePath)) return;

  fs.mkdirSync(targetPath, { recursive: true });
  fs.cpSync(sourcePath, targetPath, { recursive: true });
}

// 删除目录下所有满足 matcher 条件的文件。
function deleteFilesByMatcher(basePath: string, matcher: (filePath: string) => boolean): void {
  walkFiles(basePath, filePath => {
    if (matcher(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
}

// 根据 html template 生成 build/files 下的页面入口文件。
async function generateMainweb() {
  const generate = require('../CI/generate.ts');
  await generate();
}

// 启动本地静态服务，服务启动成功后 resolve。
function startServer(options = {}) {
  const serve = require('../CI/serve.ts');
  return new Promise<void>(resolve => {
    serve({ ...options, done: resolve });
  });
}

// 以生产参数启动本地静态服务。
function startProductionServer() {
  return startServer({ isProduction: true });
}

// 构建主站入口资源，生产环境只编译 index 类型入口。
function buildWebpack() {
  return runMainWebpack(false);
}

// 监听所有入口资源变化，并在首轮构建后继续后续流程。
function watchWebpack() {
  return runMainWebpack(true);
}

function runMainWebpack(watch: boolean) {
  const { merge } = require('webpack-merge');
  const { findEntryMap } = require('../CI/utils.ts');
  const webpackConfig = require('../CI/webpack.config.ts');
  return runWebpackTask(merge(webpackConfig(), { entry: findEntryMap(!watch && isProduction ? 'index' : undefined) }), watch);
}

// 把 webpack watch 丢到独立子进程执行，避免编译占满事件循环时阻塞主进程的代理 / 静态服务。
// 子进程复用 build.js 的 webpack:watch 命令，首轮编译完成后通过 IPC 通知父进程。
function forkWebpackWatch() {
  return new Promise<void>((resolve, reject) => {
    // 保留 ipc 通道，同时让子进程的日志直接打到当前终端
    const child = fork(__filename, ['webpack:watch'], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });

    const killChild = () => {
      if (!child.killed) child.kill();
    };
    process.on('exit', killChild);
    process.on('SIGINT', () => {
      killChild();
      process.exit(0);
    });
    process.on('SIGTERM', () => {
      killChild();
      process.exit(0);
    });

    child.on('message', (message: unknown) => {
      if (message && typeof message === 'object' && 'type' in message && message.type === 'task-done') {
        resolve();
      }
    });
    child.on('error', reject);
    child.on('exit', (code: number | null) => {
      if (code) reject(new Error(`webpack watch 子进程异常退出，code: ${code}`));
    });
  });
}

// 构建单入口页面需要复用的公共模块资源。
function buildSingleEntryExtractModulesWebpack() {
  const { findEntryMap } = require('../CI/utils.ts');
  const webpackConfig = require('../CI/webpack.config.ts');
  return runWebpackTask(webpackConfig('singleExtractModules', findEntryMap('singleExtractModules')));
}

// 构建不走主站公共资源的单入口页面资源。
function buildSingleEntryWebpack() {
  const { findEntryMap } = require('../CI/utils.ts');
  const webpackConfig = require('../CI/webpack.config.ts');
  return runWebpackTask(webpackConfig('single', findEntryMap('single')));
}

// 构建明道函数运行核心库。
function buildMdFunctionWebpack() {
  return runWebpackTask(require('../CI/webpack.mdfunction.config.ts'));
}

// 构建官网免登录输入框 JS 直嵌包。
function buildMingoEntryWidgetWebpack() {
  return runWebpackTask(require('../CI/webpack.mingo-entry-widget.config.ts'));
}

// 清理发布目录中的旧静态资源，避免残留文件被再次发布。
function cleanStatic() {
  console.log('Removing old static files');
  fs.rmSync(resolvePath('build/files/staticfiles'), { recursive: true, force: true });
  fs.mkdirSync(resolvePath('build/files/staticfiles'), { recursive: true });
}

// 复制 locale 下的 js 翻译资源到静态资源语言目录。
function copyLocaleFiles(pruneSimplifiedChinese: boolean) {
  const { pruneLocaleTranslations } = require('./pruneLocaleTranslations.ts');
  const localePath = resolvePath('locale');
  const targetBasePath = resolvePath('build/files/staticfiles/lang');

  walkFiles(localePath, filePath => {
    if (path.extname(filePath) !== '.js') return;

    const relativePath = path.relative(localePath, filePath);
    const targetPath = path.join(targetBasePath, relativePath);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    if (pruneSimplifiedChinese && relativePath === path.join('zh_Hans', 'mdTranslation.js')) {
      fs.writeFileSync(targetPath, pruneLocaleTranslations(fs.readFileSync(filePath, 'utf8')));
    } else {
      fs.copyFileSync(filePath, targetPath);
    }
  });
}

/**
 * 由 src/common/staticLanguages.ts 生成 /staticfiles/staticLanguages.js。
 *
 * 【为什么要生成而不是直接放一个 .js】它被 6 个静态页用 <script src> 直接加载，
 * 交付物只能是 .js；但源码是我们自己写的 400 多行，放在 staticfiles/ 下
 * 会落进 JS 白名单，六道门禁一道都看不到（原先就是这样）。
 * 源码留在 src/ 受检查，产物在这里生成，两头都满足。
 *
 * 【必须是 IIFE + 不能有 export】它作为经典脚本执行，不进 webpack、没有模块系统。
 * 打成 esm 的话浏览器会在 `export` 那行直接抛 SyntaxError，而且是在主包之前，
 * 整个登录页白屏。
 */
function buildStaticLanguages() {
  const esbuild = require('esbuild');

  esbuild.buildSync({
    entryPoints: [resolvePath('src/common/staticLanguages.ts')],
    outfile: resolvePath('build/files/staticfiles/staticLanguages.js'),
    bundle: true,
    format: 'iife',
    minify: true,
    // 【别往上调】这是登录页在主包之前跑的引导脚本，面向的浏览器范围比主站宽
    target: 'es2015',
    // 【必须显式给 utf8】默认会把中文全转义成 \uXXXX，同一份内容从 11KB 涨到 16KB，
    // 而且产物完全没法读。页面本身是 <meta charset="utf-8">，不需要转义。
    charset: 'utf8',
    logLevel: 'warning',
  });
}

// 复制构建后页面运行需要的字体、图片、静态页面和语言资源。
function copyStatic(pruneSimplifiedChinese: boolean) {
  console.log('Copying static files');
  copyDir(resolvePath('src/common/mdcss/iconfont'), resolvePath('build/files/staticfiles/iconfont'));
  copyDir(resolvePath('staticfiles'), resolvePath('build/files/staticfiles'));
  // vditor 的运行期资源（lute / mathjax / katex / i18n …）不放在仓里，从 npm 包复制。
  //
  // 【为什么必须复制到 staticfiles 下】@mdfe/vditor 在运行期自己 addScript 去取这些文件，
  // 路径是它编译产物里写死的 `${cdn}/vditordist/js/...`，而 cdn 由
  // src/ming-ui/components/MdMarkdown/index.tsx 设成 `${__customSubPath__}/staticfiles`。
  // 所以它们【只能】以 .js 出现在 /staticfiles/vditordist/ 下 —— 改后缀或挪位置都会 404。
  //
  // 【为什么不再在仓里存一份】那 525 个文件与 node_modules/@mdfe/vditor/vditordist 逐字对应，
  // 留在仓里只会带来两个问题：版本会和 package.json 里的 ^1.0.0 悄悄脱节；
  // 而且没有 .prettierignore，格式化会去重排第三方发行版（实测已经改过两个文件）。
  copyDir(
    resolvePath('node_modules/@mdfe/vditor/vditordist'),
    resolvePath('build/files/staticfiles/vditordist'),
  );
  copyDir(resolvePath('staticfiles/html'), resolvePath('build/files'));
  copyLocaleFiles(pruneSimplifiedChinese);
  buildStaticLanguages();
  console.log('Static files copied');
}

// 重新生成 build/files 下的静态资源目录。
function copy({ pruneSimplifiedChinese = false } = {}) {
  cleanStatic();
  copyStatic(pruneSimplifiedChinese);
}

// 清理项目根目录下所有 build 开头的构建产物目录。
function cleanBuild() {
  fs.readdirSync(ROOT_PATH)
    .filter(name => /^build/.test(name))
    .forEach(name => fs.rmSync(resolvePath(name), { recursive: true, force: true }));
}

// 在 publish 前替换构建产物和复制后静态资源中的敏感字符串。
function editCode() {
  const blackWordPattern = new RegExp(`(${blackWordList.map(escapeRegExp).join('|')})`, 'g');

  [resolvePath('build/dist'), resolvePath('build/files')].forEach(assetPath => {
    walkFiles(assetPath, filePath => {
      if (!sanitizedAssetExtensions.has(path.extname(filePath))) return;

      const content = fs.readFileSync(filePath, 'utf8');
      const nextContent = content.replace(blackWordPattern, '--****--');

      if (nextContent !== content) {
        fs.writeFileSync(filePath, nextContent);
      }
    });
  });
}

// 本地开发入口：确保 html 和静态资源生成后，再启动服务和 webpack watch。
async function devMain() {
  const hasBuildFiles =
    fs.existsSync(resolvePath('build/dist/pack')) &&
    fs.existsSync(resolvePath('build/files')) &&
    fs.existsSync(resolvePath('build/dist/manifest.json'));

  if (!hasBuildFiles) {
    console.log(chalk.red('\nNo local build found. The dev server will start after the first build finishes.\n'));
    await forkWebpackWatch();
    await generateMainweb();
    copy();
    await startServer();
    return;
  }

  await generateMainweb();
  copy();
  await startServer();
  await forkWebpackWatch();
}

function gateEnvironment(): NodeJS.ProcessEnv {
  // Match the test runner and pre-push while preserving the parent's webpack mode.
  const env = { ...process.env };
  delete env['NODE_ENV'];
  return env;
}

function specGate() {
  if (process.env['SKIP_TESTS'] === '1') {
    console.log(chalk.bgRed.white(' 警告 ') + chalk.red(' SKIP_TESTS=1：已跳过行为门禁，产物未经行为回归校验 '));
    return;
  }

  const env = gateEnvironment();
  const gateCache = createGateCache(ROOT_PATH, env);
  if (gateCache.check('specs')) return reportGateCacheHit('specs');
  const key = gateCache.currentKey('specs');

  const concurrency = Math.min(8, os.availableParallelism());
  console.log(chalk.cyan(`test: 行为门禁，并发 ${concurrency} ...`));
  const r = spawnSync(process.execPath, [resolvePath('scripts/run-specs.ts'), '--concurrency', String(concurrency)], {
    cwd: ROOT_PATH,
    env,
    stdio: 'inherit',
  });
  if (r.status !== 0) {
    console.log(chalk.red('行为门禁失败，release 中止。'));
    process.exit(r.status || 1);
  }
  gateCache.write('specs', key);
}

async function runChecks(
  group: string,
  steps: CheckStep[],
  nodeArgs: string[] = [],
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  console.log(chalk.cyan(`${group}: 并行执行 ${steps.length} 项校验 ...`));
  const results = await Promise.all(steps.map(([label, args]) => new Promise<{
    label: string;
    stdout: string;
    stderr: string;
    error: Error | null;
  }>(resolve => {
    execFile(process.execPath, [...nodeArgs, ...args], {
      cwd: ROOT_PATH,
      env,
      maxBuffer: 64 * 1024 * 1024,
    }, (error, stdout, stderr) => resolve({ label, stdout, stderr, error }));
  })));

  const failures: string[] = [];
  for (const { label, stdout, stderr, error } of results) {
    const output = `${chalk.cyan(`${group}: ${label}`)}\n${stdout}`;
    await new Promise<void>(resolve => process.stdout.write(output, () => resolve()));
    const diagnostic = stderr || (!stdout && error ? `${error.message}\n` : '');
    if (diagnostic) {
      await new Promise<void>(resolve => process.stderr.write(diagnostic, () => resolve()));
    }
    if (error) failures.push(label);
  }
  if (failures.length) throw new Error(`${group} 失败（${failures.join('、')}）`);
  console.log(chalk.green(`${group}: 通过`));
}

async function typecheckGate(): Promise<void> {
  if (process.env['SKIP_TYPECHECK'] === '1') {
    console.log(chalk.bgRed.white(' 警告 ') + chalk.red(' SKIP_TYPECHECK=1：已跳过类型门禁，产物未经类型校验 '));
    return;
  }

  const env = gateEnvironment();
  const gateCache = createGateCache(ROOT_PATH, env);
  if (gateCache.check('typecheck')) return reportGateCacheHit('typecheck');
  const key = gateCache.currentKey('typecheck');

  const steps: CheckStep[] = [
    ['后缀并存检查（零容忍）', [resolvePath('scripts/checkExtensionCollisions.ts')]],
    ['工具链类型门禁（零容忍）', [resolvePath('scripts/typecheck/tools-gate.ts')]],
    ['语法门禁（零容忍）', [resolvePath('scripts/typecheck/tsc-syntax-gate.ts')]],
    ['语义差分门禁', [resolvePath('scripts/typecheck/tsc-gate.ts'), '--no-incremental']],
    ['strict 棘轮', [resolvePath('scripts/typecheck/tsc-strict-gate.ts')]],
  ];

  // Child arguments preserve the caller's NODE_OPTIONS across every check.
  await runChecks('typecheck', steps, ['--max-old-space-size=8192'], env);
  gateCache.write('typecheck', key);
}

function verifyRelease(): Promise<void> {
  return runChecks('verify:release', [
    ['Webpack 资源地址', [resolvePath('scripts/verifyWebpackAssets.ts')]],
    ['现代化合并演练', [resolvePath('tools/verify-modernization-drills.ts')]],
    ['发布产物 WebView 兼容', [resolvePath('tools/audit-webview-compat.ts'), '--dist']],
  ]);
}

// 完整编译 js/css 资源，输出到 build/dist。
async function release() {
  const startTime = process.hrtime.bigint();
  // 分阶段计时：实测三次 webpack 编译只占 release 总时长的两成左右，
  // 其余七成八在门禁与资源落盘上。没有这个分解，很容易把优化力气花错地方
  //（曾经差点去并行化那三次编译 —— 最多省 25s，还要冒四个编译同时吃 8GB 堆的风险）。
  const marks: BuildMark[] = [];
  const phase = async (label: string, fn: () => void | Promise<void>): Promise<void> => {
    const t = process.hrtime.bigint();
    const r = await fn();

    marks.push([label, Number(process.hrtime.bigint() - t) / 1e6]);

    return r;
  };

  await phase('行为门禁', async () => specGate());
  await phase('类型门禁', async () => typecheckGate());
  await phase('清理产物', async () => cleanBuild());
  // 【试过并行，没用，别再试】四个编译写不同目录、无构建期依赖，确实可以并行，
  // 但实测：并行 3m02s vs 串行 3m01s，总时长 3m31s vs 3m37s，纯噪声；
  // 峰值内存却从约 8GB 涨到 11.7GB。原因是每个编译内部已经用 thread-loader
  // 把核心跑满，并行只是让它们互抢同一批 CPU 与磁盘 IO —— 严格更差。
  //
  // 单页编译依赖同一套 runtime。公开表单通过 dependOn 复用 HTML 已加载的 globals，
  // 其它入口继续使用各自的依赖图。
  await phase('主站编译', buildWebpack);
  await phase('单页公共模块编译', buildSingleEntryExtractModulesWebpack);
  await phase('单页编译', buildSingleEntryWebpack);
  await phase('mingo widget', buildMingoEntryWidget);

  const duration = Number(process.hrtime.bigint() - startTime) / 1e6;
  const total = marks.reduce((sum, [, ms]) => sum + ms, 0);
  console.log(chalk.cyan('  分阶段耗时：'));
  marks.forEach(([l, ms]) =>
    console.log(chalk.cyan(`    ${l.padEnd(18)} ${formatDuration(ms).padStart(8)}  ${Math.round((ms / total) * 100)}%`)),
  );
  console.log(chalk.green(`release success, duration: ${formatDuration(duration)}`));
}

// 生成可被 MDHome 直接 script 引入的官网免登录输入框 widget。
async function buildMingoEntryWidget() {
  const webpackConfigForMingoEntryWidget = require('../CI/webpack.mingo-entry-widget.config.ts');
  const outputPath = webpackConfigForMingoEntryWidget.output.path;
  const filePath = path.join(outputPath, webpackConfigForMingoEntryWidget.output.filename);

  fs.rmSync(outputPath, { recursive: true, force: true });

  await buildMingoEntryWidgetWebpack();

  if (!fs.existsSync(filePath)) {
    console.log(chalk.red('mingo-entry-widget.js was not generated'));
    return;
  }

  console.log(chalk.green('mingo-entry-widget.js build success'));
}

// 删除 source map 和 LICENSE 文件，减少 publish 后的产物体积。
function cleanFile() {
  deleteFilesByMatcher(
    resolvePath('build'),
    filePath => path.extname(filePath) === '.map' || filePath.endsWith('.LICENSE.txt'),
  );
}

// 生成发布所需的 html、静态资源，并清理不需要发布的辅助文件。
async function publish() {
  cleanFile();
  await generateMainweb();
  copy({ pruneSimplifiedChinese: true });
  editCode();
  console.log(chalk.green('publish success'));
}

// 生成 mdfunction.bundle.js，并包装成浏览器和 Node 都可消费的格式。
// 函数库也供 .NET Jint、Swift JavaScriptCore 和 Java 的脚本引擎调用，不能假设存在浏览器全局变量。
// webpack 模块先于下面的兼容包装执行，发布前须用无 window 和 console 的 .NET Jint 验证产物能初始化和计算。
async function buildMdFunction() {
  const filePath = resolvePath('build/dist/mdfunction.bundle.js');

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  await buildMdFunctionWebpack();

  if (!fs.existsSync(filePath)) {
    console.log(chalk.red('mdfunction.bundle.js was not generated'));
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  fs.writeFileSync(
    filePath,
    'var _l=function(c){ return (typeof c === "string" ? c : String(c)).replace(/%0\\d+$/g, "");};' +
      content +
      `
          if (typeof window === "undefined") { window = {} }
          var safeParse = JSON.parse;
          var executeMdFunction = MdFunction.run;
          if (typeof window !== "undefined") { window.executeMdFunction = executeMdFunction; }
          if (typeof module !== "undefined") { module.exports = {
            run: obj => MdFunction.run(obj, 'obj'),
            runWithString: str => MdFunction.run(str, 'str'),
          } }
        `,
  );
  console.log(chalk.green('mdfunction.bundle.js build success'));
}

// 将 mdfunction.bundle.js 上传到 JavaScript 库交付工作表。
function uploadMdFunction() {
  const filePath = resolvePath('build/dist/mdfunction.bundle.js');
  console.log(chalk.green('Uploading mdfunction.bundle.js'));

  return new Promise<void>(resolve => {
    uploadFunctionFileToWorksheet(filePath, (err: Error | null | undefined) => {
      if (err) {
        console.log(chalk.red('Upload failed'));
      } else {
        console.log(chalk.green('Upload success'));
      }

      resolve();
    });
  });
}

// 命令名到执行方法的映射，package.json 中的 build 命令会从这里取任务。
const commandMap: Record<string, () => void | Promise<void>> = {
  copy,
  dev: devMain,
  'dev:main': devMain,
  editCode,
  'generate-mainweb': generateMainweb,
  'clean-build': cleanBuild,
  'clean-file': cleanFile,
  mdFunctionWebpack: buildMdFunctionWebpack,
  mingoEntryWidgetWebpack: buildMingoEntryWidgetWebpack,
  publish,
  release,
  typecheck: typecheckGate,
  'typecheck:gate': typecheckGate,
  'verify:release': verifyRelease,
  server: startServer,
  'server:production': startProductionServer,
  singleEntryExtractModulesWebpack: buildSingleEntryExtractModulesWebpack,
  singleEntryWebpack: buildSingleEntryWebpack,
  'build-md-function': buildMdFunction,
  'build-mingo-entry-widget': buildMingoEntryWidget,
  'upload-md-function': uploadMdFunction,
  watch: watchWebpack,
  webpack: buildWebpack,
  'webpack:watch': watchWebpack,
};

// 读取命令行参数并执行对应构建任务。
async function main() {
  const command = process.argv[2] || 'dev:main';
  const task = commandMap[command];

  if (!task) {
    console.log(`Unknown build command: ${command}`);
    console.log(`Available commands: ${Object.keys(commandMap).sort().join(', ')}`);
    process.exitCode = 1;
    return;
  }

  // 作为子进程运行时，父进程一旦消失（含被 kill -9）IPC 通道会 disconnect，子进程随之自杀，避免残留孤儿进程
  if (process.send) {
    process.on('disconnect', () => process.exit(0));
  }

  await task();

  // 作为子进程（如 devMain fork 的 webpack:watch）运行时，首轮任务结束后通知父进程
  if (process.send) {
    process.send({ type: 'task-done', command });
  }

  if (!keepAliveCommands.has(command)) {
    process.exit(0);
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = {
  commandMap,
};
