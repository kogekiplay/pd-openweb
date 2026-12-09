const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const vm: typeof import('node:vm') = require('node:vm');
const cheerio: typeof import('cheerio') = require('cheerio');
const webpack: typeof import('webpack') = require('webpack');
const harness: import('../scripts/spec-harness').SpecHarness = require('../scripts/spec-harness.ts');

const root = path.resolve(__dirname, '..');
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
  entryFiles: unknown;
  useRealTemplate?: boolean;
  buildPath?: string;
}
interface Generated {
  html: string;
  manifestReads: string[];
}
async function generate(scenario: Scenario): Promise<Generated> {
  const type = scenario.type || 'index';
  const filename = scenario.filename || 'fixture.html';
  const nodeEnv = scenario.nodeEnv || 'production';
  const templatePath = '/fixtures/templates';
  const fixture =
    '<!doctype html><html><head><script>/* zero-fouc-marker */</script></head><body><script src="webpack[index]?fixture"></script></body></html>';
  const realEntry = scenario.useRealTemplate ? ciUtils.getEntryFromHtml(filename) : undefined;
  const template = scenario.useRealTemplate
    ? fs.readFileSync(path.join(root, 'src/html-templates', filename), 'utf8')
    : fixture;
  const buildPath = scenario.buildPath ?? path.join(root, 'build');
  const manifestPath = path.join(buildPath, 'dist', type === 'index' ? '' : type, 'pack/initial-entry-files.json');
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
        content = JSON.stringify(scenario.entryFiles);
      }
      return encoding ? content : Buffer.from(content);
    },
    writeFileSync(file: string, content: string) {
      outputs.set(file, content);
    },
  };
  const module: { exports: unknown } = { exports: {} };
  const transformed = harness.transformSync(source, {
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
          getEntryFromHtml: () => scenario.useRealTemplate ? realEntry : { type, src: 'fixture', origin: 'webpack[index]?fixture' },
        };
      if (name === './publishConfig.ts')
        return { apiServer: scenario.apiServer || '/wwwapi/', webpackPublicPath: '/dist/pack/' };
      return require(name);
    },
    __dirname,
    { env: { NODE_ENV: nodeEnv } },
  );
  if (typeof module.exports !== 'function') throw new TypeError('Missing actual generate function');
  await Reflect.apply(module.exports, undefined, scenario.buildPath ? [scenario.buildPath] : []);
  const html = outputs.get(path.join(buildPath, 'files', filename));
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
const bootstrapFiles = {
  cookies: ['runtime.js', 'cookies.js'],
  vendors: ['runtime.js', 'vendors.js'],
  globals: ['globals.css', 'globals.js'],
  css: ['runtime.js', 'globals.css', 'base.css', 'css.js'],
};

