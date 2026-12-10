const path = require('path');
const webpack = require('webpack');
const WebpackBar = require('webpackbar');
const CaseSensitivePathsPlugin = require('case-sensitive-paths-webpack-plugin');
const AssetsPlugin = require('assets-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const { sentryWebpackPlugin } = require('@sentry/webpack-plugin');
const MomentLocalesPlugin = require('moment-locales-webpack-plugin');
const { EsbuildPlugin } = require('esbuild-loader');
const { getWebpackCacheDirectory, getWebpackCacheName } = require('./webpackCache.ts');
const { getEntryFromHtml, getEntryName } = require('./utils.ts');

// Environment and build configuration
const ENV = {
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
  shouldUploadSentrySourcemap: (process.env.SENTRY_UPLOAD_SOURCEMAP || '').trim() === 'true',
  version: require('child_process').execSync('git log --format="%H" -n 1').toString().trim(),
};

const BUILD_CONSTANTS = {
  ENABLE_FASTGPT: JSON.stringify(process.env.ENABLE_FASTGPT === 'true'),
  FAST_GPT_CONFIG_BASE64: JSON.stringify(process.env.FAST_GPT_CONFIG_BASE64 || ''),
};

// Paths configuration
const PATHS = {
  root: path.resolve(__dirname, '..'),
  src: path.join(__dirname, '../src'),
  build: path.join(__dirname, '../build'),
};

// Asset configuration
const ASSET_CONFIG = {
  parser: {
    dataUrlCondition: {
      // Webpack's limit is inclusive. Keep only assets smaller than 4 KiB inline.
      maxSize: ENV.isProduction ? 4096 - 1 : 1000000,
    },
  },
  generator: {
    filename: 'static/[name].[hash][ext]',
  },
};
const FILE_ICON_PNG = /[\\/]src[\\/]common[\\/]mdcss[\\/]newfileIcons[\\/][^\\/]+\.png(?:\?|$)/;
const JS_EXTERNAL_PNG = [
  /[\\/]src[\\/]pages[\\/]Admin[\\/]settings[\\/]images[\\/]customTheme\.png$/,
  /[\\/]src[\\/]pages[\\/]Mobile[\\/]RecordList[\\/]SheetRows[\\/]assets[\\/]withoutRows\.png$/,
  /[\\/]src[\\/]pages[\\/]worksheet[\\/]common[\\/]WorkSheetLeft[\\/]assets[\\/](?:chatbot|dashboard|worksheet)\.png$/,
];
const CSS_EXTERNAL_RESOURCES = [
  /[\\/]src[\\/]pages[\\/]chat[\\/]containers[\\/]ChatList[\\/]icons[\\/]chat_(?:score|check|uploadhelper|task|dossier|approval|post|knowledge|hr|calendar)\.png$/,
  /[\\/]src[\\/]pages[\\/]chat[\\/]containers[\\/]SessionList[\\/]resource[\\/]nodata\.png$/,
  /[\\/]src[\\/]pages[\\/]chat[\\/]components[\\/]Inbox[\\/]images[\\/]msg(?:Star)?Null\.png$/,
  /[\\/]src[\\/]pages[\\/]chat[\\/]components[\\/]Message[\\/]AudioMessage[\\/]resource[\\/]audio_(?:playing\.gif|start\.png)$/,
  /[\\/]src[\\/]components[\\/](?:relationControl[\\/]images[\\/]noList\.png|emotion[\\/]emotion\.ttf)$/,
];

// Loader configurations
const LOADERS = {
  css: ENV.isProduction
    ? [MiniCssExtractPlugin.loader, 'css-loader']
    : [{ loader: 'style-loader' }, { loader: 'css-loader', options: { sourceMap: true } }],

  less: [
    ...(ENV.isProduction
      ? [MiniCssExtractPlugin.loader, 'css-loader']
      : [{ loader: 'style-loader' }, { loader: 'css-loader', options: { sourceMap: true } }]),
    {
      loader: 'less-loader',
      options: {
        sourceMap: !ENV.isProduction,
        lessOptions: {
          javascriptEnabled: true,
        },
      },
    },
  ],

  js: [
    'thread-loader',
    {
      loader: 'babel-loader',
      options: {
        compact: ENV.isProduction,
        ...(ENV.isProduction ? { plugins: [path.resolve(__dirname, 'compactGeneratedApi.ts')] } : {}),
      },
    },
  ],
};

// Module rules configuration
const getModuleRules = () => {
  // 显式标成 webpack 自己的 RuleSetRule[]：不标的话元素类型会被前几条字面量
  // 推死，后面 push 一条带 enforce 的规则就报「属性不存在」。
  const rules: import('webpack').RuleSetRule[] = [
    {
      test: /\.css$/,
      use: LOADERS.css,
    },
    {
      test: /\.less$/,
      use: LOADERS.less,
    },
    {
      test: /\.(woff2|gif|jpg|png|svg|mp3|woff|eot|ttf)(\?[^?]*)?$/,
      oneOf: [
        { test: FILE_ICON_PNG, type: 'asset/resource', generator: ASSET_CONFIG.generator },
        ...(ENV.isProduction ? [{ test: JS_EXTERNAL_PNG, type: 'asset/resource' as const, generator: ASSET_CONFIG.generator }] : []),
        ...(ENV.isProduction ? [{ test: CSS_EXTERNAL_RESOURCES, type: 'asset/resource' as const, generator: ASSET_CONFIG.generator }] : []),
        { type: 'asset', ...ASSET_CONFIG },
      ],
    },
    {
      test: /[\\/]node_modules[\\/]@rc-component[\\/]util[\\/]es[\\/]index\.js$/,
      sideEffects: false,
    },
    {
      test: /[\\/]src[\\/]utils[\\/]domain[\\/]control[\\/]currencyWords\.ts$/,
      sideEffects: false,
    },
    {
      test: /\.[jt]sx?$/,
      exclude: /(node_modules)/,
      use: LOADERS.js,
    },
    {
      test: /\.html?$/,
      exclude: /(node_modules)/,
      use: 'raw-loader',
    },
    {
      // @antv/x6 3.x 的打包 bug：package.json 声明了 "type": "module"，但 es/ 里的相对导入
      // 不带扩展名（`export * from './registry'`）。webpack 5 对 ESM 强制 fullySpecified，
      // 于是每个子模块都报
      //   BREAKING CHANGE: The request './registry' failed to resolve only because it was
      //   resolved as fully specified
      // 关掉这条强制即可，实测 0 错误 0 警告。范围限定在 @antv 下，不影响其它包的 ESM 严格性。
      test: /\.m?js$/,
      include: /node_modules\/@antv\//,
      resolve: { fullySpecified: false },
    },
  ];

  if (!ENV.isProduction) {
    rules.push({
      // 与原规则严格对称：原来只覆盖 .js（不含 .jsx），现在同时覆盖 .ts（不含 .tsx）。
      // 故意不写成 /\.[jt]sx?$/，避免把几千个 .jsx 新纳入 source-map-loader 拖慢 dev 构建。
      test: /\.[jt]s$/,
      enforce: 'pre',
      exclude: /node_modules/,
      use: ['source-map-loader'],
    });
  }

  return rules;
};

// Entry points configuration
const ENTRIES = {
  cookies: ['src/common/cookies'],
  // This entry exposes the mobile Toast via window.alert before page bootstrap.
  globals: ['src/common/theme/antdMobileReact19', 'src/common/global'],
  // plupload 已移除：上传改成自己实现的七牛 v1 分片（见 src/utils/uploader/qiniuV1.ts），
  // 这里只剩 jQuery 的全局注入。
  vendors: ['src/library/jquery/global'],
  // antd 5 的产物里不再有 css，原来靠 babel-plugin-import 的 style:'css' 逐组件引入，
  // 那条链上会带进 antd 的基础重置样式。插件拆掉后必须显式补回来，否则按钮/表单的
  // 盒模型、字体、行高会退回浏览器默认值。放在 global.less / basic.css 【之前】，本仓样式仍然压得住它。
  // global.less 必须显式列在入口里走 less-loader（不能藏在 basic.css 的 @import 里），
  // 否则其中所有嵌套选择器会绕过 LESS 编译以 Chrome 120+ 原生嵌套形式下发，导致 Chrome 103 样式失效。
  css: [
    'antd/dist/reset.css',
    'src/common/mdcss/themes/global.less',
    'src/common/mdcss/basic.css',
    'src/common/mdcss/iconfont/mdfont.css',
    'src/common/mdcss/animate.css',
  ],
};

const getEntries = (alonePath: string, pageEntries: Record<string, string>): import('webpack').EntryObject => {
  const entries: import('webpack').EntryObject = { ...ENTRIES, ...pageEntries };
  if (alonePath === 'singleExtractModules') {
    for (const [name, entry] of Object.entries(pageEntries)) {
      if (isMobileEntry(name) || isEmbedEntry(name)) entries[name] = { import: entry, dependOn: 'globals' };
    }
  } else if (alonePath === 'single') {
    entries['globals'] = { import: ENTRIES.globals, dependOn: 'cookies' };
    const filename = 'publicworksheet.html';
    const page = getEntryFromHtml(filename, 'single');
    const name = page?.src && getEntryName(page.src, filename);
    if (name && pageEntries[name]) {
      entries[name] = { import: pageEntries[name], dependOn: 'globals' };
    }
  }
  return entries;
};

const ID_ASYNC_SCRIPT = '[id].[contenthash:8].chunk.js';
const NAMED_ASYNC_SCRIPT = '[name].[contenthash:8].chunk.js';
const MARKDOWN_CHUNK_NAME = 'shared-markdown';
const normalizeUpstreamCss: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'NormalizeUpstreamCss';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tap({
        name,
        stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1,
      }, () => {
        for (const { name: filename, source } of compilation.getAssets()) {
          if (!filename.endsWith('.css')) continue;
          const css = source.source().toString();
          const patched = new webpack.sources.ReplaceSource(source);
          let changed = false;
          const replace = (offset: number, from: string, to: string) => {
            patched.replace(offset, offset + from.length - 1, to);
            changed = true;
          };
          // FullCalendar's pinned classic theme uses individual rotations for RTL arrows.
          for (const match of css.matchAll(/(?:\.fc-classic-jmT\{rotate:180deg\}|\[dir=rtl\] \.fc-classic-(?:jY6\{rotate:none\}|asP\{rotate:180deg\}))/g)) {
            const declaration = /rotate:(none|180deg)/.exec(match[0]);
            if (declaration) {
              replace(match.index + declaration.index, declaration[0], `transform:rotate(${declaration[1] === 'none' ? '0deg' : '180deg'})`);
            }
          }
          // Convert the inclusive breakpoint only in the byte-pinned CKEditor stylesheet.
          const range = '@media screen and (width <= 600px)';
          if (css.includes(range) &&
              require('node:crypto').createHash('sha256').update(css).digest('hex') ===
                'e7cee134df2e78a95a371d1c22931f52fc04f5e6162fabc8c05c1e46522a5799') {
            for (const match of css.matchAll(/@media screen and \(width <= 600px\)/g)) {
              replace(match.index, range, '@media screen and (max-width:600px)');
            }
          }
          if (changed) compilation.updateAsset(filename, patched);
        }
      });
    });
  },
};
const initialEntryFiles: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'InitialEntryFiles';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tap({ name, stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT }, () => {
        const entries = Object.fromEntries([...compilation.entrypoints].map(([entry, entrypoint]) => [
          entry,
          entrypoint.getFiles().filter(file => /\.(?:js|css)$/.test(file)),
        ]));
        compilation.emitAsset('initial-entry-files.json', new webpack.sources.RawSource(JSON.stringify(entries)));
      });
    });
  },
};

