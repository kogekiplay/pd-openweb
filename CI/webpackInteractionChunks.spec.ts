const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const webpack: typeof import('webpack') = require('webpack');

process.env['NODE_ENV'] = 'production';
const make: (kind?: string, entries?: Record<string, string>) => import('webpack').Configuration = require('./webpack.config.ts');

const protectedPaths = [
  'src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.tsx',
  'src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogDialog.tsx',
  'src/pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogSubTable.tsx',
  'src/pages/PageHeader/components/GlobalSearch/index.tsx',
  'src/pages/globalSearch/utils.ts',
  'src/ming-ui/components/CityPicker/DesktopCityPickerPanel.tsx',
  'src/ming-ui/components/CityPicker/MobileCityPciker.tsx',
  'src/ming-ui/components/amap/MDMap.tsx',
  'src/ming-ui/components/amap/components/OperatorIcon.tsx',
  'src/ming-ui/components/Signature.tsx',
  'src/pages/Mobile/ProcessRecord/FunctionTemplateModal/index.tsx',
  'node_modules/diff/libesm/diff/character.js',
  'node_modules/@mdfe/qrcode-base/qrcode.min.js',
  'node_modules/jsencrypt/lib/index.js',
  'src/utils/services/security/encryption.ts',
  'src/components/ArchivedList/index.tsx',
  'src/pages/worksheet/components/DatePickerSelect/index.tsx',
  'node_modules/signature_pad/dist/signature_pad.js',
];

type Resource = { resource: string };
type CacheGroup = {
  test: (module: Resource) => boolean;
  name?: false | string;
  priority?: number;
  chunks?: string | ((chunk: import('webpack').Chunk) => boolean);
  enforce?: boolean;
  minChunks?: number;
  minSize?: number;
};
for (const kind of ['', 'singleExtractModules']) {
  const groups = (make(kind).optimization?.splitChunks as unknown as { cacheGroups: Record<string, CacheGroup> }).cacheGroups;
  for (const group of ['worksheet', 'common', 'node_modules']) {
    const { test } = groups[group]!;
    for (const file of protectedPaths) {
      assert.equal(test({ resource: path.resolve(file) }), false, `${kind || 'desktop'} ${group} ${file}`);
    }
  }
  assert.equal(groups['worksheet']!.test({ resource: path.resolve('src/pages/worksheet/components/WorksheetRecordLog/enum.ts') }), true);
  assert.equal(groups['common']!.test({ resource: path.resolve('src/pages/PageHeader/components/GlobalSearch/launch.ts') }), true);
  assert.equal(groups['node_modules']!.test({ resource: path.resolve('node_modules/lodash/lodash.js') }), true);
}

assert.deepEqual((make('singleExtractModules', { 'mobile-a': './mobile', other: './other' }).entry as import('webpack').EntryObject)['mobile-a'], {
  import: './mobile',
  dependOn: 'globals',
});

const mobileSplitChunks = make('singleExtractModules').optimization?.splitChunks;
assert.ok(mobileSplitChunks);
const groups = mobileSplitChunks.cacheGroups as unknown as Record<string, CacheGroup>;
for (const directory of ['components/RelateRecordTable', 'components/WorksheetTable', 'common/BatchOperate', 'common/ExportSheet']) {
  const module = { resource: path.resolve('src/pages/worksheet', directory, 'index.ts') };
  assert.equal(groups['common']!.test(module), false, directory);
  assert.equal(groups['worksheet']!.test(module), false, directory);
  assert.equal(groups['mobileWorksheet']!.test(module), true, directory);
}
assert.equal(groups['mobileWorksheet']!.priority, 55);
assert.equal(groups['mobileRoutes']!.priority, 110);
assert.equal(typeof groups['mobileRoutes']!.chunks, 'function');
assert.equal(groups['mobileRoutes']!.minChunks, 1);
assert.equal(groups['mobileRoutes']!.minSize, 0);
assert.equal(groups['mobileRoutes']!.enforce, true);
assert.equal(groups['otherEntryScripts']!.chunks, 'initial');
assert.equal(groups['otherEntryScripts']!.name, false);
assert.equal(groups['otherEntryScripts']!.minChunks, 2);
assert.equal(groups['otherEntryScripts']!.minSize, 30000);
assert.equal(groups['asyncMotion']!.name, false);
assert.equal(groups['asyncMotion']!.chunks, 'all');
const motionTest = groups['asyncMotion']!.test as unknown as RegExp;
assert.ok(motionTest.test(path.resolve('node_modules/motion-dom/dist/es/index.mjs')));