const earlyThemeTemplates = new Set([
  'publicworksheet.html', 'mobile.html', 'viewshare.html', 'recordshare.html', 'publicQuery.html',
  'workflowrecordshare.html', 'statisticschartshare.html', 'custompageshare.html', 'chatbotshare.html',
  'mingoshare.html', 'mobileChart.html', 'mobileGunter.html', 'mobileFlowChart.html', 'mobileLog.html',
  'recordfileupload.html', 'kcshare.html', 'kcsharefolder.html', 'calendar-share.html', 'invoice-land.html',
  'portalLogin.html', 'portalFindPassWord.html', 'login.html',
]);
const desktopMarkers = /data-pd-desktop|desktopModern|__PD_DESKTOP_MODERN_|pd_(?:desktop_)?modern|index\.app\./;
function verifyColorScheme(html: string, filename: string): string {
  const $ = cheerio.load(html);
  for (const name of ['color-scheme', 'supported-color-schemes']) {
    const meta = $(`head meta[name="${name}"]`);
    assert.equal(meta.length, 1, filename);
    assert.equal(meta.attr('content'), 'light dark', filename);
  }
  const css = $('head style').text();
  assert.match(css, /:root\s*\{\s*color-scheme:\s*light;?\s*\}/, filename);
  assert.match(css, /html\[data-theme=['"]?dark['"]?\]\s*\{\s*color-scheme:\s*dark;\s*background-color:\s*#161616;?\s*\}/, filename);
  const scripts = $('head script:not([src])').filter((_, element) => $(element).text().includes('data-prefers-color-scheme'));
  assert.equal(scripts.length, Number(earlyThemeTemplates.has(filename)), filename);
  if (filename !== 'index.html') assert.doesNotMatch(html, desktopMarkers, filename);
  return scripts.text();
}

function verifyEarlyThemeScript(script: string) {
  for (const [mode, matches, dark] of [
    [null, true, true], [null, false, false], ['system', true, true], ['system', false, false],
    ['light', true, false], ['dark', false, true], [new Error('storage blocked'), true, true],
  ] as const) {
    const attributes: Record<string, string> = {};
    vm.runInNewContext(script, {
      document: { documentElement: { setAttribute: (name: string, value: string) => { attributes[name] = value; } } },
      window: {
        localStorage: {
          getItem(key: string) {
            assert.equal(key, 'themeMode');
            if (mode instanceof Error) throw mode;
            return mode;
          },
        },
        matchMedia(query: string) {
          assert.equal(query, '(prefers-color-scheme: dark)');
          return { matches };
        },
      },
    });
    assert.deepEqual(attributes, dark ? { 'data-theme': 'dark', 'data-prefers-color-scheme': 'dark' } : {});
  }
}

async function compile(config: import('webpack').Configuration): Promise<import('webpack').Stats> {
  const compiler = webpack(config);
  assert.ok(compiler);
  try {
    const stats = await new Promise<import('webpack').Stats>((resolve, reject) => {
      compiler.run((error, result) => {
        if (error || !result) reject(error ?? new Error('Missing fixture compiler stats'));
        else resolve(result);
      });
    });
    assert.equal(stats.hasErrors(), false, stats.toString({ errors: true, all: false }));
    return stats;
  } finally {
    await new Promise<void>((resolve, reject) => {
      compiler.close(error => (error ? reject(error) : resolve()));
    });
  }
}

function chunkModules(compilation: import('webpack').Compilation, chunk: import('webpack').Chunk): Set<string> {
  return new Set([...compilation.chunkGraph.getChunkModulesIterable(chunk)].map(module => module.identifier()));
}

function assertDisjoint(left: Set<string>, right: Set<string>, label: string) {
  assert.deepEqual([...left].filter(id => right.has(id)), [], label);
}

async function verifySingleRuntime(config: import('webpack').EntryObject, publicName: string, authName: string) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'single-entry-spec-'));
  try {
    fs.writeFileSync(path.join(directory, 'shared.js'), 'module.exports = "shared-module-marker";');
    fs.writeFileSync(path.join(directory, 'cookie-shared.js'), 'module.exports = "cookie-module-marker";');
    fs.writeFileSync(path.join(directory, 'cookies.js'), 'globalThis.trace.push("cookies:" + require("./cookie-shared"));');
    for (const name of ['globals', 'public', 'auth']) {
      const cookieText = name === 'globals' ? ' + ":" + require("./cookie-shared")' : '';
      fs.writeFileSync(path.join(directory, `${name}.js`), `globalThis.trace.push("${name}:" + require("./shared")${cookieText});`);
    }
    const publicEntry = config[publicName];
    const globalsEntry = config['globals'];
    assert.ok(publicEntry && typeof publicEntry === 'object' && !Array.isArray(publicEntry));
    assert.ok(globalsEntry && typeof globalsEntry === 'object' && !Array.isArray(globalsEntry));
    const { compilation } = await compile({
      context: directory,
      mode: 'production',
      entry: {
        cookies: './cookies.js',
        globals: { ...globalsEntry, import: './globals.js' },
        [publicName]: { ...publicEntry, import: './public.js' },
        [authName]: './auth.js',
      },
      output: { path: directory, filename: '[name].entry.js', publicPath: '/dist/single/pack/' },
      optimization: { runtimeChunk: 'single', minimize: false },
    });
    const cookies = compilation.namedChunks.get('cookies');
    const globals = compilation.namedChunks.get('globals');
    assert.ok(cookies && globals);
    assertDisjoint(chunkModules(compilation, cookies), chunkModules(compilation, globals), 'cookies → globals');
    const text = (name: string) => fs.readFileSync(path.join(directory, `${name}.entry.js`), 'utf8');
    assert.match(text('cookies'), /cookie-module-marker/);
    assert.doesNotMatch(text('globals'), /cookie-module-marker/);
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
      'cookies:cookie-module-marker', 'globals:shared-module-marker:cookie-module-marker', 'public:shared-module-marker',
    ]);
    assert.deepEqual(execute(['runtime', 'cookies', authName]), ['cookies:cookie-module-marker', 'auth:shared-module-marker']);
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

