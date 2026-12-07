import type { ChunkGroup, Compilation, Configuration, ResolveData, RuleSetCondition, Stats } from 'webpack';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { existsSync, readFileSync }: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { runInNewContext, Script }: typeof import('node:vm') = require('node:vm');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const { load }: typeof import('cheerio') = require('cheerio');
const babel: typeof import('@babel/core') = require('@babel/core');
const { parse }: typeof import('@babel/parser') = require('@babel/parser');
const webpack: typeof import('webpack') = require('webpack');

type BuildKind = '' | 'single' | 'singleExtractModules';
const pages = [
  ['index', ''],
  ['publicworksheet', 'single'],
  ['mobile', 'singleExtractModules'],
  ['viewembed', 'singleExtractModules'],
  ['mobileGunter', 'singleExtractModules'],
  ['nativeEmbedCustomWidget', 'singleExtractModules'],
] as const;

const root = path.resolve(__dirname, '..');
const build = path.join(root, 'build');
const languageUrl = '/staticfiles/staticLanguages.js';
const { parseJsFilenameMaps, parseCssFilenameMap, parseCssChunkMap }: {
  parseJsFilenameMaps: (source: string) => Map<string, string>[];
  parseCssFilenameMap: (source: string) => Map<string, string>[];
  parseCssChunkMap: (source: string) => Array<Set<string>>;
} = require('../scripts/verifyWebpackAssets.ts');

const previousEnv = process.env['NODE_ENV'];
const previousSentryUpload = process.env['SENTRY_UPLOAD_SOURCEMAP'];
process.env['NODE_ENV'] = 'production';
process.env['SENTRY_UPLOAD_SOURCEMAP'] = 'false';
const make: (kind?: string, entries?: Record<string, string>) => Configuration = require('./webpack.config.ts');
if (previousEnv === undefined) delete process.env['NODE_ENV'];
else process.env['NODE_ENV'] = previousEnv;
if (previousSentryUpload === undefined) delete process.env['SENTRY_UPLOAD_SOURCEMAP'];
else process.env['SENTRY_UPLOAD_SOURCEMAP'] = previousSentryUpload;

const replacements = [
  ['antd/es/form/context.js', '@rc-component/form', 'FormProvider', 'RcFormProvider', 'FormContext.js'],
  ['antd/es/color-picker/color.js', '@rc-component/color-picker', 'Color', 'RcColor', 'color.js'],
  ['antd/es/color-picker/util.js', '@rc-component/color-picker', 'Color', 'RcColor', 'color.js'],
] as const;

const parseDependency = (module: string) => parse(readFileSync(require.resolve(module), 'utf8'), {
  sourceType: 'module',
}).program.body;

function imports(file: string, pkg: string) {
  return parseDependency(file).flatMap(node => node.type === 'ImportDeclaration' && node.source.value === pkg
    ? node.specifiers.map(specifier => specifier.type === 'ImportSpecifier'
      ? [specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value, specifier.local.name]
      : [specifier.type, specifier.local.name])
    : []);
}

