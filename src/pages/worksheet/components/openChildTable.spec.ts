const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { test }: typeof import('node:test') = require('node:test');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness =
  require('../../../../scripts/spec-harness.ts');

test('cell and inline child tables load the desktop dialog on demand and recover after a rejected chunk', async () => {
  const code = transformFileSync(`${__dirname}/openChildTable.ts`, {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);
  const module = { exports: {} };
  const alerts: unknown[][] = [];
  const opened: unknown[] = [];
  let loads = 0;
  new Function('module', 'exports', 'require', 'alert', '_l', code)(
    module,
    module.exports,
    (name: string) => {
      assert.equal(name, './ChildTableDialog');
      if (++loads === 1) throw new Error('unavailable');
      return { openChildTable: (props: unknown) => opened.push(props) };
    },
    (...args: unknown[]) => alerts.push(args),
    (message: string) => message,
  );
  const { openChildTable } = module.exports as { openChildTable: (props: object) => Promise<void> };
  for (const file of ['CellControls/RelateRecord.tsx', 'ChildTable/ChildTable.tsx']) {
    const source = readFileSync(`${__dirname}/${file}`, 'utf8');
    assert.match(source, /import \{ openChildTable \} from '\.\.\/openChildTable'/);
    assert.doesNotMatch(source, /from '\.\.\/ChildTableDialog'/);
  }
  assert.equal(loads, 0);
  const onClose = () => {};
  const cell = { openFrom: 'cell', control: { controlId: 'sublist' }, allowEdit: true, onClose };
  const inline = { ...cell, openFrom: 'record', valueChanged: true };
  await openChildTable(cell);
  assert.deepEqual(opened, []);
  assert.deepEqual(alerts, [['加载失败，请稍后重试', 2]]);
  await openChildTable(cell);
  await openChildTable(inline);
  assert.equal(opened[0], cell);
  assert.equal(opened[1], inline);
});
