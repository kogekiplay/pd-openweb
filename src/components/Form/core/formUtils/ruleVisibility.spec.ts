const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface RuleVisibilityExports {
  HIDDEN_SYSTEM_RULE_CONTROL_IDS: readonly string[];
  isAlwaysAvailableRuleControl: (controlId: string | undefined, recordId?: string) => boolean;
  isAlwaysAvailableDynamicControl: (controlId: string | undefined) => boolean;
}

function loadRuleVisibility(): RuleVisibilityExports {
  const compiled = transformFileSync(path.join(__dirname, 'ruleVisibility.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<RuleVisibilityExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as RuleVisibilityExports;
}

const visibility = loadRuleVisibility();

assert.deepEqual(Array.from(visibility.HIDDEN_SYSTEM_RULE_CONTROL_IDS), ['ctime', 'utime']);
assert.equal(visibility.isAlwaysAvailableRuleControl('ctime'), true);
assert.equal(visibility.isAlwaysAvailableRuleControl('utime'), true);
assert.equal(visibility.isAlwaysAvailableRuleControl('rowid', 'row-1'), true);
assert.equal(visibility.isAlwaysAvailableRuleControl('rowid'), false);
assert.equal(visibility.isAlwaysAvailableRuleControl('custom_field'), false);
assert.equal(visibility.isAlwaysAvailableDynamicControl('ctime'), true);
assert.equal(visibility.isAlwaysAvailableDynamicControl('utime'), true);
assert.equal(visibility.isAlwaysAvailableDynamicControl('currenttime'), true);
assert.equal(visibility.isAlwaysAvailableDynamicControl('user-self'), true);
assert.equal(visibility.isAlwaysAvailableDynamicControl('custom_field'), false);

// Integration test with real rowRuleAdapter (row-level + OR branch + main hidden ctime/utime)
const fs: typeof import('node:fs') = require('node:fs');
const moduleCache = new Map<string, Record<string, unknown>>();

function loadFormUtilModule(filename: string): Record<string, unknown> {
  if (moduleCache.has(filename)) return moduleCache.get(filename)!;
  const fullPath = path.join(__dirname, filename);
  const compiled = transformFileSync(fullPath, {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  moduleCache.set(filename, mod.exports);

  const localRequire = (req: string): unknown => {
    if (req === 'lodash') return require('lodash');
    if (req === 'src/utils/controlCommon') {
      return {
        controlState: (control?: { fieldPermission?: string; controlPermissions?: string }) => ({
          visible: (control?.fieldPermission || '111')[0] === '1' && (control?.controlPermissions || '111')[0] === '1',
          editable: true,
        }),
        isSheetDisplay: () => false,
      };
    }
    if (req === '../config') return { FORM_ERROR_TYPE: {}, FORM_ERROR_TYPE_TEXT: {} };
    if (req === './index') return { checkRequired: () => false };
    if (req === './filterFn') {
      return {
        __esModule: true,
        default: (_filter: unknown, control: { value?: string } | undefined) => Boolean(control?.value),
      };
    }
    if (req === './ruleDataCore') {
      return {
        decodeRuleStyleSetting: () => ({}),
        updateRulesDataByRule: ({ data }: { data: unknown[] }) => data,
      };
    }
    if (req.startsWith('./')) {
      const candidate = req.slice(2);
      for (const ext of ['', '.ts', '.tsx']) {
        if (fs.existsSync(path.join(__dirname, candidate + ext))) {
          return loadFormUtilModule(candidate + ext);
        }
      }
    }
    return {};
  };

  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, localRequire);
  return mod.exports;
}

const rowRuleAdapter = loadFormUtilModule('rowRuleAdapter.ts') as {
  checkRowRuleAvailable?: (
    rule: Record<string, unknown>,
    data: Array<Record<string, unknown>>,
    recordId?: string,
    from?: number,
  ) => { isAvailable: boolean };
};

if (typeof rowRuleAdapter.checkRowRuleAvailable === 'function') {
  const hiddenCtimeRule = {
    ruleId: 'r-ctime',
    filters: [
      {
        spliceType: 1,
        groupFilters: [{ controlId: 'ctime', dataType: 16, filterType: 2, spliceType: 1, values: ['2026-01-01'] }],
      },
    ],
  };
  const hiddenData = [
    { controlId: 'ctime', type: 16, hidden: true, fieldPermission: '011', value: '2026-01-01 10:00:00' },
    { controlId: 'utime', type: 16, hidden: true, fieldPermission: '011', value: '2026-01-02 10:00:00' },
    { controlId: 'hidden_text', type: 2, hidden: true, fieldPermission: '011', value: 'x' },
  ];
  assert.equal(rowRuleAdapter.checkRowRuleAvailable(hiddenCtimeRule, hiddenData, 'row-1', 3).isAvailable, true);

  const orBranchRule = {
    ruleId: 'r-or',
    filters: [
      {
        spliceType: 1,
        groupFilters: [
          { controlId: 'hidden_text', dataType: 2, filterType: 2, spliceType: 2, values: ['x'] },
          { controlId: 'utime', dataType: 16, filterType: 2, spliceType: 2, values: ['2026-01-02'] },
        ],
      },
    ],
  };
  assert.equal(rowRuleAdapter.checkRowRuleAvailable(orBranchRule, hiddenData, 'row-1', 3).isAvailable, true);
}

console.log('ruleVisibility tests passed');