test('Ant Design issuer imports match their production replacements and util is a pure re-export', () => {
  const config = make();
  const plugins = (config.plugins ?? []).filter(plugin => plugin instanceof webpack.NormalModuleReplacementPlugin);
  function resolve(issuer: string, request: string) {
    const data = { contextInfo: { issuer: path.join(root, 'node_modules', issuer) }, request };
    for (const plugin of plugins) {
      if (!plugin.resourceRegExp.test(data.request)) continue;
      assert.equal(typeof plugin.newResource, 'function');
      (plugin.newResource as (info: ResolveData) => void)(data as ResolveData);
    }
    return data.request;
  }
  for (const [issuer, pkg, name, local, leaf] of replacements) {
    const deep = `${pkg}/es/${leaf}`;
    assert.deepEqual(imports(issuer, pkg), [[name, local]], `${issuer} imports from ${pkg}`);
    assert.equal(resolve(issuer, pkg), deep, issuer);
    assert.equal(resolve(issuer + '.bak', pkg), pkg, issuer);
    assert.equal(resolve(issuer, `${pkg}/es/index.js`), `${pkg}/es/index.js`, issuer);
    assert.equal(resolve('antd/es/input/index.js', pkg), pkg);
    const barrelFile = `${pkg}/es/index.js`;
    const leafRequest = `./${leaf.slice(0, -3)}`;
    const barrel = parseDependency(barrelFile);
    const leafRequests = [leafRequest, `${leafRequest}.js`];
    const forwardsLeaf = barrel.some(node => node.type === 'ExportNamedDeclaration' && node.specifiers.some(specifier => {
      if (specifier.type !== 'ExportSpecifier' || specifier.exported.type !== 'Identifier' || specifier.exported.name !== name) {
        return false;
      }
      const binding = specifier.local.type === 'Identifier' ? specifier.local.name : specifier.local.value;
      return node.source
        ? leafRequests.includes(node.source.value) && binding === name
        : leafRequests.some(request => imports(barrelFile, request).some(([imported, local]) => imported === name && local === binding));
    }));
    assert.ok(forwardsLeaf, `${barrelFile} must forward ${name} from ${leaf}`);
    const exported = parseDependency(deep);
    assert.ok(exported.some(node => node.type === 'ExportNamedDeclaration' && (
      node.declaration?.type === 'ClassDeclaration' && node.declaration.id?.name === name ||
      node.specifiers.some(specifier => specifier.exported.type === 'Identifier' && specifier.exported.name === name)
    )), `${deep} lost ${name}`);
    const cjsBarrel: Record<string, unknown> = require(pkg);
    const cjsLeaf: Record<string, unknown> = require(`${pkg}/lib/${leaf}`);
    assert.equal(typeof cjsLeaf[name], 'function', deep);
    assert.equal(cjsBarrel[name], cjsLeaf[name], `${pkg} must forward the same ${name}`);
  }
  const util = '@rc-component/util/es/index.js';
  const exports = parseDependency(util);
  assert.ok(exports.length && exports.every(node => node.type === 'ExportNamedDeclaration' && node.source), util);
  assert.deepEqual(imports(replacements[0][0], '@rc-component/util'), [['omit', 'omit']]);
  assert.ok(exports.some(node => node.type === 'ExportNamedDeclaration' && node.specifiers.some(specifier =>
    specifier.exported.type === 'Identifier' && specifier.exported.name === 'omit',
  )), `${util} lost omit`);
  const sideEffectsRules = config.module?.rules?.filter(rule => rule && typeof rule === 'object' && rule.sideEffects === false) ?? [];
  const matches = (file: string) => sideEffectsRules.some(rule => rule && typeof rule === 'object' &&
    rule.test instanceof RegExp && rule.test.test(path.join(root, 'node_modules', file)));
  assert.ok(matches(util), util);
  assert.ok(!matches('@rc-component/util/es/omit.js'));
  assert.ok(!matches('@rc-component/util/lib/index.js'));
});

function matches(condition: RuleSetCondition | undefined, filename: string): boolean {
  if (condition instanceof RegExp) return condition.test(filename);
  if (Array.isArray(condition)) return condition.some(part => matches(part, filename));
  return false;
}

test('exactly the five selected PNGs use the hashed external asset rule', () => {
  const images = [
    'Admin/settings/images/customTheme.png',
    'Mobile/RecordList/SheetRows/assets/withoutRows.png',
    ...['chatbot', 'dashboard', 'worksheet'].map(name => `worksheet/common/WorkSheetLeft/assets/${name}.png`),
  ];
  const rules = make().module?.rules?.flatMap(rule => rule && typeof rule === 'object' ? rule.oneOf ?? [] : []) ?? [];
  const resourceRule = (file: string) => rules.find(rule => rule && typeof rule === 'object' && rule.type === 'asset/resource' && matches(rule.test, file));
  for (const image of images) {
    const file = path.join(root, 'src/pages', image);
    assert.ok(existsSync(file), image);
    const rule = resourceRule(file);
    assert.ok(rule && typeof rule === 'object', image);
    assert.deepEqual(rule.generator, { filename: 'static/[name].[hash][ext]' }, image);
    assert.equal(resourceRule(path.join(root, 'src/pages/other', path.basename(image))), undefined);
    assert.equal(resourceRule(file.replace(/\.png$/, '-other.png')), undefined);
  }
});

