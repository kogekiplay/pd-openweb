const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface ManagedPrintTemplate {
  printId: string;
  name: string;
  printCount: number;
  printLimitCount: number;
  printLimitEnabled: boolean;
  leftPrintCount: number;
}

interface PrintListExports {
  getManagedPrintTemplates: (
    tempList: Array<{ id?: string; name?: string }>,
    printCount?: {
      totalPrintCount: number;
      templates: Array<{
        printId: string;
        printCount: number;
        printLimitCount: number;
        printLimitEnabled: boolean;
        leftPrintCount: number;
      }>;
    },
  ) => ManagedPrintTemplate[];
}

function loadPrintListExports(): PrintListExports {
  const compiled = transformFileSync(path.resolve(__dirname, '../RecordForm/PrintList.tsx'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<PrintListExports> } = { exports: {} };
  const styled = Object.assign(() => () => 'MenuItem', { div: () => 'div' });

  new Function('module', 'exports', 'require', '_l', compiled.code)(
    mod,
    mod.exports,
    (req: string): unknown => {
      if (['react', 'react/jsx-runtime', 'lodash', 'prop-types', 'classnames'].includes(req)) return require(req);
      if (req === 'styled-components') return styled;
      if (req === 'ming-ui') return { Icon: 'Icon', MenuItem: 'MenuItem' };
      if (req === 'ming-ui/antd-components') return { Tooltip: 'Tooltip' };
      return {};
    },
    (text: string) => text,
  );
  return mod.exports as PrintListExports;
}

const { getManagedPrintTemplates } = loadPrintListExports();

const managed = getManagedPrintTemplates(
  [
    { id: 'visible-1', name: 'Invoice' },
    { id: 'visible-no-limit', name: 'Receipt' },
  ],
  {
    totalPrintCount: 5,
    templates: [
      { printId: 'disabled-hidden', printCount: 3, printLimitCount: 5, printLimitEnabled: true, leftPrintCount: 2 },
      { printId: 'visible-1', printCount: 2, printLimitCount: 10, printLimitEnabled: true, leftPrintCount: 8 },
      { printId: 'visible-no-limit', printCount: 0, printLimitCount: 0, printLimitEnabled: false, leftPrintCount: 0 },
    ],
  },
);

assert.equal(managed.length, 1, 'disabled/hidden templates outside visible tempList must be excluded');
assert.equal(managed[0]?.printId, 'visible-1');
assert.equal(managed[0]?.name, 'Invoice');

console.log('RecordPrint managed template intersection tests passed');
