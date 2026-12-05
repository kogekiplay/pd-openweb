const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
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
type CacheGroup = { test: (module: Resource) => boolean };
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
console.log('Interaction chunks stay outside eager shared groups and launch behind feature conditions');