test('only qualifying generated runs use derived actions and all factory pairs round trip in order', () => {
  const plugin: import('@babel/core').PluginItem = require('./compactGeneratedApi.ts');
  const names = ['find', 'save', 'retry', 'get', 'close', 'open', 'send', 'drop'];
  const pair = (name: string): [string, string] => [name, name.charAt(0).toUpperCase() + name.slice(1)];
  const derived = names.map(pair);
  const short = derived.slice(0, 7);
  const unicode = [...short, pair('écrire')];
  const custom: [string, string][] = [...short, ['drop', 'drop']];
  const source = [derived, short, unicode, custom].flatMap((entries, controller) => entries.map(([method, action]) =>
    `${JSON.stringify(method + controller)}: function(args, options = {}) { return mdyAPI('C${controller}', ${JSON.stringify(action + controller)}, args, options); }`,
  ));
  const code = babel.transformSync(`export default {${source.join(',')}};`, {
    filename: path.join(root, 'src/api/wave21Fixture.ts'), babelrc: false, configFile: false,
    plugins: [plugin, '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  assert.equal(code.match(/\.flatMap\(/g)?.length, 1);
  assert.doesNotMatch(code, /["']Find0["']/);
  for (const action of ['Find1', 'Find2', 'Find3', 'drop3']) assert.ok(code.includes(JSON.stringify(action)), action);
  const calls: unknown[][] = [];
  const exports: { default?: Record<string, object> } = {};
  new Function('exports', 'require', 'mdyAPI', code)(exports, (id: string) => {
    assert.equal(id, 'src/common/globalRequestTypes');
    return { createGeneratedApiMethods(controller: string, pairs: string[]) {
      return Object.fromEntries(pairs.flatMap((method, index) => index % 2 === 0
        ? [[method, () => calls.push([controller, pairs[index + 1]])]] : []));
    } };
  }, (...args: unknown[]) => calls.push(args.slice(0, 2)));
  assert.ok(exports.default);
  assert.deepEqual(Object.keys(exports.default), [derived, short, unicode, custom].flatMap((entries, index) =>
    entries.map(([method]) => method + index),
  ));
  for (const method of Object.values(exports.default)) Reflect.apply(method as () => void, undefined, [{}]);
  assert.deepEqual(calls, [derived, short, unicode, custom].flatMap((entries, index) =>
    entries.map(([, action]) => [`C${index}`, action + index]),
  ));
});

async function renderTemplates(
  compilation: Compilation, kind: BuildKind, entryPages: string[], checkFactories: (label: string, files: string[]) => void,
) {
  const manifest = compilation.getAsset('initial-entry-files.json');
  assert.ok(manifest);
  const templates = path.join(root, 'src/html-templates');
  const filenames = entryPages.map(page => `${page}.html`);
  const rendered = new Map<string, string>();
  const entryFiles = path.join(build, 'dist', kind, 'pack/initial-entry-files.json');
  const fs = {
    existsSync: () => true,
    readdirSync: () => filenames,
    readFileSync: (file: string, encoding?: BufferEncoding) => file === entryFiles
      ? manifest.source.source().toString() : encoding ? readFileSync(file, encoding) : readFileSync(file),
    writeFileSync: (file: string, html: string) => rendered.set(path.basename(file), html),
  };
  const generatePath = path.join(__dirname, 'generate.ts');
  const code = babel.transformFileSync(generatePath, {
    envName: 'production', plugins: ['@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const module: { exports: unknown } = { exports: {} };
  runInNewContext(code, {
    module, exports: module.exports, __dirname, process: { env: { NODE_ENV: 'production' } },
    require: (id: string) => id === 'fs' ? fs : id === './publishConfig.ts'
      ? { apiServer: '/wwwapi/', webpackPublicPath: '/dist/pack/' } : require(id),
  }, { filename: generatePath });
  assert.ok(typeof module.exports === 'function', `${generatePath} must export the HTML generator`);
  await module.exports(build);
  assert.equal(rendered.size, filenames.length);
  const prefix = `/dist/${kind ? `${kind}/` : ''}pack/`;
  for (const filename of filenames) {
    assert.ok(existsSync(path.join(templates, filename)));
    const html = rendered.get(filename);
    assert.ok(html, filename);
    const $ = load(html);
    const urls = $('script[src], link[href]').toArray().map(node => {
      const url = $(node).attr('src') ?? $(node).attr('href');
      assert.ok(url, filename);
      return url;
    });
    assert.equal(new Set(urls).size, urls.length, `${filename} repeats an asset URL`);
    const assets: string[] = [];
    for (const url of urls) {
      if (url.startsWith(prefix)) {
        const asset = url.slice(prefix.length);
        assert.ok(compilation.getAsset(asset), `${filename} cannot resolve ${url}`);
        assets.push(asset);
      } else if (url !== languageUrl) {
        const disk = url === '/favicon.png' ? path.join(root, 'staticfiles/favicon.png') : path.join(build, 'files', url);
        assert.ok(url.startsWith('/') && existsSync(disk), `${filename} cannot resolve ${url}`);
      }
    }
    checkFactories(filename, assets);
  }
}

const noEmit = { apply(compiler: import('webpack').Compiler) {
  compiler.hooks.shouldEmit.tap('Wave21BudgetSpec', () => false);
} };

async function compile(kind: BuildKind) {
  const { findEntryMap }: { findEntryMap: (kind: string) => Record<string, string> } = require('./utils.ts');
  const { merge }: typeof import('webpack-merge') = require('webpack-merge');
  const entries = findEntryMap(kind || 'index');
  const config = kind ? make(kind, entries) : merge(make(), { entry: entries });
  const saved = process.env['NODE_ENV'];
  const savedBabel = process.env['BABEL_ENV'];
  process.env['NODE_ENV'] = 'production';
  process.env['BABEL_ENV'] = 'production';
  try {
    const compiler = webpack({
      ...config,
      cache: false,
      plugins: [
        ...(config.plugins ?? []).filter(plugin =>
          plugin && !['AssetsWebpackPlugin', 'WebpackBarProgressPlugin'].includes(plugin.constructor.name),
        ),
        noEmit,
      ],
    });
    assert.ok(compiler);
    const stats = await new Promise<Stats>((resolve, reject) => {
      compiler.run((error, result) => compiler.close(closeError => {
        if (error || closeError || !result) reject(error ?? closeError ?? new Error('Missing Webpack stats'));
        else resolve(result);
      }));
    });
    assert.ok(!stats.hasErrors(), stats.toString({ all: false, errors: true }));
    return stats.compilation;
  } finally {
    if (saved === undefined) delete process.env['NODE_ENV'];
    else process.env['NODE_ENV'] = saved;
    if (savedBabel === undefined) delete process.env['BABEL_ENV'];
    else process.env['BABEL_ENV'] = savedBabel;
  }
}

function inspect(compilation: Compilation, langBytes: number) {
  const names = (...keys: string[]) => keys.map(key => {
    const group = compilation.namedChunkGroups.get(key);
    assert.ok(group, `Missing chunk group ${key}`);
    return group;
  });
  const request = (id: string, importer: string) => {
    const groups = compilation.chunkGroups.filter(group => group.origins.some(origin =>
      origin.request === id && origin.module?.nameForCondition()?.includes(importer),
    ));
    assert.ok(groups.length, `Missing ${importer} → ${id}`);
    return groups;
  };
  const initial = (page: string) => {
    const entry = [...compilation.entrypoints.keys()].find(key => key.startsWith(`${page}-`));
    assert.ok(entry, page);
    return names('cookies', 'vendors', 'globals', entry);
  };
  const sizes = new Map<string, number>();
  function measure(label: string, groups: ChunkGroup[], limit?: number) {
    const assets = new Set([
      ...groups.flatMap(group => group.getFiles()),
      ...(compilation.entrypoints.get('css')?.getFiles().filter(file => file.endsWith('.css')) ?? []),
    ]);
    const total = (ext: '.js' | '.css') => [...assets].filter(file => file.endsWith(ext)).reduce((bytes, filename) => {
      let size = sizes.get(filename);
      if (size === undefined) {
        const asset = compilation.getAsset(filename);
        assert.ok(asset, filename);
        size = gzipSync(asset.source.buffer()).byteLength;
        sizes.set(filename, size);
      }
      return bytes + size;
    }, 0);
    checkFactories(label, assets);
    const js = total('.js') + langBytes;
    const css = total('.css');
    if (limit !== undefined) assert.ok(js < limit, `${label}: ${js} B gzip, limit < ${limit} B`);
    return `${label} ${js}/${css} B`;
  }
  const registered = new Map<string, string[]>();
  function checkFactories(label: string, assets: Iterable<string>) {
    const factories = new Map<string, string>();
    for (const file of assets) {
      if (!file.endsWith('.js') || file.startsWith('runtime.')) continue;
      let ids = registered.get(file);
      if (!ids) {
        ids = [];
        const registry = { push([, modules]: [unknown, Record<string, unknown>]) { ids!.push(...Object.keys(modules)); } };
        const self = new Proxy({}, {
          get: (_target, key) => String(key).startsWith('webpackChunk') ? registry : undefined,
          set: (_target, key, value) => String(key).startsWith('webpackChunk') && value === registry,
        });
        const asset = compilation.getAsset(file);
        assert.ok(asset, `Missing ${file}`);
        new Script(asset.source.source().toString(), { filename: file }).runInNewContext({ self });
        registered.set(file, ids);
      }
      for (const id of ids) {
        assert.ok(!factories.has(id), `${label} repeats factory ${id} in ${factories.get(id)} and ${file}`);
        factories.set(id, file);
      }
    }
    assert.ok(factories.size, `${label} registered no factories`);
  }
  function checkRuntimeUrls() {
    const runtime = compilation.namedChunks.get('runtime');
    assert.ok(runtime);
    const file = [...runtime.files].find(name => name.endsWith('.js'));
    assert.ok(file);
    const runtimeAsset = compilation.getAsset(file);
    assert.ok(runtimeAsset);
    const code = runtimeAsset.source.source().toString();
    const js = parseJsFilenameMaps(code);
    const css = parseCssFilenameMap(code);
    for (const mapping of [...js, ...css]) {
      for (const filename of mapping.values()) assert.ok(compilation.getAsset(filename), `Missing mapped asset ${filename}`);
    }
    for (const ids of parseCssChunkMap(code)) {
      for (const id of ids) assert.ok(css.some(map => map.has(id)), `Missing CSS URL for ${id}`);
    }
    for (const chunk of compilation.chunks) {
      if (chunk.canBeInitial()) continue;
      for (const filename of chunk.files) {
        const maps = filename.endsWith('.js') ? js : filename.endsWith('.css') ? css : [];
        if (!maps.length && !/\.(js|css)$/.test(filename)) continue;
        assert.ok(maps.some(map => map.get(String(chunk.id)) === filename), `Unresolved runtime URL ${filename}`);
      }
    }
    return {
      js: js.reduce((total, map) => total + map.size, 0),
      css: css.reduce((total, map) => total + map.size, 0),
    };
  }
  return { names, request, initial, measure, checkFactories, checkRuntimeUrls };
}

test('production bundles meet five gzip budgets and share factories across loaded groups', async t => {
  if (process.env['WAVE20_VERIFY_BUNDLES'] !== '1') {
    t.skip('set WAVE20_VERIFY_BUNDLES=1 to verify fresh production graphs in memory');
    return;
  }
  type Scenario = [label: string, groups: ChunkGroup[], limit?: number];
  const esbuild: typeof import('esbuild') = require('esbuild');
  // Match scripts/build.ts without writing release files or relying on an earlier build.
  const { outputFiles: [languages] } = esbuild.buildSync({
    entryPoints: [path.join(root, 'src/common/staticLanguages.ts')],
    outfile: path.join(build, 'files', languageUrl),
    bundle: true, format: 'iife', minify: true, target: 'es2015', charset: 'utf8', logLevel: 'warning', write: false,
  });
  assert.ok(languages?.contents.length, 'Production staticLanguages.js was not generated');
  const langBytes = gzipSync(languages.contents).byteLength;
  let entryCount = 0;
  let businessCount = 0;
  let interactionCount = 0;
  let newInteractionCount = 0;
  for (const kind of ['', 'singleExtractModules', 'single'] as const) {
    const compilation = await compile(kind);
    const { names, request, initial, measure, checkFactories, checkRuntimeUrls } = inspect(compilation, langBytes);
    const entryPages = pages.filter(([, owner]) => owner === kind).map(([page]) => page);
    await renderTemplates(compilation, kind, entryPages, checkFactories);
    for (const page of entryPages) t.diagnostic(measure(page, initial(page)));
    entryCount += entryPages.length;
    const business: Scenario[] = [];
    const interactions: Scenario[] = [];
    const added: Scenario[] = [];
    const include = (base: ChunkGroup[], ...groups: string[]) => [...base, ...names(...groups)];
    const quick = 'worksheet-quick-filter';
    const group = 'worksheet-group-filter';
    const share = 'worksheet-share-dialog';
    const phone = 'worksheet-phone-editor';
    const invite = 'page-header-invite';
    const copy = 'worksheet-copy-view-config';
    const cover = 'record-form-cover';
    const addFilterInteractions = (label: string, base: ChunkGroup[]) => {
      added.push(
        [`${label} phone after quick filter`, include(base, quick, phone)],
        [`${label} phone after group filter`, include(base, group, phone)],
        [`${label} copy after both filters`, include(base, quick, group, copy)],
        [`${label} share, copy and phone after both filters`, include(base, quick, group, share, copy, phone)],
      );
    };
    if (!kind) {
      const mounted = [
        ...initial('index'),
        ...compilation.chunkGroups.filter(group => group.origins.some(origin =>
          origin.module?.nameForCondition()?.endsWith('/src/router/mountApp.tsx'),
        )),
        ...request('src/desktopModern/DesktopModernProvider', '/src/router/index.tsx'),
      ];
      const sheet = [...mounted, ...request('./Application', '/src/router/config.ts'),
        ...request('src/pages/PageHeader/AppPkgHeader', '/src/router/PageHeader/config.ts'),
        ...request('src/pages/worksheet/WorkSheet', '/src/router/Application/config.ts')];
      const row = [...mounted, ...request('src/pages/worksheet/pages/WorksheetRowLand', '/src/router/config.ts'),
        ...request('./RecordInfo', '/recordInfo/RecordInfoWrapper.tsx')];
      addFilterInteractions('desktop', sheet);
      business.push(
        ['desktop worksheet', sheet, 1_458_000],
        ['desktop record deep link', row, 1_000_000],
        ['desktop quick filter', include(sheet, quick)],
        ['desktop group filter', include(sheet, group)],
        ['desktop combined filters', include(sheet, quick, group)],
      );
      for (const [label, base, extras] of [
        ['desktop phone editor', sheet, [phone]],
        ['desktop invite', sheet, [invite]],
        ['desktop view share', sheet, [share]],
        ['desktop copy view', sheet, [copy]],
        ['desktop phone and invite', sheet, [phone, invite]],
        ['desktop share after quick filter', sheet, [quick, share]],
        ['desktop share after group filter', sheet, [group, share]],
        ['desktop copy after share', sheet, [share, copy]],
        ['desktop all added worksheet interactions', sheet, [phone, invite, share, copy]],
        ['desktop record cover', row, [cover]],
        ['desktop record share', row, [share]],
        ['desktop record cover and share', row, [cover, share]],
      ] as const) interactions.push([label, include(base, ...extras)]);
    } else if (kind === 'singleExtractModules') {
      const view = initial('viewembed');
      const desktop = include(view, 'viewembed-desktop-view');
      const mobileView = include(view, 'viewembed-mobile-view');
      const mobile = initial('mobile');
      const withRuntime = include(mobile, 'mobile-runtime');
      const mobileRoute = (route: string) => request(`mobile/${route}`, '/src/pages/Mobile/config.ts');
      const routes = ['AppHome', 'Process/ProcessMatters', 'RecordList', 'Record', 'CustomPage'];
      const fivePages = routes.flatMap(mobileRoute);
      const declare = request('./components/DeclareConfirm', '/src/pages/Mobile/routeRuntime.ts');
      const notice = request('./modalMessage', '/src/pages/Mobile/components/socket/workflowPushSoket.ts');
      const embedRedux = ['native-embed-redux-provider', 'native-embed-redux-store'];
      addFilterInteractions('embed', desktop);
      business.push(
        ['desktop view embed', desktop, 1_130_000],
        ['mobile view embed', mobileView],
        ['mobile Gantt', include(initial('mobileGunter'), 'mobile-gunter-view', ...embedRedux)],
        ['native embedded widget', include(initial('nativeEmbedCustomWidget'), 'native-embed-widget-container', ...embedRedux)],
        ['embed quick filter', include(desktop, quick)],
        ['embed group filter', include(desktop, group)],
        ['embed combined filters', include(desktop, quick, group)],
        ['mobile runtime', withRuntime],
        ['H5 five pages', [...withRuntime, ...fivePages], 800_000],
        ['H5 ordinary app', [...withRuntime, ...mobileRoute('App')]],
        ['H5 declare confirmation', [...withRuntime, ...fivePages, ...declare]],
        ['H5 notification', [...withRuntime, ...fivePages, ...notice]],
      );
      for (const route of routes) business.push([`H5 ${route}`, [...withRuntime, ...mobileRoute(route)]]);
      for (const [label, extras] of [
        ['embed share', [share]],
        ['embed share after quick filter', [quick, share]],
        ['embed share after group filter', [group, share]],
        ['embed share after both filters', [quick, group, share]],
        ['embed copy view', [copy]],
        ['embed phone editor', [phone]],
        ['embed copy and share', [copy, share]],
      ] as const) interactions.push([label, include(desktop, ...extras)]);
    } else {
      const fill = [...initial('publicworksheet'), ...request('./PublicWorksheet', '/src/pages/PublicWorksheet/index.tsx'),
        ...request('./FillWorksheet', '/src/pages/PublicWorksheet/PublicWorksheet.tsx')];
      const cache = request('localforage', '/src/pages/PublicWorksheet/action.ts');
      const preall = request('src/common/preall', '/src/pages/PublicWorksheet/action.ts');
      business.push(
        ['public form fill', fill],
        ['public form with local cache', [...fill, ...cache]],
        ['public form with preall', [...fill, ...preall], 530_000],
        ['public form with local cache and preall', [...fill, ...cache, ...preall]],
      );
    }
    businessCount += business.length;
    interactionCount += interactions.length;
    newInteractionCount += added.length;
    for (const scenario of [...business, ...interactions, ...added]) t.diagnostic(measure(...scenario));
    const resolved = checkRuntimeUrls();
    t.diagnostic(`${kind || 'desktop'} resolved ${resolved.js} JS and ${resolved.css} CSS runtime URLs`);
  }
  assert.equal(entryCount, 6);
  assert.equal(businessCount, 26);
  assert.equal(interactionCount, 19);
  assert.equal(newInteractionCount, 8);
});
