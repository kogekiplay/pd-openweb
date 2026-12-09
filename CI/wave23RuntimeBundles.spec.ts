import type { ChunkGroup, Compilation, Configuration, Stats } from 'webpack';
import type { ComponentType, ReactNode } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { existsSync, readFileSync }: typeof import('node:fs') = require('node:fs');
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

test('runtime asset parser resolves sparse arrays and legacy objects', () => {
  for (const [names, hashes, css, markers] of [
    ['{0:"named",3:"other"}', '{0:"01234567",2:"abcdef01",3:"fedcba98"}', '{2:"0123456789abcdefabcd",3:"fedcba9876543210abcd"}', '{2:1,3:1}'],
    ['["named",,,"other"]', '["01234567",,"abcdef01","fedcba98"]', '[,,"0123456789abcdefabcd","fedcba9876543210abcd"]', '[,,1,1]'],
  ]) {
    const js = `r.u=i=>(${names}[i]||i)+"."+${hashes}[i]+".chunk.js",`;
    const cssName = `r.miniCssF=i=>i+"."+${css}[i]+".css",`;
    for (const cssLoader of [`r.f.miniCss=(i,p)=>{var m=${markers};m[i]&&p.push(i)}`, `r.f.miniCss=(i,p)=>{p&&${markers}[i]&&p.push(i)}`]) {
      assert.deepEqual(parseJsFilenameMaps(js + cssName + cssLoader), [new Map([
        ['0', 'named.01234567.chunk.js'], ['2', '2.abcdef01.chunk.js'], ['3', 'other.fedcba98.chunk.js'],
      ])]);
      assert.deepEqual(parseCssFilenameMap(cssName), [new Map([
        ['2', '2.0123456789abcdefabcd.css'], ['3', '3.fedcba9876543210abcd.css'],
      ])]);
      assert.deepEqual(parseCssChunkMap(cssLoader), [new Set(['2', '3'])]);
    }
  }
});

test('DialogBase positions once for equal types and twice for changes', () => {
  const { default: DialogBase } = loadSource<{ default: { prototype: {
    componentDidUpdate(this: { props: object; autoPosition(): void }, previous: object): void;
  } } }>('src/ming-ui/components/Dialog/DialogBase.tsx', id => {
    if (id.endsWith('.less')) return {};
    if (id === 'src/common/theme/standaloneRootHost') return { StandaloneCssVarsContext: {} };
    return require(id);
  });
  for (const [previous, current, expected] of [
    [undefined, undefined, 1], ['fixed', 'fixed', 1], ['fixed', 'scroll', 2], ['fixed', undefined, 2],
  ] as const) {
    let calls = 0;
    DialogBase.prototype.componentDidUpdate.call(
      { props: { type: current, width: 600 }, autoPosition: () => { calls++; } },
      { type: previous, width: 800 },
    );
    assert.equal(calls, expected);
  }
});

async function withFixture(
  run: (fixture: {
    h: typeof import('react')['createElement'];
    target: import('happy-dom').HTMLElement;
    render: (node: ReactNode) => Promise<void>;
    act: typeof import('react')['act'];
    browser: import('happy-dom').Window;
  }) => Promise<void>,
) {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const { act, createElement: h }: typeof import('react') = require('react');
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const browser = new Window();
  const previous = new Map(Object.entries({
    window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true,
  }).map(([key, value]) => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return [key, descriptor] as const;
  }));
  const target = browser.document.createElement('div');
  browser.document.body.appendChild(target);
  const root = createRoot(target as unknown as Parameters<typeof createRoot>[0]);
  try {
    await run({ h, target, browser, act, render: async node => { await act(async () => root.render(node)); } });
  } finally {
    await act(async () => root.unmount());
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
}

const passChildren = ({ children }: { children?: ReactNode }) => children;
const styledStub = new Proxy(() => () => passChildren, { get: () => () => passChildren });
function fixtureSource<T>(filename: string, mocks: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  return loadSource<T>(filename, id => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id === 'styled-components') return { __esModule: true, default: styledStub };
    if (id.endsWith('.less') || /^(?:\.|src\/|worksheet\/|ming-ui)/.test(id)) return {};
    return require(id);
  }, { _l: (message: string) => message, ...globals });
}