async function verifyMobileRuntime(
  optimization: NonNullable<import('webpack').Configuration['optimization']>,
  plugins: NonNullable<import('webpack').Configuration['plugins']>,
  entryNames: Record<string, string>,
) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'h5-entry-spec-'));
  try {
    const markdownPath = path.join(directory, 'node_modules/markdown-it');
    const markdownEntities = path.join(markdownPath, 'node_modules/entities');
    const htmlEntities = path.join(directory, 'node_modules/entities');
    const linkify = path.join(directory, 'node_modules/linkify-it');
    const prism = path.join(directory, 'node_modules/prismjs');
    fs.mkdirSync(markdownEntities, { recursive: true });
    fs.mkdirSync(htmlEntities, { recursive: true });
    fs.mkdirSync(linkify, { recursive: true });
    fs.mkdirSync(prism, { recursive: true });
    fs.writeFileSync(path.join(markdownEntities, 'index.js'), 'module.exports = "Markdown: ";');
    fs.writeFileSync(path.join(htmlEntities, 'index.js'), 'module.exports = "HTML entities";');
    fs.writeFileSync(path.join(linkify, 'index.js'), 'module.exports = value => value;');
    fs.writeFileSync(path.join(markdownPath, 'index.js'), 'module.exports = value => require("linkify-it")(require("entities") + value);');
    fs.writeFileSync(path.join(prism, 'index.js'), 'module.exports = "syntax highlighting";');
    const write = (file: string, data: string) => fs.writeFileSync(path.join(directory, `${file}.js`), data);
    const routes = {
      AppHome: 'mobile/AppHome',
      ProcessMatters: 'mobile/Process/ProcessMatters',
      RecordList: 'mobile/RecordList',
      Record: 'mobile/Record',
      CustomPage: 'mobile/CustomPage',
    };
    const routeNames = Object.keys(routes);
    const configPath = 'src/pages/Mobile/config.ts';
    const worksheetPath = 'src/pages/worksheet/components/WorksheetTable';
    fs.mkdirSync(path.join(directory, worksheetPath), { recursive: true });
    fs.mkdirSync(path.join(directory, path.dirname(configPath)), { recursive: true });
    write(`${worksheetPath}/shared`, 'module.exports = "worksheet-shared";');
    write('shared', 'module.exports = "shared";');
    write('cold', 'module.exports = "cold-route-only";');
    write('recordRoutesOnly', 'module.exports = "record route mask";');
    write('otherEntry', `module.exports = "other-entry-only-${'x'.repeat(31000)}";`);
    write('cookies', 'globalThis.cookieBooted = true;');
    write('vendors', 'globalThis.vendorsBooted = true;');
    write('globals', 'globalThis.globalsBooted = true;');
    write('css', '');
    write('recordAi', 'globalThis.highlight = require("prismjs"); module.exports = require("markdown-it")("record AI");');
    fs.writeFileSync(path.join(directory, configPath), `globalThis.routes = {
      ${Object.entries(routes).map(([name, request]) =>
        `${name}: () => import(/* webpackChunkName: "${name}" */ "${request}")`,
      ).join(',')},
      App: () => import(/* webpackChunkName: "App" */ "mobile/App"),
    };`);
    write('mobile', `
      globalThis.page = "mobile:" + require("./shared") + ":" + require("./${worksheetPath}/shared");
      globalThis.htmlEntities = require("entities");
      globalThis.linkified = require("linkify-it")("link without Markdown");
      require("./${configPath}");
    `);
    for (const route of [...routeNames, 'App']) {
      write(route, `
        globalThis.route = "${route}:" + require("./shared") + ":" + require("./cold");
        require("./${worksheetPath}/shared");
        ${['Record', 'RecordList'].includes(route) ? 'globalThis.recordMask = require("./recordRoutesOnly");' : ''}
        ${route === 'Record' ? 'globalThis.openAI = () => import(/* webpackChunkName: "record-ai" */ "./recordAi");' : ''}
      `);
    }
    for (const name of ['viewembed', 'windowChat']) {
      write(name, `require("./otherEntry"); globalThis.page = require("markdown-it")("${name}");`);
    }
    const coreStyles = { apply(compiler: import('webpack').Compiler) {
      compiler.hooks.thisCompilation.tap('FixtureCoreStyles', compilation => {
        compilation.hooks.processAssets.tap({ name: 'FixtureCoreStyles', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONS }, () => {
          compilation.emitAsset('fixture-core.css', new webpack.sources.RawSource('body {}'));
          compilation.entrypoints.get('css')?.getEntrypointChunk().files.add('fixture-core.css');
        });
      });
    } };

    const config: import('webpack').Configuration = {
      context: directory,
      mode: 'production',
      entry: {
        cookies: './cookies.js', vendors: './vendors.js', globals: './globals.js', css: './css.js',
        ...Object.fromEntries(Object.entries(entryNames).map(([name, key]) => [key, `./${name}.js`])),
      },
      resolve: { alias: Object.fromEntries([
        ...Object.entries(routes), ['App', 'mobile/App'],
      ].map(([name, request]) => [`${request}$`, path.join(directory, `${name}.js`)])) },
      output: {
        path: directory,
        filename: '[name].[contenthash:8].entry.js',
        chunkFilename: '[name].[contenthash:8].chunk.js',
        publicPath: '/dist/singleExtractModules/pack/',
      },
      optimization: { ...optimization, concatenateModules: false },
      plugins: [...plugins.filter(plugin => plugin && (plugin.constructor === Object || plugin.constructor.name === 'ShareFactoryChunks')), coreStyles],
    };
    const { compilation } = await compile(config);

    const chunkMap: Record<string, string[]> = JSON.parse(fs.readFileSync(path.join(directory, 'initial-entry-files.json'), 'utf8'));
    for (const [entry, group] of compilation.entrypoints) {
      assert.deepEqual(chunkMap[entry], group.getFiles(), entry);
    }
    const mobile = compilation.entrypoints.get(entryNames['mobile']!);
    const markdown = compilation.namedChunks.get('shared-markdown');
    assert.ok(mobile && markdown && !mobile.chunks.includes(markdown));
    const markdownModules = chunkModules(compilation, markdown);
    assert.ok([...markdownModules].some(id => id.includes('node_modules/markdown-it')));
    assert.ok([...markdownModules].some(id => id.includes('markdown-it/node_modules/entities')));
    assert.ok(!markdownModules.has(path.join(htmlEntities, 'index.js')));
    for (const chunk of compilation.chunks) {
      if (chunk !== markdown) assertDisjoint(chunkModules(compilation, chunk), markdownModules, 'One Markdown copy');
    }
    const initial = new Set(mobile.chunks.flatMap(chunk => [...chunkModules(compilation, chunk)]));
    assert.ok([...initial].every(id => !/\/(?:prismjs\/|cold\.js$|recordRoutesOnly\.js$)/.test(id)));
    const sharedRoutes = compilation.namedChunks.get('mobile-route-63');
    const recordRoutes = compilation.namedChunks.get('mobile-route-12');
    assert.ok(sharedRoutes && recordRoutes);
    assert.ok([...chunkModules(compilation, sharedRoutes)].some(id => id.endsWith('/cold.js')));
    assert.ok([...chunkModules(compilation, recordRoutes)].some(id => id.endsWith('/recordRoutesOnly.js')));
    const asyncChunks = new Set<import('webpack').Chunk>();
    for (const name of routeNames) {
      const route = compilation.namedChunkGroups.get(name);
      assert.ok(route, name);
      assert.ok(route.chunks.includes(sharedRoutes), name);
      assert.equal(route.chunks.includes(recordRoutes), ['Record', 'RecordList'].includes(name), name);
      const factories = new Set(route.chunks.flatMap(chunk => [...chunkModules(compilation, chunk)]));
      route.chunks.forEach(chunk => asyncChunks.add(chunk));
      assert.ok(factories.size, name);
      assertDisjoint(initial, factories, `${name} → initial`);
      assertDisjoint(markdownModules, factories, `${name} → Markdown`);
      assert.ok([...factories].every(id => !id.includes('/prismjs/')), `${name} → Prism`);
    }
    assert.ok(compilation.namedChunkGroups.get('record-ai')?.chunks.includes(markdown));

    const asyncFactories = new Set<string>();
    for (const chunk of asyncChunks) {
      const factories = chunkModules(compilation, chunk);
      assertDisjoint(asyncFactories, factories, `Cold routes repeat factory in ${[...chunk.files]}`);
      for (const id of factories) asyncFactories.add(id);
    }
    assert.ok([...asyncFactories].some(id => id.endsWith('/cold.js')));
    const embedded = compilation.entrypoints.get(entryNames['viewembed']!);
    assert.ok(embedded?.chunks.some(chunk => !chunk.name && [...chunkModules(compilation, chunk)].some(id => id.endsWith('/otherEntry.js'))));
    assert.ok([...initial].every(id => !id.endsWith('/otherEntry.js')));
    assert.ok(compilation.namedChunkGroups.get('App')?.chunks.every(chunk =>
      chunk !== markdown && [...chunkModules(compilation, chunk)].every(id => !id.includes('/prismjs/')),
    ));

    for (const [name, entryName] of Object.entries(entryNames)) {
      const { html } = await generate({
        filename: `${name}.html`,
        type: 'singleExtractModules',
        name: entryName,
        entryFiles: chunkMap,
        buildPath: path.join(directory, 'isolated-build'),
      });
      const scripts = paths(html).scripts.map(asset => path.basename(asset));
      assert.deepEqual(scripts, [...new Set(['cookies', 'vendors', 'globals', entryName]
        .flatMap(key => chunkMap[key] ?? []).filter(file => file.endsWith('.js')))]);
      const context = vm.createContext({ self: {}, setTimeout, clearTimeout });
      const loadScript = (asset: string) => vm.runInContext(fs.readFileSync(path.join(directory, asset), 'utf8'), context);
      Reflect.set(context, 'document', {
        getElementsByTagName: () => [],
        createElement: () => ({ setAttribute() {} }),
        head: {
          appendChild(script: { src: string; onload: (event: object) => void }) {
            scripts.push(path.basename(script.src));
            loadScript(path.basename(script.src));
            script.onload({ type: 'load', target: script });
          },
        },
      });
      for (const asset of scripts) loadScript(asset);
      assert.equal(Reflect.get(context, 'page'), name === 'mobile' ? 'mobile:shared:worksheet-shared' : `Markdown: ${name}`);
      if (name === 'mobile') {
        assert.equal(Reflect.get(context, 'htmlEntities'), 'HTML entities');
        assert.equal(Reflect.get(context, 'linkified'), 'link without Markdown');
        for (const route of [...routeNames, 'App']) {
          await vm.runInContext(`routes.${route}()`, context);
          assert.equal(Reflect.get(context, 'route'), `${route}:shared:cold-route-only`);
        }
        assert.ok(!scripts.some(name => name.startsWith('shared-markdown')), 'Cold routes make no Markdown request');
        const ai = await vm.runInContext('openAI()', context);
        assert.equal(ai.default, 'Markdown: record AI');
        assert.equal(Reflect.get(context, 'highlight'), 'syntax highlighting');
        assert.equal(scripts.filter(name => name.startsWith('shared-markdown')).length, 1);
      }
    }
    await assert.rejects(
      compile({
        ...config,
        optimization: { ...config.optimization, splitChunks: false, removeAvailableModules: false },
        plugins: config.plugins?.filter(plugin => plugin?.constructor.name !== 'ShareFactoryChunks') ?? [],
      }),
      /VerifyMobileRouteChunks: .* repeats factory/,
    );
    fs.appendFileSync(path.join(directory, 'App.js'), '\nmodule.exports = require("markdown-it");');
    await assert.rejects(compile(config), /VerifyMobileRouteChunks: ordinary mobile app includes Markdown or Prism/);
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

async function verifyDesktopAsyncSplit(optimization: NonNullable<import('webpack').Configuration['optimization']>) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-chunks-spec-'));
  try {
    function fixture(filename: string, source: string) {
      const fullPath = path.join(directory, filename);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, source);
    }
    for (const component of ['button', 'table', 'steps', 'pagination', 'tree']) {
      fixture(`node_modules/antd/es/${component}/index.js`, `module.exports = "${component}";`);
    }
    const asyncVendors = [
      ['svg.js', 'async-svg'],
      ['immutable', 'async-immutable'],
      ['react-grid-layout', 'async-grid-layout'],
      ['react-draggable', 'async-grid-layout'],
      ['react-resizable', 'async-grid-layout'],
      ['pmtiles', 'async-pmtiles'],
    ] as const;
    for (const [vendor] of asyncVendors) {
      fixture(`node_modules/${vendor}/index.js`, `module.exports = "${vendor}${'x'.repeat(31000)}";`);
    }
    const worksheet = './src/pages/worksheet';
    const worksheetModules = [
      `${worksheet}/views/components/createRecord.tsx`,
      `${worksheet}/components/ChildTableDialog.tsx`,
      `${worksheet}/common/WorksheetBody/ImportDataFromExcel/ConfigControl/index.tsx`,
      './src/components/shareAttachment/shareAttachment.tsx',
    ];
    for (const [index, file] of worksheetModules.entries()) {
      fixture(file, `module.exports = "${index}${'a'.repeat(31000)}";`);
    }
    fixture('desktop.js', `
      globalThis.button = require("antd/es/button");
      globalThis.openAdmin = () => import(/* webpackChunkName: "admin-table" */ "./admin");
      globalThis.openPayment = () => import(/* webpackChunkName: "payment-steps" */ "./payment");
      globalThis.openWorksheetViews = () => import(/* webpackChunkName: "worksheet-views" */ "./worksheet-views");
      globalThis.openOtherViews = () => import(/* webpackChunkName: "other-views" */ "./other-views");
    `);
    fixture('admin.js', `
      module.exports = [require("antd/es/table"), require("antd/es/tree"), require("antd/es/pagination")];
    `);
    fixture('payment.js', `
      module.exports = [require("antd/es/steps"), require("antd/es/pagination")];
    `);
    const viewRequires = [...asyncVendors.map(([vendor]) => vendor), ...worksheetModules].map(
      file => `require(${JSON.stringify(file)})`,
    );
    fixture('worksheet-views.js', `module.exports = [${viewRequires.join(', ')}];`);
    fixture('other-views.js', `module.exports = [${viewRequires.join(', ')}];`);
    const { compilation } = await compile({
      context: directory,
      mode: 'production',
      entry: { desktop: './desktop.js' },
      output: { path: directory },
      experiments: { typescript: false },
      optimization: { ...optimization, minimize: false },
    });
    const initial = compilation.entrypoints.get('desktop');
    assert.ok(initial);
    for (const [name, consumers] of [
      ['table', ['admin-table']],
      ['tree', ['admin-table']],
      ['steps', ['payment-steps']],
      ['pagination', ['admin-table', 'payment-steps']],
    ] as const) {
      const matching = [...compilation.chunks].filter(chunk =>
        [...chunkModules(compilation, chunk)].some(id => id.includes(`/antd/es/${name}/`)),
      );
      assert.equal(matching.length, 1, `${name} has a single factory`);
      const [chunk] = matching;
      assert.ok(chunk && !chunk.canBeInitial());
      assert.deepEqual(
        [...chunk.groupsIterable].map(group => group.name).sort(),
        consumers,
        name,
      );
    }
    for (const [vendor, name] of asyncVendors) {
      const chunk = compilation.namedChunks.get(name);
      assert.ok(chunk && !chunk.canBeInitial(), vendor);
      assert.ok([...chunkModules(compilation, chunk)].some(id => id.includes(`/node_modules/${vendor}/`)), vendor);
      for (const consumer of ['worksheet-views', 'other-views']) {
        assert.ok(compilation.namedChunkGroups.get(consumer)?.chunks.includes(chunk), consumer);
      }
    }
    for (const sharedName of ['worksheet', 'common', 'node_modules']) {
      const chunk = compilation.namedChunks.get(sharedName);
      if (!chunk) continue;
      for (const id of chunkModules(compilation, chunk)) {
        assert.ok(!worksheetModules.some(file => id.includes(file.slice(1))), id);
        assert.ok(!asyncVendors.some(([vendor]) => id.includes(`/node_modules/${vendor}/`)), id);
      }
    }
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

async function main(): Promise<void> {
  for (const type of ['index', 'single', 'singleExtractModules']) {
    const entryFiles = {
      ...bootstrapFiles,
      'fixture-entry': ['runtime.js', '587.chunk.js', '587.css', 'fixture.js', 'fixture.css'],
      another: ['untouched.js', 'untouched.css'],
    };
    const result = await generate({ type, entryFiles });
    const prefix = type === 'index' ? '/dist/pack/' : '/dist/' + type + '/pack/';
    assert.deepEqual(paths(result.html), {
      scripts: ['runtime.js', 'cookies.js', 'vendors.js', 'globals.js', '587.chunk.js', 'fixture.js'].map(file => prefix + file),
      styles: ['base.css', 'globals.css', '587.css', 'fixture.css'].map(file => prefix + file),
    });
    assert.doesNotMatch(result.html, /untouched/);
    assert.deepEqual(result.manifestReads, [
      path.join(root, 'build/dist', type === 'index' ? '' : type, 'pack/initial-entry-files.json'),
    ]);
  }
  for (const entryFiles of [null, [], { ...bootstrapFiles, 'fixture-entry': ['../unsafe.js'] }, bootstrapFiles]) {
    await assert.rejects(generate({ entryFiles }), /Invalid webpack initial (entry files|files for fixture-entry)/);
  }
  await assert.rejects(generate({ entryFiles: { ...bootstrapFiles, css: [], 'fixture-entry': ['fixture.js'] } }),
    /Missing core webpack stylesheet/);
  const dev = await generate({ nodeEnv: 'development', entryFiles: {} });
  assert.deepEqual(paths(dev.html).scripts, [
    'runtime', 'node_modules', 'cookies', 'vendors', 'worksheet', 'common', 'globals', 'fixture-entry',
  ].map(entry => `/dist/pack/${entry}.dev.js`));
  assert.deepEqual(dev.manifestReads, []);

  process.env['NODE_ENV'] = 'production';
  const { getEntryName, getEntryFromHtml } = ciUtils;
  const webpackConfig: (type: string, entries?: Record<string, string>) => {
    entry: import('webpack').EntryObject;
    optimization: NonNullable<import('webpack').Configuration['optimization']>;
    plugins: NonNullable<import('webpack').Configuration['plugins']>;
  } = require('./webpack.config.ts');
  const singleEntries = ciUtils.findEntryMap('single');
  const singleConfig = webpackConfig('single', singleEntries);
  const noGlobals = new Set([
    'auth-chat-tools', 'auth-dingding', 'auth-feishu', 'auth-microsoft', 'auth-welink', 'auth-workdd', 'auth-workwx',
    'sso-dingding', 'sso-sso', 'sso-workweixin', 'free-field-sandbox', 'widget-container',
  ]);
  assert.equal(Object.keys(singleEntries).length, 47);
  const seenExceptions = new Set<string>();
  const templateCounts: Record<string, number> = {};
  let protectedTemplates = 0;
  const themeScripts = new Map<string, string>();
  for (const filename of fs.readdirSync(path.join(root, 'src/html-templates')).filter(name => name.endsWith('.html'))) {
    const entry = getEntryFromHtml(filename);
    if (filename !== 'index.html' && !earlyThemeTemplates.has(filename)) protectedTemplates++;
    if (!entry) {
      const { html } = await generate({ filename, useRealTemplate: true, entryFiles: {} });
      verifyColorScheme(html, filename);
      continue;
    }
    assert.ok(entry.src);
    const { type } = entry;
    templateCounts[type] = (templateCounts[type] ?? 0) + 1;
    const key = getEntryName(entry.src, filename);
    const stem = path.parse(filename).name;
    const isException = noGlobals.has(stem);
    const prefix = type === 'index' ? '/dist/pack/' : `/dist/${type}/pack/`;
    if (isException) seenExceptions.add(stem);
    const expectedScripts = ['runtime', 'cookies', ...(isException ? [] : ['vendors', 'globals']), key];
    const { html } = await generate({
      filename, type, useRealTemplate: true,
      entryFiles: { ...bootstrapFiles, [key]: ['runtime.js', `${key}.js`, `${key}.css`] },
    });
    const script = verifyColorScheme(html, filename);
    if (script) themeScripts.set(filename, script);
    assert.deepEqual(paths(html), {
      scripts: expectedScripts.map(name => `${prefix}${name}.js`),
      styles: isException ? [] : ['base', 'globals', key].map(name => `${prefix}${name}.css`),
    }, filename);
    if (type === 'single') {
      assert.deepEqual(singleConfig.entry[key], stem === 'publicworksheet'
        ? { import: entry.src, dependOn: 'globals' }
        : entry.src, filename);
    }
  }
  assert.equal(protectedTemplates, 44);
  assert.deepEqual(new Set(themeScripts.keys()), earlyThemeTemplates);
  for (const script of new Set(themeScripts.values())) verifyEarlyThemeScript(script);
  assert.deepEqual(templateCounts, { index: 9, singleExtractModules: 5, single: 47 });
  assert.deepEqual(seenExceptions, noGlobals);
  assert.equal(singleConfig.optimization.runtimeChunk, 'single');
  assert.deepEqual(singleConfig.entry['globals'], {
    import: ['src/common/theme/antdMobileReact19', 'src/common/global'],
    dependOn: 'cookies',
  });
  const publicName = Object.keys(singleEntries).find(name => name.startsWith('publicworksheet-'));
  const authName = Object.keys(singleEntries).find(name => name.startsWith('auth-feishu-'));
  assert.ok(publicName && authName);
  await verifySingleRuntime(singleConfig.entry, publicName, authName);
  const mainOptimization = webpackConfig('').optimization;
  const mainSplitChunks = mainOptimization.splitChunks;
  assert.ok(mainSplitChunks);
  const common = mainSplitChunks.cacheGroups?.['common'];
  const worksheet = mainSplitChunks.cacheGroups?.['worksheet'];
  assert.ok(common && typeof common === 'object' && typeof common.test === 'function');
  assert.ok(worksheet && typeof worksheet === 'object' && typeof worksheet.test === 'function');
  assert.equal(common.test({ resource: '/repo/src/components/Agent/ChatPanel/index.tsx' } as never, {} as never), false);
  assert.equal(common.test({ resource: '/repo/src/pages/chat/containers/ChatPanelSession/index.tsx' } as never, {} as never), false);
  assert.equal(worksheet.test({ resource: '/repo/src/pages/worksheet/common/Sheet/Sheet.tsx' } as never, {} as never), true);
  for (const view of ['MapView', 'ResourceView', 'HierarchyView', 'HierarchyMixView', 'HierarchyVerticalView', 'CustomWidgetView']) {
    const module = { resource: `/repo/src/pages/worksheet/views/${view}/index.tsx` } as never;
    assert.equal(worksheet.test(module, {} as never), false, view);
    assert.equal(common.test(module, {} as never), false, view);
  }
  for (const resource of ['HierarchyView/util.ts', 'ResourceView/config.ts', 'CustomWidgetView/valueBoundary.ts', 'TreeTableView/index.tsx']) {
    assert.equal(worksheet.test({ resource: `/repo/src/pages/worksheet/views/${resource}` } as never, {} as never), true, resource);
  }
  for (const name of [
    'components/DialogImportExcelCreate/socketHandlers/wsexcelbatch.ts',
    'components/DialogImportExcelCreate/DialogUpload/UploadFile.tsx',
    'components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/WorksheetItem.tsx',
    'common/WorksheetBody/ImportDataFromExcel/ErrorDialog/index.tsx',
    'common/PrintQrBarCode/genQrDataurl.ts',
  ]) {
    const resource = `/repo/src/pages/worksheet/${name}`;
    assert.equal(worksheet.test({ resource, context: path.dirname(resource) } as never, {} as never), true, name);
  }
  for (const name of [
    'components/DialogImportExcelCreate/index.tsx',
    'components/ViewItems/lottie/table.json',
    'components/ChildTableDialog.tsx',
    'common/WorksheetBody/ImportDataFromExcel/index.ts',
    'common/WorksheetBody/ImportDataFromExcel/ConfigControl/index.tsx',
    'common/PrintQrBarCode/GeneratingPdf.tsx',
    'views/components/createRecord.tsx',
  ]) {
    const resource = `/repo/src/pages/worksheet/${name}`;
    const module = { resource, context: path.dirname(resource) } as never;
    assert.equal(worksheet.test(module, {} as never), false, name);
    assert.equal(common.test(module, {} as never), false, name);
  }
  for (const resource of ['components/Inbox/index.tsx', 'containers/MessageView/index.tsx', 'lib/addressBook/index.tsx']) {
    assert.equal(common.test({ resource: `/repo/src/pages/chat/${resource}` } as never, {} as never), false, resource);
  }
  const vendors = mainSplitChunks.cacheGroups?.['node_modules'];
  const antd = mainSplitChunks.cacheGroups?.['asyncAntdTableSteps'];
  const pagination = mainSplitChunks.cacheGroups?.['asyncAntdPagination'];
  assert.ok(vendors && typeof vendors === 'object' && typeof vendors.test === 'function');
  assert.ok(antd && typeof antd === 'object' && !(antd instanceof RegExp) && antd.test instanceof RegExp);
  assert.ok(pagination && typeof pagination === 'object' && !(pagination instanceof RegExp) && pagination.test instanceof RegExp);
  assert.equal(antd.chunks, 'async');
  assert.equal(antd.name, false);
  assert.equal(pagination.chunks, 'async');
  assert.equal(pagination.name, false);
  for (const component of ['table', 'steps', 'tree']) {
    const resource = `/repo/node_modules/antd/es/${component}/index.js`;
    const module = { resource } as never;
    assert.equal(vendors.test(module, {} as never), false, component);
    assert.equal(common.test(module, {} as never), false, component);
    assert.equal(antd.test.test(resource), true, component);
    assert.equal(pagination.test.test(resource), false, component);
  }
  for (const format of ['es', 'lib']) {
    const resource = `/repo/node_modules/antd/${format}/pagination/index.js`;
    const module = { resource } as never;
    assert.equal(antd.test.test(resource), false, resource);
    assert.equal(pagination.test.test(resource), true, resource);
    assert.equal(vendors.test(module, {} as never), false, resource);
    assert.equal(common.test(module, {} as never), false, resource);

    for (const file of ['index.js', 'locale/en_US.js']) {
      const rcResource = `/repo/node_modules/@rc-component/pagination/${format}/${file}`;
      assert.equal(pagination.test.test(rcResource), false, rcResource);
      assert.equal(vendors.test({ resource: rcResource } as never, {} as never), true, rcResource);
    }
  }
  assert.equal(vendors.test({ resource: '/repo/node_modules/antd/es/button/index.js' } as never, {} as never), true);
  for (const vendor of ['svg.js', 'immutable', 'react-grid-layout', 'react-draggable', 'react-resizable', 'pmtiles']) {
    const resource = `/repo/node_modules/${vendor}/dist/index.js`;
    const module = { resource } as never;
    assert.equal(vendors.test(module, {} as never), false, vendor);
    assert.equal(common.test(module, {} as never), false, vendor);
  }
  assert.equal(
    common.test({ resource: '/repo/src/components/shareAttachment/shareAttachment.tsx' } as never, {} as never),
    false,
  );
  await verifyDesktopAsyncSplit(mainOptimization);

  const mobileConfig = webpackConfig('singleExtractModules');
  const mobileEntries = ciUtils.findEntryMap('singleExtractModules');
  const markdownProbeEntries = Object.fromEntries(['mobile', 'viewembed', 'windowChat'].map(filename => {
    const entry = Object.keys(mobileEntries).find(name => name.startsWith(`${filename}-`));
    assert.ok(entry, filename);
    return [filename, entry];
  }));
  await verifyMobileRuntime(mobileConfig.optimization, mobileConfig.plugins, markdownProbeEntries);
  const indexKey = getEntryName('src/router/', 'index.html');
  const indexFiles = { ...bootstrapFiles, [indexKey]: ['index.app.entry.js', 'index.app.css'] };
  const index = await generate({ filename: 'index.html', useRealTemplate: true, entryFiles: indexFiles });
  assert.deepEqual(paths(index.html).styles, ['/dist/pack/base.css', '/dist/pack/globals.css', '/dist/pack/index.app.css']);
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
    entryFiles: indexFiles,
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
      entryFiles: { ...bootstrapFiles, [entryKey]: [assets.js, assets.css] },
    });
    assert.ok(paths(prod.html).scripts.some(value => value.endsWith(assets.js)), filename);
    assert.doesNotMatch(prod.html, /data-pd-desktop|__PD_DESKTOP_MODERN_CSS__|__PD_DESKTOP_MODERN_JS__|index\.app\./, filename);
  }

  console.log('Production HTML verified: 61 templates, 12 exceptions, ordered styles, anonymous chunks, five H5 cold routes and Markdown isolation');
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