const MOBILE_COLD_ROUTES = new Set([
  'mobile/AppHome',
  'mobile/Process/ProcessMatters',
  'mobile/RecordList',
  'mobile/Record',
  'mobile/CustomPage',
]);
const MOBILE_APP_ROUTE = 'mobile/App';
const MOBILE_ROUTES = [...MOBILE_COLD_ROUTES, MOBILE_APP_ROUTE];
const HTML_BOOTSTRAP_ENTRIES = ['cookies', 'vendors', 'globals'];
const MOBILE_BOOTSTRAP_ENTRIES = new Set([...HTML_BOOTSTRAP_ENTRIES, 'css']);
const isMobileEntry = (entry: string) => /^mobile(?:-|$)/.test(entry);
const isEmbedEntry = (entry: string) => /^(?:viewembed|mobileGunter|nativeEmbedCustomWidget)-[0-9a-f]+$/i.test(entry);
const EMBED_BUSINESS_GROUPS = new Set([
  'viewembed-desktop-view',
  'viewembed-mobile-view',
  'mobile-gunter-view',
  'native-embed-widget-container',
  'native-embed-redux-provider',
  'native-embed-redux-store',
]);
const WORKSHEET_FILTER_GROUPS = new Set(['worksheet-quick-filter', 'worksheet-group-filter']);
const DESKTOP_BUSINESS_REQUESTS = new Set([
  './Application',
  'src/desktopModern/DesktopModernProvider',
  'src/pages/PageHeader/AppPkgHeader',
  'src/pages/worksheet/WorkSheet',
  'src/pages/worksheet/pages/WorksheetRowLand',
  './RecordInfo',
]);
const PUBLIC_FILL_REQUESTS = new Set(['./PublicWorksheet', './FillWorksheet', 'src/common/preall']);
const mobileRouteRequest = (group: import('webpack').ChunkGroup) =>
  group.origins.find(origin =>
    /[\\/]src[\\/]pages[\\/]Mobile[\\/]config\.ts$/.test(origin.module?.nameForCondition() ?? '') &&
    (MOBILE_COLD_ROUTES.has(origin.request) || origin.request === MOBILE_APP_ROUTE),
  )?.request;

