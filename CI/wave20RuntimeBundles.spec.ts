import type { ReactElement } from 'react';
import type { ChunkGroup, Compilation, Configuration, Stats } from 'webpack';
import type { SpecHarness } from '../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { existsSync, readFileSync }: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { runInNewContext }: typeof import('node:vm') = require('node:vm');
const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
const { load }: typeof import('cheerio') = require('cheerio');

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
const dist = path.join(build, 'dist');
const languages = path.join(build, 'files/staticfiles/staticLanguages.js');
const {
  parseJsFilenameMaps,
  parseCssFilenameMap,
  verifyRuntime,
}: {
  parseJsFilenameMaps: (source: string) => Map<string, string>[];
  parseCssFilenameMap: (source: string) => Map<string, string>[];
  verifyRuntime: (filename: string) => {
    duplicateMappings: string[];
    missingJsFiles: string[];
    missingCssFiles: string[];
    missingMappings: string[];
  };
} = require('../scripts/verifyWebpackAssets.ts');

function loadModule<T>(filename: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}): T {
  const { transformFileSync }: SpecHarness = require('../scripts/spec-harness.ts');
  const compiled = transformFileSync(path.join(root, 'src', filename), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const exports = {};
  const scope = { _l: (message: string) => message, ...globals };
  new Function('exports', 'require', ...Object.keys(scope), compiled.code)(exports, (id: string) => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id.startsWith('react/')) return require(id);
    throw new Error(`Unexpected dependency in ${filename}: ${id}`);
  }, ...Object.values(scope));
  return exports as T;
}

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

test('invite opens once even when the menu closes while the chunk loads, and retries after a failure', async () => {
  const opened: unknown[] = [];
  const alerts: unknown[] = [];
  let imports = 0;
  let closeCount = 0;
  let failLoad = true;
  const { default: Menu } = loadModule<{
    default: (props: { onClose: () => void }) => ReactElement<{ onClick: () => void; children: ReactElement[] }>;
  }>('pages/PageHeader/components/AddMenu/index.tsx', {
    classnames: require('classnames'),
    'ming-ui': { Icon: () => null },
    'ming-ui/components/Icon': () => null,
    'src/components/createCalendar/load': {},
    'src/components/createTask/load': {},
    'src/pages/feed/components/createFeed/load': {},
    'src/pages/Group/createGroup/load': {},
    'src/utils/common': {},
    './index.less': {},
    get 'src/components/addFriends'() {
      imports++;
      if (failLoad) throw new Error('invite unavailable');
      return (options: object) => opened.push(options);
    },
  }, {
    md: { global: { SysSettings: { forbidSuites: [] } } },
    console: { error() {} },
    alert: (message: string) => alerts.push(message),
  });
  const menu = Menu({ onClose: () => { closeCount++; } });
  const list = menu.props.children[1] as ReactElement<{ children: ReactElement<{ onClick: () => void }>[] }>;
  const invite = list.props.children[0];
  assert.ok(invite);
  assert.equal(imports, 0);
  invite.props.onClick();
  await flush();
  assert.equal(alerts.length, 1);
  failLoad = false;
  invite.props.onClick();
  invite.props.onClick();
  menu.props.onClick();
  assert.equal(closeCount, 1);
  await flush();
  assert.equal(imports, 2);
  assert.deepEqual(opened, [{ selectProject: true }]);
});

