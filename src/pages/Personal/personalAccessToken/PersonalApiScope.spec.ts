const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  installRequireHook,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

installRequireHook();
type ScopeData = { apiScopeType?: number; scopeCodes: number[] };
const { getApiScopeFormData, getApiScopeSubmitData } = require('./apiScope.ts') as {
  getApiScopeFormData(data: ScopeData, defaults: number[], leaves: number[]): ScopeData;
  getApiScopeSubmitData(data: ScopeData): ScopeData;
};

const scopeCodes = [10, 11, 12];
const leafCodes = [11, 12];
const form = getApiScopeFormData({ apiScopeType: 2, scopeCodes }, scopeCodes, leafCodes);
assert.deepEqual({ name: 'Renamed', ...getApiScopeSubmitData(form) }, { name: 'Renamed', apiScopeType: 2, scopeCodes });
assert.deepEqual(getApiScopeSubmitData(getApiScopeFormData({ scopeCodes }, scopeCodes, leafCodes)), {
  apiScopeType: 1,
  scopeCodes: [],
});
assert.deepEqual(getApiScopeSubmitData(getApiScopeFormData({ apiScopeType: 1, scopeCodes: [] }, [], leafCodes)), {
  apiScopeType: 1,
  scopeCodes: [],
});
assert.deepEqual(getApiScopeSubmitData(getApiScopeFormData({ scopeCodes: [11] }, scopeCodes, leafCodes)), {
  apiScopeType: 2,
  scopeCodes: [11],
});