const verifyMobileRouteChunks: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'VerifyMobileRouteChunks';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tap({ name, stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT }, () => {
        const entries = [...compilation.entrypoints];
        if (!entries.some(([entry]) => isMobileEntry(entry))) return;
        const initialChunks = new Set(entries
          .filter(([entry]) => MOBILE_BOOTSTRAP_ENTRIES.has(entry) || isMobileEntry(entry))
          .flatMap(([, group]) => group.chunks));
        const routeChunks = new Map<string, Set<import('webpack').Chunk>>();
        for (const group of compilation.chunkGroups) {
          const route = mobileRouteRequest(group);
          if (!route) continue;
          const chunks = routeChunks.get(route) ?? new Set<import('webpack').Chunk>();
          for (const chunk of group.chunks) {
            if (!initialChunks.has(chunk)) chunks.add(chunk);
          }
          routeChunks.set(route, chunks);
        }

        const graph = compilation.chunkGraph;
        const report = (message: string) => compilation.errors.push(new webpack.WebpackError(`${name}: ${message}`));
        function factories(chunks: Set<import('webpack').Chunk>, label?: string, initial?: ReadonlySet<string | number>) {
          const seen = new Set<string | number>();
          for (const chunk of chunks) {
            for (const module of graph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
              const id = graph.getModuleId(module);
              if (id === null) continue;
              if (label && (seen.has(id) || initial?.has(id))) report(`${label} repeats factory ${id} in chunk ${chunk.id}`);
              seen.add(id);
            }
          }
          return seen;
        }

        const initial = factories(initialChunks, 'initial group');
        const coldUnion = new Set<import('webpack').Chunk>();
        for (const route of MOBILE_ROUTES) {
          const chunks = routeChunks.get(route);
          if (!chunks) {
            report(`missing route ${route}`);
            continue;
          }
          factories(chunks, route, initial);
          if (route !== MOBILE_APP_ROUTE) for (const chunk of chunks) coldUnion.add(chunk);
        }
        factories(coldUnion, 'cold route union');

        const ordinaryAppChunks = new Set([...initialChunks, ...(routeChunks.get(MOBILE_APP_ROUTE) ?? [])]);
        for (const chunk of ordinaryAppChunks) {
          for (const module of graph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
            if (getModuleResourceCandidates(module).some(resource =>
              SHARED_MARKDOWN_REGEXP.test(resource) || /[\\/]node_modules[\\/]prismjs[\\/]/.test(resource),
            )) report(`ordinary mobile app includes Markdown or Prism in chunk ${chunk.id}: ${module.identifier()}`);
          }
        }
      });
    });
  },
};
const desktopInitialModules = new WeakMap<import('webpack').ChunkGraph, Set<import('webpack').Module>>();
const trackDesktopInitialModules: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'TrackDesktopInitialModules';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.unseal.tap(name, () => desktopInitialModules.delete(compilation.chunkGraph));
      compilation.hooks.optimizeChunks.tap({ name, stage: 0 }, () => {
        const graph = compilation.chunkGraph;
        if (desktopInitialModules.has(graph)) return;
        const modules = new Set<import('webpack').Module>();
        for (const [entry, group] of compilation.entrypoints) {
          if (!/^index-[0-9a-f]+$/.test(entry) && !MOBILE_BOOTSTRAP_ENTRIES.has(entry)) continue;
          for (const chunk of group.chunks) {
            for (const module of graph.getChunkModulesIterable(chunk)) modules.add(module);
          }
        }
        desktopInitialModules.set(graph, modules);
      });
    });
  },
};
type MobileChunkMembership = {
  initialModules: Set<import('webpack').Module>;
  usedByMobile: Set<import('webpack').Module>;
  routeMasks: Map<import('webpack').Module, number>;
};
const mobileChunkMembership = new WeakMap<import('webpack').ChunkGraph, MobileChunkMembership>();
const originalMobileRouteChunks = new WeakMap<import('webpack').Chunk, MobileChunkMembership>();
const trackMobileChunkMembership: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'TrackMobileChunkMembership';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.unseal.tap(name, () => {
        mobileChunkMembership.delete(compilation.chunkGraph);
        for (const chunk of compilation.chunks) originalMobileRouteChunks.delete(chunk);
      });
      // Capture the entry and route consumers before SplitChunks merges unrelated consumers.
      compilation.hooks.optimizeChunks.tap({ name, stage: 0 }, () => {
        const graph = compilation.chunkGraph;
        if (mobileChunkMembership.has(graph)) return;
        const groups = [...compilation.entrypoints]
          .filter(([entry]) => MOBILE_BOOTSTRAP_ENTRIES.has(entry) || isMobileEntry(entry))
          .map(([, group]) => group);
        const initialModules = new Set(groups.flatMap(group =>
          group.chunks.flatMap(chunk => [...graph.getChunkModulesIterable(chunk)]),
        ));
        const usedByMobile = new Set(initialModules);
        const routeMasks = new Map<import('webpack').Module, number>();
        const membership = { initialModules, usedByMobile, routeMasks };
        for (const group of compilation.chunkGroups) {
          const request = mobileRouteRequest(group);
          if (!request) continue;
          const bit = 1 << MOBILE_ROUTES.indexOf(request);
          for (const chunk of group.chunks) {
            originalMobileRouteChunks.set(chunk, membership);
            for (const module of graph.getChunkModulesIterable(chunk)) {
              usedByMobile.add(module);
              if (!initialModules.has(module)) routeMasks.set(module, (routeMasks.get(module) ?? 0) | bit);
            }
          }
        }
        mobileChunkMembership.set(graph, membership);
      });
    });
  },
};

const minifyDirectHtmlScripts = (alonePath: string): import('webpack').WebpackPluginInstance => ({
  apply(compiler) {
    const terser: typeof import('terser') = require('terser');
    const name = 'MinifyDirectHtmlScripts';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      compilation.hooks.processAssets.tapPromise({
        name,
        // Run after esbuild and before the source-map and real-content-hash stages.
        stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1,
      }, async () => {
        const isTarget = alonePath === 'singleExtractModules'
          ? isMobileEntry
          : alonePath === 'single'
            ? (entry: string) => /^publicworksheet-[0-9a-f]+$/.test(entry)
            : (entry: string) => /^index-[0-9a-f]+$/.test(entry);
        const entries = [...compilation.entrypoints].filter(([entry]) => isTarget(entry) || isEmbedEntry(entry));
        if (!entries.length) return;
        const files = new Set<string>();
        for (const group of [
          ...HTML_BOOTSTRAP_ENTRIES.map(entry => compilation.entrypoints.get(entry)),
          ...entries.map(([, group]) => group),
        ]) {
          for (const file of group?.getFiles() ?? []) files.add(file);
        }
        if (alonePath === 'singleExtractModules') {
          for (const group of compilation.chunkGroups) {
            if (mobileRouteRequest(group) || group.name === 'mobile-runtime') {
              for (const file of group.getFiles()) files.add(file);
            }
          }
        }

        if (entries.some(([entry]) => isEmbedEntry(entry))) {
          for (const group of compilation.chunkGroups) {
            if (group.name && EMBED_BUSINESS_GROUPS.has(group.name)) {
              for (const file of group.getFiles()) files.add(file);
            }
          }
        }

        for (const group of compilation.chunkGroups) {
          const businessGroup = group.origins.some(origin => {
            const resource = origin.module?.nameForCondition() ?? '';
            if (!alonePath) {
              return /[\\/]src[\\/]router[\\/]mountApp\.tsx$/.test(resource) ||
                (DESKTOP_BUSINESS_REQUESTS.has(origin.request) &&
                  (origin.request !== './RecordInfo' ||
                    /[\\/]worksheet[\\/]common[\\/]recordInfo[\\/]RecordInfoWrapper\.tsx$/.test(resource)));
            }
            return alonePath === 'single' && PUBLIC_FILL_REQUESTS.has(origin.request) &&
              /[\\/]src[\\/]pages[\\/]PublicWorksheet[\\/](?:index|PublicWorksheet|action)\.tsx?$/.test(resource);
          });
          if (businessGroup) for (const file of group.getFiles()) files.add(file);
        }

        for (const file of files) {
          if (!file.endsWith('.js')) continue;
          const asset = compilation.getAsset(file);
          if (!asset) continue;
          const { source, map } = asset.source.sourceAndMap();
          const code = source.toString();
          const minimized = await terser.minify({ [file]: code }, {
            ecma: 2022,
            compress: { passes: 2 },
            mangle: true,
            sourceMap: Boolean(map),
          });
          if (minimized.code === undefined) throw new Error(`${name}: no output for ${file}`);
          const sourceMinimized = typeof minimized.map === 'string' && map
            ? new webpack.sources.SourceMapSource(minimized.code, file, minimized.map, code, map, true)
            : new webpack.sources.RawSource(minimized.code);
          const runtimeFiles = compilation.namedChunks.get('runtime')?.files;
          compilation.updateAsset(file, runtimeFiles?.has(file)
            ? compactRuntimeFilenameTables(minimized.code, sourceMinimized)
            : sourceMinimized);
        }
      });
    });
  },
});

function compactRuntimeFilenameTables(code: string, source: import('webpack').sources.Source) {
  const acorn: typeof import('acorn') = require('acorn');
  const { gzipSync }: typeof import('node:zlib') = require('node:zlib');
  type Node = import('acorn').Node & {
    type: string;
    name?: string;
    object?: Node;
    property?: Node;
    computed?: boolean;
    params?: Node[];
    right?: Node;
    left?: Node;
    init?: Node;
  };
  const ast = acorn.parse(code, { ecmaVersion: 2022 }) as Node;
  type TableScope = { kind: 'filename' | 'css-marker'; index: string };
  const stack: { node: Node; table?: TableScope }[] = [{ node: ast }];
  const updated = new webpack.sources.ReplaceSource(source);
  while (stack.length) {
    const { node, table } = stack.pop()!;
    if (node.type === 'AssignmentExpression' && node.left?.type === 'MemberExpression' && !node.left.computed &&
        node.right?.type === 'ArrowFunctionExpression') {
      const property = node.left.property?.name;
      const owner = node.left.object;
      const index = node.right.params?.[0]?.name;
      if (index && (property === 'u' || property === 'miniCssF') && owner?.type === 'Identifier') {
        stack.push({ node: node.right, table: { kind: 'filename', index } });
        continue;
      }
      if (index && property === 'miniCss' && owner?.type === 'MemberExpression' && !owner.computed &&
          owner.property?.name === 'f' && owner.object?.type === 'Identifier') {
        stack.push({ node: node.right, table: { kind: 'css-marker', index } });
        continue;
      }
    }

    const object = node.type === 'MemberExpression' && node.computed && node.property?.name === table?.index
      ? node.object
      : table?.kind === 'css-marker' && node.type === 'VariableDeclarator' ? node.init : undefined;
    if (table && object?.type === 'ObjectExpression') {
      const literal = code.slice(object.start, object.end);
      const items = literal.slice(1, -1).split(',');
      const values = new Map<number, string>();
      const entry = table.kind === 'filename'
        ? /^(\d+(?:e\+?\d+)?):("[\w.-]+"|'[\w.-]+')$/i
        : /^(\d+(?:e\+?\d+)?):(1)$/i;
      for (const item of items) {
        const match = entry.exec(item);
        if (!match) break;
        const id = Number(match[1]);
        if (!Number.isSafeInteger(id) || id < 0 || id >= 20_000 || values.has(id)) break;
        values.set(id, match[2]);
      }
      if (values.size === items.length) {
        const slots = Math.max(...values.keys()) + 1;
        // Bound holey arrays and only apply a change that saves transfer bytes.
        if (values.size * 8 >= slots) {
          const array = `[${Array.from({ length: slots }, (_, id) => values.get(id) ?? '').join(',')}]`;
          if (gzipSync(array).byteLength < gzipSync(literal).byteLength) {
            updated.replace(object.start, object.end - 1, array);
          }
        }
      }
    }
    for (const child of Object.values(node)) {
      for (const value of Array.isArray(child) ? child : [child]) {
        if (value && typeof value.type === 'string') stack.push({ node: value, table });
      }
    }
  }
  return updated;
}

