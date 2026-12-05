const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const vm: typeof import('node:vm') = require('node:vm');
const cheerio: typeof import('cheerio') = require('cheerio');
const webpack: typeof import('webpack') = require('webpack');
const harness: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');

const root = path.resolve(__dirname, '..');
const originalSource = process.env['CI_GENERATE_BEFORE_SOURCE'];
const source = fs.readFileSync(path.join(__dirname, 'generate.ts'), 'utf8');
const ciUtils: {
  findEntryMap: (type: string) => Record<string, string>;
  getEntryName: (src: string, filename: string) => string;
  getEntryFromHtml: (filename: string) => { type: string; src: string | null; origin: string } | undefined;
} = require('./utils.ts');

interface Scenario {
  type?: string;
  name?: string;
  filename?: string;
  nodeEnv?: 'production' | 'development';
  apiServer?: string;
  manifest: unknown;
  useRealTemplate?: boolean;
}
interface Generated {
  html: string;
  manifestReads: string[];
}
async function generate(scenario: Scenario, codeSource = source): Promise<Generated> {
  const type = scenario.type || 'index';
  const filename = scenario.filename || 'fixture.html';
  const nodeEnv = scenario.nodeEnv || 'production';
  const templatePath = '/fixtures/templates';
  const fixture =
    '<!doctype html><html><head><script>/* zero-fouc-marker */</script></head><body><script src="webpack[index]?fixture"></script></body></html>';
  const realEntry = scenario.useRealTemplate ? ciUtils.getEntryFromHtml(filename) : undefined;
  const template = realEntry ? fs.readFileSync(path.join(root, 'src/html-templates', filename), 'utf8') : fixture;
  const manifestPath = path.join(root, 'build/dist', type === 'index' ? '' : type, 'manifest.json');
  const outputs = new Map<string, string>();
  const manifestReads: string[] = [];
  const fakeFs = {
    existsSync: () => false,
    mkdirSync() {},
    readdirSync(dir: string) {
      assert.equal(dir, templatePath);
      return [filename];
    },
    readFileSync(file: string, encoding?: string) {
      let content: string;
      if (file === path.join(templatePath, filename)) content = template;
      else {
        assert.equal(file, manifestPath);
        manifestReads.push(file);
        content = JSON.stringify(scenario.manifest);
      }
      return encoding ? content : Buffer.from(content);
    },
    writeFileSync(file: string, content: string) {
      outputs.set(file, content);
    },
  };
  const module: { exports: unknown } = { exports: {} };
  const transformed = harness.transformSync(codeSource, {
    filename: path.join(__dirname, 'generate.ts'),
    envName: 'production',
    comments: false,
  });
  assert.ok(transformed?.code);
  new Function('module', 'exports', 'require', '__dirname', 'process', transformed.code)(
    module,
    module.exports,
    (name: string): unknown => {
      if (name === 'fs') return fakeFs;
      if (name === 'child_process') return { execSync: () => Buffer.from('fixture-version\n') };
      if (name === 'moment') return () => ({ format: () => '2026/10/11 04:00:00' });
      if (name === './utils.ts')
        return {
          htmlTemplatesPath: templatePath,
          getEntryName: realEntry ? ciUtils.getEntryName : () => scenario.name || 'fixture-entry',
          getEntryFromHtml: () => realEntry ?? { type, src: 'fixture', origin: 'webpack[index]?fixture' },
        };
      if (name === './publishConfig.ts')
        return { apiServer: scenario.apiServer || '/wwwapi/', webpackPublicPath: '/dist/pack/' };
      return require(name);
    },
    __dirname,
    { env: { NODE_ENV: nodeEnv } },
  );
  if (typeof module.exports !== 'function') throw new TypeError('Missing actual generate function');
  await Reflect.apply(module.exports, undefined, []);
  const html = outputs.get(path.join(root, 'build/files', filename));
  assert.ok(html);
  return { html, manifestReads };
}
function paths(html: string): { scripts: string[]; styles: string[] } {
  const $ = cheerio.load(html);
  return {
    scripts: $('script[src]')
      .map((_, node) => $(node).attr('src'))
      .get()
      .filter(value => value.startsWith('/dist/')),
    styles: $('link[rel="stylesheet"]')
      .map((_, node) => $(node).attr('href'))
      .get(),
  };
}
const commonNames = ['runtime', 'node_modules', 'cookies', 'vendors', 'worksheet', 'common', 'globals'];
const named: Record<string, unknown> = Object.fromEntries(commonNames.map(name => [name, { js: name + '.js' }]));
named['css'] = { css: 'base.css', js: { unused: true } };
named['fixture-entry'] = { js: 'fixture.js', css: 'fixture.css' };
// AssetsPlugin puts unnamed asynchronous chunks/assets under an empty key.
const aggregate = { js: ['async-a.js', 'async-b.js'], css: ['async-a.css'], png: ['image.png'] };

