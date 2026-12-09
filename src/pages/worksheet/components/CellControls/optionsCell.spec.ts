import type { ComponentClass, ReactNode } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const harness: SpecHarness = require('../../../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
type SelectProps = {
  listHeight: number;
  open: boolean;
  getPopupContainer: () => unknown;
  onOpenChange: (open: boolean) => void;
  onInputKeyDown: (event: { key: string }) => void;
};

const stub = () => null;
const tableModules = { SUBLIST: 3, RELATE_RECORD: 4 };

function loadComponent(filename: string, mocks: Props): ComponentClass<Props> {
  const code = harness.transformFileSync(path.join(__dirname, filename), {
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  })?.code;
  assert.ok(code);

  const loaded = { exports: {} as { default: ComponentClass<Props> } };
  new Function('module', 'exports', 'require', 'window', code)(
    loaded,
    loaded.exports,
    (request: string) => {
      const key = request.replace(/^(?:src|worksheet)\//, '');
      if (Object.hasOwn(mocks, key)) return mocks[key];
      if (key === 'utils/retryableComponent') return () => stub;
      if (key !== request || request.startsWith('.') || request === 'ming-ui') return stub;
      return require(request);
    },
    {},
  );
  return loaded.exports.default;
}

const Options = loadComponent('Options.tsx', {
  'constants/enum': { WORKSHEETTABLE_FROM_MODULE: tableModules },
  './enum': { FROM: { CARD: 1 } },
});
const CellControl = loadComponent('index.tsx', {
  'constants/enum': { ROW_HEIGHT: [34], WORKSHEETTABLE_FROM_MODULE: tableModules },
  'utils/control': {
    checkIsTextControl: () => false,
    getControlStateAndCheckSectionControl: () => ({ editable: true, visible: true }),
  },
  '../../common/Sheet/SheetContext': React.createContext({}),
  './Options': Options,
});

function findSelectProps(node: ReactNode): SelectProps | undefined {
  if (!React.isValidElement<{ children?: ReactNode; selectProps?: SelectProps }>(node)) return undefined;
  if (node.props.selectProps) return node.props.selectProps;
  for (const child of React.Children.toArray(node.props.children)) {
    const selectProps = findSelectProps(child);
    if (selectProps) return selectProps;
  }
  return undefined;
}

test('option cells use the row height enum before the pixel height and legacy class', () => {
  const cases = [
    { props: { rowHeight: 38, rowHeightEnum: 0 }, singleLine: true },
    { props: { rowHeight: 42, rowHeightEnum: 0 }, singleLine: true },
    { props: { rowHeight: 58, rowHeightEnum: 1 }, singleLine: false },
    { props: { rowHeight: 42, className: 'cell rowHeight-0 editable' }, singleLine: true },
    { props: { rowHeight: 34 }, singleLine: true },
    { props: { rowHeight: 38, className: 'cell rowHeight-01' }, singleLine: false },
    { props: { rowHeight: 34, rowHeightEnum: 1, className: 'cell rowHeight-0' }, singleLine: false },
  ];

  for (const { props, singleLine } of cases) {
    const cell = new CellControl({
      direction: 'horizontal',
      rowIndex: 1,
      row: { rowid: 'row-1' },
      cell: { type: 10, value: '', advancedSetting: {} },
      className: 'cell',
      ...props,
    }).render();

    assert.ok(React.isValidElement<{ className: string; singleLine: boolean }>(cell));
    assert.equal(cell.type, Options);
    assert.equal(cell.props.singleLine, singleLine, JSON.stringify(props));
    assert.equal(cell.props.className.split(/\s+/).includes('singleLine'), singleLine, JSON.stringify(props));
  }
});

for (const type of [10, 11]) {
  test(`option cell type ${type} caps the editor list and keeps its close callbacks`, () => {
    const popupContainer = () => ({ className: 'main-center' });
    const editingStates: boolean[] = [];
    const editor = new Options({
      cell: { type, value: '' },
      rowIndex: 2,
      editable: true,
      isediting: true,
      popupContainer,
      updateEditingStatus: (editing: boolean) => editingStates.push(editing),
    }).render();

    const selectProps = findSelectProps(editor);
    assert.ok(selectProps);
    assert.equal(selectProps.listHeight, 224);
    assert.equal(selectProps.open, true);
    assert.equal(selectProps.getPopupContainer, popupContainer);
    selectProps.onOpenChange(false);
    selectProps.onInputKeyDown({ key: 'Escape' });
    assert.deepEqual(editingStates, [false, false]);
  });
}