test('public avatar requests Tooltip only on desktop hover and retries a failed import', async () => {
  await withFixture(async ({ h, target, render, act, browser }) => {
    let mobile = false;
    let requests = 0;
    const account = { avatar: '', fullname: 'Ada' };
    const tooltipId = 'ming-ui/antd-components/Tooltip';
    const { default: Avatar } = fixtureSource<{ default: ComponentType<{ isDisplayAvatar?: boolean }> }>(
      'src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer.tsx', {
        'src/utils/common': { browserIsMobile: () => mobile },
        get [tooltipId]() {
          if (++requests === 1) throw new Error('temporary chunk failure');
          return ({ title, placement, open, children }: { title: string; placement: string; open: boolean; children: ReactNode }) =>
            h('div', { 'data-placement': placement }, children, open && h('output', null, title));
        },
      }, { md: { global: { Account: account } } },
    );
    const show = () => render(h(Avatar, { isDisplayAvatar: true }));
    const move = (type: string) => act(async () => {
      target.querySelector('img')?.dispatchEvent(new browser.MouseEvent(type, { bubbles: true }));
    });
    await show();
    assert.equal(target.querySelector('img'), null);
    account.avatar = '/avatar.png';
    mobile = true;
    await show();
    await move('mouseover');
    assert.equal(requests, 0);
    mobile = false;
    await show();
    assert.equal(requests, 0);
    await move('mouseover');
    assert.equal(requests, 1);
    assert.equal(target.querySelector('img')?.getAttribute('src'), '/avatar.png');
    await move('mouseout');
    await move('mouseover');
    assert.equal(requests, 2);
    assert.equal(target.querySelector('img')?.getAttribute('src'), '/avatar.png');
    assert.equal(target.querySelector('output')?.textContent, 'Ada');
    assert.ok(target.querySelector('[data-placement="bottom"]'));
  });
});

