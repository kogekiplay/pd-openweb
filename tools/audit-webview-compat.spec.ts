const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { spawnSync }: typeof import('node:child_process') = require('node:child_process');
const { createHash }: typeof import('node:crypto') = require('node:crypto');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const {
  ENTRY_BUDGET_BYTES,
  checkCssTextCompat,
  checkProtectedEntries,
  checkScriptCompat,
  checkUnidirectionalImports,
}: import('./audit-webview-compat.ts').WebviewCompatExports = require('./audit-webview-compat.ts');

const wave13Caps = {
  'index.html': { js: 695_058, css: 64_664 },
  'mobile.html': { js: 548_538, css: 35_695 },
  'publicworksheet.html': { js: 469_020, css: 35_653 },
};
const wave14MeasuredBytes = {
  'index.html': { js: 424_842, css: 56_358 },
  'mobile.html': { js: 373_565, css: 30_257 },
  'publicworksheet.html': { js: 322_002, css: 28_656 },
};
for (const name of Object.keys(wave13Caps) as Array<keyof typeof wave13Caps>) {
  for (const kind of ['js', 'css'] as const) {
    const bytes = ENTRY_BUDGET_BYTES[name][kind];
    assert.equal(
      bytes,
      Math.min(wave13Caps[name][kind], Math.floor(wave14MeasuredBytes[name][kind] * 102 / 100)),
    );
    assert.ok(Number.isSafeInteger(bytes) && bytes > 0 && bytes <= wave13Caps[name][kind], `${name} ${kind} Wave 13 budget`);
  }
}

assert.ok(ENTRY_BUDGET_BYTES['publicworksheet.html'].js < 350 * 1024);

const modernCss = `
.card:has(> .checked) {
  translate: 2px;
  scale: 2;
  rotate: 90deg;
  height: 100dvh;
  min-height: 20svh;
  max-height: 100lvh;
  color: color-mix(in srgb, var(--color-primary), transparent);
  border-color: oklch(50% 0 0);
  background: oklab(50% 0 0);
}
@container (min-width: 10px) { .child { color: red; } }
@media (10px <= width <= 200px) { .child { color: red; } }
`;
assert.deepEqual(checkCssTextCompat(modernCss, 'modern.css'), []);
assert.deepEqual(checkCssTextCompat(modernCss, 'modern.less', 'source'), []);
assert.deepEqual(
  checkCssTextCompat(modernCss, 'protected.less', 'source', true).map(issue => [issue.line, issue.message.split(' ')[0]]),
  [[9, 'color-mix()'], [10, 'oklch()'], [11, 'oklab()']],
);
assert.deepEqual(
  checkCssTextCompat('.card:has(.checked) { height: 100dvh; color: var(--color-primary); }', 'protected.css', 'full', true),
  [],
);
console.log('PASS Chrome 111 and iOS Safari 17.0 CSS features and protected color tokens');

const safeCss = `
/* .comment { color: light-dark(red, blue); } */
.plain[data-label="}"] { content: 'light-dark(red, blue) { @property'; }
.image { background: url(data:image/test,light-dark\\(x\\)); }
@supports ((color: light-dark(red, blue)) and (display: grid)) {
  @media (hover: hover) { .safe { color: light-dark(red, blue); } }
}
@supports at-rule(@property) { @property --test { syntax: '<color>'; inherits: false; initial-value: red; } }
@supports (@property) { @property --test { syntax: '<color>'; inherits: false; initial-value: red; } }
@supports (display: grid) and at-rule(@property) { @property --combined { inherits: false; } }
@media (min-width: 1px) { .safe { color: red; } }
@keyframes move { 0% { opacity: 0; } to { opacity: 1; } }
@-webkit-keyframes glow { from { opacity: 0; } 50%, to { opacity: 1; } }
.plain { --custom: { something: "{ green }"; }; }
`;
assert.deepEqual(checkCssTextCompat(safeCss, 'safe.css'), []);

