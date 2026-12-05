interface RowFixture { rowid: string; title: string }
interface ControlFixture {
  controlId: string;
  type: number;
  controlName: string;
  fieldPermission?: string;
  value?: string;
  advancedSetting?: Record<string, string>;
}
type CreateReader = (controls: ControlFixture[], master: ControlFixture[]) => (
  rows: RowFixture[], permissions: Record<string, string>, settings: Record<string, Record<string, string>>,
) => Record<number, ControlFixture[] | undefined>;

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { createRowFormDataReader }: { createRowFormDataReader: CreateReader } = require('./rowFormData.ts');
let reads = 0;
const rows: RowFixture[] = Array.from({ length: 10000 }, (_, index) => ({
  rowid: String(index),
  get title() {
    reads++;
    return `row ${index}`;
  },
}));
const control: ControlFixture = { controlId: 'title', type: 2, controlName: 'Title', fieldPermission: '11' };
const master: ControlFixture = { controlId: 'master', type: 2, controlName: 'Master', value: 'parent' };
const read = createRowFormDataReader([control], [master]);
const previous = read(rows, {}, {});
assert.equal(reads, 0);
assert.equal(previous[120]?.[0]?.value, 'row 120');
assert.equal(previous[120]?.[1], master);
assert.equal(previous[121]?.[0]?.value, 'row 121');
assert.equal(previous[120], previous[120]);
assert.equal(reads, 2);
assert.equal(previous[10000], undefined);

const edit = rows.slice();
edit[120] = {
  rowid: '120',
  get title() {
    reads++;
    return 'edited';
  },
};
const current = read(edit, { '120-title': '10' }, { '120-title': { readonly: '1' } });
assert.equal(current[120]?.[0]?.value, 'edited');
assert.equal(current[120]?.[0]?.fieldPermission, '10');
assert.deepEqual(current[120]?.[0]?.advancedSetting, { readonly: '1' });
assert.equal(current[121], previous[121]);
assert.equal(reads, 3, 'A single edit must rebuild only the changed row');
