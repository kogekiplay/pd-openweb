const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

type Navigation = {
  currentSheetRows: Array<{ rowid: string }>;
  recordId: string;
  rowId: string;
  onDeleteSuccess(): void;
};
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);
const exportsObject = {} as { default: (props: object) => { props: Navigation } };
new Function('require', 'exports', 'safeParse', compiled!)(
  (id: string) => (id === 'src/pages/worksheet/common/recordInfo/RecordInfoWrapper' ? () => null : require(id)),
  exportsObject,
  JSON.parse,
);

function render(gallery: object[], grouped: boolean, deleteRow = (_id: string, _key: string) => {}) {
  return exportsObject.default({
    base: { viewId: 'view' },
    worksheetInfo: {},
    galleryview: { gallery },
    views: [{ viewId: 'view', advancedSetting: { groupsetting: grouped } }],
    state: { recordId: 'current', rowKey: 'group' },
    onChangeState: () => {},
    deleteRow,
  }).props;
}

test('removed, empty and rowless groups preserve the current record with empty navigation', () => {
  for (const gallery of [[], [{ key: 'other' }], [{ key: 'group' }], [{ key: 'group', rows: [] }]]) {
    const detail = render(gallery, true);
    assert.deepEqual(detail.currentSheetRows, []);
    assert.equal(detail.recordId, 'current');
    assert.equal(detail.rowId, 'current');
  }
});

test('ungrouped rows pass through and selected groups keep previous and next row order', () => {
  const rows = ['prev', 'current', 'next'].map(rowid => ({ rowid }));
  assert.equal(render(rows, false).currentSheetRows, rows);
  const groups = [
    { key: 'other', rows: [] },
    { key: 'group', rows: rows.map(row => JSON.stringify(row)) },
  ];
  assert.deepEqual(render(groups, true).currentSheetRows, rows);
});

test('deleting the last row drops navigation without changing the active record identity', () => {
  const gallery = [{ key: 'group', rows: ['{"rowid":"current"}'] }];
  const deleted: Array<[string, string]> = [];
  const detail = render(gallery, true, (id, key) => {
    deleted.push([id, key]);
    gallery.pop();
  });
  assert.deepEqual(detail.currentSheetRows, [{ rowid: 'current' }]);
  detail.onDeleteSuccess();
  assert.deepEqual(deleted, [['current', 'group']]);
  assert.deepEqual(render(gallery, true).currentSheetRows, []);
  assert.equal(render(gallery, true).recordId, 'current');
});
