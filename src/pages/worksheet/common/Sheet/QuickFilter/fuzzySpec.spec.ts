const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { resolve }: typeof import('node:path') = require('node:path');
const {
  readSource,
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

// 纯函数应当无需界面翻译环境即可加载。只有真实筛选枚举需要 _l。
const { parseFuzzySpecValues, normalizeFuzzySpecCondition } = require('./fuzzySpec.ts');
Reflect.set(globalThis, '_l', (text: string) => text);
const { FILTER_CONDITION_TYPE } = require('../../WorkSheetFilter/enum.ts');
Reflect.deleteProperty(globalThis, '_l');
const { LIKE, EQ, START, END, TEXT_ALLCONTAIN } = FILTER_CONDITION_TYPE;
assert.equal(LIKE, 1);
assert.equal(TEXT_ALLCONTAIN, 29);

const valid: [string, string[]][] = [
  ['1.2*5.4', ['1.2', '*5.4']],
  [' 1.2 * 5.4 ', ['1.2', '*5.4']],
  ['1.2*5.4*3.0', ['1.2', '*5.4', '*3.0']],
  ['1.2×5.4', ['1.2', '×5.4']],
  ['1.2x5.4', ['1.2', 'x5.4']],
  ['1.2X5.4', ['1.2', 'X5.4']],
  ['1*5', ['1', '*5']],
  ['1.21*5.47', ['1.21', '*5.47']],
  [' 01.0 × 02X3.00\t* 4 ', ['01.0', '×02', 'X3.00', '*4']],
];

for (const [input, expected] of valid) {
  assert.deepEqual(parseFuzzySpecValues(input), expected, input);
}

const likeText = { dataType: 2, filterType: LIKE };

for (const input of [
  '5.4',
  '1.2*',
  '*5.4',
  'abc*def',
  '1.2**5.4',
  '1.2*5.4*',
  '1.2..3*5.4',
  '1.2*5.4 1.3*6.1',
  '1.2*5.4半硬',
  '1 2*5',
  '',
  '  ',
]) {
  assert.equal(parseFuzzySpecValues(input), null, input);
  assert.deepEqual(normalizeFuzzySpecCondition(likeText, [input]), { ...likeText, values: [input] });
}

const values = Object.freeze(['1.2*5.4']);

for (const dataType of [1, 2, 3, 4, 5, 7, 32, 33, 41]) {
  const condition = Object.freeze({
    dataType,
    filterType: LIKE,
    controlId: 'spec',
    advancedSetting: Object.freeze({ completematch: '0', ignorecase: '1' }),
    values,
  });
  const result = normalizeFuzzySpecCondition(condition, values);
  assert.notEqual(result, condition);
  assert.deepEqual(result, { ...condition, filterType: TEXT_ALLCONTAIN, values: ['1.2', '*5.4'] });
  assert.deepEqual(condition.values, ['1.2*5.4']);
}

for (const condition of [
  { ...likeText, advancedSetting: { completematch: '1' } },
  ...[EQ, START, END, TEXT_ALLCONTAIN, undefined].map(filterType => ({ ...likeText, filterType })),
  ...[6, 11, 30, 53, undefined].map(dataType => ({ ...likeText, dataType })),
]) {
  const result = normalizeFuzzySpecCondition(condition, values);
  assert.notEqual(result, condition);
  assert.deepEqual(result, { ...condition, values });
  assert.equal(result.values, values);
}

for (const input of [[], [123], [null], ['1.2*5.4', '1.3*6.1']]) {
  const result = normalizeFuzzySpecCondition({ ...likeText, values }, Object.freeze(input));
  assert.deepEqual(result, { ...likeText, values: input });
}

function matches(query: string, cell: string) {
  const { filterType, values: tokens } = normalizeFuzzySpecCondition(likeText, [query]);
  assert.equal(filterType, TEXT_ALLCONTAIN);
  return tokens.every((token: string) => cell.includes(token));
}

const cells = ['1.21*5.47', '1.23*5.40', '1.28*5.40', '1.22*4.55', '1.38*5.47', '1.21*15.47'];
assert.deepEqual(
  cells.filter(cell => matches('1.2*5.4', cell)),
  ['1.21*5.47', '1.23*5.40', '1.28*5.40'],
);
assert.ok(matches('1.1*7.7', '1.07*7.67/1.12*7.75'));
assert.ok(matches('1.0*10.4', '1.00*10.40半硬'));

const mobileDir = resolve(__dirname, '../../../../Mobile/RecordList/QuickFilter');

for (const source of [readSource(__dirname, 'Conditions.tsx'), readSource(mobileDir, 'index.tsx')]) {
  assert.match(source, /return normalizeFuzzySpecCondition\(c, values\)/);
}

// 执行 H5 的真实 handleSearch，检查进入校验与格式化前的条件。
const searchCode = transformFileSync(mobileDir + '/Search.tsx')?.code;
assert.ok(searchCode);
const stubs: Record<string, unknown> = {
  'react-redux': { connect: () => (component: unknown) => component },
  '@rc-component/trigger': {},
  'styled-components': { div: () => 'div' },
  'ming-ui': {},
  'mobile/RecordList/redux/actions': {},
  'mobile/RecordList/QuickFilter/utils': {
    conditionAdapter: (condition: unknown) => condition,
    formatQuickFilter: (filters: unknown) => filters,
  },
  './utils': { validate: () => true },
  './index.less': {},
};
const Search = new Function('exports', 'require', searchCode + '\nreturn exports.default;')({}, (id: string) =>
  Object.hasOwn(stubs, id) ? stubs[id] : require(id),
);

function search(quickFilterKeyWords: string, filter: object) {
  let result: unknown;
  const component = new Search({
    filters: { quickFilterKeyWords },
    textFilters: [filter],
    updateQuickFilter: ([condition]: unknown[]) => (result = condition),
  });
  component.handleSearch();
  return result;
}

const control = { type: 2 };
assert.deepEqual(search(' 1.2 * 5.4 ', { control }), {
  control,
  dataType: 2,
  filterType: TEXT_ALLCONTAIN,
  spliceType: 1,
  values: ['1.2', '*5.4'],
});
const exact = { ...likeText, advancedSetting: { completematch: '1' } };
assert.deepEqual(search(' 1.2 * 5.4 ', exact), { ...exact, spliceType: 1, values: ['1.2 * 5.4'] });
const numeric = { dataType: 6, control, filterType: LIKE };
assert.deepEqual(search('1.2*5.4', numeric), { ...numeric, spliceType: 1, values: ['1.2*5.4'] });

for (const [input, filterType] of [
  ['', LIKE],
  ['abc  def', LIKE],
  ['1.2*5.4 1.3*6.1', LIKE],
  ['1.2 * 5.4', EQ],
  ['1.2 * 5.4', TEXT_ALLCONTAIN],
] as const) {
  const filter = { dataType: 2, filterType, spliceType: 2 };
  assert.deepEqual(search(input, filter), { ...filter, values: input.split(' ') });
}

console.log('QuickFilter fuzzy spec tests passed');