const recheckAvailableModulesAfterSplitChunks: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'RecheckAvailableModulesAfterSplitChunks';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      let needsRecheck = true;
      compilation.hooks.unseal.tap(name, () => {
        needsRecheck = true;
      });
      // SplitChunks runs at stage 10. A second optimizer pass lets Webpack remove modules
      // now available from the shared initial chunks of every parent in the same compilation.
      compilation.hooks.optimizeChunks.tap({ name, stage: 20 }, () => {
        const markdown = compilation.namedChunks.get(MARKDOWN_CHUNK_NAME);
        if (compiler.options.output.chunkFilename === ID_ASYNC_SCRIPT && markdown && !markdown.canBeInitial()) {
          markdown.filenameTemplate = NAMED_ASYNC_SCRIPT;
        }
        if (!needsRecheck) return undefined;
        needsRecheck = false;
        return true;
      });
    });
  },
};

class ShareFactoryChunks {
  private readonly includeInitial: boolean;

  constructor(includeInitial: boolean) {
    this.includeInitial = includeInitial;
  }

  apply(compiler: import('webpack').Compiler) {
    const name = 'ShareFactoryChunks';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      // SplitChunks may reuse a named chunk for unrelated consumers. Share any remaining
      // duplicate factories by their actual consumers after the availability pass.
      compilation.hooks.optimizeChunks.tap({ name, stage: 30 }, chunks => {
        const graph = compilation.chunkGraph;
        const chunkIndex = new Map([...chunks].map((chunk, index) => [chunk, index]));
        const embedInteractionChunks = new Set([
          ...WORKSHEET_FILTER_GROUPS, 'worksheet-share-dialog', 'worksheet-search-editor', 'conditional-dialog', 'form-tooltip',
        ]
          .flatMap(group => compilation.namedChunkGroups.get(group)?.chunks ?? []));
        const isColdConsumer = (chunk: import('webpack').Chunk) => chunk.canBeInitial() ||
          [...chunk.groupsIterable].some(group =>
            group.name === 'mobile-runtime' || (group.name !== undefined && EMBED_BUSINESS_GROUPS.has(group.name)) ||
            mobileRouteRequest(group) !== undefined,
          );
        const embedChunks = new Set([...compilation.entrypoints]
          .filter(([entry]) => isEmbedEntry(entry))
          .flatMap(([, group]) => group.chunks));
        for (const group of EMBED_BUSINESS_GROUPS) {
          for (const chunk of compilation.namedChunkGroups.get(group)?.chunks ?? []) embedChunks.add(chunk);
        }
        const embedFactories = new Set([...embedChunks].flatMap(chunk =>
          [...(graph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? [])],
        ));
        const embedInteractionFactories = new Set<import('webpack').Module>();
        for (const chunk of embedInteractionChunks) {
          for (const module of graph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
            if (embedFactories.has(module)) embedInteractionFactories.add(module);
          }
        }
        // Initial HTML and async routing each have their own dependency closure.
        // Embed interactions can repeat bootstrap factories across this boundary.
        const scopes = this.includeInitial ? ['embed-interaction', 'initial', 'async'] : ['async'];
        for (const scope of scopes) {
          const consumers = new Map<import('webpack').Module, import('webpack').Chunk[]>();
          for (const chunk of chunkIndex.keys()) {
            if (scope !== 'embed-interaction' && chunk.canBeInitial() !== (scope === 'initial')) continue;
            for (const module of graph.getChunkModulesIterableBySourceType(chunk, 'javascript') ?? []) {
              if (this.includeInitial && embedInteractionFactories.has(module) !== (scope === 'embed-interaction')) continue;
              const group = consumers.get(module);
              if (group) group.push(chunk);
              else consumers.set(module, [chunk]);
            }
          }
          const sharedByConsumers = new Map<string, import('webpack').Chunk>();
          for (const [module, originalChunks] of consumers) {
            if (originalChunks.length < 2) continue;
            const sourceTypes = module.getSourceTypes();
            // Asset modules emit a resource and a factory returning its URL.
            if (sourceTypes.size > 1 && !(sourceTypes.size === 2 && sourceTypes.has('asset'))) continue;
            if (originalChunks.some(chunk => graph.isEntryModuleInChunk(module, chunk))) continue;
            const keyChunks = scope === 'embed-interaction' ? originalChunks.filter(isColdConsumer) : originalChunks;
            const key = keyChunks.map(chunk => chunkIndex.get(chunk)).join(',');
            let shared = sharedByConsumers.get(key);
            if (!shared) {
              shared = compilation.addChunk();
              sharedByConsumers.set(key, shared);
            }
            for (const chunk of originalChunks) chunk.split(shared);
            for (const chunk of originalChunks) graph.disconnectChunkAndModule(chunk, module);
            graph.connectChunkAndModule(shared, module);
          }
        }
      });
    });
  }
}

const mergeChunksWithSameConsumers: import('webpack').WebpackPluginInstance = {
  apply(compiler) {
    const name = 'MergeChunksWithSameConsumers';
    compiler.hooks.thisCompilation.tap(name, compilation => {
      // ShareFactoryChunks (stage 30) may create new anonymous splits.
      compilation.hooks.optimizeChunks.tap({ name, stage: 40 }, chunks => {
        const graph = compilation.chunkGraph;
        const groupIds = new Map<import('webpack').ChunkGroup, number>();
        const representatives = new Map<string, import('webpack').Chunk>();
        for (const chunk of chunks) {
          if (chunk.name !== undefined || chunk.filenameTemplate !== undefined || chunk.preventIntegration ||
              chunk.canBeInitial() || chunk.hasRuntime() || graph.getNumberOfEntryModules(chunk)) continue;
          const modules = [...graph.getChunkModulesIterable(chunk)];
          if (!modules.length || modules.some(module => {
            const types = module.getSourceTypes();
            return types.size !== 1 || !types.has('javascript');
          })) continue;
          const consumers = [...chunk.groupsIterable].map(group => {
            if (!groupIds.has(group)) groupIds.set(group, groupIds.size);
            return groupIds.get(group)!;
          }).sort((left, right) => left - right);
          if (!consumers.length) continue;
          const key = consumers.join(',');
          const representative = representatives.get(key);
          if (!representative) representatives.set(key, chunk);
          else if (graph.canChunksBeIntegrated(representative, chunk)) {
            graph.integrateChunks(representative, chunk);
            compilation.chunks.delete(chunk);
          }
        }
      });
    });
  },
};

