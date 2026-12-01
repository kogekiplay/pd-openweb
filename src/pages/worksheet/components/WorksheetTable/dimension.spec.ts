import type { TableDimensionAdapter } from '../../../../common/theme/tableDensityContext';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const ts: typeof import('typescript') = require('typescript');

// Execute the actual size declarations in isolation from unrelated worksheet hooks and rendering.
const filename = join(__dirname, 'index.tsx');
const source = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
const table = source.statements.find(
  statement => ts.isFunctionDeclaration(statement) && statement.name?.text === 'WorksheetTable',
);
assert.ok(table && ts.isFunctionDeclaration(table) && table.body);
const statements = ['baseRowHeight', 'effectiveRowHeight', 'groupedRows', 'effectiveGetRowHeight'].map(name => {
  const statement = table.body.statements.find(
    node =>
      ts.isVariableStatement(node) &&
      node.declarationList.declarations.some(item => item.name.getText(source) === name),
  );
  assert.ok(statement, name);
  return statement.getText(source);
});

type GetHeight = (index: number) => number;
type UseCallback = (callback: GetHeight, deps: readonly unknown[]) => GetHeight;
interface Fixture {
  dimensionAdapter: TableDimensionAdapter | null;
  rowHeightEnum: number;
  rawRowHeight: number;
  rawGetRowHeight?: GetHeight;
  isGroupTableView: boolean;
  data: Array<{ rowid: string }>;
  subListFooterIndex: number;
}
const readHeight = new Function(
  'fixture',
  'useCallback',
  ts.transpileModule(
    `
  const { dimensionAdapter, rowHeightEnum, rawRowHeight, rawGetRowHeight, isGroupTableView, data, subListFooterIndex } = fixture;
  ${statements.join('\n')}
  return effectiveGetRowHeight;
`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText,
) as (fixture: Fixture, hook: UseCallback) => GetHeight;

function createCallbackMemo(): UseCallback {
  let previous: { callback: GetHeight; deps: readonly unknown[] } | undefined;
  return (callback, deps) => {
    if (!previous || !deps.every((value, index) => Object.is(value, previous.deps[index]))) {
      previous = { callback, deps };
    }
    return previous.callback;
  };
}

const fixture: Fixture = {
  dimensionAdapter: null,
  rowHeightEnum: 0,
  rawRowHeight: 34,
  isGroupTableView: true,
  data: [{ rowid: 'groupTitle' }, { rowid: 'record' }, { rowid: 'loadGroupMore' }],
  subListFooterIndex: -1,
};

for (const density of [32, 38, 44]) {
  const dimensionAdapter: TableDimensionAdapter = {
    densityKey: String(density),
    resolveRowHeight: (base, mode) => (mode === 0 ? density : base),
  };
  const hook = createCallbackMemo();
  const grouped = { ...fixture, dimensionAdapter };
  const compact = readHeight(grouped, hook);
  assert.deepEqual([compact(0), compact(1), compact(2)], [34, density, 34]);

  const regrouped = readHeight({ ...grouped, data: fixture.data.slice().reverse() }, hook);
  assert.notEqual(compact, regrouped, 'Changing grouped data refreshes the row-height callback');
  const ungrouped = { ...grouped, isGroupTableView: false };
  assert.equal(readHeight(ungrouped, hook), readHeight({ ...ungrouped, data: [] }, hook));

  for (const [enumIndex, rawRowHeight] of [62, 88, 142].entries()) {
    // SheetView provides a getter for multiline groups with a 34px title and base height for other rows.
    const rawGetRowHeight = (index: number) => (index === 0 ? 34 : rawRowHeight);
    const getHeight = readHeight({ ...grouped, rowHeightEnum: enumIndex + 1, rawRowHeight, rawGetRowHeight }, hook);
    assert.deepEqual([getHeight(0), getHeight(1), getHeight(2)], [34, rawRowHeight, rawRowHeight]);
  }
}

const classic = readHeight(fixture, createCallbackMemo());
assert.deepEqual([classic(0), classic(1), classic(2)], [34, 34, 34]);
console.log(
  'PASS WorksheetTable grouped rows: titles 34px across all densities, single rows 32/38/44px, multiline 62/88/142px',
);
