const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

interface ResultGuardExports {
  isUnauthorizedRelationSearchResponse: (res: unknown) => boolean;
  getUnauthorizedRelationSearchState: <T extends Record<string, unknown>>(oldState: T) => T;
}

function loadResultGuard(): ResultGuardExports {
  const compiled = transformFileSync(path.join(__dirname, 'resultGuard.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<ResultGuardExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as ResultGuardExports;
}

const guard = loadResultGuard();

assert.equal(guard.isUnauthorizedRelationSearchResponse({ resultCode: 7 }), true);
assert.equal(guard.isUnauthorizedRelationSearchResponse({ resultCode: 1, data: [] }), false);
assert.equal(guard.isUnauthorizedRelationSearchResponse(null), false);

const existingControls = [{ controlId: 'c1', type: 2 }];
const next = guard.getUnauthorizedRelationSearchState({
  controls: existingControls,
  records: [{ rowid: 'r1' }],
  loading: true,
  isLoadingMore: true,
  showLoadMore: true,
  entityName: 'Orders',
});

assert.deepEqual(next['controls'], existingControls, 'controls must be preserved on resultCode === 7');
assert.deepEqual(next['records'], [], 'records must be cleared');
assert.equal(next['loading'], false);
assert.equal(next['isLoadingMore'], false);
assert.equal(next['showLoadMore'], false);
assert.equal(next['entityName'], 'Orders');

console.log('Desktop RelationSearch resultCode guard tests passed');
