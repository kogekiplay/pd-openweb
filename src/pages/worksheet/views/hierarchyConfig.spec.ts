const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness =
  require('../../../../scripts/spec-harness.ts');

test('hierarchy defaults respect user timestamps while keeping other stored fields', () => {
  const local = new Map<string, string>();
  const writes: string[] = [];
  const code = transformFileSync(`${__dirname}/hierarchyConfig.ts`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'localStorage', 'safeParse', 'safeLocalStorageSetItem', code)(
    module, module.exports, require,
    { getItem: (key: string) => local.get(key) ?? null },
    (value: string | null) => value ? JSON.parse(value) : {},
    (key: string, value: string) => { writes.push(key); local.set(key, value); },
  );
  const { updateHierarchyConfigLevel } = module.exports as {
    updateHierarchyConfigLevel: (view: {
      viewId: string;
      advancedSetting?: { defaultlayertime: string; defaultlayer: string };
    }) => void;
  };
  const viewId = 'view-A';
  const key = `hierarchyConfig-${viewId}`;
  const view = (time: string, level = '2') => ({ viewId, advancedSetting: { defaultlayertime: time, defaultlayer: level } });
  updateHierarchyConfigLevel({ viewId });
  assert.deepEqual(writes, []);
  updateHierarchyConfigLevel(view('20'));
  assert.equal(local.get(key), '{"level":2}');

  local.set(key, '{"level":3,"zoom":0.5,"levelUpdateTime":30}');
  updateHierarchyConfigLevel(view('20'));
  updateHierarchyConfigLevel(view('30'));
  assert.deepEqual(writes, [key]);
  updateHierarchyConfigLevel(view('40'));
  updateHierarchyConfigLevel({ ...view('40', '0'), viewId: 'view-B' });
  assert.equal(local.get(key), '{"level":2,"zoom":0.5,"levelUpdateTime":30}');
  assert.equal(local.get('hierarchyConfig-view-B'), '{"level":0}');
  assert.deepEqual(writes, [key, key, 'hierarchyConfig-view-B']);

  const mobileEntry = readFileSync(`${__dirname}/../../Mobile/RecordList/index.tsx`, 'utf8');
  assert.match(mobileEntry, /from 'src\/pages\/worksheet\/views\/hierarchyConfig'/);
  assert.doesNotMatch(mobileEntry, /from 'src\/pages\/worksheet\/views'/);
});
