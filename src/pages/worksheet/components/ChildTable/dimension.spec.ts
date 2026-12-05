import type { TableDimensionAdapter } from '../../../../common/theme/tableDensityContext';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const ts: typeof import('typescript') = require('typescript');
const { createDesktopTableDimensionAdapter }: {
  createDesktopTableDimensionAdapter: (density: string) => TableDimensionAdapter;
} = require('../../../../desktopModern/tableDensity.ts');

const filename = join(__dirname, 'ChildTable.tsx');
const source = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
const component = source.statements.find(
  node => ts.isClassDeclaration(node) && node.name?.text === 'ChildTable',
);
assert.ok(component && ts.isClassDeclaration(component));
const consumer = component.members.find(node => node.name?.getText(source) === 'render');
assert.match(consumer?.getText(source) ?? '', /TableDimensionAdapterContext\.Consumer.*this\.renderWithDimensions/);
const recordContext = component.members.find(node => node.name?.getText(source) === 'contextType');
assert.match(recordContext?.getText(source) ?? '', /= RecordInfoContext/);

const render = component.members.find(node => node.name?.getText(source) === 'renderWithDimensions');
assert.ok(render && ts.isPropertyDeclaration(render) && render.initializer && ts.isArrowFunction(render.initializer));
const { body } = render.initializer;
assert.ok(ts.isBlock(body));
const renderStatements = body.statements;

function declaration(name: string) {
  const declaration = renderStatements.find(
    node => ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(source) === name),
  );
  assert.ok(declaration, name);
  return declaration.getText(source);
}

let tableElement: import('typescript').JsxSelfClosingElement | undefined;
function findTable(node: import('typescript').Node): void {
  if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === 'WorksheetTable') tableElement = node;
  ts.forEachChild(node, findTable);
}
findTable(body);
const table = tableElement;
assert.ok(table && ts.isJsxElement(table.parent));

function expression(element: typeof table | import('typescript').JsxOpeningElement, name: string) {
  const attr = element.attributes.properties.find(node => ts.isJsxAttribute(node) && node.name.getText(source) === name);
  assert.ok(attr && ts.isJsxAttribute(attr) && attr.initializer && ts.isJsxExpression(attr.initializer));
  return attr.initializer.expression?.getText(source);
}

const cap = renderStatements.find(
  node => ts.isIfStatement(node) && node.expression.getText(source) === 'isHeightCappedByMaxHeight',
);
assert.ok(cap);
const statements = [
  ...['fullShowTable', 'effectiveRowHeight', 'effectiveHeadHeight', 'tableHeight', 'isHeightCappedByMaxHeight'].map(declaration),
  cap.getText(source),
  ...['shouldSetHeightAsRowCount', 'tableFooterHeight', 'emptySearchHeight', 'tableContainerStyle'].map(declaration),
];
const tableProps = ['height', 'rowHeight', 'rowHeightEnum', 'setHeightAsRowCount', 'forceScrollOffset'];

interface Fixture {
  dimensionAdapter: TableDimensionAdapter | null;
  rowHeight: number;
  rowheight: number;
  headHeight: number;
  rowCount: number;
  maxShowRowCount: number;
  showSummary: boolean;
  maxHeight?: number;
  tableFooter?: { height: number };
  keywords?: string;
}
interface Sizing {
  style: { height?: number; minHeight?: number };
  table: {
    height: number;
    rowHeight: number;
    rowHeightEnum: number;
    setHeightAsRowCount: boolean;
    forceScrollOffset: false | { height: boolean };
  };
}

// Evaluate the actual height policy and the JSX props passed to the wrapper and table.
const readSizing = new Function('fixture', `
  const { dimensionAdapter, rowHeight, rowheight, headHeight, rowCount, maxShowRowCount,
    showSummary, maxHeight, tableFooter, keywords } = fixture;
  ${statements.join('\n')}
  return {
    style: ${expression(table.parent.openingElement, 'style')},
    table: { ${tableProps.map(prop => `${prop}: ${expression(table, prop)}`).join(', ')} },
  };
`) as (fixture: Fixture) => Sizing;

const fixture: Fixture = {
  dimensionAdapter: null, rowHeight: 34, rowheight: 0, headHeight: 34,
  rowCount: 49, maxShowRowCount: 50, showSummary: false,
};
for (const [density, rowHeight, headHeight] of [
  ['classic', 34, 34],
  ['default', 38, 36],
  ['comfortable', 44, 40],
  ['compact', 32, 32],
] as const) {
  const dimensionAdapter = density === 'classic' ? null : createDesktopTableDimensionAdapter(density);
  const size = { ...fixture, dimensionAdapter };
  const unbounded = readSizing(size);
  const fullHeight = 49 * rowHeight + headHeight;
  assert.equal(unbounded.table.height, fullHeight, density);
  assert.equal(unbounded.table.rowHeight, 34, density);
  assert.equal(unbounded.table.rowHeightEnum, 0, density);
  assert.equal(unbounded.table.setHeightAsRowCount, true, density);
  assert.deepEqual(unbounded.style, { minHeight: fullHeight }, density);

  const footer = { height: 36 };
  const withSummaryAndFooter = readSizing({ ...size, showSummary: true, tableFooter: footer });
  assert.deepEqual(withSummaryAndFooter.style, { minHeight: fullHeight + 28 + footer.height }, density);
  assert.equal(withSummaryAndFooter.table.setHeightAsRowCount, true, density);

  const maxHeight = fullHeight - 1;
  const capped = readSizing({ ...size, maxHeight, tableFooter: footer });
  assert.equal(capped.table.setHeightAsRowCount, false, density);
  assert.equal(capped.table.forceScrollOffset, false, density);
  assert.equal(capped.table.height, maxHeight, density);
  assert.deepEqual(capped.style, { height: maxHeight + footer.height }, density);

  const limited = readSizing({ ...size, maxShowRowCount: 5, showSummary: true });
  assert.equal(limited.table.setHeightAsRowCount, false, density);
  assert.equal(limited.table.height, 5 * rowHeight + headHeight + 28, density);
  assert.deepEqual(limited.style, { height: limited.table.height }, density);

  const empty = readSizing({ ...size, rowCount: 0, keywords: 'no results' });
  assert.deepEqual(empty.style, { minHeight: headHeight + Math.max(36, rowHeight) }, density);
  assert.equal(empty.table.setHeightAsRowCount, true, density);
}

const tall = readSizing({
  ...fixture,
  dimensionAdapter: createDesktopTableDimensionAdapter('comfortable'),
  rowHeight: 62,
  rowheight: 1,
  headHeight: 72,
  maxShowRowCount: 3,
});
assert.equal(tall.table.rowHeightEnum, 1);
assert.equal(tall.table.height, 3 * 62 + 72, 'Explicit row height and measured wrapped header remain intact');
