import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('usecolumnstyle config and rendering chain are wired across widgetConfig, ChildTable, and RelateRecordTable', () => {
  const titleWrapSource = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/pages/widgetConfig/widgetSetting/components/WidgetStyle/component/TitleWrapConfig.tsx',
    ),
    'utf8',
  );
  const relateStyleSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/widgetConfig/widgetSetting/components/WidgetStyle/RelateStyle.tsx'),
    'utf8',
  );
  const subListStyleSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/widgetConfig/widgetSetting/components/WidgetStyle/SubListStyle.tsx'),
    'utf8',
  );
  const relateActionSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/worksheet/components/RelateRecordTable/redux/action.ts'),
    'utf8',
  );
  const relateTableSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/worksheet/components/RelateRecordTable/TableComp.tsx'),
    'utf8',
  );
  const childStoreSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/worksheet/components/ChildTable/redux/store.ts'),
    'utf8',
  );
  const childTableSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/worksheet/components/ChildTable/ChildTable.tsx'),
    'utf8',
  );

  assert.match(titleWrapSource, /usecolumnstyle/);
  assert.match(titleWrapSource, /detailworksheettype/);
  assert.match(relateStyleSource, /<TitleWrapConfig/);
  assert.match(subListStyleSource, /<TitleWrapConfig/);

  assert.match(relateActionSource, /getWorksheetViewById/);
  assert.match(relateActionSource, /skipWidths\s*=\s*false/);
  assert.match(relateActionSource, /if\s*\(!skipWidths && !isEmpty\(sheetColumnWidths\)\)/);

  assert.match(relateTableSource, /getSheetStylesOfRelateRecordTable/);
  assert.match(relateTableSource, /skipWidths:\s*useColumnStyle/);
  assert.match(relateTableSource, /columnStyles=\{columnStyles\}/);

  assert.match(childStoreSource, /getWorksheetViewById/);
  assert.match(childTableSource, /getSheetStylesOfRelateRecordTable/);
  assert.match(childTableSource, /if\s*\(!useColumnStyle && !_\.isEmpty\(tempSheetColumnWidths\)\)/);
  assert.match(childTableSource, /columnStyles=\{columnStyles\}/);
});
