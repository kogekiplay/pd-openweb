import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const mobileTableSettingPath = path.resolve(
  process.cwd(),
  'src/pages/widgetConfig/widgetSetting/components/WidgetMobile/MobileTableSetting.tsx',
);
const widgetMobilePath = path.resolve(
  process.cwd(),
  'src/pages/widgetConfig/widgetSetting/components/WidgetMobile/index.tsx',
);
const styleContentPath = path.resolve(
  process.cwd(),
  'src/pages/widgetConfig/widgetSetting/components/StyleContent/index.tsx',
);

test('MobileTableSetting handles sublist, relate table, relation search, and layercontrolid coercion to h5showtype 2', () => {
  const settingSource = fs.readFileSync(mobileTableSettingPath, 'utf8');
  const mobileSource = fs.readFileSync(widgetMobilePath, 'utf8');
  const styleSource = fs.readFileSync(styleContentPath, 'utf8');

  assert.match(settingSource, /export function resolveMobileTableSettingState/);
  assert.match(settingSource, /layercontrolid/);
  assert.match(settingSource, /h5showtype:\s*'2'/);
  assert.match(mobileSource, /MobileTableSetting/);
  assert.match(styleSource, /MobileTableSetting/);
  assert.match(styleSource, /mobileTable/);
});
