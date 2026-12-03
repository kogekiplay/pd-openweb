import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { join }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const recommender: typeof import('../../../../utils/domain/app/appIconRecommender') = require('../../../../utils/domain/app/appIconRecommender.ts');

interface FixtureAppInfo {
  appName: string;
  icon: string;
  iconColor: string;
  lightColor?: string;
  userCustomizedVisual?: boolean;
}

type FixtureAction = (
  data: FixtureAppInfo,
  projectId?: string,
) => (
  dispatch: (action: { data: FixtureAppInfo }) => void,
  getState: () => { sheet: { excelCreateAppAndSheet: { appInfo: FixtureAppInfo } } },
) => Promise<void>;

function fixture(load: () => Promise<typeof recommender>) {
  const compiled = transformFileSync(join(__dirname, 'excelCreateAppAndSheet.ts'));
  assert.ok(compiled?.code);
  const pattern = /import\(['"]src\/utils\/domain\/app\/appIconRecommender['"]\)/;
  assert.match(compiled.code, pattern, 'Excel 推荐器应由写入事件按需加载');
  const moduleStub = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    'loadRecommendation',
    compiled.code.replace(pattern, 'loadRecommendation()'),
  )(
    (request: string) =>
      request === 'src/utils/project'
        ? { getThemeColors: () => [recommender.MODERN_CURATED_COLORS[0]?.color] }
        : require(request),
    moduleStub,
    moduleStub.exports,
    load,
  );
  const { updateAppInfo } = moduleStub.exports as { updateAppInfo: FixtureAction };
  let appInfo: FixtureAppInfo = { appName: '未命名应用', icon: '0_lego', iconColor: '' };
  return {
    current: () => appInfo,
    update: (changes: Partial<FixtureAppInfo>) =>
      updateAppInfo({ ...appInfo, ...changes }, 'org')(
        action => {
          appInfo = action.data;
        },
        () => ({ sheet: { excelCreateAppAndSheet: { appInfo } } }),
      ),
  };
}

test('Excel icon recommendation uses the latest name and respects manual edits', async () => {
  let resolveLoad: (value: typeof recommender) => void = () => {};
  const pending = new Promise<typeof recommender>(resolve => {
    resolveLoad = resolve;
  });
  const excel = fixture(() => pending);
  const first = excel.update({ appName: '设备运维' });
  const second = excel.update({ appName: '合同评审' });
  assert.equal(excel.current().appName, '合同评审');
  resolveLoad(recommender);
  await Promise.all([first, second]);
  assert.equal(excel.current().icon, recommender.recommendAppVisual('合同评审').icon);
  assert.equal(excel.current().iconColor, recommender.MODERN_CURATED_COLORS[0]?.color);

  const renamed = excel.update({ appName: '生产管理' });
  await excel.update({ icon: '0_lego' });
  await renamed;
  await excel.update({ appName: '生产看板' });
  assert.equal(excel.current().icon, '0_lego');
  assert.equal(excel.current().userCustomizedVisual, true);
});

test('Excel import keeps the initial icon if recommendation cannot load', async () => {
  const excel = fixture(() => Promise.reject(new Error('chunk unavailable')));
  await excel.update({ appName: '生产管理' });
  assert.equal(excel.current().appName, '生产管理');
  assert.equal(excel.current().icon, '0_lego');
});
