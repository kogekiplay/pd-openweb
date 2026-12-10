import type { ChunkGroup, Compilation, Configuration, Stats } from 'webpack';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { existsSync, readFileSync, readdirSync }: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { runInNewContext, Script }: typeof import('node:vm') = require('node:vm');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const { load }: typeof import('cheerio') = require('cheerio');
const babel: typeof import('@babel/core') = require('@babel/core');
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

function loadSource<T>(filename: string, resolve: (id: string) => unknown = require, globals: Record<string, unknown> = {}): T {
  const code = babel.transformFileSync(path.join(root, filename), {
    envName: 'production',
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code, filename);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', ...Object.keys(globals), code)(
    module, module.exports, (id: string) => id.startsWith('@babel/runtime/') ? require(id) : resolve(id),
    ...Object.values(globals),
  );
  return module.exports as T;
}

test('compressed emoji assets match every SVG filename in lexical order', () => {
  const expected = readdirSync(path.join(root, 'staticfiles/images/emotion/twemoji/svg'))
    .filter(name => name.endsWith('.svg')).map(name => name.slice(0, -4)).sort();
  const { TWEMOJI_ASSET_CODES } = loadSource<typeof import('../src/components/emotion/twemojiAssets')>(
    'src/components/emotion/twemojiAssets.ts',
  );
  assert.equal(expected.length, 3_720);
  assert.deepEqual([...TWEMOJI_ASSET_CODES], expected);
  assert.equal(TWEMOJI_ASSET_CODES.has('1ffff'), false);
});

const currencyId = 'src/utils/domain/control/currencyWords';
const formCore = 'src/components/Form/core';
type CapabilityField = {
  type?: number;
  value?: string;
  dot?: number;
  advancedSetting?: { currencytype?: string; currency?: string; currencynames?: string };
  relationControls?: CapabilityField[];
};
type CurrencyWords = { formatNumberToWords(control?: CapabilityField, related?: CapabilityField): string };
type FormPreparation = {
  needsDataFormatPreparation(controls: readonly CapabilityField[]): boolean;
  prepareDataFormat(controls: readonly CapabilityField[]): Promise<void> | undefined;
};
type MapLocation = {
  retainMapLocation(): void;
  destroyMapLocation(): void;
  getCurrentPos(): Promise<{ formattedAddress: string }>;
};

test('currency words retain the legacy conversion, load recursively and retry failed imports', async () => {
  const precision: object = require('../src/utils/numberPrecision.ts');
  const words = loadSource<CurrencyWords>(`${currencyId}.ts`, id => {
    if (id === '../../numberPrecision') return precision;
    if (id === '../../controlCommon') {
      return { getAdvanceSetting: (control: CapabilityField) => Number(control.advancedSetting?.currencytype) };
    }
    return require(id);
  }, { safeParse: JSON.parse });
  const mode = (currencytype: string): CapabilityField => ({ advancedSetting: { currencytype } });
  const custom = {
    currency: '{"currencycode":"CNY","symbol":"¥"}',
    currencynames: '{"0":"港幣","1":"Crowns","2":"Crown","3":"Pennies","4":"Penny"}',
  };
  assert.equal(words.formatNumberToWords(mode('1'), { value: '1.005', dot: 3 }), 'SAY ONE DOLLAR AND ONE CENT ONLY');
  assert.equal(words.formatNumberToWords(mode('1'), { value: '-2.345', dot: 2 }), 'SAY MINUS TWO DOLLARS AND THIRTY FIVE CENTS ONLY');
  assert.equal(words.formatNumberToWords(mode('1'), { value: '2.015', dot: 2, advancedSetting: custom }), 'SAY TWO CROWNS AND TWO PENNIES ONLY');
  assert.equal(words.formatNumberToWords(mode('0'), { value: '1234.567', dot: 2 }), '壹仟贰佰叁拾肆元伍角柒分');
  assert.equal(words.formatNumberToWords(mode('3'), { value: '1234.567', dot: 2, advancedSetting: custom }), '港幣壹仟貳佰參拾肆圓伍角柒分');
  assert.equal(words.formatNumberToWords(mode('1'), { value: '' }), '');

  let attempts = 0;
  const makeBase = () => loadSource<FormPreparation>(`${formCore}/DataFormatBase.ts`, id => {
    if (id === currencyId) {
      if (++attempts === 1) throw new Error('currency chunk unavailable');
      return words;
    }
    return id === 'lodash' || id === 'moment' || id === 'uuid' ? require(id) : {};
  });
  const base = makeBase();
  assert.equal(base.prepareDataFormat([{ type: 2 }]), undefined);
  assert.equal(attempts, 0);
  const leaf: CapabilityField[] = [{ type: 25 }];
  const child: CapabilityField = { type: 34, relationControls: leaf };
  const outer: CapabilityField = { type: 34, relationControls: [child] };
  leaf.push(outer);
  assert.ok(base.needsDataFormatPreparation([outer]));
  const failed = base.prepareDataFormat([outer]);
  assert.ok(failed);
  await assert.rejects(failed, /currency chunk unavailable/);
  assert.ok(base.needsDataFormatPreparation([outer]));
  await Promise.all([base.prepareDataFormat([outer]), base.prepareDataFormat([outer])]);
  assert.equal(attempts, 2);
  assert.equal(base.needsDataFormatPreparation([outer]), false);

  const legacyBase = makeBase();
  loadSource(`${formCore}/DataFormat.ts`, id => id === './DataFormatBase' ? legacyBase : id === currencyId ? words
    : id === './formUtils' ? { registerPhoneValidation() {}, registerDefaultValueExecutor: () => {} } : {});
  assert.equal(legacyBase.prepareDataFormat(leaf), undefined);
  assert.equal(attempts, 2);
  assert.ok(readFileSync(path.join(root, 'src/utils/control.ts'), 'utf8')
    .includes("export { formatNumberToWords } from './domain/control/currencyWords'"));
});