test('worksheet description loads preview and editor only when opened and preserves save and close', async () => {
  await withFixture(async ({ h, target, render, act, browser }) => {
    const React: typeof import('react') = require('react');
    const shared = fixtureSource<{ default: unknown }>('src/utils/retryableComponent.tsx', {}).default;
    let preview = 0;
    let editor = 0;
    const saved: unknown[] = [];
    const updated: unknown[] = [];
    const { default: SheetDesc } = fixtureSource<{ default: ComponentType }>('src/pages/worksheet/common/SheetDesc/SheetDesc.tsx', {
      'src/utils/retryableComponent': shared,
      'ming-ui/components/Icon': () => null,
      'antd': { Modal: ({ open, children }: { open: boolean; children: ReactNode }) => open && h('div', { role: 'dialog' }, children) },
      'src/api/worksheet': { updateWorksheetDec: async (value: unknown) => { saved.push(value); } },
      get 'src/pages/PageHeader/AppPkgHeader/AppDetail/EditIntro'() {
        editor++;
        return ({ description, resume, remark, onSave, onCancel }: {
          description: string; resume: string; remark: string | undefined;
          onSave: (data: { description: string; resume: string; remark: string }) => void; onCancel: () => void;
        }) => h('section', null,
          h('output', null, [description, resume, remark].join('|')),
          h('button', { id: 'save-desc', onClick: () => onSave({ description: ' edited ', resume: 'resume', remark: 'remark' }) }, 'Save'),
          h('button', { id: 'close-desc', onClick: onCancel }, 'Close'),
        );
      },
    }, { alert() {} });
    const { default: Header } = fixtureSource<{ default: ComponentType<Record<string, unknown>> }>(
      'src/pages/worksheet/common/Sheet/SheetHeader.tsx', {
        'src/utils/retryableComponent': shared,
        'worksheet/common/SheetDesc': SheetDesc,
        'worksheet/components/Animations/RightInMotion': () => null,
        './SheetMoreOperate': () => null,
        'react-redux': { connect: () => (component: ComponentType) => component },
        'react-use': { useKey() {} },
        'ming-ui/components/Icon': ({ className, onClick }: { className?: string; onClick?: () => void }) =>
          h('button', { className, onClick }),
        'ming-ui/antd-components/Tooltip': passChildren,
        'antd': { Popover: ({ children, content }: { children: ReactNode; content: ReactNode }) => {
          const [open, setOpen] = React.useState(false);
          return h('div', { onMouseOver: () => setOpen(true) }, children, open && content);
        } },
        'src/utils/app': { getTranslateInfo: () => ({ description: 'translated intro' }) },
        'src/utils/common': { getAppFeaturesVisible: () => ({}) },
        'src/utils/worksheet': { findSheet: () => ({}) },
        'worksheet/redux/actions/util': { isHaveCharge: () => false },
        'src/pages/FormSet/config.js': { permitList: {} },
        'src/pages/FormSet/util.js': { isOpenPermit: () => false },
        get 'ming-ui/components/RichText'() {
          preview++;
          return ({ data, disabled }: { data: string; disabled: boolean }) =>
            h('output', { id: 'desc-preview', 'data-disabled': disabled }, data);
        },
      }, { window: browser, document: browser.document },
    );
    await render(h(Header, {
      appPkg: {}, controls: [], sheetList: [], worksheetInfo: { worksheetId: 'sheet', desc: 'intro', remark: 'old remark' },
      updateWorksheetInfo: (value: unknown) => updated.push(value),
    }));
    assert.deepEqual([preview, editor], [0, 0]);
    const info = target.querySelector<import('happy-dom').HTMLElement>('.sheetDesc');
    assert.ok(info);
    await act(async () => info.dispatchEvent(new browser.MouseEvent('mouseover', { bubbles: true })));
    assert.deepEqual([preview, editor], [1, 0]);
    assert.equal(target.querySelector('#desc-preview')?.textContent, 'translated intro');
    await act(async () => info.click());
    assert.deepEqual([preview, editor], [1, 1]);
    assert.equal(target.querySelector('[role="dialog"] output')?.textContent, 'translated intro||old remark');
    await act(async () => target.querySelector<import('happy-dom').HTMLElement>('#save-desc')?.click());
    assert.deepEqual(saved, [{ worksheetId: 'sheet', dec: 'edited', resume: 'resume', remark: 'remark' }]);
    assert.deepEqual(updated, [{ desc: 'edited', resume: 'resume' }]);
    await act(async () => target.querySelector<import('happy-dom').HTMLElement>('#close-desc')?.click());
    assert.equal(target.querySelector('[role="dialog"]'), null);
  });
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
  compiler.hooks.shouldEmit.tap('Wave23BudgetSpec', () => false);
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
    // A queued JSONP payload exposes Webpack's real runtime without replacing filename functions.
    let runtimeRequire: { u: (id: string | number) => string; miniCssF: (id: string | number) => string } | undefined;
    const globalMatch = /\bself\.(webpackChunk[\w$]+)\s*=/.exec(code);
    assert.ok(globalMatch, 'Missing runtime JSONP global');
    new Script(code, { filename: file }).runInNewContext({
      document: { currentScript: { tagName: 'SCRIPT', src: `https://example.test/pack/${file}` } },
      self: { [globalMatch[1]!]: [[[-1], {}, (value: typeof runtimeRequire) => { runtimeRequire = value; }]] },
    });
    assert.ok(runtimeRequire, 'Runtime did not invoke the JSONP callback');
    let vm = 0;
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
        if (!/\.(js|css)$/.test(filename)) continue;
        assert.ok(chunk.id !== null);
        const runtimeFilename: string = filename.endsWith('.js') ? runtimeRequire.u(chunk.id) : runtimeRequire.miniCssF(chunk.id);
        assert.equal(runtimeFilename, filename, `VM returned the wrong URL for chunk ${chunk.id}`);
        assert.ok(compilation.getAsset(runtimeFilename), `Missing VM-resolved asset ${runtimeFilename}`);
        vm++;
        const maps = filename.endsWith('.js') ? js : filename.endsWith('.css') ? css : [];
        if (!maps.length && !/\.(js|css)$/.test(filename)) continue;
        assert.ok(maps.some(map => map.get(String(chunk.id)) === filename), `Unresolved runtime URL ${filename}`);
      }
    }
    return {
      vm,
      js: js.reduce((total, map) => total + map.size, 0),
      css: css.reduce((total, map) => total + map.size, 0),
    };
  }
  return { names, request, initial, measure, checkFactories, checkRuntimeUrls };
}

