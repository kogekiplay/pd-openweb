const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const os: typeof import('node:os') = require('node:os');
const webpack: typeof import('webpack') = require('webpack');

process.env['NODE_ENV'] = 'production';
const make: (kind?: string) => import('webpack').Configuration = require('./webpack.config.ts');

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
  chunks?: string;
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
assert.equal(groups['mobileColdRoutes']!.priority, 80);
assert.equal(groups['mobileColdRoutes']!.chunks, 'async');
assert.equal(groups['mobileColdRoutes']!.minChunks, 2);
assert.equal(groups['otherEntryScripts']!.chunks, 'all');
assert.equal(groups['otherEntryScripts']!.name, false);
assert.equal(groups['otherEntryScripts']!.minChunks, 2);
assert.equal(groups['otherEntryScripts']!.minSize, 30000);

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
    write(sharedModule, `module.exports = ${JSON.stringify('x'.repeat(31000))};`);
    write('entry.js', `
      globalThis.assets = [require('./src/common/mdcss/newfileIcons/file.png'), require('./src/common/mdcss/other/small.png')];
      globalThis.shared = require('./${sharedModule}');
    `);
    write('other-consumer.js', `globalThis.shared = require('./${sharedModule}');`);
    write('standalone.js', 'globalThis.standalone = true;');
    const compiler = webpack({
      context: directory,
      mode: 'production',
      entry: { page: './entry.js', 'other-consumer': './other-consumer.js', standalone: './standalone.js' },
      output: { path: directory, filename: '[name].js' },
      module: { rules: imageRules ?? [] },
      optimization: { ...config.optimization, concatenateModules: false, minimize: false },
      plugins: config.plugins.filter(plugin => plugin && plugin.constructor === Object),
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
    const page = compilation.entrypoints.get('page');
    const consumer = compilation.entrypoints.get('other-consumer');
    const standalone = compilation.entrypoints.get('standalone');
    assert.ok(page && consumer && standalone);
    const shared = page.chunks.find(chunk =>
      [...compilation.chunkGraph.getChunkModulesIterable(chunk)].some(module => module.identifier().endsWith(sharedModule)),
    );
    assert.ok(shared && !shared.name);
    assert.ok(consumer.chunks.includes(shared));
    assert.ok(!standalone.chunks.includes(shared));
    const asset = compilation.getAssets().find(item => /^static\/file\..+\.png$/.test(item.name));
    assert.ok(asset);
    assert.deepEqual(fs.readFileSync(path.join(directory, asset.name)), icon);
    assert.ok(!compilation.getAssets().some(item => /^static\/small\./.test(item.name)));
    const entryFiles = JSON.parse(fs.readFileSync(path.join(directory, 'initial-entry-files.json'), 'utf8'));
    assert.deepEqual(entryFiles.page, page.getFiles());
    assert.deepEqual(entryFiles.standalone, standalone.getFiles());
    assert.ok(entryFiles.page.every((file: string) => file.endsWith('.js')));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

verifyDesktopEntryAndFileIcons().then(() => {
  console.log('Interaction boundaries, consumer-specific desktop chunks and external file icons verified');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
