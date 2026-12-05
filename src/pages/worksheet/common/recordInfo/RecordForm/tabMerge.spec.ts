interface TabField {
  controlId: string;
  type: number;
  fieldPermission?: string;
  hidden?: boolean;
}

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const ts: typeof import('typescript') = require('typescript');
const source = ts.createSourceFile(
  'index.tsx',
  readFileSync(`${__dirname}/index.tsx`, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
const functions = source.statements.filter(ts.isFunctionDeclaration);
const implementation = functions.find(node => node.name?.text === 'mergeTabData');
const form = functions.find(node => node.name?.text === 'RecordForm');
assert.ok(implementation && form?.body);
const declarations = ['baseTabControls', 'tabControlsWithEvent', 'tabControls'].map(name => {
  const declaration = form.body?.statements.find(
    node =>
      ts.isVariableStatement(node) &&
      node.declarationList.declarations.some(value => value.name.getText(source) === name),
  );
  assert.ok(declaration);
  return declaration.getText(source);
});
const create = new Function(
  'controlState',
  'observe',
  ts.transpileModule(
    `
  ${implementation.getText(source).replace('  const fieldById', '  observe();\n  const fieldById')}
  return (tabData, getRulesData, eventData, dealFrom) => {
    ${declarations.join('\n')}
    return tabControls;
  };
`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText,
);
let calls = 0;
const readTabs = create(
  (control: TabField) => ({ visible: control.fieldPermission !== '00' }),
  () => {
    calls++;
  },
) as (tabs: TabField[], rules: TabField[], event: TabField[] | undefined, dealFrom: number) => TabField[];
const tabs = [
  { controlId: 'shown', type: 52 },
  { controlId: 'hidden', type: 52 },
  { controlId: 'detail', type: 52 },
];
const rules = [
  ...tabs,
  { controlId: 'title', type: 2, sectionId: 'shown' },
  { controlId: 'hidden-title', type: 2, sectionId: 'hidden', fieldPermission: '00' },
];
assert.deepEqual(
  readTabs(tabs, rules, undefined, 0).map(tab => tab.controlId),
  ['shown', 'detail'],
);
assert.equal(calls, 1);
assert.deepEqual(
  readTabs(
    tabs,
    rules,
    rules.map(field => (field.controlId === 'title' ? { ...field, hidden: true } : field)),
    0,
  ).map(tab => tab.controlId),
  ['detail'],
);
assert.equal(calls, 3);