test('record sharing ignores older detail requests, retries loading, and preserves permissions and copy text', async () => {
  type Row = { formData: string; shareRange: number; ownerAccount: string; entityName: string };
  type Dialog = {
    title: string;
    isCharge: boolean;
    isPublic: boolean;
    hidePublicShare: boolean;
    privateShare: boolean;
    params: { rowId: string; title: string };
    getCopyContent: (type: string, url: string) => string;
  };
  const pending = new Map<string, (row: Row) => void>();
  const opened: Dialog[] = [];
  const alerts: string[] = [];
  let displayedRecord = 'visible';
  let loads = 0;
  let failLoad = true;
  const { handleShare } = loadModule<{ handleShare: (options: Record<string, unknown>) => Promise<void> }>(
    'pages/worksheet/common/recordInfo/handleRecordShare.ts',
    {
      'worksheet/api': { getRowDetail: ({ rowId }: { rowId: string }) => new Promise<Row>(resolve => pending.set(rowId, resolve)) },
      'src/utils/control': { getTitleTextFromControls: (value: string) => value },
      './crtl': { isOwner: (owner: string) => owner === 'current-user' },
      get 'src/pages/worksheet/components/Share'() {
        loads++;
        if (failLoad) throw new Error('share unavailable');
        return { openShareDialog: (props: Dialog) => opened.push(props) };
      },
    },
    {
      document: { querySelectorAll: () => [{ isConnected: true, getAttribute: () => displayedRecord }] },
      console: { log() {} },
      alert: (message: string) => alerts.push(message),
    },
  );
  const row = { formData: 'Row title', shareRange: 2, ownerAccount: 'current-user', entityName: 'Sheet' };
  const switched = handleShare({ recordId: 'visible' });
  displayedRecord = 'next';
  pending.get('visible')?.(row);
  await switched;
  assert.equal(loads, 0);
  const old = handleShare({ recordId: 'old' });
  const current = handleShare({ recordId: 'new' });
  await handleShare({ recordId: 'new' });
  pending.get('old')?.(row);
  await old;
  assert.equal(loads, 0);
  pending.get('new')?.(row);
  await current;
  assert.deepEqual(alerts, ['分享失败']);
  failLoad = false;
  const retry = handleShare({ recordId: 'new', title: 'Share title', hidePublicShare: true, privateShare: false });
  pending.get('new')?.(row);
  await retry;
  assert.equal(loads, 2);
  assert.equal(opened.length, 1);
  const [dialog] = opened;
  assert.ok(dialog);
  assert.equal(dialog.title, 'Share title');
  assert.equal(dialog.isCharge, true);
  assert.equal(dialog.isPublic, true);
  assert.equal(dialog.hidePublicShare, true);
  assert.equal(dialog.privateShare, false);
  assert.equal(dialog.params.rowId, 'new');
  assert.equal(dialog.params.title, 'Row title');
  assert.equal(dialog.getCopyContent('private', '/link'), '/link Sheet：Row title');
});

test('published HTML starts with unique factories and resolves its runtime URLs', t => {
  if (!existsSync(dist) || pages.some(([page]) => !existsSync(path.join(build, 'files', `${page}.html`)))) {
    t.skip('published HTML and build/dist are required for asset checks');
    return;
  }
  const runtimes = new Set<string>();
  for (const [page, kind] of pages) {
    const $ = load(readFileSync(path.join(build, 'files', `${page}.html`), 'utf8'));
    const prefix = `/dist/${kind ? `${kind}/` : ''}pack/`;
    const files = $('script[src], link[rel=stylesheet][href]').toArray()
      .map(node => $(node).attr('src') ?? $(node).attr('href'))
      .filter((url): url is string => Boolean(url?.startsWith(prefix)))
      .map(url => path.join(dist, kind, 'pack', path.basename(url)));
    assert.ok(files.length, page);
    assert.equal(new Set(files).size, files.length, `${page} repeats an asset URL`);
    const factories = new Set<string>();
    for (const filename of files) {
      assert.ok(existsSync(filename), filename);
      if (!filename.endsWith('.js')) continue;
      if (path.basename(filename).startsWith('runtime.')) {
        runtimes.add(filename);
        continue;
      }
      const registry = {
        push([, modules]: [number[], Record<string, unknown>]) {
          for (const id of Object.keys(modules)) {
            assert.ok(!factories.has(id), `${page} repeats factory ${id} in ${filename}`);
            factories.add(id);
          }
        },
      };
      const host = new Proxy({}, {
        get: (_target, key) => String(key).startsWith('webpackChunk') ? registry : undefined,
        set: (_target, key, value) => String(key).startsWith('webpackChunk') && value === registry,
      });
      runInNewContext(readFileSync(filename, 'utf8'), { self: host });
    }
    assert.ok(factories.size, `${page} registered no factories`);
  }
  assert.equal(runtimes.size, 3);
  for (const filename of runtimes) {
    const result = verifyRuntime(filename);
    assert.deepEqual([...result.duplicateMappings, ...result.missingJsFiles, ...result.missingCssFiles,
      ...result.missingMappings], []);
  }
});

const noEmit = { apply(compiler: import('webpack').Compiler) {
  compiler.hooks.shouldEmit.tap('Wave20BudgetSpec', () => false);
} };