const source = (file: string) => fs.readFileSync(path.resolve(__dirname, '..', 'src', file), 'utf8');
const boundaries = [
  ['pages/worksheet/components/DiscussLogFile/DiscussLogFile.tsx', /status === 2[\s\S]*<WorksheetRocordLog ref=\{this\.logRef\}/, 'WorksheetRocordLog'],
  ['pages/Mobile/Discuss/Logs/index.tsx', /<Suspense[\s\S]*<WorksheetRocordLog/, 'WorksheetRocordLog'],
  ['pages/Admin/logs/components/AppAndWorksheetLog/index.tsx', /showRecordLog && \([\s\S]*<WorksheetRecordLogDialog/, 'WorksheetRecordLogDialog'],
  ['pages/workflow/components/ExecDialog/components/StepItem/index.tsx', /showLogDialog && \([\s\S]*<WorksheetRecordLogDialog/, 'WorksheetRecordLogDialog'],
  ['pages/Mobile/App/index.tsx', /if \(type === 3\)[\s\S]*<Chatbot/, 'Chatbot'],
  ['pages/Mobile/App/index.tsx', /if \(md\.global\.Account\.isPortal\)[\s\S]*<PortalUserSet/, 'PortalUserSet'],
  ['pages/Portal/PortalMg.tsx', /currentSession\.iconType \?[\s\S]*<Inbox/, 'Inbox'],
  ['pages/Mobile/AppHome/components/Process/index.tsx', /previewRecord\.instanceId && \([\s\S]*<ProcessRecordInfo/, 'ProcessRecord'],
  ['pages/worksheet/components/CellControls/Location.tsx', /isediting && \([\s\S]*<MDMap/, 'MDMap'],
  ['ming-ui/components/CityPicker/index.tsx', /visible && !disabled \? \([\s\S]*<DesktopCityPickerPanel/, 'DesktopCityPickerPanel'],
  ['ming-ui/components/CityPicker/index.tsx', /mobileOpened && \([\s\S]*<MobileCityPicker/, 'MobileCityPciker'],
] as const;
for (const [file, conditional, module] of boundaries) {
  const code = source(file);
  assert.match(code, new RegExp(`lazy\\(\\(\\) => import\\('[^']*${module}'\\)`), file);
  assert.match(code, conditional, file);
}
const sheetHeader = source('pages/worksheet/common/Sheet/SheetHeader.tsx');
for (const control of ['Statistics', 'Discussion', 'WorkSheetFilter', 'ImportMenu', 'SheetMoreOperate', 'WorksheetDraft']) {
  assert.match(sheetHeader, new RegExp(`const ${control} = withRetryableImport`));
  assert.doesNotMatch(sheetHeader, new RegExp(`^import ${control} from`, 'm'));
}
assert.match(sheetHeader, /<ImportMenu\s+loadWhen=\{importVisible\}/);
assert.match(sheetHeader, /<Discussion\s+loadWhen=\{discussionVisible\}/);
assert.match(sheetHeader, /<Statistics\s+loadWhen=\{statisticsVisible\}/);
const views = source('pages/worksheet/views/index.tsx');
assert.match(views, /const TreeTableView = lazy/);
assert.match(views, /\[sheet\]: SheetView/);
assert.match(views, /treeTableView: TreeTableView/);

assert.match(source('pages/Mobile/Discuss/DiscussInfo.tsx'), /recordLogSwitch && pageType === 3 && \([\s\S]*<Logs/);
assert.match(source('pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.tsx'), /useImperativeHandle\(ref/);
assert.match(source('pages/worksheet/components/WorksheetRecordLog/component/WorksheetRecordLogSubList.tsx'), /lazy\(\(\) => import\('\.\/WorksheetRecordLogSubTable'\)\)/);
assert.match(source('pages/mobileLog/index.tsx'), /^import WorksheetRocordLog from /m);
for (const file of [
  'pages/PageHeader/AppCenterHeader/index.tsx',
  'pages/PageHeader/AppPkgHeader/AppDetail/index.tsx',
  'pages/chat/containers/ChatList/Toolbar/index.tsx',
  'pages/chat/containers/ChatList/Toolbar/RenderAddressBook.tsx',
]) {
  assert.match(source(file), /import launchGlobalSearch from '[^']*GlobalSearch\/launch'/, file);
  assert.match(source(file), /launchGlobalSearch\(\{/, file);
}
async function verifyDesktopEntryAndFileIcons() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'webpack-entry-icons-'));
  const write = (name: string, contents: Buffer | string) => {
    const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  };
  const icon = Buffer.from('png bytes for externalization fixture');
  const sharedModule = 'src/pages/worksheet/common/desktop-shared.js';
  const config = make('');
  const imageRules = config.module?.rules?.filter(rule =>
    rule && typeof rule === 'object' && rule.test instanceof RegExp && rule.test.test('.png'),
  );
  assert.equal(imageRules?.length, 1);
  assert.ok(config.optimization && config.plugins);
  try {
    write('src/common/mdcss/newfileIcons/file.png', icon);
    write('src/common/mdcss/other/small.png', icon);
    write('src/pages/chat/containers/ChatList/icons/chat_score.png', icon);
    const calendar = fs.readFileSync(path.resolve(__dirname, '../src/pages/chat/containers/ChatList/icons/chat_calendar.png'));
    write('src/pages/chat/containers/ChatList/icons/chat_calendar.png', calendar);
    write('src/pages/chat/containers/ChatList/icons/chat_other.png', icon);
    const font = fs.readFileSync(path.resolve(__dirname, '../src/components/emotion/emotion.ttf'));
    assert.equal(font.length, 2512);
    write('src/components/emotion/emotion.ttf', font);
    write(sharedModule, `module.exports = ${JSON.stringify('x'.repeat(31000))};`);
    write('node_modules/route-only/index.js', `module.exports = ${JSON.stringify('y'.repeat(31000))};`);
    write('entry.js', `
      globalThis.assets = [require('./src/common/mdcss/newfileIcons/file.png'), require('./src/common/mdcss/other/small.png'),
        require('./src/pages/chat/containers/ChatList/icons/chat_score.png'), require('./src/pages/chat/containers/ChatList/icons/chat_other.png'),
        require('./src/pages/chat/containers/ChatList/icons/chat_calendar.png'),
        require('./src/components/emotion/emotion.ttf')];
      globalThis.shared = require('./${sharedModule}');
      globalThis.openRoute = () => import('./route');
    `);
    write('other-consumer.js', `globalThis.shared = require('./${sharedModule}');`);
    write('standalone.js', `globalThis.standalone = require('route-only');`);
    write('route.js', `module.exports = require('route-only');`);
    const legacyCalendarFixture = { apply(compiler: import('webpack').Compiler) {
      compiler.hooks.thisCompilation.tap('LegacyCalendarFixture', compilation => {
        compilation.hooks.processAssets.tap({
          name: 'LegacyCalendarFixture',
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONS,
        }, () => compilation.emitAsset('legacy-calendar.css', new webpack.sources.RawSource(
          '.fc-classic-jmT{rotate:180deg}[dir=rtl] .fc-classic-jY6{rotate:none}' +
          '[dir=rtl] .fc-classic-asP{rotate:180deg}.business{rotate:180deg}',
        )));
      });
    } };
    const compiler = webpack({
      context: directory,
      mode: 'production',
      entry: { 'index-a': './entry.js', 'other-consumer': './other-consumer.js', standalone: './standalone.js' },
      output: { path: directory, filename: '[name].js' },
      module: { rules: imageRules ?? [] },
      optimization: { ...config.optimization, concatenateModules: false, minimize: false },
      plugins: [...config.plugins.filter(plugin => plugin && plugin.constructor === Object), legacyCalendarFixture],
    });
    assert.ok(compiler);
    const stats = await new Promise<import('webpack').Stats>((resolve, reject) => {
      compiler.run((error, result) => compiler.close(closeError => {
        if (error || closeError || !result) reject(error ?? closeError ?? new Error('Missing stats'));
        else resolve(result);
      }));
    });
    assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
    const { compilation } = stats;
    const page = compilation.entrypoints.get('index-a');
    const consumer = compilation.entrypoints.get('other-consumer');
    const standalone = compilation.entrypoints.get('standalone');
    assert.ok(page && consumer && standalone);
    const shared = page.chunks.find(chunk =>
      [...compilation.chunkGraph.getChunkModulesIterable(chunk)].some(module => module.identifier().endsWith(sharedModule)),
    );
    assert.ok(shared && !shared.name);
    assert.ok(consumer.chunks.includes(shared));
    assert.ok(!standalone.chunks.includes(shared));
    assert.ok([...compilation.chunks].some(chunk =>
      [...compilation.chunkGraph.getChunkModulesIterable(chunk)].some(module => module.identifier().includes('route-only')),
    ));
    assert.ok(page.chunks.every(chunk =>
      [...compilation.chunkGraph.getChunkModulesIterable(chunk)].every(module => !module.identifier().includes('route-only')),
    ));
    const asset = compilation.getAssets().find(item => /^static\/file\..+\.png$/.test(item.name));
    assert.ok(asset);
    assert.deepEqual(fs.readFileSync(path.join(directory, asset.name)), icon);
    assert.ok(!compilation.getAssets().some(item => /^static\/small\./.test(item.name)));
    assert.ok(!compilation.getAssets().some(item => /^static\/chat_other\./.test(item.name)));
    for (const [name, contents] of [['chat_score', icon], ['chat_calendar', calendar], ['emotion', font]] as const) {
      const emitted = compilation.getAssets().find(item => item.name.startsWith(`static/${name}.`));
      assert.ok(emitted);
      assert.deepEqual(fs.readFileSync(path.join(directory, emitted.name)), contents);
    }
    const entryFiles = JSON.parse(fs.readFileSync(path.join(directory, 'initial-entry-files.json'), 'utf8'));
    assert.deepEqual(entryFiles['index-a'], page.getFiles());
    assert.deepEqual(entryFiles.standalone, standalone.getFiles());
    assert.ok(entryFiles['index-a'].every((file: string) => file.endsWith('.js')));
    assert.equal(
      fs.readFileSync(path.join(directory, 'legacy-calendar.css'), 'utf8'),
      '.fc-classic-jmT{transform:rotate(180deg)}[dir=rtl] .fc-classic-jY6{transform:rotate(0deg)}' +
      '[dir=rtl] .fc-classic-asP{transform:rotate(180deg)}.business{rotate:180deg}',
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

async function verifyScopedMinify(kind: string, entry: string, directGroup?: string) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'webpack-entry-minify-'));
  const app = 'globalThis.run = function (number) { var hidden = number + 1; return hidden + hidden; };';
  const before = new Map<string, string>();
  const capture = {
    apply(compiler: import('webpack').Compiler) {
      compiler.hooks.thisCompilation.tap('CaptureEsbuildOutput', compilation => {
        compilation.hooks.processAssets.tap({
          name: 'CaptureEsbuildOutput',
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 0.5,
        }, () => {
          for (const asset of compilation.getAssets()) before.set(asset.name, asset.source.source().toString());
        });
      });
    },
  };
  try {
    fs.writeFileSync(path.join(directory, 'desktop.js'), app + (directGroup ? `globalThis.open = () => import(/* webpackChunkName: '${directGroup}' */ './direct');` : ''));
    if (directGroup) fs.writeFileSync(path.join(directory, 'direct.js'), app.replace('run', 'direct'));
    fs.writeFileSync(path.join(directory, 'other.js'), app.replace('run', 'other'));
    const compiler = webpack({
      context: directory,
      mode: 'production',
      devtool: 'hidden-source-map',
      entry: { [entry]: './desktop.js', other: './other.js' },
      output: { path: directory, filename: '[name].[contenthash:8].js' },
      optimization: make(kind).optimization,
      plugins: [capture],
    });
    assert.ok(compiler);
    const stats = await new Promise<import('webpack').Stats>((resolve, reject) => {
      compiler.run((error, result) => compiler.close(closeError => {
        if (error || closeError || !result) reject(error ?? closeError ?? new Error('Missing stats'));
        else resolve(result);
      }));
    });
    assert.equal(stats.hasErrors(), false, stats.toString({ all: false, errors: true }));
    const { compilation } = stats;
    const entryFile = (name: string) => {
      const filename = compilation.entrypoints.get(name)?.getEntrypointChunk().files.values().next().value;
      assert.ok(filename);
      return filename;
    };
    const run = entryFile(entry);
    const other = entryFile('other');
    const esbuild = [...before].find(([filename]) => filename.startsWith(`${entry}.`))?.[1];
    assert.ok(esbuild);
    const terser: typeof import('terser') = require('terser');
    const expected = await terser.minify(esbuild, { ecma: 2022, compress: { passes: 2 }, mangle: true });
    assert.equal(fs.readFileSync(path.join(directory, run), 'utf8'), expected.code);
    assert.equal(fs.readFileSync(path.join(directory, other), 'utf8'), [...before].find(([filename]) => filename.startsWith('other.'))?.[1]);
    const sourceMap = JSON.parse(fs.readFileSync(path.join(directory, `${run}.map`), 'utf8'));
    assert.ok(sourceMap.sources.some((name: string) => name.endsWith('/desktop.js')));
    assert.ok(sourceMap.sourcesContent.some((content: string) => content.includes(app)));
    if (directGroup) {
      const output = compilation.namedChunkGroups.get(directGroup)?.getFiles()[0];
      const original = [...before].find(([filename]) => filename.startsWith(`${directGroup}.`))?.[1];
      assert.ok(output && original);
      const minified = await terser.minify(original, { ecma: 2022, compress: { passes: 2 }, mangle: true });
      assert.equal(fs.readFileSync(path.join(directory, output), 'utf8'), minified.code);
    }
    assert.ok(sourceMap.mappings.length);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

Promise.all([
  verifyDesktopEntryAndFileIcons(),
  verifyScopedMinify('', 'index-a'),
  verifyScopedMinify('singleExtractModules', 'viewembed-a', 'viewembed-mobile-view'),
  verifyScopedMinify('singleExtractModules', 'mobileGunter-a', 'mobile-gunter-view'),
  verifyScopedMinify('singleExtractModules', 'nativeEmbedCustomWidget-a', 'native-embed-widget-container'),
]).then(() => {
  console.log('Interaction boundaries, scoped minification with source maps and external file icons verified');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
