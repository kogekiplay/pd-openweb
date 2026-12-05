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
  initialChunks?: unknown;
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
      else if (file === path.join(path.dirname(manifestPath), 'pack/initial-entry-chunks.json')) {
        assert.equal(type, 'singleExtractModules');
        content = JSON.stringify(scenario.initialChunks ?? {});
      } else {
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
    fs.mkdirSync(markdownEntities, { recursive: true });
    fs.mkdirSync(htmlEntities, { recursive: true });
    fs.mkdirSync(linkify, { recursive: true });
    fs.writeFileSync(path.join(markdownEntities, 'index.js'), 'module.exports = "Markdown: ";');
    fs.writeFileSync(path.join(htmlEntities, 'index.js'), 'module.exports = "HTML entities";');
    fs.writeFileSync(path.join(linkify, 'index.js'), 'module.exports = value => value;');
    fs.writeFileSync(path.join(markdownPath, 'index.js'), 'module.exports = value => require("linkify-it")(require("entities") + value);');
    const write = (file: string, data: string) => fs.writeFileSync(path.join(directory, `${file}.js`), data);
    const routes = ['AppHome', 'ProcessMatters', 'RecordList', 'Record'];
    write('shared', 'module.exports = "shared";');
    write('recordAi', 'module.exports = require("markdown-it")("record AI");');
    write('mobile', `
      globalThis.page = "mobile:" + require("./shared");
      globalThis.htmlEntities = require("entities");
      globalThis.linkified = require("linkify-it")("link without Markdown");
      globalThis.routes = {
        ${routes.map(route => `${route}: () => import(/* webpackChunkName: "${route}" */ "./${route}")`).join(',\n')}
      };
    `);
    for (const route of routes) {
      write(route, `
        globalThis.route = "${route}:" + require("./shared");
        ${route === 'Record' ? 'globalThis.openAI = () => import(/* webpackChunkName: "record-ai" */ "./recordAi");' : ''}
      `);
    }
    for (const name of ['viewembed', 'windowChat']) {
      write(name, `globalThis.page = require("markdown-it")("${name}");`);
    }

    const { compilation } = await compile({
      context: directory,
      mode: 'production',
      entry: Object.fromEntries(Object.entries(entryNames).map(([name, key]) => [key, `./${name}.js`])),
      output: {
        path: directory,
        filename: '[name].entry.js',
        chunkFilename: '[name].chunk.js',
        publicPath: '/dist/singleExtractModules/pack/',
      },
      optimization: { ...optimization, minimize: false, concatenateModules: false },
      // The two plain plugin instances are the H5 module recheck and initial chunk map producers.
      plugins: plugins.filter(plugin => plugin && plugin.constructor === Object),
    });

    const chunkMap = JSON.parse(fs.readFileSync(path.join(directory, 'initial-entry-chunks.json'), 'utf8'));
    assert.deepEqual(chunkMap, {
      [entryNames['viewembed']!]: ['shared-markdown'],
      [entryNames['windowChat']!]: ['shared-markdown'],
    });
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
    for (const name of routes) {
      const route = compilation.namedChunks.get(name);
      assert.ok(route, name);
      const factories = chunkModules(compilation, route);
      assert.ok(factories.size, name);
      assertDisjoint(initial, factories, `${name} → initial`);
      assertDisjoint(markdownModules, factories, `${name} → Markdown`);
    }
    assert.ok(compilation.namedChunkGroups.get('record-ai')?.chunks.includes(markdown));

    const manifest = Object.fromEntries(
      [...compilation.namedChunks].map(([name, chunk]) => [name, { js: [...chunk.files][0] }]),
    );
    for (const [name, entryName] of Object.entries(entryNames)) {
      const { html } = await generate({
        filename: `${name}.html`,
        type: 'singleExtractModules',
        name: entryName,
        manifest,
        initialChunks: chunkMap,
      });
      const scripts = paths(html).scripts.map(asset => path.basename(asset));
      assert.deepEqual(scripts, ['runtime.entry.js', ...(name === 'mobile' ? [] : ['shared-markdown.entry.js']), `${entryName}.entry.js`]);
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
      assert.equal(Reflect.get(context, 'page'), name === 'mobile' ? 'mobile:shared' : `Markdown: ${name}`);
      if (name === 'mobile') {
        assert.equal(Reflect.get(context, 'htmlEntities'), 'HTML entities');
        assert.equal(Reflect.get(context, 'linkified'), 'link without Markdown');
        for (const route of routes) {
          await vm.runInContext(`routes.${route}()`, context);
          assert.equal(Reflect.get(context, 'route'), `${route}:shared`);
        }
        assert.ok(!scripts.some(name => name.startsWith('shared-markdown')), 'Cold routes make no Markdown request');
        const ai = await vm.runInContext('openAI()', context);
        assert.equal(ai.default, 'Markdown: record AI');
        assert.equal(scripts.filter(name => name.startsWith('shared-markdown')).length, 1);
      }
    }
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
    const deferredAntd = compilation.namedChunks.get('async-antd-table-steps');
    assert.ok(initial && deferredAntd);
    assert.ok(!initial.chunks.includes(deferredAntd));
    const deferredModules = chunkModules(compilation, deferredAntd);
    for (const name of ['table', 'steps', 'pagination', 'tree']) {
      assert.ok([...deferredModules].some(id => id.includes(`/antd/es/${name}/`)), name);
    }
    for (const chunk of compilation.chunks) {
      if (chunk !== deferredAntd) assertDisjoint(chunkModules(compilation, chunk), deferredModules, 'One Ant Design copy');
    }
    for (const consumer of ['admin-table', 'payment-steps']) {
      assert.ok(compilation.namedChunkGroups.get(consumer)?.chunks.includes(deferredAntd), consumer);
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
    plugins: NonNullable<import('webpack').Configuration['plugins']>;
  } = require('./webpack.config.ts');
  const singleEntries = ciUtils.findEntryMap('single');
  const singleConfig = webpackConfig('single', singleEntries);
  const noGlobals = new Set([
    'auth-chat-tools', 'auth-dingding', 'auth-feishu', 'auth-microsoft', 'auth-welink', 'auth-workdd', 'auth-workwx',
    'sso-dingding', 'sso-sso', 'sso-workweixin', 'free-field-sandbox', 'widget-container',
  ]);
  assert.equal(Object.keys(singleEntries).length, 47);
  const singleManifest: Record<string, unknown> = {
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
  assert.deepEqual(singleConfig.entry['globals'], {
    import: ['src/common/theme/antdMobileReact19', 'src/common/global'],
    dependOn: 'cookies',
  });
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
  const { cookies: _cookies, ...missingCookies } = singleManifest;
  await assert.rejects(generate({
    filename: 'publicworksheet.html',
    type: 'single',
    useRealTemplate: true,
    manifest: missingCookies,
  }), /cookies dependency/);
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
  assert.ok(vendors && typeof vendors === 'object' && typeof vendors.test === 'function');
  assert.ok(antd && typeof antd === 'object' && !(antd instanceof RegExp) && antd.test instanceof RegExp);
  assert.equal(antd.chunks, 'async');
  for (const component of ['table', 'steps', 'tree', 'pagination']) {
    const resource = `/repo/node_modules/antd/es/${component}/index.js`;
    const module = { resource } as never;
    assert.equal(vendors.test(module, {} as never), false, component);
    assert.equal(common.test(module, {} as never), false, component);
    assert.equal(antd.test.test(resource), true, component);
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
  await assert.rejects(generate({
    type: 'singleExtractModules',
    manifest: named,
    initialChunks: { 'fixture-entry': ['shared-markdown'] },
  }), /Missing initial webpack chunk shared-markdown/);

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
    `Actual production HTML generation passed: ${cases.length} layouts, 47 single entries (12 exceptions), zero cookies/globals overlap, desktop on-demand modules, four H5 cold routes, on-demand Markdown and protected entry isolation${originalSource ? ', historical HTML byte comparison' : ''}`,
  );
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