// Plugin configurations
const getPlugins = alonePath => {
  const plugins = [
    new webpack.DefinePlugin(BUILD_CONSTANTS),
    new WebpackBar(),
    new AssetsPlugin({
      filename: 'manifest.json',
      path: path.resolve(PATHS.build, `dist/${alonePath}`),
      prettyPrint: true,
      removeFullPathAutoPrefix: true,
    }),
    new MomentLocalesPlugin({
      localesToKeep: ['es-us', 'zh-cn', 'zh-tw', 'ja', 'th', 'ms'],
    }),
  ];

  if (ENV.isProduction || alonePath === 'singleExtractModules') {
    plugins.push(recheckAvailableModulesAfterSplitChunks);
  }
  if (ENV.isProduction) {
    const isMobileBuild = alonePath === 'singleExtractModules';
    plugins.push(
      new webpack.NormalModuleReplacementPlugin(/^@rc-component\/form$/, (resource: import('webpack').ResolveData) => {
        if (/[\\/]node_modules[\\/]antd[\\/]es[\\/]form[\\/]context\.js$/.test(resource.contextInfo.issuer)) {
          resource.request = '@rc-component/form/es/FormContext.js';
        }
      }),
      new webpack.NormalModuleReplacementPlugin(/^@rc-component\/color-picker$/, (resource: import('webpack').ResolveData) => {
        if (/[\\/]node_modules[\\/]antd[\\/]es[\\/]color-picker[\\/](?:color|util)\.js$/.test(resource.contextInfo.issuer)) {
          resource.request = '@rc-component/color-picker/es/color.js';
        }
      }),
    );
    plugins.push(new ShareFactoryChunks(isMobileBuild), mergeChunksWithSameConsumers);
    if (isMobileBuild) plugins.push(trackMobileChunkMembership, verifyMobileRouteChunks);
  }
  if (!alonePath && ENV.isProduction) plugins.push(trackDesktopInitialModules);

  if (ENV.isProduction) {
    plugins.push(
      normalizeUpstreamCss,
      initialEntryFiles,
      new MiniCssExtractPlugin({
        filename: '[id].[contenthash].css',
        chunkFilename: '[id].[contenthash].css',
        ignoreOrder: true,
      }),
    );
  } else {
    plugins.push(new CaseSensitivePathsPlugin());
  }

  if (!alonePath && ENV.isProduction && ENV.shouldUploadSentrySourcemap) {
    plugins.push(
      sentryWebpackPlugin({
        release: {
          name: `meihua_${ENV.version}`,
          inject: false,
          uploadLegacySourcemaps: [
            { paths: ['build'], ignore: ['node_modules', 'webpack.config.js'], urlPrefix: '~/meihua/' },
          ],
        },
        sourcemaps: {
          disable: true,
        },
      }),
      sentryWebpackPlugin({
        release: {
          name: `www_${ENV.version}`,
          inject: false,
          uploadLegacySourcemaps: [
            { paths: ['build'], ignore: ['node_modules', 'webpack.config.js'], urlPrefix: '~/www/' },
          ],
        },
        sourcemaps: {
          disable: true,
        },
      }),
    );
  }

  return plugins;
};

// Split chunks configuration
const createAsyncVendorCacheGroup = (name, test) => ({
  name,
  test,
  chunks: 'async',
  priority: 30,
  enforce: true,
  reuseExistingChunk: true,
});

const ASYNC_VENDOR_CACHE_GROUPS = {
  asyncVditor: createAsyncVendorCacheGroup('async-vditor', /[\\/]node_modules[\\/]@mdfe[\\/]vditor[\\/]/),
  // 三段都要：CM5 是 node_modules/codemirror，CM6 拆成了 @codemirror/* 与 @lezer/*（语法引擎）。
  // 漏掉后两段的后果是实测出来的：默认 splitChunks 是 chunks:'all' + node_modules 兜底组，
  // 会把动态 import 进来的 @codemirror/* 也捞进共享的 node_modules 入口 chunk，
  // 于是 index.html 等 8 个页面每次加载都白背 0.4MB 编辑器（4.54MB → 4.94MB），
  // 而它只服务一个后台页面。这个白名单就是拦这件事的。
  asyncCodeMirror: createAsyncVendorCacheGroup(
    'async-codemirror',
    // 名为 codemirror 的包（CM5）已随 TagTextarea 的迁移删掉，只剩 @codemirror/* 子包。
    /[\\/]node_modules[\\/](@codemirror[\\/][^\\/]+|@lezer[\\/][^\\/]+)[\\/]/,
  ),
  asyncCkeditor: createAsyncVendorCacheGroup('async-ckeditor', /[\\/]node_modules[\\/](@ckeditor[\\/]|ckeditor5[\\/])/),
  asyncMjml: createAsyncVendorCacheGroup(
    'async-mjml',
    /[\\/]node_modules[\\/](mjml-browser|mjml-core|mjml-[^\\/]+)[\\/]/,
  ),
  asyncMermaid: createAsyncVendorCacheGroup(
    'async-mermaid',
    /[\\/]node_modules[\\/](@mermaid-js[\\/][^\\/]+|mermaid|cytoscape|cytoscape-[^\\/]+|dagre-d3-es|roughjs|khroma|langium|chevrotain|chevrotain-allstar|@chevrotain[\\/][^\\/]+|vscode-languageserver|vscode-languageserver-protocol|vscode-languageserver-types|vscode-jsonrpc|vscode-uri)[\\/]/,
  ),
  asyncAntvChart: createAsyncVendorCacheGroup(
    'async-antv-chart',
    /[\\/]node_modules[\\/](@antv[\\/](g2|g2plot|component|g-base|g-canvas|g-svg|scale|util)[\\/])/,
  ),
  asyncAntvShared: createAsyncVendorCacheGroup(
    'async-antv-shared',
    /[\\/]node_modules[\\/](@antv[\\/](async-hook|dom-util|event-emitter|g-device-api|g-webgpu|g-webgpu-[^\\/]+|g-math|matrix-util|path-util)[\\/]|d3-color[\\/]|eventemitter3[\\/]|gl-matrix[\\/]|regl[\\/]|polygon-clipping[\\/]|viewport-mercator-project[\\/])/,
  ),
  asyncAntvMap: createAsyncVendorCacheGroup(
    'async-antv-map',
    /[\\/]node_modules[\\/](@amap[\\/]amap-jsapi-loader[\\/]|@antv[\\/](l7|l7-[^\\/]+|l7plot)[\\/]|@mapbox[\\/][^\\/]+[\\/]|@turf[\\/][^\\/]+[\\/]|earcut[\\/]|element-resize-detector[\\/]|geojson-vt[\\/]|mapbox-gl[\\/]|maplibre-gl[\\/]|pbf[\\/]|supercluster[\\/])/,
  ),
  asyncX6: createAsyncVendorCacheGroup('async-x6', /[\\/]node_modules[\\/](@antv[\\/]x6|@antv[\\/]x6-[^\\/]+)[\\/]/),
  asyncCalendar: createAsyncVendorCacheGroup(
    'async-calendar',
    /[\\/]node_modules[\\/](@fullcalendar[\\/]|@full-ui[\\/]headless-calendar[\\/]|temporal-polyfill[\\/])/,
  ),
  asyncGoogleMap: createAsyncVendorCacheGroup(
    'async-google-map',
    /[\\/]node_modules[\\/]@react-google-maps[\\/]api[\\/]/,
  ),
  asyncScanner: createAsyncVendorCacheGroup(
    'async-scanner',
    /[\\/]node_modules[\\/](@zxing[\\/]library|html5-qrcode|jsqr)[\\/]/,
  ),
  asyncPdf: createAsyncVendorCacheGroup('async-pdf', /[\\/]node_modules[\\/]jspdf[\\/]/),
  asyncLottie: createAsyncVendorCacheGroup('async-lottie', /[\\/]node_modules[\\/]lottie-web[\\/]/),
  asyncHtml2Canvas: createAsyncVendorCacheGroup('async-html2canvas', /[\\/]node_modules[\\/](html2canvas|dom-to-image)[\\/]/),
  asyncPrism: createAsyncVendorCacheGroup('async-prism', /[\\/]node_modules[\\/]prismjs[\\/]/),
  asyncBarcode: createAsyncVendorCacheGroup('async-barcode', /[\\/]node_modules[\\/]jsbarcode[\\/]/),
  asyncKatex: createAsyncVendorCacheGroup('async-katex', /[\\/]node_modules[\\/]katex[\\/]/),
};

const NO_SPLIT_PAGE_DIRS = [
  'workflow',
  'integration',
  'Mobile',
  'customPage',
  'Portal',
  'Admin',
  'AppSettings',
  'Statistics',
  'Print',
  'kc',
  'Role',
  'calendar',
  'widgetConfig',
  'FormSet',
  'task',
  'feed',
  'FormExtend',
  'globalSearch',
  'Group',
  'certification',
  'invoice',
  'Chatbot',
  'Personal',
  'plugin',
  'NewRecord',
  'UploadTemplateSheet',
];