test('production bundles meet Wave 23 gzip budgets and share factories across loaded groups', async t => {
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
  let lazyCapabilityCount = 0;
  let runtimeAssetCount = 0;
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
    const lazyCapabilities: Scenario[] = [];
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
      const preview = 'worksheet-desc-preview';
      const editor = 'worksheet-desc-editor';
      lazyCapabilities.push(
        ['desktop worksheet description preview', include(sheet, preview)],
        ['desktop worksheet description editor', include(sheet, editor)],
        ['desktop worksheet both description capabilities', include(sheet, preview, editor)],
      );
      addFilterInteractions('desktop', sheet);
      addFormCapabilities('desktop worksheet', sheet);
      addFormCapabilities('desktop record deep link', row);
      business.push(
        ['desktop worksheet', sheet, 1_384_500],
        ['desktop record deep link', row, 1_039_500],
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
        ['desktop view embed', desktop, 1_094_000],
        ['mobile view embed', mobileView],
        ['mobile Gantt', include(initial('mobileGunter'), 'mobile-gunter-view', ...embedRedux)],
        ['native embedded widget', include(initial('nativeEmbedCustomWidget'), 'native-embed-widget-container', ...embedRedux)],
        ['embed quick filter', include(desktop, quick)],
        ['embed group filter', include(desktop, group)],
        ['embed combined filters', include(desktop, quick, group)],
        ['mobile runtime', withRuntime],
        ['H5 five pages', [...withRuntime, ...fivePages], 802_000],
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
      const withTooltip = include([...fill, ...preall], 'form-tooltip');
      lazyCapabilities.push(
        ['public form with tooltip and preall', withTooltip],
        ['public form with tooltip, currency words, map and preall', include(withTooltip, 'form-currency-words', 'form-map-adapters')],
      );
      addFormCapabilities('public form with preall', [...fill, ...preall], [542_500, 535_500, 544_000]);
      business.push(
        ['public form fill', fill],
        ['public form with local cache', [...fill, ...cache]],
        ['public form with preall', [...fill, ...preall], 533_500],
        ['public form with local cache and preall', [...fill, ...cache, ...preall]],
      );
    }
    businessCount += business.length;
    interactionCount += interactions.length;
    newInteractionCount += added.length;
    formCapabilityCount += formCapabilities.length;
    lazyCapabilityCount += lazyCapabilities.length;
    for (const scenario of [...business, ...interactions, ...added, ...formCapabilities, ...lazyCapabilities]) t.diagnostic(measure(...scenario));
    const resolved = checkRuntimeUrls();
    runtimeAssetCount += resolved.vm;
    t.diagnostic(`${kind || 'desktop'} resolved ${resolved.js} JS and ${resolved.css} CSS runtime URLs, VM verified ${resolved.vm} async assets`);
  }
  assert.equal(entryCount, 6);
  assert.equal(businessCount, 26);
  assert.equal(interactionCount, 19);
  assert.equal(newInteractionCount, 8);
  assert.equal(formCapabilityCount, 15);
  assert.equal(lazyCapabilityCount, 5);
  assert.equal(entryCount + businessCount + interactionCount + newInteractionCount + formCapabilityCount + lazyCapabilityCount, 79);
  t.diagnostic(`79 scenarios with zero duplicated factories. VM verified all ${runtimeAssetCount} async JS/CSS assets.`);
});
