const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const root = process.env['QUICK_FILTER_REPO'] || path.resolve(__dirname, '../../../../../..');
const localRequire = createRequire(path.join(root, 'package.json'));
const { transformFileSync, transformSync } = localRequire('./scripts/spec-harness.ts');
const parser = localRequire('@babel/parser');

interface TestCondition {
  controlId?: string;
  dataType?: number;
  filterType?: number;
  originalFilterType?: number;
  dateType?: number;
  dateRange?: number;
  dateRangeType?: number;
  value?: number | string;
  values?: string[];
  minValue?: number | string;
  maxValue?: number | string;
  advancedSetting?: { daterange?: string };
  dynamicSource?: { cid?: string; rcid?: string; staticValue?: string }[];
  metadata?: { name: string };
}
interface TestControl {
  controlId: string;
  type: number;
  sourceControlType?: number;
  enumDefault2?: number;
  options?: { key: string; value: string }[];
}
interface FilterModule {
  formatFilterValues(controlType: number, values?: string[]): unknown[];
  formatFilterValuesToServer(controlType: number, values?: unknown[]): string[];
  handleConditionsDefault(conditions: unknown[], controls: TestControl[]): TestCondition[];
}
const WIDGETS_TO_API_TYPE_ENUM = {
  USER_PICKER: 26,
  ORG_ROLE: 48,
  DEPARTMENT: 27,
  AREA_PROVINCE: 19,
  AREA_CITY: 23,
  AREA_COUNTY: 24,
  RELATE_SHEET: 29,
  CASCADER: 35,
  TEXT: 2,
  RICH_TEXT: 41,
  EMAIL: 5,
  MOBILE_PHONE: 3,
  CRED: 7,
  NUMBER: 6,
  MONEY: 8,
  FLAT_MENU: 9,
  MULTI_SELECT: 10,
  DROP_DOWN: 11,
  DATE: 15,
  DATE_TIME: 16,
  TIME: 46,
  SWITCH: 36,
  SHEET_FIELD: 30,
  SUBTOTAL: 37,
  SEARCH: 50,
  FORMULA_FUNC: 53,
};
const FILTER_CONDITION_TYPE = {
  BETWEEN: 11,
  DATE_BETWEEN: 31,
  DATEENUM: 17,
  NE: 6,
  EQ: 2,
};
const DATE_RANGE_TYPE = { MINUTE: 1, HOUR: 2, DAY: 3 };
let query: Record<string, string | string[] | null> = {};
const safeParse = (value: string, defaultValue: unknown = {}): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return defaultValue === 'array' ? [] : defaultValue;
  }
};
function requireEsm(file: string, stubs: Record<string, unknown> = {}): unknown {
  const target: { exports: unknown } = { exports: {} };
  const { code } = transformFileSync(file, {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  new Function('module', 'exports', 'require', 'safeParse', code)(
    target,
    target.exports,
    (request: string) => (Object.hasOwn(stubs, request) ? stubs[request] : localRequire(request)),
    safeParse,
  );
  return target.exports;
}
// Load the actual normalization/validation functions without importing unrelated UI dependencies.
const utilityFile = path.join(root, 'src/pages/worksheet/common/WorkSheetFilter/util.ts');
const utilitySource = fs.readFileSync(utilityFile, 'utf8');
const ast = parser.parse(utilitySource, {
  sourceType: 'module',
  plugins: ['typescript'],
});
const functionNames = ['redefineComplexControl', 'getType', 'validate'];
const functionSource = ast.program.body
  .filter(
    (node: { type: string; declaration?: { id?: { name?: string } } }) =>
      node.type === 'ExportNamedDeclaration' && functionNames.includes(node.declaration?.id?.name || ''),
  )
  .map((node: { declaration: { start: number; end: number } }) =>
    utilitySource.slice(node.declaration.start, node.declaration.end),
  )
  .join('\n');
const utilityCode = transformSync(functionSource, {
  filename: utilityFile,
  babelrc: false,
  plugins: [],
}).code;
const actualUtilities = new Function(
  '_',
  'WIDGETS_TO_API_TYPE_ENUM',
  'FILTER_CONDITION_TYPE',
  utilityCode + ';return { redefineComplexControl, getType, validate };',
)(localRequire('lodash'), WIDGETS_TO_API_TYPE_ENUM, FILTER_CONDITION_TYPE);
const source =
  process.env['QUICK_FILTER_SOURCE'] || path.join(root, 'src/pages/worksheet/common/Sheet/QuickFilter/utils.ts');
const sourceDir = path.dirname(source);
const boundaries = requireEsm(path.join(sourceDir, 'boundaries.ts'));
const { formatFilterValues, formatFilterValuesToServer, handleConditionsDefault } = requireEsm(source, {
  'pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM },
  'worksheet/common/WorkSheetFilter/enum': {
    DATE_RANGE_TYPE,
    FILTER_CONDITION_TYPE,
  },
  'src/pages/worksheet/common/WorkSheetFilter/util': actualUtilities,
  'src/utils/common': { getRequest: () => query },
  './boundaries': boundaries,
}) as FilterModule;

const referenceSource = process.env['QUICK_FILTER_REFERENCE'];
const reference = referenceSource
  ? (requireEsm(referenceSource, {
      'pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM },
      'worksheet/common/WorkSheetFilter/enum': { DATE_RANGE_TYPE, FILTER_CONDITION_TYPE },
      'src/pages/worksheet/common/WorkSheetFilter/util': actualUtilities,
      'src/utils/common': { getRequest: () => query },
    }) as FilterModule)
  : undefined;

const valueCases: [number, string, Record<string, unknown>][] = [
  [
    26,
    '{"id":"account-1","name":"张三","avatar":"avatar.png"}',
    { accountId: 'account-1', fullname: '张三', avatar: 'avatar.png' },
  ],
  [48, '{"id":"role-1","name":"经理"}', { organizeId: 'role-1', organizeName: '经理' }],
  [27, '{"id":"department-1","name":"开发部"}', { departmentId: 'department-1', departmentName: '开发部' }],
  [19, '{"id":"province-1","name":"安徽"}', { id: 'province-1', name: '安徽' }],
  [23, '{"id":"city-1","name":"合肥"}', { id: 'city-1', name: '合肥' }],
  [24, '{"id":"county-1","name":"蜀山"}', { id: 'county-1', name: '蜀山' }],
  [29, '{"id":"row-1","name":"记录一"}', { rowid: 'row-1', name: '记录一' }],
  [35, '{"id":"child-1","name":"级联一"}', { rowid: 'child-1', name: '级联一' }],
];
for (const [type, serialized, expected] of valueCases) {
  assert.deepEqual(formatFilterValues(type, [serialized]), [expected]);
  if (reference) {
    assert.deepEqual(
      formatFilterValues(type, [serialized, 'raw-id']),
      reference.formatFilterValues(type, [serialized, 'raw-id']),
    );
    assert.deepEqual(
      formatFilterValuesToServer(type, [expected, null, undefined]),
      reference.formatFilterValuesToServer(type, [expected, null, undefined]),
    );
  }
  assert.deepEqual(formatFilterValuesToServer(type, [expected, null, undefined]), [JSON.parse(serialized).id]);
  const rawIdValues = formatFilterValues(type, ['raw-id']);
  assert.deepEqual(formatFilterValuesToServer(type, rawIdValues), ['raw-id']);
}
const plain = ['文本', ''];
assert.equal(formatFilterValues(2, plain), plain, 'Plain string defaults retain the same array instance');
assert.deepEqual(formatFilterValuesToServer(2, ['文本', 123, undefined, '', false, null]), ['文本']);
assert.deepEqual(formatFilterValues(26), []);
assert.deepEqual(formatFilterValuesToServer(26), []);
assert.deepEqual(
  formatFilterValuesToServer(26, [{ accountId: 'account-1' }, {}, { accountId: 1 }, null]),
  ['account-1'],
  'Unidentified/non-string selections must not send undefined IDs',
);
assert.deepEqual(formatFilterValues(26, ['{"id":123,"name":false,"avatar":[]}']), [
  { accountId: undefined, fullname: undefined, avatar: undefined },
]);

function dynamicCondition(
  type: number,
  input: string,
  condition: TestCondition = {},
  controlChanges: Partial<TestControl> = {},
): TestCondition {
  query = { default: input };
  const source = {
    controlId: 'field',
    dataType: type,
    values: [],
    dynamicSource: [{ rcid: 'url', cid: 'default', staticValue: '' }],
    ...condition,
  };
  const controls = [{ controlId: 'field', type, ...controlChanges }];
  const result = handleConditionsDefault([source], controls)[0];
  if (!result) throw new Error('Expected default condition result');
  if (reference) assert.deepEqual(result, reference.handleConditionsDefault([source], controls)[0]);
  assert.deepEqual(source.values, [], 'Default parsing must not mutate saved configuration');
  return result;
}
for (const type of [2, 41, 5, 3, 7]) assert.deepEqual(dynamicCondition(type, '动态中文值').values, ['动态中文值']);
assert.equal(dynamicCondition(6, '12.5').value, 12.5);
assert.equal(dynamicCondition(8, '2', { filterType: 2 }).value, 2);
assert.deepEqual(
  [dynamicCondition(6, '1-3', { filterType: 11 }).minValue, dynamicCondition(6, '1-3', { filterType: 11 }).maxValue],
  [1, 3],
);
assert.equal(dynamicCondition(6, 'not-a-number').value, undefined);
for (const type of [9, 10, 11])
  assert.deepEqual(
    dynamicCondition(
      type,
      '第一,未配置,第二',
      {},
      {
        options: [
          { key: 'first', value: '第一' },
          { key: 'second', value: '第二' },
        ],
      },
    ).values,
    ['first', 'second'],
  );
assert.equal(dynamicCondition(15, '2026-10-09 13:42:53', { dateRangeType: 1 }).value, '2026-10-09 13:42');
assert.equal(dynamicCondition(16, '2026-10-09 13:42:53', { dateRangeType: 2 }).value, '2026-10-09 13');
assert.equal(dynamicCondition(15, '2026-10-09 13:42:53', { dateRangeType: 3 }).value, '2026-10-09');
assert.equal(dynamicCondition(15, '2026-10-09').dateRange, 18);
assert.equal(dynamicCondition(15, '2026-10-09').dateType, 15);
const times = dynamicCondition(46, '01:02:03-04:05:06');
assert.deepEqual([times.minValue, times.maxValue, times.filterType, times.dateRange], ['01:02:03', '04:05:06', 31, 18]);
for (const input of ['true', '1']) assert.equal(dynamicCondition(36, input).filterType, 2);
for (const input of ['false', '0']) assert.equal(dynamicCondition(36, input).filterType, 6);
assert.equal(dynamicCondition(36, 'invalid').filterType, 0);
assert.equal(
  dynamicCondition(30, '42', {}, { sourceControlType: 6 }).value,
  42,
  'The actual complex-control normalizer must decide the URL value format',
);
const saved: TestCondition = {
  controlId: 'date',
  dataType: 15,
  filterType: 31,
  dateRange: 3,
  values: [],
  metadata: { name: 'kept' },
};
const dateDefault = handleConditionsDefault([saved], [{ controlId: 'date', type: 15 }])[0];
assert.deepEqual([dateDefault?.originalFilterType, dateDefault?.filterType], [31, 17]);
assert.equal(dateDefault?.metadata, saved.metadata, 'Unknown condition metadata is retained without deep mutation');
assert.equal(saved.filterType, 31);
assert.equal(
  handleConditionsDefault([{ ...saved, advancedSetting: { daterange: '[]' } }], [{ controlId: 'date', type: 15 }])[0]
    ?.filterType,
  31,
);
assert.equal(
  handleConditionsDefault([{ controlId: 'text', values: ['isEmpty'] }], [{ controlId: 'text', type: 2 }])[0]
    ?.filterType,
  7,
);
assert.equal(
  handleConditionsDefault([{ controlId: 'switch' }], [{ controlId: 'switch', type: 36 }])[0]?.value,
  1,
  'Default-less switches must not crash while inspecting missing values',
);
assert.deepEqual(handleConditionsDefault([null, [], 'bad', { values: [123] }, { dataType: '26' }], []), []);
query = { default: ['first', 'second'] };
assert.deepEqual(
  handleConditionsDefault(
    [
      {
        controlId: 'text',
        values: [],
        dynamicSource: [{ rcid: 'url', cid: 'default' }],
      },
    ],
    [{ controlId: 'text', type: 2 }],
  )[0]?.values,
  [],
  'Repeated URL params must not call split on an array',
);
assert.deepEqual(handleConditionsDefault([{ controlId: 'missing', dataType: 2, values: ['kept'] }], []), [
  { controlId: 'missing', dataType: 2, values: ['kept'] },
]);

const less = localRequire('less') as {
  render: (input: string, options?: { filename?: string }) => Promise<{ css: string }>;
};

function extractStyledBlock(filePath: string, constName: string): string {
  const src = fs.readFileSync(filePath, 'utf8');
  const match = new RegExp(`const ${constName} = styled\\.[^\\\`]+\\\`([\\s\\S]*?)\\\`;`).exec(src);
  assert.ok(match && match[1], `Missing styled block ${constName} in ${path.basename(filePath)}`);
  return match[1];
}

function extractCssRule(css: string, selector: string): string {
  const idx = css.indexOf(selector);
  assert.ok(idx >= 0, `Compiled CSS missing selector: ${selector}`);
  const open = css.indexOf('{', idx);
  assert.ok(open >= 0, `Compiled CSS missing '{' for selector: ${selector}`);
  const close = css.indexOf('}', open);
  assert.ok(close >= 0, `Compiled CSS missing '}' for selector: ${selector}`);
  return css.slice(open + 1, close);
}

const inputsDir = path.join(sourceDir, 'Inputs');
const textInputCon = extractStyledBlock(path.join(inputsDir, 'Text.tsx'), 'InputCon');
assert.match(textInputCon, /\.Input\s*\{[\s\S]*box-shadow:\s*none\s*!important;/);
assert.match(textInputCon, /\.Input\s*\{[\s\S]*outline:\s*none\s*!important;/);
assert.match(
  textInputCon,
  /&:focus,\s*&:focus-visible\s*\{[\s\S]*box-shadow:\s*none\s*!important;[\s\S]*outline:\s*none\s*!important;/,
);

const numberRangeCon = extractStyledBlock(path.join(inputsDir, 'Number.tsx'), 'RangeInputCon');
assert.match(numberRangeCon, /&:focus-within\s*\{\s*border-color:\s*var\(--color-primary\)\s*!important;\s*\}/);
const numberRangeInput = extractStyledBlock(path.join(inputsDir, 'Number.tsx'), 'RangeInput');
assert.match(numberRangeInput, /input\s*\{[\s\S]*box-shadow:\s*none\s*!important;/);
assert.match(numberRangeInput, /input\s*\{[\s\S]*outline:\s*none\s*!important;/);
assert.match(
  numberRangeInput,
  /&:focus,\s*&:focus-visible\s*\{[\s\S]*box-shadow:\s*none\s*!important;[\s\S]*outline:\s*none\s*!important;/,
);

const dateTimeCon = extractStyledBlock(path.join(inputsDir, 'DateTime.tsx'), 'Con');
assert.doesNotMatch(dateTimeCon, /box-shadow:\s*none\s*;/, 'DateTime.tsx must not leave bare box-shadow: none;');
assert.match(dateTimeCon, /\.customFormControlBox,\s*\.customAntPicker\s*\{[\s\S]*box-shadow:\s*none\s*!important;/);
assert.match(dateTimeCon, /&\.ant-picker-focused[\s\S]*box-shadow:\s*none\s*!important;/);

const timeCon = extractStyledBlock(path.join(inputsDir, 'Time.tsx'), 'Con');
assert.doesNotMatch(timeCon, /box-shadow:\s*none\s*;/, 'Time.tsx must not leave bare box-shadow: none;');
assert.match(timeCon, /\.ant-picker\s*\{[\s\S]*box-shadow:\s*none\s*!important;/);
assert.match(timeCon, /&\.ant-picker-focused[\s\S]*box-shadow:\s*none\s*!important;/);

(async () => {
  const worksheetLessPath = path.join(root, 'src/desktopModern/styles/worksheet.less');
  const worksheetLess = fs.readFileSync(worksheetLessPath, 'utf8');
  const { css } = await less.render(worksheetLess, { filename: worksheetLessPath });
  const prefix = "html[data-pd-desktop='1'] .worksheetSheet .quickFilterWrap .content";

  const outlineConRule = extractCssRule(css, `${prefix} .outlineCon {`);
  assert.match(
    outlineConRule,
    /border-radius:\s*var\(--pd-radius-sm,\s*var\(--radius-sm\)\)\s+0\s+0\s+var\(--pd-radius-sm,\s*var\(--radius-sm\)\);/,
  );
  assert.match(outlineConRule, /box-shadow:\s*none;/);

  for (const selector of [
    `${prefix} .outlineCon .ant-input`,
    `${prefix} .outlineCon .ant-input:focus`,
    `${prefix} .outlineCon .ant-input:focus-visible`,
    `${prefix} .outlineCon .ant-input-outlined:focus`,
    `${prefix} .ant-picker.ant-picker-focused`,
    `${prefix} .customAntPicker.ant-picker-focused`,
  ]) {
    const rule = extractCssRule(css, selector);
    assert.match(rule, /box-shadow:\s*none\s*!important;/, `${selector} must suppress box-shadow`);
    assert.match(rule, /outline:\s*none\s*!important;/, `${selector} must suppress outline`);
  }

  console.log(
    'QuickFilter actual helper typed values, unknown boundaries, URL defaults, dates, complex controls and single-ring input styles passed',
  );
})();

// 挂载真实 Sheet 和 retryableComponent，只控制 chunk 的到达时间和浏览器报告的尺寸。
const { test }: typeof import('node:test') = localRequire('node:test');
const { Window }: typeof import('happy-dom') = localRequire('happy-dom');
process.env['NODE_ENV'] = 'development';
const React: typeof import('react') = localRequire('react');
const { createRoot }: typeof import('react-dom/client') = localRequire('react-dom/client');
const h = React.createElement;
const identity = (value: unknown) => value;
const noop = () => {};

function loadComponent<T>(file: string, mocks: Record<string, unknown> = {}): T {
  const { code } = transformFileSync(path.join(root, file), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  const exports = {};
  new Function('exports', 'require', '_l', code)(
    exports,
    (name: string) => {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (/^(?:\.|src\/|worksheet\/|ming-ui)/.test(name)) return () => null;
      return localRequire(name);
    },
    identity,
  );
  return Reflect.get(exports, 'default') as T;
}

async function mountLayout(t: import('node:test').TestContext) {
  const browser = new Window();
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    ResizeObserver: browser.ResizeObserver,
  });
  const host = browser.document.createElement('div');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await React.act(async () => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, render: (el: import('react').ReactElement) => React.act(async () => root.render(el)) };
}

test('快速筛选占位匹配实际行高、间距和独立操作行', async () => {
  const { css } = await less.render(fs.readFileSync(path.join(sourceDir, '../style.less'), 'utf8'));
  const rule = (name: string) => extractCssRule(css, '.worksheetSheet .quickFilterPlaceholder' + name + ' {');
  assert.match(css, /\.quickFilterPlaceholder\s*\{[^}]*padding-top: var\(--space-2\)/);
  assert.match(rule('Row'), /height: max\(32px, var\(--pd-control-height, 34px\)\)/);
  assert.match(rule('Row'), /margin-bottom: var\(--space-2\)/);
  assert.match(rule('Row.withOperate'), /margin-bottom: var\(--space-3\)/);
  assert.match(rule('Operate'), /height: var\(--pd-control-height, 32px\)/);
  assert.match(rule('Operate'), /margin-bottom: var\(--space-3\)/);
});

test('切换视图从初始化到关联字段、默认值和懒加载全部就绪时保持占位，真实高度按视图和布局复用', async t => {
  const { browser, host, render } = await mountLayout(t);
  let width = 1300;
  let resize = noop;
  Object.defineProperties(browser.HTMLElement.prototype, {
    clientWidth: { configurable: true, get: () => width },
    clientHeight: { configurable: true, get: () => (host.querySelector('.quickFilterWrap') ? 137 : 50) },
  });
  Reflect.set(
    browser,
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {
        resize = noop;
      }
    },
  );
  let requests = 0;
  type FilterModule = { default: import('react').ComponentType<{ filters: TestCondition[] }> };
  let resolveChunk: (module: FilterModule) => void = noop;
  const chunk = new Promise<FilterModule>(resolve => {
    resolveChunk = resolve;
  });
  const Sheet = loadComponent<import('react').ComponentType<Record<string, unknown>>>(
    'src/pages/worksheet/common/Sheet/Sheet.tsx',
    {
      'react-redux': { connect: () => identity },
      'src/utils/retryableComponent': loadComponent('src/utils/retryableComponent.tsx'),
      'ming-ui/components/ErrorBoundary': { wrap: identity },
      'worksheet/constants/enum': { VIEW_DISPLAY_TYPE: { sheet: '0' } },
      'worksheet/redux/actions/util.js': { canEditApp: noop, canEditData: noop },
      './SheetContext': React.createContext({}),
      'src/utils/app': { getTranslateInfo: () => ({}) },
      'src/utils/common': { emitter: { emit: noop } },
      'src/utils/filter': { needHideViewFilters: () => true },
      'src/pages/worksheet/views/CalendarView/util.js': { setSysWorkflowTimeControlFormat: identity },
      get './QuickFilter'() {
        requests++;
        return Object.assign(chunk, { __esModule: true });
      },
    },
  );
  const filters = Array.from({ length: 8 }, (_, i) => ({ controlId: String(i) }));
  const controls = filters.map(f => ({ ...f, type: 2 }));
  const defaults = filters.map(f => ({ ...f, value: 'default' }));
  const show = (viewId: string, fastFilters: object[], loading = false, ready = false, enablebtn = '0') =>
    render(
      h(Sheet, {
        viewId,
        views: [{ viewId, viewType: 0, fastFilters, advancedSetting: { enablebtn } }],
        controls,
        quickFilterWithDefault: ready ? defaults : [],
        worksheetInfo: { isRequestingRelationControls: loading },
        fireWhenViewLoaded: noop,
        updateGroupFilter: noop,
        updateQuickFilter: noop,
      }),
    );
  const placeholder = () => host.querySelector<import('happy-dom').HTMLDivElement>('.quickFilterPlaceholder');
  const check = (rows: number[], operate: 'same' | 'new' | 'none') => {
    assert.ok(placeholder());
    assert.deepEqual(
      [...host.querySelectorAll('.quickFilterPlaceholderRow')].map(row => row.childElementCount),
      rows,
    );
    assert.equal(!!host.querySelector('.quickFilterPlaceholderOperate'), operate === 'new');
    assert.equal(!!host.querySelector('.quickFilterPlaceholderRow.withOperate'), operate === 'same');
  };
  const expand = (value: boolean) => browser.localStorage.setItem('QUICK_FILTER_FULL_SHOW', String(value));
  await show('plain', [], true);
  assert.equal(placeholder(), null);
  expand(false);
  await show('A', filters);
  check([4], 'new');
  assert.equal(requests, 0, '无筛选和仅等待默认值时不加载');
  expand(true);
  await show('A', filters, true);
  check([4, 4], 'new');
  assert.equal(requests, 1, '字段请求期间并行预取');
  await show('A', filters, true, true);
  check([4, 4], 'new');
  await show('A', filters, false, true);
  check([4, 4], 'new');
  assert.equal(requests, 1, 'chunk 未到达时共用同一请求');
  assert.equal(placeholder()?.style.height, '', '骨架高度不可写入缓存');
  await React.act(async () =>
    resolveChunk({
      default: ({ filters }) => h('div', { className: 'quickFilterWrap' }, filters[0]?.value),
    }),
  );
  await React.act(async () => resize());
  assert.equal(placeholder(), null);
  assert.equal(host.querySelector('.quickFilterWrap')?.textContent, 'default');

  await show('B', filters.slice(0, 3), false, false, '1');
  check([3], 'same');
  assert.equal(host.querySelector('.quickFilterWrap'), null, '默认值未就绪时绝不挂载真实筛选');
  assert.equal(placeholder()?.style.height, '');
  await show('B', [filters[0], { ...filters[1], advancedSetting: { direction: '1' } }, filters[2]]);
  check([1, 1, 1], 'same');
  await show('B', [...filters.slice(0, 4), { controlId: 'deleted' }]);
  check([4], 'none');
  Reflect.set(browser, 'shareState', { shareId: 'public' });
  await show('B', [filters[0], ...[26, 27, 48].map(type => ({ control: { type } }))]);
  check([1], 'none');
  await show('A', filters);
  assert.equal(placeholder()?.style.height, '137px');
  assert.equal(placeholder()?.style.overflow, 'hidden');
  expand(false);
  await show('A', filters);
  check([4], 'new');
  assert.equal(placeholder()?.style.height, '');
  expand(true);
  for (const [newWidth, columns] of [
    [1220, 3],
    [1000, 2],
    [500, 1],
  ]) {
    width = newWidth;
    await React.act(async () => resize());
    check(
      Array.from({ length: Math.ceil(8 / columns) }, (_, i) => Math.min(columns, 8 - i * columns)),
      8 % columns === 0 ? 'new' : 'same',
    );
    assert.equal(placeholder()?.style.height, '');
  }
});

test('AutoSize 在父级布局 effect 前测量尺寸，受控尺寸不重复测量', async t => {
  const { browser, host, render } = await mountLayout(t);
  Reflect.set(browser, 'sheetAutoSized', true);
  const order: string[] = [];
  Object.defineProperties(browser.HTMLElement.prototype, {
    clientWidth: {
      configurable: true,
      get: () => {
        order.push('width');
        return 1280;
      },
    },
    clientHeight: {
      configurable: true,
      get: () => {
        order.push('height');
        return 132;
      },
    },
  });
  type Size = { width: number; height: number };
  const autoSize = loadComponent<
    (
      c: import('react').ComponentType<Size>,
      options: { onlyWidth: boolean },
    ) => import('react').ComponentType<Partial<Size>>
  >('src/ming-ui/components/AutoSize.tsx');
  const Sized = autoSize(({ width, height }) => h('output', null, width + 'x' + height), { onlyWidth: true });
  function Parent() {
    React.useLayoutEffect(() => {
      order.push('parent layout');
    }, []);
    return h(Sized);
  }
  await render(h(Parent));
  assert.deepEqual(order, ['width', 'height', 'parent layout']);
  assert.equal(host.textContent, '1280x132');
  order.length = 0;
  await render(h(Sized, { width: 600, height: 40 }));
  assert.equal(host.textContent, '600x40');
  assert.deepEqual(order, []);
});
