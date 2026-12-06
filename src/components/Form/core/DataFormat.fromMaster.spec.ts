const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

interface ControlLike {
  controlId: string;
  type: number;
  value?: string;
  data?: unknown;
  fromMaster?: boolean;
  required?: boolean;
  fieldPermission?: string;
  controlPermissions?: string;
  advancedSetting?: Record<string, unknown>;
}

interface DataFormatInstance {
  data: ControlLike[];
  errorItems: Array<{ controlId?: string; errorType?: string }>;
  getControlById: (controlId?: string) => ControlLike | undefined;
  updateDataSource: (args: { controlId: string; value: string; data?: unknown }) => void;
  getDataSource: () => ControlLike[];
}

type DataFormatCtor = new (opts: Record<string, unknown>) => DataFormatInstance;

function loadDataFormat(): DataFormatCtor {
  const compiled = transformFileSync(path.join(__dirname, 'DataFormatBase.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: { default?: DataFormatCtor } } = { exports: {} };

  const localRequire = (req: string): unknown => {
    if (req === 'lodash') return require('lodash');
    if (req === 'moment') return require('moment');
    if (req === 'uuid') return { v4: () => 'uuid-1' };
    if (req === 'src/utils/common') return { browserIsMobile: () => false };
    if (req === 'src/utils/control') {
      return {
        checkCellIsEmpty: (v: unknown) => v === '' || v === undefined || v === null,
        controlState: (c?: ControlLike) => ({
          visible: (c?.fieldPermission || '111')[0] === '1' && (c?.controlPermissions || '111')[0] === '1',
          editable: true,
        }),
        formatNumberToWords: () => '',
        getDefaultCount: () => 0,
        getMapConfig: () => ({}),
        isEmptyValue: (v: unknown) => v === '' || v === undefined || v === null,
        isRelateRecordTableControl: () => false,
        toFixed: (v: unknown) => String(v),
      };
    }
    if (req === 'src/utils/controlCommon') return { getDatePickerConfigs: () => ({}) };
    if (req === 'src/utils/project') return { compatibleMDJS: () => {}, getCurrentProject: () => ({}) };
    if (req === 'src/utils/record') return { filterEmptyChildTableRows: (r: unknown) => r };
    if (req === 'src/utils/subListStoreTypes') {
      return {
        isChildTableAction: () => false,
        isChildTableStore: () => false,
        isRelateRecordAction: () => false,
        isRelateRecordTableStore: () => false,
      };
    }
    if (req === 'src/utils/domain/control/value') return { getRelateRecordRowIds: () => [] };
    if (req === './config') {
      return {
        FORM_ERROR_TYPE: { REQUIRED: 'REQUIRED', CUSTOM: 'CUSTOM' },
        FROM: {},
        SYSTEM_ENUM: [],
        TIME_UNIT: {},
      };
    }
    if (req === './formUtils') {
      return {
        checkRuleLocked: () => false,
        asyncUpdateMdFunction: () => {},
        calcDefaultValueFunction: () => '',
        checkValueByFilterRegex: () => '',
        formatSearchResultValue: (v: unknown) => v,
        getCurrentValue: () => '',
        getDynamicValue: () => '',
        handleDotAndRound: (_c: unknown, v: unknown) => v,
        onValidator: ({ item }: { item: ControlLike }) =>
          item.required && !item.value ? { errorType: 'REQUIRED', errorText: 'required' } : {},
        parseDateFormula: () => '',
        parseNewFormula: () => '',
        parseValueIframe: () => '',
      };
    }
    if (req === './formUtils/helper') {
      return { formatTimeValue: (v: unknown) => v, getItemFilters: () => [], getOtherWorksheetFieldValue: () => '' };
    }
    if (req === './utils') {
      return {
        calcSubTotalCount: () => '',
        getArrBySpliceType: () => [],
        halfSwitchSize: () => 12,
        isUnTextWidget: () => false,
      };
    }
    if (req === 'worksheet/constants/enum') return { RELATE_RECORD_SHOW_TYPE: {}, SYSTEM_CONTROLS: [] };
    if (req === 'src/pages/widgetConfig/config/widget') return { SYSTEM_CONTROL_WITH_UAID: [] };
    if (req === 'src/pages/widgetConfig/util/data.js') return { formatColumnToText: () => '' };
    if (req === 'worksheet/api/standard') return { createRequestPool: () => ({}) };
    if (req === 'worksheet/common/WorkSheetFilter/util') return { getFilter: () => [] };
    return {};
  };

  Reflect.set(globalThis, 'window', { shareState: {} });
  Reflect.set(globalThis, 'safeParse', (v: unknown) => {
    try {
      return typeof v === 'string' ? JSON.parse(v) : v;
    } catch {
      return {};
    }
  });
  Reflect.set(globalThis, '_l', (s: string) => s);

  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  assert.ok(mod.exports.default);
  return mod.exports.default;
}

const DataFormat = loadDataFormat();

const targetControl: ControlLike = {
  controlId: 'field_a',
  type: 2,
  value: 'initial-target',
  required: true,
  fieldPermission: '111',
  controlPermissions: '111',
};
const hiddenMasterCopy: ControlLike = {
  controlId: 'field_a',
  type: 2,
  value: 'original-master',
  fromMaster: true,
  required: true,
  fieldPermission: '000',
  controlPermissions: '000',
};

const df = new DataFormat({
  data: [targetControl, hiddenMasterCopy],
  isCreate: false,
  verifyAllControls: true,
});

assert.equal(df.getControlById('field_a')?.fromMaster, undefined, 'first-item-wins lookup targets non-master control');
assert.equal(df.errorItems.length, 0, 'hidden fromMaster copy must not pollute errorItems');

df.updateDataSource({ controlId: 'field_a', value: 'updated-target', data: { tag: 'new' } });

const [afterTarget, afterMaster] = df.getDataSource();
assert.equal(afterTarget?.value, 'updated-target');
assert.deepEqual(afterTarget?.data, { tag: 'new' });
assert.equal(afterMaster?.value, 'original-master', 'fromMaster copy value must remain untouched');
assert.equal(afterMaster?.data, undefined, 'fromMaster copy data must remain untouched');

console.log('DataFormat fromMaster isolation tests passed');