const NO_SPLIT_PAGE_REGEXP = new RegExp(`[\\\\/]src[\\\\/]pages[\\\\/](${NO_SPLIT_PAGE_DIRS.join('|')})[\\\\/]`);
const DESKTOP_MODERN_MODULE_REGEXP = /[\\/]src[\\/]desktopModern[\\/]/;
const GUNTER_VIEW_IMPLEMENTATION_REGEXP =
  /[\\/]src[\\/]pages[\\/]worksheet[\\/]views[\\/]GunterView[\\/](?!(?:config|util|virtual)\.ts(?:[?|]|$))/;
const ON_DEMAND_WORKSHEET_PATTERNS = [
  /[\\/]worksheet[\\/]views[\\/](?:MapView|HierarchyMixView|HierarchyVerticalView)[\\/]/,
  /[\\/]worksheet[\\/]views[\\/](?:ResourceView|HierarchyView)[\\/](?!(?:config|util)\.ts(?:[?|]|$))/,
  /[\\/]worksheet[\\/]views[\\/]CustomWidgetView[\\/](?!valueBoundary\.ts(?:[?|]|$))/,
  /[\\/]worksheet[\\/]views[\\/]components[\\/]createRecord\.tsx(?:[?|]|$)/,
  /[\\/]worksheet[\\/]components[\\/]ChildTableDialog\.tsx(?:[?|]|$)/,
  /[\\/]worksheet[\\/]components[\\/]ViewItems[\\/]lottie[\\/]/,
  /[\\/]worksheet[\\/]components[\\/]DialogImportExcelCreate[\\/](?!(?:socketHandlers[\\/]|DialogUpload[\\/]UploadFile\.|SetImportExcelCreateWorksheetOrApp[\\/](?:WorksheetItem\.|index\.less)))/,
  /[\\/]worksheet[\\/]common[\\/]WorksheetBody[\\/]ImportDataFromExcel[\\/](?:index\.ts|ImportDataFromExcel\.tsx|ImportExcel[\\/]|ImportConfig[\\/]|ConfigControl[\\/])/,
  /[\\/]worksheet[\\/]common[\\/]PrintQrBarCode[\\/](?!(?:enum|genQrDataurl)\.ts(?:[?|]|$))/,
];
// These implementations can share async routes without joining any HTML's eager shared chunks.
const INTERACTION_ONLY_PATTERNS = [
  /[\\/]WorksheetRecordLog[\\/](?!enum\.ts(?:[?|]|$))[^\\/]/,
  /[\\/]PageHeader[\\/]components[\\/]GlobalSearch[\\/](?:index\.|paletteUtils\.)/,
  /[\\/]src[\\/]pages[\\/]globalSearch[\\/]utils\.ts(?:[?|]|$)/,
  /[\\/]node_modules[\\/](?:diff|signature_pad|jsencrypt)[\\/]/,
  /[\\/]node_modules[\\/]@mdfe[\\/]qrcode-base[\\/]/,
  /[\\/]src[\\/]utils[\\/]services[\\/]security[\\/]encryption\.ts(?:[?|]|$)/,
  /[\\/]src[\\/](?:components[\\/]ArchivedList|pages[\\/]worksheet[\\/]components[\\/]DatePickerSelect)[\\/]/,
  /[\\/]amap[\\/](?:MDMap\.tsx|components[\\/](?:CustomLocation|OperatorIcon)\.tsx)(?:[?|]|$)/,
  /[\\/]ming-ui[\\/]components[\\/]Signature\.tsx(?:[?|]|$)/,
  /[\\/]Mobile[\\/]ProcessRecord[\\/]FunctionTemplateModal[\\/]/,
  /[\\/]CityPicker[\\/](?:DesktopCityPickerPanel|MobileCityPciker)\.tsx(?:[?|]|$)/,
];
const DESKTOP_ASYNC_ANTD_REGEXP = /[\\/]node_modules[\\/]antd[\\/](?:es|lib)[\\/](?:table|steps|tree)[\\/]/;
const DESKTOP_ASYNC_ANTD_PAGINATION_REGEXP = /[\\/]node_modules[\\/]antd[\\/](?:es|lib)[\\/]pagination[\\/]/;
const SVG_JS_REGEXP = /[\\/]node_modules[\\/]svg\.js[\\/]/;
const IMMUTABLE_REGEXP = /[\\/]node_modules[\\/]immutable[\\/]/;
const GRID_LAYOUT_REGEXP = /[\\/]node_modules[\\/](?:react-grid-layout|react-draggable|react-resizable)[\\/]/;
const PMTILES_REGEXP = /[\\/]node_modules[\\/]pmtiles[\\/]/;
const ATTACHMENT_SHARE_REGEXP = /[\\/]src[\\/]components[\\/]shareAttachment[\\/]/;
const DESKTOP_ASYNC_VENDOR_PATTERNS = [
  DESKTOP_ASYNC_ANTD_REGEXP,
  DESKTOP_ASYNC_ANTD_PAGINATION_REGEXP,
  SVG_JS_REGEXP,
  IMMUTABLE_REGEXP,
  GRID_LAYOUT_REGEXP,
  PMTILES_REGEXP,
];
// markdown-it has its own nested entities version. Linkify and workflow steps also use linkify-it.
const SHARED_MARKDOWN_REGEXP =
  /(?:[\\/]node_modules[\\/](?:markdown-it|mdurl|punycode\.js)[\\/]|[\\/]src[\\/]components[\\/]Mingo[\\/]ChatBot[\\/]components[\\/]ReactRemarkable\.tsx(?:[?|]|$))/;
const MOTION_REGEXP = /[\\/]node_modules[\\/](?:motion|framer-motion|motion-dom|motion-utils)[\\/]/;
const MOBILE_RECORD_INTERACTION_REGEXP =
  /[\\/]src[\\/]pages[\\/]worksheet[\\/]common[\\/](?:newRecord[\\/](?:MobileNewRecord[\\/]|NewRecordContent\.tsx(?:[?|]|$))|recordInfo[\\/](?:RecordInfo(?:Wrapper)?\.tsx|RecordInfo\.less|recordInfoBoundary\.ts|RecordForm[\\/]Header\.tsx)(?:[?|]|$))/;
const APP_ICON_RECOMMENDER_REGEXP = /[\\/]src[\\/]utils[\\/]domain[\\/]app[\\/]appIconRecommender\.ts(?:$|[?|])/;
const ON_DEMAND_ASSISTANT_AND_CHAT_REGEXP =
  /[\\/]src[\\/](?:components[\\/](?:Agent[\\/]|Mingo[\\/](?:modules[\\/]|ChatBot[\\/]components[\\/]|HelpAgentChat\.tsx))|pages[\\/]chat[\\/](?:containers[\\/](?:ChatPanel(?:Session(?:Info)?|Header)?|MessageView)[\\/]|components[\\/]Inbox[\\/](?:index\.tsx|components[\\/])|lib[\\/]addressBook[\\/]))/;
const asyncAppIconRecommender = createAsyncVendorCacheGroup('async-app-icon-recommender', APP_ICON_RECOMMENDER_REGEXP);
const CORE_CSS_ENTRY_REGEXP =
  /(?:[\\/]node_modules[\\/]antd[\\/]dist[\\/]reset\.css|[\\/]src[\\/]common[\\/]mdcss[\\/](?:themes[\\/][^\\/]+\.less|basic\.css|iconfont[\\/]mdfont\.css|animate\.css))(?:\?|$|\|)/i;

const getModuleResourceCandidates = module => {
  const candidates = [];
  const addCandidate = value => {
    if (value) candidates.push(value);
  };

  addCandidate(module.resource);
  addCandidate(module.context);
  addCandidate(typeof module.nameForCondition === 'function' ? module.nameForCondition() : '');
  addCandidate(typeof module.identifier === 'function' ? module.identifier() : '');

  if (Array.isArray(module.modules)) {
    module.modules.forEach(innerModule => {
      candidates.push(...getModuleResourceCandidates(innerModule));
    });
  }

  return candidates;
};

const getModuleResource = module => getModuleResourceCandidates(module)[0] || '';

const isNodeModule = module => {
  const name =
    (typeof module.nameForCondition === 'function' ? module.nameForCondition() : '') || module.resource || '';
  return /[\\/]node_modules[\\/]/.test(name);
};

const isCoreCssEntryModule = module =>
  getModuleResourceCandidates(module).some(resource => CORE_CSS_ENTRY_REGEXP.test(resource));