const unsafeCss = `
.p3 { color: color(display-p3 1 0 0); }
@property --main { syntax: '<color>'; }
.plain { color: light-dark(red, blue); }
.parent {
  .child { color: red; }
  @media (width > 5px) { & > .other { color: red; } }
}
@supports (display: grid) { .wrong-feature { color: light-dark(red, blue); } }
@supports not (color: light-dark(red, blue)) { .negated { color: light-dark(red, blue); } }
@supports (color: light-dark(red, blue)) or (display: grid) { .or { color: light-dark(red, blue); } }
@supports (--color: light-dark(red, blue)) { .custom { color: light-dark(red, blue); } }
@supports (color: var(--fallback, light-dark(red, blue))) { .substitution { color: light-dark(red, blue); } }
@supports not at-rule(@property) { @property --bad { inherits: false; } }
@supports at-rule(@property) or (display: grid) { @property --bad { inherits: false; } }
`;
const unsafe = checkCssTextCompat(unsafeCss, 'compiled.css');
assert.deepEqual(
  unsafe.map(issue => [issue.filename, issue.line, issue.snippet.split(/[ ({]/, 1)[0]]),
  [
    ['compiled.css', 2, 'color'],
    ['compiled.css', 3, '@property'],
    ['compiled.css', 4, 'light-dark'],
    ['compiled.css', 6, '.child'],
    ['compiled.css', 7, '@media'],
    ['compiled.css', 7, '&'],
    ['compiled.css', 9, 'light-dark'],
    ['compiled.css', 10, 'light-dark'],
    ['compiled.css', 11, 'light-dark'],
    ['compiled.css', 12, 'light-dark'],
    ['compiled.css', 13, 'light-dark'],
    ['compiled.css', 14, '@property'],
    ['compiled.css', 15, '@property'],
  ],
);
assert.match(unsafe[3].message, /未展平/);
assert.deepEqual(checkCssTextCompat(`
// .fake { color: light-dark(red, blue); }
@property: red;
.parent { &:hover { color: @property; } }
`, 'nested.less'), []);
for (const rule of ['@media (min-width: 1px)', '@supports (display: grid)', '@layer ui']) {
  const css = `.a { ${rule} { color: red; } }`;
  const issues = checkCssTextCompat(css, 'nested.css');
  assert.equal(issues.length, 1, css);
  assert.match(issues[0].message, /未展平的嵌套规则/);
  assert.equal(checkCssTextCompat(css, 'nested.less').length, 0);
}
console.log('PASS compiled nesting and unsupported CSS require the existing compatibility safeguards');

const backdropPairs = checkCssTextCompat(`
  .paired { -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); }
  .reset { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
  .unpaired { backdrop-filter: blur(3px); }
  .out-of-order { backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
  .different-values { -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(3px); }
  .different-priority { -webkit-backdrop-filter: none !important; backdrop-filter: none; }
  .different-variable { -webkit-backdrop-filter: var(--Blur); backdrop-filter: var(--blur); }
  .text { content: 'backdrop-filter: none'; }
`, 'backdrop.css');
assert.deepEqual(backdropPairs.map(issue => issue.line), [4, 5, 6, 7, 8]);
for (const issue of backdropPairs) assert.match(issue.message, /-webkit-backdrop-filter/);

const modernScript = String.raw`
const positive = /(?<=a)b/;
const negative = /(?<!a)b/;
const named = /(?<name>a)b/;
list.findLast(predicate); list.findLastIndex(predicate);
list.toSorted(); list["toReversed"](); list.toSpliced(0, 1);
element.scrollIntoView({ behavior: "instant" });
window.scrollBy({ behavior: 'instant' });
scrollTo({ behavior: 'instant' } as ScrollToOptions);
const inline = <div style={{ minHeight: "100dvh", height: "100svh", maxHeight: '100lvh' }} />;
const mixed = <div style={{ color: 'color-mix(in srgb, red, white)' }} />;
`;
assert.deepEqual(checkScriptCompat(modernScript, 'modern.tsx'), []);
assert.deepEqual(
  checkScriptCompat(modernScript, 'protected.tsx', true).map(issue => [issue.line, issue.message.split(' ')[0]]),
  [[11, 'color-mix()']],
);

const runtimeCompatibility = [
  'requestIdleCallback(run);',
  'window.requestIdleCallback(run);',
  'if (typeof requestIdleCallback === "function") requestIdleCallback(run);',
  'typeof window.requestIdleCallback === "function" && window["requestIdleCallback"](run);',
  'window.requestIdleCallback?.(run);',
  'function schedule() { if (typeof self.requestIdleCallback !== "function") return; self.requestIdleCallback(run); }',
  'const unguarded = el?.checkVisibility?.();',
  'const safe = typeof el.checkVisibility === "function" ? el.checkVisibility() : !!el.offsetWidth;',
  'if (typeof (el as Element).checkVisibility === "function") (el as HTMLElement).checkVisibility();',
  'if (typeof other.checkVisibility === "function") el["checkVisibility"]();',
  'const fallback = typeof el.checkVisibility !== "function" ? !!el.offsetWidth : el.checkVisibility();',
  'if (el && typeof el.checkVisibility === "function") el.checkVisibility();',
  'function check(el) { if (typeof el.checkVisibility !== "function") return !!el.offsetWidth; return el.checkVisibility(); }',
  'Object.groupBy(list, predicate); globalThis.Promise.withResolvers();',
  'const inline = <div style={{ color: "light-dark(red, blue)" }} />;',
  'const unprefixed = styled.div`backdrop-filter: blur(${amount}px);`;',
  'const guarded = styled.div`-webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px);`;',
  'const badColor = styled.div`color: light-dark(red, blue);`;',
].join('\n');
assert.deepEqual(checkScriptCompat(runtimeCompatibility, 'component.tsx').map(issue => [issue.line, issue.message]), [
  [1, 'requestIdleCallback 缺少 typeof 特性检测'],
  [2, 'requestIdleCallback 缺少 typeof 特性检测'],
  [5, 'requestIdleCallback 缺少 typeof 特性检测'],
  [7, 'Element.checkVisibility 缺少 typeof 特性检测'],
  [10, 'Element.checkVisibility 缺少 typeof 特性检测'],
  [14, 'groupBy 运行时 API 不兼容'],
  [14, 'withResolvers 运行时 API 不兼容'],
  [15, 'JSX 内联样式不支持 light-dark('],
  [16, 'backdrop-filter 缺少同值的前置 -webkit-backdrop-filter'],
  [18, 'light-dark( 缺少 @supports 特性保护'],
]);
console.log('PASS lookbehind, array APIs and instant scrolling with retained runtime safeguards');

const escapedCss = [
  String.raw`/* .comment { color: \6c ight-dark(red, blue); } */`,
  String.raw`.content { content: "\6c ight-dark(red, blue)"; }`,
  String.raw`.hex { color: \6c ight-dark(red, blue); }`,
  String.raw`.dash { color: light\2d dark(red, blue); }`,
  String.raw`@\70 roperty --unsafe { inherits: false; }`,
  String.raw`.literal { color: color\-mix(in srgb, red, white); }`,
  String.raw`.multiline { color: \00006c` + '\r\night-dark(red, blue); }',
].join('\n');
assert.deepEqual(
  checkCssTextCompat(escapedCss, 'escaped.css', 'full', true).map(issue => [issue.line, issue.snippet]),
  [
    [6, String.raw`color\-mix(in srgb, red, white); }`],
    [3, String.raw`\6c ight-dark(red, blue); }`],
    [4, String.raw`light\2d dark(red, blue); }`],
    [5, String.raw`@\70 roperty --unsafe { inherits: false; }`],
    [7, String.raw`\00006c`],
  ],
);
assert.deepEqual(checkCssTextCompat(String.raw`
@su\70 ports (color: light\2d dark(red, blue)) {
  .literal\{ { color: \6c ight-dark(red, blue); }
}`, 'guarded-escape.css'), []);
console.log('PASS CSS escapes preserve retained diagnostics and original source positions');

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-webview-compat-')));
function put(relative: string, contents: string) {
  const filename = path.join(root, relative);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, contents);
}

function requiredHtml(build: string) {
  for (const page of [
    'mobile',
    'mobileChart',
    'mobileFlowChart',
    'mobileGunter',
    'mobileLog',
    'nativeEmbedCustomWidget',
    'viewembed',
    'custompageembed',
    'chartembed',
    'chatbotembed',
    'recordshare',
    'workflowrecordshare',
    'custompageshare',
    'viewshare',
    'publicQuery',
    'publicworksheet',
    'chatbotshare',
    'calendar-share',
    'mingoshare',
    'statisticschartshare',
    'kcshare',
    'kcsharefolder',
    'excelfile',
    'portalLogin',
    'portalFindPassWord',
    'privacyOrAgreen',
    'recordfileupload',
  ]) {
    put(`${build}/files/${page}.html`, '<!doctype html><title>Protected fixture</title>');
  }
}

try {
  put(
    'src/pages/Mobile/clean.tsx',
    `
// import 'src/desktop-modern/comment';
const example = "require('src/desktop-modern/string')";
import 'src/common/shared';
  `,
  );
  put('src/pages/Mobile/excluded.spec.ts', "import 'src/desktop-modern/fixture';");
  assert.deepEqual(checkUnidirectionalImports(root), { fileCount: 1, issues: [] });

  put('src/pages/Mobile/bad.tsx', "\nimport 'src/desktop-modern/scope';");
  const firstImport = checkUnidirectionalImports(root);
  assert.equal(firstImport.issues.length, 1);
  assert.equal(firstImport.issues[0].filename, path.join(root, 'src/pages/Mobile/bad.tsx'));
  assert.equal(firstImport.issues[0].line, 2);
  assert.match(firstImport.issues[0].message, /反向依赖桌面入口或桌面模块/);
  assert.equal(firstImport.issues[0].snippet, 'src/pages/Mobile/bad.tsx -> src/desktop-modern/scope');
  console.log("PASS counterexample: Mobile/bad.tsx importing 'src/desktop-modern/scope' is blocked");

  put('src/common/preall.tsx', "const scope = import('../desktop-modern/scope');");
  put('src/utils/common.ts', 'import scope = require("../desktop-modern/scope");');
  put('src/components/Form/core/index.jsx', "const scope = require('src/desktop-modern/scope');");
  put('src/ming-ui/clean.less', '.example { content: "@import \'src/desktop-modern/example\'"; }');
  put('src/ming-ui/scope.less', '@import (reference) /* a } */ "src/desktop-modern/scope.less";');
  put('src/pages/Mobile/scope.css', '@import url(../../desktop-modern/scope.css);');
  const unidirectional = checkUnidirectionalImports(root);
  assert.equal(unidirectional.fileCount, 8);
  assert.deepEqual(
    unidirectional.issues.map(issue => path.relative(root, issue.filename)),
    [
      'src/common/preall.tsx',
      'src/utils/common.ts',
      'src/ming-ui/scope.less',
      'src/components/Form/core/index.jsx',
      'src/pages/Mobile/bad.tsx',
      'src/pages/Mobile/scope.css',
    ],
  );
  console.log('PASS import boundary recognizes static and dynamic import, require, and CSS/LESS @import');

  put('src/pages/Mobile/a.ts', "import 'src/components/b.js'; import './excluded.spec';");
  put('src/components/b.ts', "export { scope } from 'src/desktopModern/scope';");
  put('src/desktopModern/scope.ts', 'export const scope = true;');
  put('src/router/index.tsx', "import 'src/desktopModern/bootstrap';");
  put('src/router/mountApp.tsx', "import 'worksheet/bridge'; import 'node_modules/fake';");
  put('src/pages/worksheet/bridge/index.tsx', "export * from 'statistics/helper';");
  put('src/pages/Statistics/helper.ts', "import '../../router/index'; import '../../desktop-modern/other';");
  put('src/desktop-modern/other/index.ts', "import 'src/never-reached';");
  put('node_modules/fake/index.js', "import 'src/desktopModern/skip';");
  put('src/html-templates/nativeEmbedCustomWidget.html', '<script src="webpack[single]?src/embed/"></script>');
  put('src/html-templates/publicworksheet.html', '<script src="webpack[single]?src/router/"></script>');
  put('src/embed/index.ts', "import 'src/desktopModern/scope';");
  const linked = checkUnidirectionalImports(root);
  assert.ok(
    linked.issues.some(
      issue => issue.snippet === 'src/pages/Mobile/a.ts -> src/components/b.ts -> src/desktopModern/scope.ts',
    ),
  );
  assert.ok(
    linked.issues.some(
      issue =>
        issue.snippet ===
        'src/router/mountApp.tsx -> src/pages/worksheet/bridge/index.tsx -> src/pages/Statistics/helper.ts -> src/desktop-modern/other/index.ts',
    ),
  );
  assert.ok(linked.issues.some(issue => issue.snippet.endsWith(' -> src/router/index.tsx')));
  assert.ok(linked.issues.some(issue => issue.snippet === 'src/embed/index.ts -> src/desktopModern/scope.ts'));
  assert.ok(linked.issues.some(issue => issue.filename.endsWith('publicworksheet.html') && issue.snippet === 'src/router/'));
  assert.ok(!linked.issues.some(issue => /fake|excluded|never-reached|desktopModern\/bootstrap/.test(issue.snippet)));
  fs.rmSync(path.join(root, 'src/html-templates/nativeEmbedCustomWidget.html'));
  fs.rmSync(path.join(root, 'src/html-templates/publicworksheet.html'));
  put('src/pages/Mobile/a.ts', "import 'src/components/detour'; import 'src/components/b.js';");
  put('src/components/detour.ts', "import './b';");
  assert.deepEqual(
    checkUnidirectionalImports(root)
      .issues.filter(issue => /desktopModern\/scope\.ts$/.test(issue.snippet))
      .map(issue => issue.snippet),
    ['src/pages/Mobile/a.ts -> src/components/b.ts -> src/desktopModern/scope.ts'],
  );
  console.log(
    'PASS BFS handles aliases, index files and cycles, and reports shortest mobile and shared router import chains',
  );

  const build = path.join(root, 'build');
  requiredHtml('build');
  put('build/dist/single/manifest.json', '{}');
  put('build/dist/singleExtractModules/manifest.json', '{}');
  put('build/files/mobile.html', '<link rel=stylesheet href="/dist/pack/mobile.css">');
  put('build/dist/pack/mobile.css', '.mobile { color: red; }');
  put('build/dist/manifest.json', '{"index-abcd":{"js":"desktop.js","css":"hashed.css"}}');
  put('build/files/index.html', '<html data-pd-desktop="1"></html>');
  assert.deepEqual(checkProtectedEntries(build), { fileCount: 31, issues: [] });
  fs.rmSync(path.join(build, 'files/mobile.html'));
  assert.deepEqual(checkProtectedEntries(build).issues, [
    { filename: path.join(build, 'files/mobile.html'), message: '缺少必检受保护入口' },
  ]);
  console.log('PASS the modern index allows desktop markers and protected mobile HTML is required');

  put('build/files/mobile.html', '<script>const flag = "__PD_DESKTOP_MODERN_CSS__";</script>');
  const firstEntry = checkProtectedEntries(build);
  assert.equal(firstEntry.issues.length, 1);
  assert.equal(firstEntry.issues[0].filename, path.join(build, 'files/mobile.html'));
  assert.match(firstEntry.issues[0].message, /__PD_DESKTOP_MODERN_CSS__/);
  console.log('PASS counterexample: mobile.html containing __PD_DESKTOP_MODERN_CSS__ is blocked');

  put('build/dist/single/manifest.json', '{"mobile":{"css":"pack/desktop-modern.css"}}');
  put('build/dist/singleExtractModules/manifest.json', '{"index-fedc":{"js":"injected.js"}}');
  put('build/dist/singleExtractModules/pack/injected.js', 'const first = 1;');
  put('build/dist/pack/hashed.css', '.desktop { color: red; }');
  put(
    'build/files/nativeEmbedCustomWidget.html',
    '<script src="/dist/singleExtractModules/pack/injected.js?v=1"></script>',
  );
  put(
    'build/files/portal.html',
    '<link href="/dist/pack/hashed.css"><link href="https://external.example/%64esktopModernCss.css">',
  );
  const entries = checkProtectedEntries(build);
  assert.equal(entries.issues.filter(issue => /manifest/.test(issue.message)).length, 2);
  assert.deepEqual(
    entries.issues.filter(issue => /直接引用/.test(issue.message)).map(issue => issue.snippet),
    [
      '/dist/singleExtractModules/pack/injected.js?v=1',
      '/dist/pack/hashed.css',
      'https://external.example/%64esktopModernCss.css',
    ],
  );
  console.log(
    'PASS protected manifests and direct desktop assets are blocked, including hashed and URL-encoded filenames',
  );

  put('docker/portal.rewrite.setting', 'rewrite ^/legacy /legacy.example.html break;\n');
  put('docker/rewrite.setting', 'rewrite ^/dashboard$ /index.html break;\n');
  put('build/files/legacy.example.html', '<script src="./relative.js"></script>');
  put('build/files/relative.js', 'const name = "desktop-modern";');
  put(
    'build/files/mobile.html',
    '<script src="https://cdn.example.com/files/hap/dist/pack/common.abc123.entry.js?v=4"></script>',
  );
  const commonJs = 'build/dist/pack/common.abc123.entry.js';
  put(commonJs, 'window.__PD_SYNC_DESKTOP_SCOPE__ = true;');
  put('build/files/viewembed.html', '<link rel="stylesheet" href="/prefix/dist/pack/embed.f00.css">');
  put('build/dist/pack/embed.f00.css', '[data-pd-desktop] { color: black; }');
  assert.deepEqual(
    checkProtectedEntries(build)
      .issues.filter(issue => /直接资产包含/.test(issue.message))
      .map(issue => path.relative(build, issue.filename)),
    ['dist/pack/common.abc123.entry.js', 'dist/pack/embed.f00.css', 'files/relative.js'],
  );
  assert.ok(!checkProtectedEntries(build).issues.some(issue => issue.filename.endsWith('/index.html')));
  console.log(
    'PASS protected entries scan CDN-hashed JS, prefixed CSS and relative assets in deployed rewrite targets',
  );
  for (const marker of ['__PD_SYNC_DESKTOP_SCOPE__', '__PD_DESKTOP_BOOT__', '__PD_SYNC_DESKTOP_BOOT__']) {
    put(commonJs, `window.${marker} = true;`);
    const issue = checkProtectedEntries(build).issues.find(issue => issue.filename === path.join(root, commonJs));
    assert.ok(issue?.message.includes(marker), marker);
  }
  console.log('PASS shared common.js rejects the desktop scope hook and both desktop hook prefixes');

  const isolated = path.join(root, 'isolated');
  put(
    'isolated/tools/audit-webview-compat.ts',
    fs.readFileSync(path.join(__dirname, 'audit-webview-compat.ts'), 'utf8').replace(
      /^const ENTRY_BUDGET_BYTES = \{[\s\S]*?^\} as const;$/m,
      `const ENTRY_BUDGET_BYTES = {
  'index.html': { js: 25600, css: 12288 },
  'mobile.html': { js: 25600, css: 12288 },
  'publicworksheet.html': { js: 25600, css: 12288 },
} as const;`,
    ),
  );
  function audit(expected: number, ...flags: string[]) {
    const result = spawnSync(process.execPath, [path.join(isolated, 'tools/audit-webview-compat.ts'), ...flags], {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_PATH: [path.join(__dirname, '../node_modules'), process.env.NODE_PATH]
          .filter(Boolean)
          .join(path.delimiter),
      },
    });
    assert.ifError(result.error);
    assert.equal(result.status, expected, `${result.stdout}\n${result.stderr}`);
    return result;
  }

  const defaults = audit(0);
  assert.match(defaults.stdout, /--source-protected 通过[\s\S]*--unidirectional 通过/);
  assert.doesNotMatch(defaults.stdout, /--dist|--protected-entries/);
  for (const flag of ['--dist', '--dist-core']) {
    assert.match(audit(1, flag).stderr, /build\/dist 构建产物目录不存在/);
  }
  console.log('PASS CLI defaults to source checks without a build and explicit dist modes fail without build/dist');

  put('isolated/src/common/preall.tsx', "import 'ming-ui/styleBridge';");
  put('isolated/src/ming-ui/styleBridge.ts', "import 'mobile/component';");
  put('isolated/src/pages/Mobile/component/index.tsx', "import 'src/components/deps/entry.less';");
  put('isolated/src/components/deps/entry.less', '@import "shared.less";');
  const sharedStyle = 'isolated/src/components/deps/shared.less';
  put(sharedStyle, '.shared { color: color-mix(in srgb, red, white); }');
  put('isolated/src/router/index.tsx', "import 'src/pages/Desktop/legacy.css';");
  put('isolated/src/pages/Desktop/legacy.css', '.desktop { color: oklch(0.5 0.2 0); }');
  const incompatibleShared = audit(1, '--source-protected');
  assert.match(incompatibleShared.stderr, /src\/components\/deps\/shared\.less:1 color-mix\(/);
  assert.doesNotMatch(incompatibleShared.stderr, /Desktop\/legacy\.css/);
  put(sharedStyle, '.shared { color: var(--color-primary); }');
  const styledPath = 'isolated/src/pages/Desktop/Styled.tsx';
  put(styledPath, "const example = styled.div`color: color-mix(in srgb, red, white);`;");
  audit(0, '--source-protected');
  const publicSource = 'isolated/src/pages/PublicForm/index.tsx';
  put('isolated/src/html-templates/publicworksheet.html', '<script src="webpack[single]?src/pages/PublicForm/"></script>');
  put(publicSource, "import '../Desktop/Styled';");
  assert.match(audit(1, '--source-protected').stderr, /Desktop\/Styled\.tsx:1 color-mix\(\) 在受保护入口应使用全局颜色令牌/);
  put(styledPath, '// color: color-mix(in srgb, red, white);');
  audit(0, '--source-protected');
  console.log('PASS protected templates and transitive imports enforce color tokens across CSS and TSX');

  requiredHtml('isolated/build');
  const mobileHref = '<link rel="stylesheet" href="/dist/singleExtractModules/pack/shared.css">';
  const commonHref =
    '<link rel="stylesheet" href="https://cdn.example.com/prefix/dist/singleExtractModules/pack/common.b12.css">';
  put('isolated/build/files/mobile.html', mobileHref + commonHref);
  put(
    'isolated/build/files/viewembed.html',
    '<base href="/site/dist/single/pack/"><link rel="stylesheet" href="./embed.b23.css">',
  );
  const mainManifest = 'isolated/build/dist/manifest.json';
  const sharedEntry = { css: { css: 'shared.css' } };
  const desktopKey = 'index-abcd';
  const desktopEntry = { css: '7f7024a37b7b97413159.css', js: `${desktopKey}.abc123.entry.js` };
  const hashedManifest = JSON.stringify({ ...sharedEntry, [desktopKey]: desktopEntry });
  const desktopTemplate = 'isolated/build/files/index.html';
  const desktopUrl = `https://cdn.example.com/site/dist/pack/${desktopEntry.css}?v=2`;
  const desktopJsUrl = `https://cdn.example.com/site/dist/pack/${desktopEntry.js}?v=2`;
  const desktopLink = `<link rel="stylesheet" href="${desktopUrl}">`;
  const desktopScript = `<script src="${desktopJsUrl}"></script>`;
  const blockingDesktop = `<head>${desktopLink}</head><body>${desktopScript}</body>`;
  put(mainManifest, hashedManifest);
  put(desktopTemplate, blockingDesktop);
  put('isolated/build/dist/single/manifest.json', '{"css":{"css":"pack/shared.css"}}');
  put('isolated/build/dist/singleExtractModules/manifest.json', '{"css":{"css":"shared.css"}}');
  const coreAssets = [
    'pack/shared.css',
    `pack/${desktopEntry.css}`,
    'single/pack/shared.css',
    'singleExtractModules/pack/shared.css',
  ];
  const safeCss = '.entry { color: red; }';
  const mobileCore = '.adm-popup-body { color: red; }\n@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }';
  const legacyCss = '.legacy { color: oklch(0.5 0.2 0); }';
  const distFixture = 'isolated/build/dist';
  const desktopJs = `${distFixture}/pack/${desktopEntry.js}`;
  const desktopCss = `${distFixture}/pack/${desktopEntry.css}`;
  const runtimeOptions = Array.from({ length: 20 }, (_, index) => `/desktop-modern/app/${index}`);
  const desktopStartup = `
document.documentElement.setAttribute('data-pd-desktop', '1');
mountMainApp(${JSON.stringify(runtimeOptions)});`;
  assert.ok(Buffer.byteLength(desktopStartup) > 500);
  put(desktopJs, desktopStartup);
  const mobileCoreAsset = `${distFixture}/${coreAssets.at(-1)}`;
  for (const asset of coreAssets) {
    const filename = `${distFixture}/${asset}`;
    put(filename, filename === mobileCoreAsset ? mobileCore : safeCss);
  }
  put(`${distFixture}/pack/pages/legacy.css`, legacyCss);
  const sharedMobileAsset = `${distFixture}/singleExtractModules/pack/common.b12.css`;
  const embedAsset = `${distFixture}/single/pack/embed.b23.css`;
  put(sharedMobileAsset, safeCss);
  put(embedAsset, safeCss);

  const builtDefaults = audit(0);
  assert.deepEqual(builtDefaults.stdout.match(/^--[\w-]+(?= 通过)/gm), [
    '--source-protected',
    '--unidirectional',
    '--protected-entries',
    '--dist-core',
  ]);
  const cleanDist = audit(0, '--dist-core');
  assert.match(cleanDist.stdout, /--dist-core 通过.*发现 0 处问题。/);
  const jsSize = gzipSync(desktopStartup).byteLength / 1024;
  const cssSize = gzipSync(safeCss).byteLength / 1024;
  const fixtureTool = 'isolated/tools/audit-webview-compat.ts';
  const fixtureSource = fs.readFileSync(path.join(root, fixtureTool), 'utf8');
  const setDesktopBudget = (js: number, css: number) => {
    const updated = fixtureSource.replace(
      "'index.html': { js: 25600, css: 12288 },",
      `'index.html': { js: ${js}, css: ${css} },`,
    );
    assert.notEqual(updated, fixtureSource);
    put(fixtureTool, updated);
  };
  setDesktopBudget(jsSize * 1024, cssSize * 1024);
  audit(0, '--dist-core');
  setDesktopBudget(jsSize * 1024 - 1, cssSize * 1024);
  assert.match(audit(1, '--dist-core').stderr, /JS gzip 总量 \d+ 字节超出预算/);
  setDesktopBudget(jsSize * 1024, cssSize * 1024 - 1);
  assert.match(audit(1, '--dist-core').stderr, /CSS gzip 总量 \d+ 字节超出预算/);
  put(fixtureTool, fixtureSource);
  console.log('PASS gzip budgets accept the exact integer byte limit and reject one excess byte');
  assert.ok(
    cleanDist.stdout.includes(
      `桌面入口总量：JS ${jsSize.toFixed(1)} KiB gzip (预算 ≤25 KiB)，CSS ${cssSize.toFixed(1)} KiB gzip (预算 ≤12 KiB)`,
    ),
    cleanDist.stdout,
  );
  const vendorCss = `${distFixture}/pack/editor.css`;
  put(vendorCss, '.ck-editor:has(.ck-check) { color: color-mix(in srgb, red, blue); }');
  audit(0, '--dist');
  put(vendorCss, modernCss);
  audit(0, '--dist-core', '--dist');
  put(vendorCss, '.ck-editor { color: light-dark(red, blue); }');
  assert.match(audit(1, '--dist').stderr, /editor\.css:1 light-dark\(/);
  put(vendorCss, '.ck-editor { backdrop-filter: blur(2px); }');
  assert.match(audit(1, '--dist').stderr, /editor\.css:1 backdrop-filter 缺少同值的前置 -webkit-backdrop-filter/);
  fs.rmSync(path.join(root, vendorCss));
  console.log('PASS dist accepts compatible vendor CSS and rejects unsupported CSS in any chunk');

  put(mainManifest, JSON.stringify({ ...sharedEntry, 'index-not-hex': desktopEntry }));
  assert.match(audit(1, '--dist-core').stderr, /主站 manifest 必须包含唯一 index-<hash> 入口/);
  put(mainManifest, JSON.stringify({ ...sharedEntry, [desktopKey]: desktopEntry, 'index-fedc': desktopEntry }));
  assert.match(audit(1, '--dist-core').stderr, /主站 manifest 必须包含唯一 index-<hash> 入口/);
  put(mainManifest, JSON.stringify({ ...sharedEntry, [desktopKey]: { js: desktopEntry.js } }));
  assert.match(audit(1, '--dist-core').stderr, /核心入口 index-abcd 缺少有效的 CSS 产物路径/);
  put(mainManifest, hashedManifest);
  console.log('PASS --dist-core requires a single hashed index manifest entry with JS and CSS');

  const gzipPayload = Array.from({ length: 1200 }, (_, index) =>
    createHash('sha256').update(`desktop fixture ${index}`).digest('base64'),
  ).join('\n');
  const compressedOnly = `\n/* ${'x'.repeat(gzipPayload.length)} */`;
  put(desktopJs, desktopStartup + compressedOnly);
  put(desktopCss, safeCss + compressedOnly);
  audit(0, '--dist-core');
  put(desktopCss, safeCss);
  put(desktopJs, `${desktopStartup}\n/* ${gzipPayload} */`);
  const overJs = audit(1, '--dist-core');
  assert.match(overJs.stderr, /JS gzip 总量 \d+ 字节超出预算 25 KiB/);
  assert.doesNotMatch(overJs.stderr, /CSS gzip 总量 .*超出预算/);
  assert.match(overJs.stdout, /桌面入口总量：JS [\d.]+ KiB gzip.*CSS 0\.0 KiB gzip/);
  put(desktopJs, desktopStartup);
  put(desktopCss, `${safeCss}\n/* ${gzipPayload} */`);
  const overCss = audit(1, '--dist-core');
  assert.match(overCss.stderr, /CSS gzip 总量 \d+ 字节超出预算 12 KiB/);
  assert.doesNotMatch(overCss.stderr, /JS gzip 总量 .*超出预算/);
  assert.match(overCss.stdout, /桌面入口总量：JS [\d.]+ KiB gzip.*CSS [\d.]+ KiB gzip/);
  put(desktopCss, safeCss);
  console.log('PASS --dist-core measures gzip totals and blocks JS and CSS overages independently');

  const extraJs = `${distFixture}/pack/extra.123abc.chunk.js`;
  const extraCss = `${distFixture}/pack/extra.123abc.chunk.css`;
  const extraJsHref = '/dist/pack/extra.123abc.chunk.js';
  const extraCssHref = '/dist/pack/extra.123abc.chunk.css';
  const extraScript = `<script defer src="${extraJsHref}"></script>`;
  const extraLink = `<link rel="stylesheet" media="print" href="${extraCssHref}">`;
  put(extraJs, `self.extraChunkPayload = ${JSON.stringify(gzipPayload)};`);
  put(extraCss, `.extra-chunk { --payload: ${JSON.stringify(gzipPayload)}; }`);
  const mobileTemplate = 'isolated/build/files/mobile.html';
  const publicTemplate = 'isolated/build/files/publicworksheet.html';
  const originalPublic = fs.readFileSync(path.join(root, publicTemplate), 'utf8');
  put(mobileTemplate, mobileHref + commonHref + extraScript);
  const mobileOverBudget = audit(1, '--dist-core');
  assert.match(mobileOverBudget.stderr, /mobile\.html .*JS gzip 总量 \d+ 字节超出预算 25 KiB/);
  put(mobileTemplate, mobileHref + commonHref + extraLink);
  assert.match(audit(1, '--dist-core').stderr, /mobile\.html .*CSS gzip 总量 \d+ 字节超出预算 12 KiB/);
  put(mobileTemplate, mobileHref + commonHref);
  put(publicTemplate, `<script src="${extraJsHref}"></script>`);
  const publicOverBudget = audit(1, '--dist-core');
  assert.match(publicOverBudget.stderr, /publicworksheet\.html .*JS gzip 总量 \d+ 字节超出预算 25 KiB/);
  put(publicTemplate, extraLink);
  assert.match(audit(1, '--dist-core').stderr, /publicworksheet\.html .*CSS gzip 总量 \d+ 字节超出预算 12 KiB/);
  put(publicTemplate, originalPublic);
  put(desktopTemplate, blockingDesktop.replace('</head>', `<template>${extraLink}${extraScript}</template></head>`));
  audit(0, '--dist-core');

  put(desktopTemplate, blockingDesktop.replace('</body>', `${extraScript}</body>`));
  const extraJsOverBudget = audit(1, '--dist-core');
  assert.match(extraJsOverBudget.stderr, /index\.html .*JS gzip 总量 \d+ 字节超出预算 25 KiB/);
  assert.doesNotMatch(extraJsOverBudget.stderr, /CSS gzip 总量 .*超出预算/);
  put(desktopTemplate, blockingDesktop.replace('</head>', `${extraLink}</head>`));
  const extraCssOverBudget = audit(1, '--dist-core');
  assert.match(extraCssOverBudget.stderr, /index\.html .*CSS gzip 总量 \d+ 字节超出预算 12 KiB/);
  assert.doesNotMatch(extraCssOverBudget.stderr, /JS gzip 总量 .*超出预算/);

  put(extraCss, safeCss);
  put(extraJs, desktopStartup);
  const extras = extraLink + extraScript;
  put(desktopTemplate, blockingDesktop.replace('</body>', `${extras}</body>`));
  const withExtras = audit(0, '--dist-core');
  put(desktopTemplate, blockingDesktop.replace('</body>', `${extras}${extras.replaceAll(/chunk\.(js|css)"/g, 'chunk.$1?v=2"')}</body>`));
  const deduplicated = audit(0, '--dist-core');
  assert.equal(deduplicated.stdout.split('\n')[1], withExtras.stdout.split('\n')[1]);
  put(extraJs, `self.extraChunkPayload = ${JSON.stringify(gzipPayload)};`);
  put(extraCss, `.extra-chunk { --payload: ${JSON.stringify(gzipPayload)}; }`);

  const scriptPreload = `<link rel="preload" as=" ScRiPt " href="${extraJsHref}">`;
  const modulePreload = `<link rel="modulepreload" href="${extraJsHref}">`;
  const stylePreload = `<link rel="preload" as=" \tSTyLe " href="${extraCssHref}">`;
  for (const [preload, overage, unaffected] of [
    [scriptPreload, /JS gzip 总量 \d+ 字节超出预算 25 KiB/, /CSS gzip 总量 .*超出预算/],
    [modulePreload, /JS gzip 总量 \d+ 字节超出预算 25 KiB/, /CSS gzip 总量 .*超出预算/],
    [stylePreload, /CSS gzip 总量 \d+ 字节超出预算 12 KiB/, /JS gzip 总量 .*超出预算/],
  ] as const) {
    put(desktopTemplate, blockingDesktop.replace('</head>', `${preload}</head>`));
    const overBudget = audit(1, '--dist-core');
    assert.match(overBudget.stderr, overage, preload);
    assert.doesNotMatch(overBudget.stderr, unaffected, preload);
  }
  console.log('PASS --dist-core counts script and style preloads, including modulepreload');

  put(
    desktopTemplate,
    blockingDesktop.replace('</body>', `<script type="application/json" src="${extraJsHref}"></script></body>`),
  );
  const nonExecutableScript = audit(0, '--dist-core');
  assert.equal(nonExecutableScript.stdout.split('\n')[1], cleanDist.stdout.split('\n')[1]);
  console.log('PASS --dist-core excludes non-executable script elements from the budget');

  assert.equal(fs.readFileSync(path.join(root, mainManifest), 'utf8'), hashedManifest);
  put(desktopTemplate, blockingDesktop);
  fs.rmSync(path.join(root, extraJs));
  fs.rmSync(path.join(root, extraCss));
  console.log('PASS --dist-core counts direct HTML JS and CSS once per resolved asset');

  put(
    desktopTemplate,
    blockingDesktop.replace('<head>', '<head><base href="https://cdn.example.com/ui/">').replace(
      '</body>',
      `<script src="./missing.js"></script>
       <link rel="stylesheet" href="https://cdn.example.com/site/dist/pack/missing.css">
       <script src="http://["></script>
       <script src="https://external.example/widget.js"></script></body>`,
    ),
  );
  const unresolved = audit(1, '--dist-core');
  assert.match(unresolved.stderr, /index\.html .*本地 JS 资源.*\.\/missing\.js/);
  assert.match(unresolved.stderr, /index\.html .*本地 CSS 资源.*\/missing\.css/);
  assert.match(unresolved.stderr, /index\.html .*本地 JS 资源.*http:\/\/\[/);
  assert.doesNotMatch(unresolved.stderr, /external\.example/);
  assert.match(unresolved.stdout, /桌面入口总量：无法计算/);
  put(desktopTemplate, blockingDesktop);
  console.log('PASS --dist-core blocks missing local and malformed direct references');

  fs.rmSync(path.join(root, desktopTemplate));
  assert.match(audit(1, '--dist-core').stderr, /index\.html 缺少桌面 HTML 入口/);
  for (const html of [
    `<head><script>document.head.innerHTML += ${JSON.stringify(desktopLink)};</script></head>`,
    `<head><link rel="preload" as="style" href="${desktopUrl}"></head>`,
    `<head><template>${desktopLink}</template></head>`,
    '<head><link rel="stylesheet" href="/dist/pack/shared.css"></head>',
    `<head><!-- ${desktopLink} --></head>`,
    `<head></head><body>${desktopLink}</body>`,
    desktopLink,
    ...['disabled', 'onload=""', 'media="not all"', 'media="print"', 'rel="preload stylesheet"'].map(
      attrs =>
        `<head><link ${attrs} ${attrs.startsWith('rel=') ? '' : 'rel="stylesheet"'} href="${desktopUrl}"></head>`,
    ),
  ]) {
    put(desktopTemplate, html + desktopScript);
    const unlinkedDesktop = audit(1, '--dist-core');
    assert.match(unlinkedDesktop.stderr, /index\.html 桌面入口缺少静态 <link rel="stylesheet">/);
    assert.ok(unlinkedDesktop.stderr.includes(desktopEntry.css));
  }
  for (const media of ['', 'ALL', 'ScReEn']) {
    put(desktopTemplate, `<head><link rel="StyleSheet" media="${media}" href="${desktopUrl}"></head>${desktopScript}`);
    audit(0, '--dist-core');
  }
  put(desktopTemplate, blockingDesktop);
  console.log('PASS --dist-core requires an enabled, blocking stylesheet in the explicit desktop head');

  const emptyDesktop =
    '"use strict";(()=>{(self.webpackChunkmingdao_web=self.webpackChunkmingdao_web||[]).push([[1477],{64874(){}},e=>{var _=a=>e(a),b=_(64874)}]);})();\n';
  assert.equal(Buffer.byteLength(emptyDesktop), 146);
  put(desktopJs, emptyDesktop);
  assert.match(audit(1, '--dist-core').stderr, /桌面 JS 入口产物仅 146 字节，须大于 500 字节/);
  const paddedShell = `${emptyDesktop.replace('[1477]', '["desktop-modern"]')} /* mountMainApp ${'x'.repeat(500)} */`;
  put(desktopJs, paddedShell);
  assert.match(audit(1, '--dist-core').stderr, /桌面 JS 入口产物缺少启动特征/);
  fs.rmSync(path.join(root, desktopJs));
  assert.match(audit(1, '--dist-core').stderr, /桌面入口 index-[0-9a-f]+ 的 JS 产物不存在/);
  put(desktopJs, desktopStartup);
  audit(0, '--dist-core');
  console.log('PASS --dist-core rejects missing and tree-shaken desktop JS and accepts executable desktop startup');

  put(`${distFixture}/old/${desktopEntry.js}`, desktopStartup);
  for (const script of [
    '',
    `<!-- ${desktopScript} -->`,
    `<template>${desktopScript}</template>`,
    `<noscript>${desktopScript}</noscript>`,
    `<script type="application/json" src="${desktopJsUrl}"></script>`,
    `<script type="text/javascript; charset=utf-8" src="${desktopJsUrl}"></script>`,
    `<script nomodule src="${desktopJsUrl}"></script>`,
    `<link rel="modulepreload" href="${desktopJsUrl}">`,
    `<script src="/dist/old/${desktopEntry.js}"></script>`,
  ]) {
    put(desktopTemplate, `<head>${desktopLink}</head><body>${script}</body>`);
    const missingScript = audit(1, '--dist-core');
    assert.match(
      missingScript.stderr,
      /index\.html 桌面入口缺少引用 manifest JS 产物的可执行 <script src="\.\.\.">/,
      script,
    );
    assert.ok(missingScript.stderr.includes(`dist/pack/${desktopEntry.js}`));
  }
  for (const script of [
    `<script defer type="text/javascript" src="./dist/pack/${desktopEntry.js}"></script>`,
    `<script type="module" src="/site/dist/pack/${desktopEntry.js}"></script>`,
    desktopScript,
  ]) {
    put(desktopTemplate, `<head>${desktopLink}</head><body>${script}</body>`);
    audit(0, '--dist-core');
  }
  put(desktopTemplate, blockingDesktop);
  console.log('PASS --dist-core requires an executable script tag for the exact manifest desktop JS');

  const legacyColorMix = '.legacy { color: color-mix(in srgb, red, white); }';
  for (const asset of coreAssets) {
    const filename = `${distFixture}/${asset}`;
    const good = filename === mobileCoreAsset ? mobileCore : safeCss;
    put(filename, `${legacyColorMix}\n${good}`);
    if (filename === mobileCoreAsset) {
      const brokenCore = audit(1, '--dist-core');
      assert.ok(brokenCore.stderr.includes(`build/dist/${asset}:1 color-mix(`), brokenCore.stderr);
    } else {
      audit(0, '--dist-core');
    }
    put(filename, good);
  }
  console.log('PASS --dist-core enforces global color tokens on the mobile core stylesheet');

  put(sharedMobileAsset, legacyColorMix);
  put(embedAsset, '.embed:has(*) { color: oklab(50% 0 0); }');
  const incompatibleLinks = audit(1, '--dist-core');
  assert.match(incompatibleLinks.stderr, /singleExtractModules\/pack\/common\.b12\.css:1 color-mix\(/);
  assert.match(incompatibleLinks.stderr, /single\/pack\/embed\.b23\.css:1 oklab\(/);
  assert.doesNotMatch(incompatibleLinks.stderr, /:has/);
  put(sharedMobileAsset, safeCss);
  put(embedAsset, safeCss);
  console.log('PASS --dist-core enforces global color tokens in linked mobile and embed stylesheets');

  fs.rmSync(path.join(root, embedAsset));
  assert.match(audit(1, '--dist-core').stderr, /viewembed\.html 受保护入口的直接样式表无法映射到构建产物/);
  put(embedAsset, safeCss);

  put(mobileCoreAsset, '@keyframes fadeIn { to { opacity: 1; } }');
  put(sharedMobileAsset, '.adm-popup-body { color: red; }');
  const splitMobile = audit(1, '--dist-core');
  assert.match(splitMobile.stderr, /首个样式表缺少 basic\.css 的 \.adm-popup-body/);
  put(mobileCoreAsset, '.adm-popup-body { color: red; }\n@keyframes other { to { opacity: 1; } }');
  assert.match(audit(1, '--dist-core').stderr, /animate\.css 的 @keyframes fadeIn/);
  put(mobileCoreAsset, mobileCore);
  put(sharedMobileAsset, safeCss);
  put('isolated/build/files/mobile.html', commonHref + mobileHref);
  assert.match(audit(1, '--dist-core').stderr, /mobile\.html 首个样式表必须是 manifest 的核心 css 入口/);
  put('isolated/build/files/mobile.html', mobileHref + commonHref);
  console.log('PASS --dist-core blocks split or reordered mobile core CSS');

  const legacyAsset = `${distFixture}/pack/pages/legacy.css`;
  put(legacyAsset, `${legacyCss}\n.parent {\n  .child { color: red; }\n}`);
  const nestedChunk = audit(1);
  assert.match(nestedChunk.stdout, /--dist-core 失败，检查 \d+ 个文件，发现 1 处问题。/);
  assert.match(nestedChunk.stderr, /pack\/pages\/legacy\.css:3 CSS 存在未展平的嵌套选择器/);
  assert.doesNotMatch(nestedChunk.stderr, /color-mix/);
  console.log('PASS the default gate blocks unflattened nesting in a non-core CSS chunk');

  put(legacyAsset, legacyCss);
  fs.rmSync(path.join(root, distFixture, 'pack', desktopEntry.css));
  const brokenBuild = audit(1, '--dist-core');
  assert.match(brokenBuild.stderr, /manifest\.json 核心入口 index-[0-9a-f]+ 的 CSS 产物不存在/);
  fs.rmSync(path.join(root, distFixture, 'singleExtractModules/manifest.json'));
  const missingManifest = audit(1, '--dist-core');
  assert.match(missingManifest.stderr, /singleExtractModules[/\\]manifest\.json 缺少构建 manifest/);
  console.log('PASS --dist-core fails when a core CSS artifact or a required manifest is missing');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
