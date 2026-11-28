const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface HelperExports {
  nextRelationSearchRequestId: (tracker: { loadRequestId: number }) => number;
  invalidateRelationSearchRequests: (tracker: { loadRequestId: number }) => number;
  isCurrentRelationSearchRequest: (tracker: { loadRequestId: number }, requestId: number) => boolean;
  resolveMobileRelationSearchDisplayMode: (
    control: {
      sourceControlType?: number | undefined;
      enumDefault?: number | undefined;
      advancedSetting?: Record<string, unknown> | undefined;
    },
    isDialog: boolean,
  ) => {
    isConfiguredTable: boolean;
    isMultipleCard: boolean;
    isMultipleCardStyle: boolean;
    isMultipleListStyle: boolean;
    isMultipleTableStyle: boolean;
    useConfiguredRenderer: boolean;
    useConfiguredTableLoadingPosition: boolean;
  };
}

function loadHelper(): HelperExports {
  const compiled = transformFileSync(path.join(__dirname, 'relationSearchHelper.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<HelperExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as HelperExports;
}

const helper = loadHelper();

// Request generation isolation (P1-18)
const tracker = { loadRequestId: 0 };
const req1 = helper.nextRelationSearchRequestId(tracker);
assert.equal(req1, 1);
assert.equal(helper.isCurrentRelationSearchRequest(tracker, req1), true);

// Filter replacement / pagination starts a newer request -> req1 becomes stale
const req2 = helper.nextRelationSearchRequestId(tracker);
assert.equal(req2, 2);
assert.equal(helper.isCurrentRelationSearchRequest(tracker, req1), false);
assert.equal(helper.isCurrentRelationSearchRequest(tracker, req2), true);

// Filter invalidation (false) or unmount advances generation -> req2 becomes stale
helper.invalidateRelationSearchRequests(tracker);
assert.equal(helper.isCurrentRelationSearchRequest(tracker, req2), false);

// Configurable table / card / list mode resolution (P1-17)
const tableMode = helper.resolveMobileRelationSearchDisplayMode(
  { sourceControlType: 2, enumDefault: 2, advancedSetting: { h5showtype: '3' } },
  false,
);
assert.equal(tableMode.isConfiguredTable, true);
assert.equal(tableMode.isMultipleTableStyle, true);
assert.equal(tableMode.useConfiguredRenderer, true);
assert.equal(tableMode.useConfiguredTableLoadingPosition, true);

const listMode = helper.resolveMobileRelationSearchDisplayMode(
  { sourceControlType: 2, enumDefault: 2, advancedSetting: { h5showtype: '1' } },
  true,
);
assert.equal(listMode.isMultipleListStyle, true);
assert.equal(listMode.useConfiguredTableLoadingPosition, false);

const cardMode = helper.resolveMobileRelationSearchDisplayMode(
  { sourceControlType: 1, enumDefault: 2, advancedSetting: { showtype: '1' } },
  false,
);
assert.equal(cardMode.isMultipleCard, true);
assert.equal(cardMode.isMultipleCardStyle, true);
assert.equal(cardMode.useConfiguredRenderer, true);

console.log('Mobile RelationSearch helper tests passed');