async function verifySingleRuntime(config: import('webpack').EntryObject, publicName: string, authName: string) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'single-entry-spec-'));
  try {
    fs.writeFileSync(path.join(directory, 'shared.js'), 'module.exports = "shared-module-marker";');
    fs.writeFileSync(path.join(directory, 'cookies.js'), 'globalThis.trace.push("cookies");');
    for (const name of ['globals', 'public', 'auth']) {
      fs.writeFileSync(path.join(directory, `${name}.js`), `globalThis.trace.push("${name}:" + require("./shared"));`);
    }
    const publicEntry = config[publicName];
    assert.ok(publicEntry && typeof publicEntry === 'object' && !Array.isArray(publicEntry));
    const compiler = webpack({
      context: directory,
      mode: 'production',
      entry: {
        cookies: './cookies.js',
        globals: './globals.js',
        [publicName]: { ...publicEntry, import: './public.js' },
        [authName]: './auth.js',
      },
      output: { path: directory, filename: '[name].entry.js', publicPath: '/dist/single/pack/' },
      optimization: { runtimeChunk: 'single', minimize: false },
    });
    assert.ok(compiler);
    try {
      const stats = await new Promise<import('webpack').Stats>((resolve, reject) => {
        compiler.run((error, result) => {
          if (error || !result) reject(error ?? new Error('Missing fixture compiler stats'));
          else resolve(result);
        });
      });
      assert.equal(stats.hasErrors(), false, stats.toString({ errors: true, all: false }));
    } finally {
      await new Promise<void>((resolve, reject) => {
        compiler.close(error => (error ? reject(error) : resolve()));
      });
    }
    const text = (name: string) => fs.readFileSync(path.join(directory, `${name}.entry.js`), 'utf8');
    assert.match(text('globals'), /shared-module-marker/);
    assert.doesNotMatch(text(publicName), /shared-module-marker/);
    assert.match(text(authName), /shared-module-marker/);

    const execute = (names: string[]) => {
      const trace: string[] = [];
      const sandbox = { trace };
      const context = vm.createContext({ ...sandbox, self: sandbox });
      names.forEach(name => vm.runInContext(text(name), context));
      return trace;
    };
    assert.deepEqual(execute(['runtime', 'cookies', 'globals', publicName]), [
      'cookies', 'globals:shared-module-marker', 'public:shared-module-marker',
    ]);
    assert.deepEqual(execute(['runtime', 'cookies', authName]), ['cookies', 'auth:shared-module-marker']);
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

async function main(): Promise<void> {
  const cases: Scenario[] = [];
  for (const type of ['index', 'single', 'singleExtractModules']) {
    const scenario = { type, manifest: { ...named, '': aggregate, unused: { js: 42, css: null } } };
    const result = await generate(scenario);
    const prefix = type === 'index' ? '/dist/pack/' : '/dist/' + type + '/pack/';
    const entries = type === 'single' ? ['runtime', 'cookies', 'vendors', 'globals'] : commonNames;
    assert.deepEqual(paths(result.html), {
      scripts: [...entries.map(name => prefix + name + '.js'), prefix + 'fixture.js'],
      styles: [prefix + 'base.css', prefix + 'fixture.css'],
    });
    assert.doesNotMatch(result.html, /async-a|async-b|image\.png/);
    assert.deepEqual(result.manifestReads, [
      path.join(root, 'build/dist', type === 'index' ? '' : type, 'manifest.json'),
    ]);
    cases.push(scenario);
  }
  const excluded: Scenario = {
    name: 'auth-feishu-fixture',
    manifest: { ...named, 'auth-feishu-fixture': { js: 'auth.js', css: 42 }, '': aggregate, css: null },
  };
  assert.deepEqual(paths((await generate(excluded)).html), {
    scripts: ['/dist/pack/runtime.js', '/dist/pack/cookies.js', '/dist/pack/auth.js'],
    styles: [],
  });
  cases.push(excluded);
  const missing: Scenario = { manifest: { runtime: { js: 'runtime.js' }, 'fixture-entry': {}, '': aggregate } };
  assert.deepEqual(paths((await generate(missing)).html), { scripts: ['/dist/pack/runtime.js'], styles: [] });
  cases.push(missing);
  for (const invalid of [
    null,
    [],
    { runtime: null },
    { runtime: { js: 42 } },
    { runtime: { js: ['one.js'] } },
    { css: { css: 42 } },
    { 'fixture-entry': { css: ['one.css'] } },
  ])
    await assert.rejects(
      generate({ manifest: invalid }),
      /Invalid (webpack manifest|manifest entry|manifest js|manifest css)/,
    );

  const { getEntryName, getEntryFromHtml } = ciUtils;
  const webpackConfig: (type: string, entries?: Record<string, string>) => {
    entry: import('webpack').EntryObject;
    optimization: NonNullable<import('webpack').Configuration['optimization']>;
  } = require('./webpack.config.ts');
  const singleEntries = ciUtils.findEntryMap('single');
  const singleConfig = webpackConfig('single', singleEntries);
  const noGlobals = new Set([
    'auth-chat-tools', 'auth-dingding', 'auth-feishu', 'auth-microsoft', 'auth-welink', 'auth-workdd', 'auth-workwx',
    'sso-dingding', 'sso-sso', 'sso-workweixin', 'free-field-sandbox', 'widget-container',
  ]);
  assert.equal(Object.keys(singleEntries).length, 47);
  const singleManifest = {
    ...named,
    globals: { js: 'globals.js', css: 'globals.css' },
    ...Object.fromEntries(Object.keys(singleEntries).map(key => [key, { js: `${key}.js`, css: `${key}.css` }])),
    '': aggregate,
  };
  const seenExceptions = new Set<string>();
  for (const filename of fs.readdirSync(path.join(root, 'src/html-templates')).filter(name => name.endsWith('.html'))) {
    const entry = getEntryFromHtml(filename);
    if (entry?.type !== 'single') continue;
    assert.ok(entry.src);
    const key = getEntryName(entry.src, filename);
    const stem = path.parse(filename).name;
    const isException = noGlobals.has(stem);
    if (isException) seenExceptions.add(stem);
    const expectedScripts = ['runtime', 'cookies', ...(isException ? [] : ['vendors', 'globals']), key];
    assert.deepEqual(paths((await generate({
      filename,
      type: 'single',
      useRealTemplate: true,
      manifest: singleManifest,
    })).html), {
      scripts: expectedScripts.map(name => `/dist/single/pack/${name}.js`),
      styles: isException ? [] : ['base', 'globals', key].map(name => `/dist/single/pack/${name}.css`),
    }, filename);
    assert.deepEqual(singleConfig.entry[key], stem === 'publicworksheet'
      ? { import: entry.src, dependOn: 'globals' }
      : entry.src, filename);
  }
  assert.deepEqual(seenExceptions, noGlobals);
  assert.equal(singleConfig.optimization.runtimeChunk, 'single');
  assert.ok(Array.isArray(singleConfig.entry['globals']));
  const publicName = Object.keys(singleEntries).find(name => name.startsWith('publicworksheet-'));
  const authName = Object.keys(singleEntries).find(name => name.startsWith('auth-feishu-'));
  assert.ok(publicName && authName);
  await verifySingleRuntime(singleConfig.entry, publicName, authName);
  const { globals: _globals, ...missingGlobals } = singleManifest;
  await assert.rejects(generate({
    filename: 'publicworksheet.html',
    type: 'single',
    useRealTemplate: true,
    manifest: missingGlobals,
  }), /requires the globals script/);
  const mainSplitChunks = webpackConfig('').optimization.splitChunks;
  assert.ok(mainSplitChunks);
  const common = mainSplitChunks.cacheGroups?.['common'];
  const worksheet = mainSplitChunks.cacheGroups?.['worksheet'];
  assert.ok(common && typeof common === 'object' && typeof common.test === 'function');
  assert.ok(worksheet && typeof worksheet === 'object' && typeof worksheet.test === 'function');
  assert.equal(common.test({ resource: '/repo/src/components/Agent/ChatPanel/index.tsx' } as never, {} as never), false);
  assert.equal(common.test({ resource: '/repo/src/pages/chat/containers/ChatPanelSession/index.tsx' } as never, {} as never), false);
  assert.equal(worksheet.test({ resource: '/repo/src/pages/worksheet/common/Sheet/Sheet.tsx' } as never, {} as never), true);

  const indexKey = getEntryName('src/router/', 'index.html');
  const desktopAssets = { js: 'index.app.entry.js', css: 'index.app.css' };
  const indexManifest = { ...named, [indexKey]: desktopAssets };
  const index = await generate({ filename: 'index.html', useRealTemplate: true, manifest: indexManifest });
  assert.deepEqual(paths(index.html).styles, ['/dist/pack/base.css', '/dist/pack/index.app.css']);
  assert.ok(paths(index.html).scripts.includes('/dist/pack/index.app.entry.js'));
  const $index = cheerio.load(index.html);
  const headScript = $index('head script:not([src])').text();
  assert.match(headScript, /data-pd-desktop/);
  assert.doesNotMatch(headScript, /pd_modern|pd_desktop_modern|__PD_DESKTOP_MODERN_ENABLED__/);
  const indexStyle = $index('head link[href="/dist/pack/index.app.css"]');
  assert.equal(indexStyle.attr('rel'), 'stylesheet');
  assert.equal(indexStyle.attr('disabled'), undefined);
  assert.equal(indexStyle.attr('onload'), undefined);
  assert.match(index.html, /__customSubPath__\s*=\s*window\.__customSubPath__\s*\|\|\s*['"]{2}/);

  const escapedScript = await generate({
    filename: 'index.html',
    useRealTemplate: true,
    apiServer: '/wwwapi/</script><img src=x>',
    manifest: indexManifest,
  });
  assert.doesNotMatch(escapedScript.html, /\/wwwapi\/<\/script>/);
  assert.match(escapedScript.html, /\\u003c\/script>/);

  for (const filename of ['mobile.html', 'mobileChart.html', 'custompageshare.html', 'nativeEmbedCustomWidget.html', 'portalLogin.html']) {
    const entry = getEntryFromHtml(filename);
    assert.ok(entry?.src);
    const entryKey = getEntryName(entry.src, filename);
    const assets = { js: `${entryKey}.js`, css: `${entryKey}.css` };
    const prod = await generate({
      filename,
      type: entry.type,
      useRealTemplate: true,
      manifest: { ...indexManifest, [entryKey]: assets },
    });
    assert.ok(paths(prod.html).scripts.some(value => value.endsWith(assets.js)), filename);
    assert.doesNotMatch(prod.html, /data-pd-desktop|__PD_DESKTOP_MODERN_CSS__|__PD_DESKTOP_MODERN_JS__|index\.app\./, filename);
  }

  if (originalSource) {
    const before = fs.readFileSync(originalSource, 'utf8');
    for (const scenario of cases)
      assert.equal((await generate(scenario, before)).html, (await generate(scenario)).html);
  }
  console.log(
    `Actual production HTML generation passed: ${cases.length} layouts, 47 single entries (12 exceptions), shared-runtime fixture, desktop chunk boundaries, protected entry isolation, inline script escaping and manifest validation${originalSource ? ', historical HTML byte comparison' : ''}`,
  );
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