const isNoSplitPageModule = module =>
  getModuleResourceCandidates(module).some(resource => NO_SPLIT_PAGE_REGEXP.test(resource));

const isDesktopModernModule = module =>
  getModuleResourceCandidates(module).some(resource => DESKTOP_MODERN_MODULE_REGEXP.test(resource));

const isAppIconRecommenderModule = module =>
  getModuleResourceCandidates(module).some(resource => APP_ICON_RECOMMENDER_REGEXP.test(resource));

// Redux still uses the shared Gantt configuration and date helpers synchronously.
const isGunterViewImplementation = module =>
  getModuleResourceCandidates(module).some(resource => GUNTER_VIEW_IMPLEMENTATION_REGEXP.test(resource));

const isDesktopAsyncVendorModule = module =>
  getModuleResourceCandidates(module).some(resource =>
    DESKTOP_ASYNC_VENDOR_PATTERNS.some(pattern => pattern.test(resource)),
  );

const isInteractionOnlyModule = module =>
  getModuleResourceCandidates(module).some(resource => INTERACTION_ONLY_PATTERNS.some(pattern => pattern.test(resource)));

const MOBILE_WORKSHEET_SUBDIRECTORY =
  /[\\/]src[\\/]pages[\\/]worksheet[\\/](?:components[\\/](?:RelateRecordTable|WorksheetTable)|common[\\/](?:BatchOperate|ExportSheet))[\\/]/;
const isMobileWorksheetModule = module =>
  getModuleResourceCandidates(module).some(resource => MOBILE_WORKSHEET_SUBDIRECTORY.test(resource));

type SplitChunkContext = { chunkGraph?: import('webpack').ChunkGraph };
const isDesktopInitialModule = (module, { chunkGraph }: SplitChunkContext = {}) =>
  !ENV.isProduction || !chunkGraph || (desktopInitialModules.get(chunkGraph)?.has(module) ?? false);
const isMobileInitialModule = (module, { chunkGraph }: SplitChunkContext = {}) =>
  !ENV.isProduction || !chunkGraph || (mobileChunkMembership.get(chunkGraph)?.initialModules.has(module) ?? false);
const isOtherEntryScript = (module, { chunkGraph }: SplitChunkContext = {}) => {
  const membership = chunkGraph && mobileChunkMembership.get(chunkGraph);
  return !!membership && !membership.usedByMobile.has(module) && /\.(?:[cm]?js|tsx?)(?:[?|]|$)/.test(getModuleResource(module));
};

const isOnDemandWorksheetModule = module => {
  // A module's directory alone cannot distinguish a dialog implementation from a shared helper.
  const resource = module.resource || module.nameForCondition?.() || module.identifier?.() || '';
  return ON_DEMAND_WORKSHEET_PATTERNS.some(pattern => pattern.test(resource));
};

// Shell assets belong to index.html, and app recommendations are fetched when needed.
const shouldSplitModule = module =>
  !isNoSplitPageModule(module) &&
  !isDesktopModernModule(module) &&
  !isAppIconRecommenderModule(module) &&
  !isGunterViewImplementation(module) &&
  !isDesktopAsyncVendorModule(module) &&
  !isOnDemandWorksheetModule(module) &&
  !isInteractionOnlyModule(module) &&
  // The desktop HTML loads common eagerly, even when all of a module's callers are lazy.
  !getModuleResourceCandidates(module).some(
    resource => ON_DEMAND_ASSISTANT_AND_CHAT_REGEXP.test(resource) || ATTACHMENT_SHARE_REGEXP.test(resource),
  );

const getSplitChunksConfig = alonePath => {
  const minChunks = ENV.isProduction ? 2 : 1;

  if (alonePath === 'single') return undefined;

  if (alonePath === 'singleExtractModules') {
    return {
      chunks: 'initial',
      minSize: 2000000,
      cacheGroups: {
        ...ASYNC_VENDOR_CACHE_GROUPS,
        asyncAppIconRecommender,
        sharedMarkdown: {
          ...createAsyncVendorCacheGroup(MARKDOWN_CHUNK_NAME, SHARED_MARKDOWN_REGEXP),
          // A synchronous consumer such as an embedded entry gets the same factories as an async AI route.
          chunks: 'all',
        },
        ...(ENV.isProduction ? {
          embedLangConfig: {
            name: 'embed-lang-config',
            // The HTML bootstraps globals and the embed independently in the same Webpack runtime.
            chunks: 'all' as const,
            test: /[\\/]src[\\/]common[\\/]langConfig\.ts$/,
            enforce: true,
            priority: 120,
          },
          asyncMotion: {
            ...createAsyncVendorCacheGroup('async-motion', MOTION_REGEXP),
            chunks: 'all' as const,
            name: false as const,
            priority: 90,
          },
          mobileRecordInteractions: {
            ...createAsyncVendorCacheGroup('mobile-record-interactions', MOBILE_RECORD_INTERACTION_REGEXP),
            chunks: 'all' as const,
            name: false as const,
            priority: 85,
          },
          otherEntryScripts: {
            chunks: 'initial' as const,
            name: false as const,
            minChunks: 2,
            minSize: 30000,
            test: isOtherEntryScript,
          },
          mobileWorksheet: {
            chunks: 'all' as const,
            name: false as const,
            priority: 55,
            minChunks: 2,
            minSize: 0,
            test: isMobileWorksheetModule,
          },
          mobileRoutes: {
            chunks: (chunk: import('webpack').Chunk) => originalMobileRouteChunks.has(chunk),
            name: (module: import('webpack').Module, chunks: import('webpack').Chunk[]) => {
              const mask = originalMobileRouteChunks.get(chunks[0])?.routeMasks.get(module);
              return mask === undefined ? false : `mobile-route-${mask}`;
            },
            priority: 110,
            enforce: true,
            minChunks: 1,
            minSize: 0,
            test: (module, { chunkGraph }: SplitChunkContext = {}) =>
              !!chunkGraph && (mobileChunkMembership.get(chunkGraph)?.routeMasks.has(module) ?? false),
          },
        } : {}),
        worksheet: {
          name: 'worksheet',
          minChunks,
          minSize: 30000,
          priority: 50,
          reuseExistingChunk: true,
          test: (module, context) =>
            isMobileInitialModule(module, context) &&
            !isInteractionOnlyModule(module) &&
            (!ENV.isProduction || (!isMobileWorksheetModule(module) && !isOtherEntryScript(module, context))) &&
            /[\\/]src[\\/]pages[\\/]worksheet[\\/]/.test(getModuleResource(module)),
        },
        common: {
          name: 'common',
          minChunks,
          priority: -10,
          reuseExistingChunk: true,
          minSize: 30000,
          // 排除 ENTRIES.css 的 5 个核心样式文件，避免 basic.css / mdfont.css 被拆到 common.css
          // 导致层叠顺序错落到 animate.css 之后。
          test: (module, context) =>
            isMobileInitialModule(module, context) &&
            !isCoreCssEntryModule(module) &&
            !isDesktopModernModule(module) &&
            !isAppIconRecommenderModule(module) &&
            !isInteractionOnlyModule(module) &&
            (!ENV.isProduction || (!isMobileWorksheetModule(module) && !isOtherEntryScript(module, context))),
        },
        node_modules: {
          minSize: 30000,
          name: 'node_modules',
          minChunks,
          test: (module, context) =>
            isMobileInitialModule(module, context) &&
            !isCoreCssEntryModule(module) &&
            !isInteractionOnlyModule(module) &&
            (!ENV.isProduction || !isOtherEntryScript(module, context)) &&
            isNodeModule(module),
        },
        default: false,
      },
    };
  }

  return {
    chunks: 'all',
    minSize: 2000000,
    cacheGroups: {
      ...ASYNC_VENDOR_CACHE_GROUPS,
      asyncAppIconRecommender,
      sharedMarkdown: createAsyncVendorCacheGroup(MARKDOWN_CHUNK_NAME, SHARED_MARKDOWN_REGEXP),
      asyncAntdTableSteps: {
        ...createAsyncVendorCacheGroup('async-antd-table-steps', DESKTOP_ASYNC_ANTD_REGEXP),
        name: false as const,
      },
      asyncAntdPagination: {
        ...createAsyncVendorCacheGroup('async-antd-pagination', DESKTOP_ASYNC_ANTD_PAGINATION_REGEXP),
        name: false as const,
      },
      asyncSvg: createAsyncVendorCacheGroup('async-svg', SVG_JS_REGEXP),
      asyncImmutable: createAsyncVendorCacheGroup('async-immutable', IMMUTABLE_REGEXP),
      asyncGridLayout: createAsyncVendorCacheGroup('async-grid-layout', GRID_LAYOUT_REGEXP),
      asyncPmtiles: createAsyncVendorCacheGroup('async-pmtiles', PMTILES_REGEXP),
      common: {
        name: 'common',
        minChunks,
        priority: -10,
        reuseExistingChunk: true,
        minSize: 30000,
        test: (module, context) => isDesktopInitialModule(module, context) && shouldSplitModule(module),
      },
      node_modules: {
        minSize: 30000,
        name: 'node_modules',
        minChunks,
        test: (module, context) =>
          isDesktopInitialModule(module, context) &&
          isNodeModule(module) && !isDesktopAsyncVendorModule(module) && !isInteractionOnlyModule(module),
      },
      worksheet: {
        name: ENV.isProduction ? false : 'worksheet',
        minChunks,
        minSize: 30000,
        priority: 50,
        reuseExistingChunk: true,
        test: (module, context) =>
          isDesktopInitialModule(module, context) &&
          shouldSplitModule(module) && /[\\/]src[\\/]pages[\\/]worksheet[\\/]/.test(getModuleResource(module)),
      },
      default: false,
    },
  };
};

