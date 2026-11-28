const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'selection.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

interface App {
  appId: string;
  appName: string;
}
interface Sheet {
  workSheetId: string;
  workSheetName: string;
  app?: App;
}

const canSelectAppWorksheets = mod.exports['canSelectAppWorksheets'] as (ws: Sheet[] | undefined) => boolean;
const getAppSelectionState = mod.exports['getAppSelectionState'] as (
  ws: Sheet[] | undefined,
  selected: Sheet[],
) => { checked: boolean; indeterminate: boolean };
const toggleAppWorksheets = mod.exports['toggleAppWorksheets'] as (args: {
  worksheets: Sheet[];
  selectedWorksheets: Sheet[];
  app: App;
}) => Sheet[];
const toggleWorksheet = mod.exports['toggleWorksheet'] as (
  selected: Sheet[],
  ws: Sheet,
  app: App,
) => Sheet[];

const appA: App = { appId: 'a', appName: 'App A' };
const appB: App = { appId: 'b', appName: 'App B' };
const sheetsA: Sheet[] = [
  { workSheetId: 'a1', workSheetName: 'A1' },
  { workSheetId: 'a2', workSheetName: 'A2' },
];
const sheetsB: Sheet[] = [{ workSheetId: 'b1', workSheetName: 'B1' }];

// 1. Empty app disabled; unloaded app selectable to trigger lazy load
assert.equal(canSelectAppWorksheets(undefined), true);
assert.equal(canSelectAppWorksheets([]), false);
assert.equal(canSelectAppWorksheets(sheetsA), true);

// 2. Pre-select one child -> parent is indeterminate -> clicking parent deduplicates & selects full app
let selected = toggleWorksheet([], sheetsA[0]!, appA);
assert.deepEqual(getAppSelectionState(sheetsA, selected), { checked: false, indeterminate: true });

selected = toggleAppWorksheets({ worksheets: sheetsA, selectedWorksheets: selected, app: appA });
assert.deepEqual(
  selected.map(s => s.workSheetId),
  ['a1', 'a2'],
  'No duplicate worksheet IDs when parent is toggled after child selection',
);
assert.deepEqual(getAppSelectionState(sheetsA, selected), { checked: true, indeterminate: false });

// 3. Unselecting one child flips parent from checked -> indeterminate
selected = toggleWorksheet(selected, sheetsA[1]!, appA);
assert.deepEqual(getAppSelectionState(sheetsA, selected), { checked: false, indeterminate: true });

// 4. Toggling app B preserves app A selection
selected = toggleAppWorksheets({ worksheets: sheetsB, selectedWorksheets: selected, app: appB });
assert.deepEqual(
  selected.map(s => s.workSheetId),
  ['a1', 'b1'],
);

// 5. Clicking fully-selected app B deselects only app B
selected = toggleAppWorksheets({ worksheets: sheetsB, selectedWorksheets: selected, app: appB });
assert.deepEqual(
  selected.map(s => s.workSheetId),
  ['a1'],
);

console.log('dialogSelectWorksheet selection spec passed');