async function compile(kind: BuildKind) {
  const previous = process.env['NODE_ENV'];
  process.env['NODE_ENV'] = 'production';
  const make: (kind?: string, entries?: Record<string, string>) => Configuration = require('./webpack.config.ts');
  const { findEntryMap }: { findEntryMap: (kind: string) => Record<string, string> } = require('./utils.ts');
  const { merge }: typeof import('webpack-merge') = require('webpack-merge');
  const webpack: typeof import('webpack') = require('webpack');
  const entries = findEntryMap(kind || 'index');
  const config = kind ? make(kind, entries) : merge(make(), { entry: entries });
  if (previous === undefined) delete process.env['NODE_ENV'];
  else process.env['NODE_ENV'] = previous;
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
}

function inspect(compilation: Compilation) {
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
  const langBytes = gzipSync(readFileSync(languages)).byteLength;
  function measure(label: string, groups: ChunkGroup[], limit?: number) {
    const chunks = new Set(groups.flatMap(group => group.chunks));
    const factories = new Map<string | number, string>();
    for (const chunk of chunks) {
      for (const module of compilation.chunkGraph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
        const id = compilation.chunkGraph.getModuleId(module);
        if (id === null) continue;
        const filename = [...chunk.files].find(file => file.endsWith('.js'));
        assert.ok(filename, module.identifier());
        assert.ok(!factories.has(id), `${label} repeats factory ${id} in ${factories.get(id)} and ${filename}`);
        factories.set(id, filename);
      }
    }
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
    const js = total('.js') + langBytes;
    const css = total('.css');
    if (limit !== undefined) assert.ok(js < limit, `${label}: ${js} B gzip, limit < ${limit} B`);
    return `${label} ${js}/${css} B`;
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
    for (const chunk of compilation.chunks) {
      if (chunk.canBeInitial()) continue;
      for (const filename of chunk.files) {
        const maps = filename.endsWith('.js') ? js : filename.endsWith('.css') ? css : [];
        if (!maps.length && !/\.(js|css)$/.test(filename)) continue;
        assert.ok(maps.some(map => map.get(String(chunk.id)) === filename), `Unresolved runtime URL ${filename}`);
      }
    }
  }
  return { names, request, initial, measure, checkRuntimeUrls };
}

test('production bundles meet five gzip budgets and share factories across loaded groups', async t => {
  if (!existsSync(dist) || !existsSync(languages) || process.env['WAVE20_VERIFY_BUNDLES'] !== '1') {
    t.skip('set WAVE20_VERIFY_BUNDLES=1 with published assets to verify fresh production graphs in memory');
    return;
  }
  type Scenario = [label: string, groups: ChunkGroup[], limit?: number];
  let businessCount = 0;
  let interactionCount = 0;
  for (const kind of ['', 'singleExtractModules', 'single'] as const) {
    const compilation = await compile(kind);
    const { names, request, initial, measure, checkRuntimeUrls } = inspect(compilation);
    for (const [page, owner] of pages) if (owner === kind) t.diagnostic(measure(page, initial(page)));
    const business: Scenario[] = [];
    const interactions: Scenario[] = [];
    const include = (base: ChunkGroup[], ...groups: string[]) => [...base, ...names(...groups)];
    const quick = 'worksheet-quick-filter';
    const group = 'worksheet-group-filter';
    const share = 'worksheet-share-dialog';
    const phone = 'worksheet-phone-editor';
    const invite = 'page-header-invite';
    const copy = 'worksheet-copy-view-config';
    const cover = 'record-form-cover';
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
      business.push(
        ['desktop worksheet', sheet, 1_500_000],
        ['desktop record deep link', row, 1_050_000],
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
      business.push(
        ['desktop view embed', desktop, 1_150_000],
        ['mobile view embed', mobileView],
        ['mobile Gantt', include(initial('mobileGunter'), 'mobile-gunter-view', ...embedRedux)],
        ['native embedded widget', include(initial('nativeEmbedCustomWidget'), 'native-embed-widget-container', ...embedRedux)],
        ['embed quick filter', include(desktop, quick)],
        ['embed group filter', include(desktop, group)],
        ['embed combined filters', include(desktop, quick, group)],
        ['mobile runtime', withRuntime],
        ['H5 five pages', [...withRuntime, ...fivePages], 822_000],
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
        ['public form with preall', [...fill, ...preall], 550_000],
        ['public form with local cache and preall', [...fill, ...cache, ...preall]],
      );
    }
    businessCount += business.length;
    interactionCount += interactions.length;
    for (const scenario of [...business, ...interactions]) t.diagnostic(measure(...scenario));
    checkRuntimeUrls();
  }
  assert.equal(businessCount, 26);
  assert.equal(interactionCount, 19);
});