// Output configuration
const getOutputConfig = alonePath => ({
  filename: ENV.isProduction ? '[name].[contenthash:8].entry.js' : '[name].dev.js',
  chunkFilename: ENV.isProduction
    ? alonePath ? NAMED_ASYNC_SCRIPT : ID_ASYNC_SCRIPT
    : '[name].dev.js',
  path: path.join(PATHS.build, `dist/${alonePath}/pack`.replace('//', '/')),
  sourceMapFilename: ENV.isProduction ? '[name].[contenthash].js.map' : '[name].js.map',
  pathinfo: false,
});

const getCacheConfig = alonePath => ({
  type: 'filesystem',
  name: getWebpackCacheName(PATHS.root, [
    ENV.isProduction ? 'production' : 'development',
    alonePath ? alonePath.replace(/[\\/]/g, '_') : 'main',
    ENV.shouldUploadSentrySourcemap ? 'sentry-upload' : 'sentry-no-upload',
  ]),
  cacheDirectory: getWebpackCacheDirectory(PATHS.root),
  buildDependencies: {
    config: [
      __filename,
      path.resolve(PATHS.root, 'CI/webpackCache.ts'),
      path.resolve(PATHS.root, 'CI/compactGeneratedApi.ts'),
      path.resolve(PATHS.root, '.babelrc'),
      path.resolve(PATHS.root, 'package.json'),
      path.resolve(PATHS.root, 'bun.lock'),
      path.resolve(PATHS.root, 'CI/publishConfig.ts'),
      path.resolve(PATHS.root, 'scripts/build.ts'),
    ],
  },
});

const getInfrastructureLoggingConfig = () => {
  if (ENV.isProduction) return undefined;

  return {
    level: 'error',
  };
};

// Main webpack configuration
module.exports = function (alonePath = '', pageEntries: Record<string, string> = {}) {
  return {
    entry: getEntries(alonePath, pageEntries),
    output: getOutputConfig(alonePath),
    mode: ENV.isProduction ? 'production' : 'development',
    cache: getCacheConfig(alonePath),
    module: {
      rules: getModuleRules(),
    },
    plugins: getPlugins(alonePath),
    // 产物体积棘轮。
    //
    // 【为什么不是关掉】webpack 默认预算是 244 KiB —— 那是给小站点定的，
    // 这个 72 入口的企业 SPA 每次构建都会超标一大片（实测 60 多条），
    // 全是永远修不掉的噪音，结果是所有人连带忽略真正的构建输出。
    // 但直接 `performance: false`（mingo-entry-widget 那个配置就是这么写的）
    // 又把这层网整个撤掉了。这里改成【卡在当前水位上的棘轮】：
    // 平时一声不响，谁把包做大了才报。
    //
    // 【只查 JS/CSS】图片/字体/音频的体积是内容决定的，不是解析成本，
    // 而这条提示本来就是冲着解析和传输去的。默认只排除了 .map，这里把它们一并排掉
    // —— 否则 60 多条里有 20 条是截图和音效，纯噪音。
    //
    // 【阈值怎么来的】2026-09-22 实测全部输出目录的最大值：
    // 单个 JS 6.63MB（singleExtractModules 的 1212 chunk）、入口合计 13.4MB
    // （README / index 这几个单页，它们把 worksheet + node_modules + common 全捆在一起）。
    // 各留约 12% 余量。调大之前请先问一句「是不是有东西不该进这个包」。
    //
    // 【量的时候别只看主站】一次 release 有三套输出目录：dist/pack（主站）、
    // dist/single/pack、dist/singleExtractModules/pack。最大的那个在第三套里，
    // 只量主站会把阈值定低 2MB，改完照样报警 —— 我就这么返工过一次。
    performance: {
      hints: 'warning',
      assetFilter: (assetFilename: string) => /\.(js|css)$/.test(assetFilename),
      maxAssetSize: 7.5 * 1024 * 1024,
      maxEntrypointSize: 15 * 1024 * 1024,
    },
    resolve: {
      alias: {
        // Babel 7 vendor output still requests helpers/esm/*, removed from runtime 8 exports.
        // Keep package resolution (and its import/default conditions) on the public helpers/* export.
        '@babel/runtime/helpers/esm/*': '@babel/runtime/helpers/*',
        // Node uses the CJS utility. In Webpack the components and the adapter must share the ESM utility.
        'antd-mobile/cjs/utils/unstable-render.js$': 'antd-mobile/es/utils/unstable-render.js',
        'rc-trigger/assets/index.css$': path.join(PATHS.src, 'common/mdcss/rc-trigger-popup.css'),
        worksheet: 'src/pages/worksheet',
        mobile: 'src/pages/Mobile',
        statistics: 'src/pages/Statistics',
      },
      modules: [PATHS.root, PATHS.src, 'node_modules'],
      // .ts/.tsx 放在 .js/.jsx 之前：改名迁移时旧 .js 已被删除，顺序对已迁移文件无影响；
      // 顺序只在「同名 .ts 与 .js 并存」时起作用，而并存的唯一来源是 codegen
      // (scripts/downloadApiZip.js 用 unzip -o 只覆盖不清理) 重新吐出旧 .js。
      // 此时让 .ts 优先命中，可避免「构建绿但跑的是过期 .js」这种最难发现的失败模式。
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
      // 必需项：仓库里有 771 处显式带后缀的 import（如 from './x.js'），改名后没有这条会
      // 直接 Module not found。注意 webpack 语义是「配了别名就只试别名列表」，所以列表里
      // 必须把原后缀本身也带上，否则所有普通 .js import 全部失效。
      extensionAlias: {
        // '.jsx' 必须也能落到 '.ts'：仓库里有 29 处 `from './style.jsx'` 一类的写法，
        // 而这些 style.jsx 并不含 JSX，AST 判定后会变成 .ts。少了 '.ts' 会直接 Module not found。
        '.js': ['.ts', '.tsx', '.js'],
        '.jsx': ['.ts', '.tsx', '.jsx'],
      },
    },
    optimization: {
      ...(ENV.isProduction || alonePath === 'singleExtractModules' ? { removeAvailableModules: true } : {}),
      ...(ENV.isProduction ? { mangleExports: 'size', moduleIds: 'size', chunkIds: 'size' } : {}),
      minimizer: [
        new EsbuildPlugin({
          target: 'chrome111',
          minify: true,
          legalComments: 'none',
        }),
        new CssMinimizerPlugin(),
        ...(ENV.isProduction ? [minifyDirectHtmlScripts(alonePath)] : []),
      ],
      runtimeChunk: 'single',
      splitChunks: getSplitChunksConfig(alonePath),
    },
    devtool: alonePath
      ? undefined
      : ENV.isProduction
        ? ENV.shouldUploadSentrySourcemap
          ? 'hidden-source-map'
          : false
        : 'eval',
    externals: { jquery: 'jQuery' },
    infrastructureLogging: getInfrastructureLoggingConfig(),
  };
};
