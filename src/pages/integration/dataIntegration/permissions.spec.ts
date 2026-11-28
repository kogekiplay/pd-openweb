const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../scripts/spec-harness.ts');

const code = transformFileSync(path.resolve(__dirname, 'permissions.ts'))?.code;
assert.ok(code);
const moduleLike = { exports: {} };
new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, (name: string): unknown =>
  name === 'src/components/checkPermission'
    ? { hasPermission: (ids: number[], need: number | number[]) => [need].flat().some(id => ids.includes(id)) }
    : require(name),
);
const { CREATE_TASK_PERMISSIONS, VIEW_TASK_PERMISSIONS, getDataIntegrationPermissions } = moduleLike.exports as {
  CREATE_TASK_PERMISSIONS: number[];
  VIEW_TASK_PERMISSIONS: number[];
  getDataIntegrationPermissions(ids: number[]): {
    hasAccess: boolean;
    noCreateTaskMenu: boolean;
    noSyncTaskMenu: boolean;
    noSourceMenu: boolean;
    noMirrorMenu: boolean;
    noStatsMenu: boolean;
  };
};

assert.deepEqual(CREATE_TASK_PERMISSIONS, [20700, 19310]);
assert.deepEqual(VIEW_TASK_PERMISSIONS, [20700, 19310, 19320]);
for (const [ids, access, create, tasks, sources, mirror, stats] of [
  [[], false, false, false, false, false, false],
  [[20700], true, true, true, true, false, true],
  [[19310], true, true, true, true, false, true],
  [[19320], true, false, true, false, false, false],
  [[19330], true, false, false, true, false, false],
  [[19350], true, false, false, false, true, false],
  [[20700, 19350], true, true, true, true, true, true],
] satisfies [number[], boolean, boolean, boolean, boolean, boolean, boolean][]) {
  assert.deepEqual(getDataIntegrationPermissions(ids), {
    hasAccess: access,
    noCreateTaskMenu: !create,
    noSyncTaskMenu: !tasks,
    noSourceMenu: !sources,
    noMirrorMenu: !mirror,
    noStatsMenu: !stats,
  });
}
