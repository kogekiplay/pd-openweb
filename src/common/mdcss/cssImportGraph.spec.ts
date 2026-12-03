/**
 * 守住两条与 `.css` `@import` 链路相关的硬约束：
 *
 * 1. 【任何 `.css` 的 `@import` 传递闭包中禁止出现 `.less` 文件】
 *    webpack 对 `.less` 的规则只作用于作为入口或被 JS/TS/LESS import 的 `.less`。
 *    如果把 `.less` 藏在 `.css` 的 `@import` 里，它会由 `css-loader` 按纯 CSS 交给 postcss：
 *    不仅 `//` 注释会当场炸构建，而且所有 LESS 嵌套选择器都会绕过 `less-loader` 直接变成
 *    Chrome 120+ 原生 CSS 嵌套下发到线上，导致 Android 13 / Chrome 103 移动端 WebView 样式失效。
 *    `src/common/mdcss/themes/global.less` 已显式提升到 `CI/webpack.config.ts` 的 `ENTRIES.css` 中，
 *    紧排在 `antd/dist/reset.css` 之后、`src/common/mdcss/basic.css` 之前，确保 100% 走 `less-loader`
 *    展平选择器并保持原有层叠顺序。
 *
 * 2. 【所有 `.css` 传递闭包中禁止出现行首 `//` 注释】
 *    纯 CSS 不支持 `//` 单行注释，一律使用 `/* *\/`。
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('../../../scripts/spec-harness.ts');

const SKIP_DIR = /(^|\/)(node_modules|library)(\/|$)/;

function collectCssRoots(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!SKIP_DIR.test(abs)) collectCssRoots(abs, out);
    } else if (entry.name.endsWith('.css')) {
      out.push(abs);
    }
  }

  return out;
}

// 从每个 .css 出发，沿 @import 传递闭包收集 —— 这些全部按纯 CSS 解析
function resolveImport(from: string, spec: string): string | null {
  const base = path.resolve(path.dirname(from), spec);

  for (const candidate of [base, `${base}.less`, `${base}.css`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }

  return null;
}

const graph = new Set<string>();
const queue = collectCssRoots(path.join(ROOT, 'src'));

while (queue.length) {
  const file = queue.pop();

  if (file === undefined) continue;

  if (graph.has(file)) continue;

  graph.add(file);

  for (const m of fs.readFileSync(file, 'utf8').matchAll(/@import\s+(?:url\()?["']([^"']+)["']/g)) {
    const target = resolveImport(file, m[1] ?? '');

    if (target) queue.push(target);
  }
}

// 1. 禁止任何 .css 通过 @import 把 .less 拉进纯 CSS 链路（绕过 less-loader）
const lessInGraph = [...graph]
  .filter(f => f.endsWith('.less'))
  .map(f => path.relative(ROOT, f))
  .sort();

assert.deepStrictEqual(
  lessInGraph,
  [],
  '发现 .css 文件通过 @import 引入了 .less（会绕过 less-loader 导致嵌套选择器在 Chrome 103 失效）：\n  ' +
    lessInGraph.join('\n  '),
);

// 2. 确认 CI/webpack.config.ts 的 ENTRIES.css 显式包含 global.less，且排在 reset.css 之后、basic.css 之前
const webpackConfigFactory = require(path.join(ROOT, 'CI/webpack.config.ts'));
const mainConfig = webpackConfigFactory('');
const cssEntries: string[] = mainConfig.entry.css;
const resetIdx = cssEntries.indexOf('antd/dist/reset.css');
const globalIdx = cssEntries.indexOf('src/common/mdcss/themes/global.less');
const basicIdx = cssEntries.indexOf('src/common/mdcss/basic.css');

assert.ok(resetIdx >= 0, 'CI/webpack.config.ts ENTRIES.css 缺少 antd/dist/reset.css');
assert.ok(globalIdx >= 0, 'CI/webpack.config.ts ENTRIES.css 必须显式包含 src/common/mdcss/themes/global.less');
assert.ok(basicIdx >= 0, 'CI/webpack.config.ts ENTRIES.css 缺少 src/common/mdcss/basic.css');
assert.ok(
  resetIdx < globalIdx && globalIdx < basicIdx,
  `ENTRIES.css 层叠顺序不正确：reset(${resetIdx}) < global.less(${globalIdx}) < basic.css(${basicIdx})`,
);

// 桌面增强由 index.html 加载。移动端和独立页的共享分包继续排除桌面模块。
// 且 splitChunks 绝不把 src/desktopModern 抽进 common，singleExtractModules 保留 5 个核心样式在 css 入口中
assert.strictEqual(mainConfig.entry.desktopModernCss, undefined, '不再使用共享 desktopModernCss 手动入口');
const mainCommonTest = mainConfig.optimization.splitChunks.cacheGroups.common.test;
assert.strictEqual(
  mainCommonTest({ resource: path.join(ROOT, 'src/desktopModern/scope.ts') }),
  false,
  'src/desktopModern 模块禁止被抽入共享 common chunk',
);
assert.strictEqual(
  mainCommonTest({ resource: path.join(ROOT, 'src/desktopModern/index.less') }),
  false,
  'src/desktopModern 样式禁止被抽入共享 common chunk',
);

const singleExtractConfig = webpackConfigFactory('singleExtractModules');
const seCommonTest = singleExtractConfig.optimization.splitChunks.cacheGroups.common.test;
const seNodeModulesTest = singleExtractConfig.optimization.splitChunks.cacheGroups.node_modules.test;
const recommender = path.join(ROOT, 'src/utils/domain/app/appIconRecommender.ts');
const iconPalette = path.join(ROOT, 'src/utils/domain/app/appIconPalette.ts');
for (const config of [mainConfig, singleExtractConfig]) {
  const { common, asyncAppIconRecommender } = config.optimization.splitChunks.cacheGroups;
  assert.equal(common.test({ resource: recommender }), false);
  assert.equal(common.test({ resource: iconPalette }), true);
  assert.equal(asyncAppIconRecommender.chunks, 'async');
  assert.equal(asyncAppIconRecommender.test.test(recommender), true);
  assert.equal(asyncAppIconRecommender.test.test(iconPalette), false);
}
for (const coreCss of [
  path.join(ROOT, 'node_modules/antd/dist/reset.css'),
  path.join(ROOT, 'src/common/mdcss/themes/global.less'),
  path.join(ROOT, 'src/common/mdcss/basic.css'),
  path.join(ROOT, 'src/common/mdcss/iconfont/mdfont.css'),
  path.join(ROOT, 'src/common/mdcss/animate.css'),
]) {
  assert.strictEqual(seCommonTest({ resource: coreCss }), false, `singleExtractModules common 必须排除核心样式 ${coreCss}`);
  assert.strictEqual(
    seNodeModulesTest({ resource: coreCss, nameForCondition: () => coreCss }),
    false,
    `singleExtractModules node_modules 必须排除核心样式 ${coreCss}`,
  );
}

const ciUtils = require(path.join(ROOT, 'CI/utils.ts'));
const indexEntries = ciUtils.findEntryMap('index');
const desktopEntry = ciUtils.getEntryName('src/router/', 'index.html');
assert.equal(indexEntries[desktopEntry], 'src/router/');
assert.equal(mainConfig.entry[desktopEntry], undefined, '入口由 HTML 发现');
assert.ok(Object.keys(indexEntries).every(key => !key.startsWith('desktop-modern-')));
assert.equal(ciUtils.getEntryFromHtml('mobile.html').type, 'singleExtractModules');
for (const protectedType of ['single', 'singleExtractModules']) {
  const entries = ciUtils.findEntryMap(protectedType);
  assert.ok(Object.values(entries).every(entry => !/^src\/(?:router(?:\/|$)|desktopModern(?:\/|$))/.test(String(entry))));
}
assert.equal(seCommonTest({ resource: path.join(ROOT, 'src/desktopModern/index.less') }), false);
assert.equal(seCommonTest({ resource: path.join(ROOT, 'src/desktopModern/scope.ts') }), false);
assert.equal(webpackConfigFactory('single').optimization.splitChunks, undefined);

// 3. `//` 只在行首/空白后才算注释，免得把 url(https://...) 误判
const offenders: string[] = [];

for (const file of [...graph].sort()) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');

  lines.forEach((line: string, i: number) => {
    if (/^\s*\/\//.test(line)) offenders.push(`${path.relative(ROOT, file)}:${i + 1}  ${line.trim().slice(0, 60)}`);
  });
}

assert.deepStrictEqual(
  offenders,
  [],
  '这些文件是从 .css 经 @import 进来的，由 css-loader 按纯 CSS 交给 postcss 解析，' +
    '`//` 不是合法 CSS，会让整个样式模块构建失败（全站主题样式消失）。改用 /* */：\n  ' +
    offenders.join('\n  '),
);

console.log(`css @import graph tests passed（图中 ${graph.size} 个 .css 文件，0 个 .less，global.less 已走 less-loader）`);