test('map adapters load on location, share one request and release on final unmount', async () => {
  let imports = 0;
  let loadCount = 0;
  let destroyCount = 0;
  let failImport = true;
  let finish: ((status: string, result: { formattedAddress: string }) => void) | undefined;
  class Loader {
    loadJs() { loadCount++; return Promise.resolve(); }
  }
  class Handler {
    getCurrentPos(callback: NonNullable<typeof finish>) { finish = callback; }
    destroyMap() { destroyCount++; }
  }
  const map = loadSource<MapLocation>(`${formCore}/mapUtils.ts`, id => {
    imports++;
    assert.match(id, /\/amap\/Map(?:Loader|Handler)$/);
    if (failImport && id.endsWith('MapLoader')) throw new Error('map chunk unavailable');
    return { default: id.endsWith('MapLoader') ? Loader : Handler, __esModule: true };
  });
  assert.equal(imports, 0);
  map.retainMapLocation();
  map.retainMapLocation();
  await assert.rejects(map.getCurrentPos(), /map chunk unavailable/);
  failImport = false;
  const first = map.getCurrentPos();
  assert.equal(map.getCurrentPos(), first);
  await new Promise<void>(resolve => setImmediate(resolve));
  assert.equal(loadCount, 1);
  assert.ok(finish);
  const location = { formattedAddress: '上海市' };
  finish('complete', location);
  assert.equal(await first, location);
  map.destroyMapLocation();
  assert.equal(destroyCount, 0);
  map.destroyMapLocation();
  assert.equal(destroyCount, 1);
  for (const file of ['mapUtils.ts', 'DataFormatBase.ts']) {
    const source = readFileSync(path.join(root, formCore, file), 'utf8');
    assert.equal([...source.matchAll(/import\(\/\* webpackChunkName: "form-map-adapters" \*\/ '[^']+\/Map(?:Loader|Handler)'\)/g)].length, 2, file);
    assert.doesNotMatch(source, /import Map(?:Loader|Handler) from/);
  }
});

test('the four Lodash consumers use the shared barrel and the currency side-effect rule is exact', () => {
  const modules = [
    ['customPage/redux/reducers.ts', 'maxBy'], ['customPage/util.ts', 'maxBy'],
    ['worksheet/redux/actions/boardView.ts', 'uniqBy'], ['worksheet/redux/reducers/boardView.ts', 'findIndex'],
  ] as const;
  for (const [file, method] of modules) {
    const source = readFileSync(path.join(root, 'src/pages', file), 'utf8');
    assert.match(source, new RegExp(`import[^\\n]*\\{[^}]*\\b${method}\\b[^}]*\\} from 'lodash'`), file);
    assert.doesNotMatch(source, /from ['"]lodash\//, file);
  }
  const lodash: typeof import('lodash') = require('lodash');
  const oldMaxBy: typeof lodash.maxBy = require('lodash/maxBy');
  const oldFindIndex: typeof lodash.findIndex = require('lodash/findIndex');
  const { uniqBy: oldUniqBy }: Pick<typeof lodash, 'uniqBy'> = require('lodash/array');
  const rows = [{ id: 'a', value: 3 }, { id: 'b', value: 3 }, { id: 'a', value: 1 }];
  assert.equal(lodash.maxBy([], 'value'), oldMaxBy([], 'value'));
  assert.equal(lodash.maxBy(rows, 'value'), oldMaxBy(rows, 'value'));
  assert.deepEqual(lodash.uniqBy(rows, 'id'), oldUniqBy(rows, 'id'));
  assert.equal(lodash.findIndex(rows, row => row.id === 'b'), oldFindIndex(rows, row => row.id === 'b'));
  assert.equal(lodash.findIndex(rows, ['id', 'missing']), -1);
  const rules = make().module?.rules ?? [];
  const isSideEffectFree = (file: string) => rules.some(rule => rule && typeof rule === 'object' &&
    rule.sideEffects === false && rule.test instanceof RegExp && rule.test.test(path.join(root, file)));
  assert.ok(isSideEffectFree(`${currencyId}.ts`));
  assert.ok(!isSideEffectFree(`${currencyId}.ts.bak`));
  assert.ok(!isSideEffectFree('src/utils/domain/control/controlValue.ts'));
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
  compiler.hooks.shouldEmit.tap('Wave22BudgetSpec', () => false);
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
  type Scenario = [label: string, groups: ChunkGroup[], limit?: number | undefined];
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
  let formCapabilityCount = 0;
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
    const formCapabilities: Scenario[] = [];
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
    const addFormCapabilities = (label: string, base: ChunkGroup[], limits: [number?, number?, number?] = []) => {
      const currency = 'form-currency-words';
      const map = 'form-map-adapters';
      formCapabilities.push(
        [`${label} with currency words`, include(base, currency), limits[0]],
        [`${label} with map`, include(base, map), limits[1]],
        [`${label} with currency words and map`, include(base, currency, map), limits[2]],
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
      addFormCapabilities('desktop worksheet', sheet);
      addFormCapabilities('desktop record deep link', row);
      business.push(
        ['desktop worksheet', sheet, 1_430_000],
        ['desktop record deep link', row, 980_000],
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
      addFormCapabilities('desktop view embed', desktop);
      addFormCapabilities('H5 five pages', [...withRuntime, ...fivePages]);
      business.push(
        ['desktop view embed', desktop, 1_099_000],
        ['mobile view embed', mobileView],
        ['mobile Gantt', include(initial('mobileGunter'), 'mobile-gunter-view', ...embedRedux)],
        ['native embedded widget', include(initial('nativeEmbedCustomWidget'), 'native-embed-widget-container', ...embedRedux)],
        ['embed quick filter', include(desktop, quick)],
        ['embed group filter', include(desktop, group)],
        ['embed combined filters', include(desktop, quick, group)],
        ['mobile runtime', withRuntime],
        ['H5 five pages', [...withRuntime, ...fivePages], 782_000],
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
      addFormCapabilities('public form with preall', [...fill, ...preall], [527_000, 521_000, 530_000]);
      business.push(
        ['public form fill', fill],
        ['public form with local cache', [...fill, ...cache]],
        ['public form with preall', [...fill, ...preall], 518_000],
        ['public form with local cache and preall', [...fill, ...cache, ...preall]],
      );
    }
    businessCount += business.length;
    interactionCount += interactions.length;
    newInteractionCount += added.length;
    formCapabilityCount += formCapabilities.length;
    for (const scenario of [...business, ...interactions, ...added, ...formCapabilities]) t.diagnostic(measure(...scenario));
    const resolved = checkRuntimeUrls();
    t.diagnostic(`${kind || 'desktop'} resolved ${resolved.js} JS and ${resolved.css} CSS runtime URLs`);
  }
  assert.equal(entryCount, 6);
  assert.equal(businessCount, 26);
  assert.equal(interactionCount, 19);
  assert.equal(newInteractionCount, 8);
  assert.equal(formCapabilityCount, 15);
});
