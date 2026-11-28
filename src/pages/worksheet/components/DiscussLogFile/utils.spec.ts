const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface DiscussUtilsExports {
  formatDiscussTabText: (text: string, count?: number | string | null) => string;
  getRecordDiscussionEntityType: (args: {
    isPortal?: boolean;
    allowExAccountDiscuss?: boolean;
    exAccountDiscussEnum?: number;
  }) => number;
  hasHiddenTabsChanged: (prev?: string[], next?: string[]) => boolean;
  getRecordDiscussionsCountArgs: (args: {
    worksheetId: string;
    rowId: string;
    isPortal?: boolean;
    allowExAccountDiscuss?: boolean;
    exAccountDiscussEnum?: number;
    workId?: string;
    instanceId?: string;
  }) => Record<string, unknown>;
  shouldLoadRecordDiscussionCount: (args: Record<string, unknown>) => boolean;
  shouldLoadRecordHeaderDiscussionCount: (args: Record<string, unknown>) => boolean;
  shouldReloadDiscussionCountOnTabClick: (args: { tabId: number; currentStatus: number }) => boolean;
}

function loadUtils(): DiscussUtilsExports {
  const compiled = transformFileSync(path.join(__dirname, 'utils.ts'), {
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const mod: { exports: Partial<DiscussUtilsExports> } = { exports: {} };
  new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
  return mod.exports as DiscussUtilsExports;
}

const u = loadUtils();

assert.equal(u.formatDiscussTabText('讨论', 0), '讨论');
assert.equal(u.formatDiscussTabText('讨论', 12), '讨论(12)');
assert.equal(u.formatDiscussTabText('讨论', 120), '讨论(99+)');

assert.equal(u.getRecordDiscussionEntityType({ isPortal: true, allowExAccountDiscuss: true, exAccountDiscussEnum: 1 }), 2);
assert.equal(u.getRecordDiscussionEntityType({ isPortal: true, allowExAccountDiscuss: true, exAccountDiscussEnum: 0 }), 0);
assert.equal(u.getRecordDiscussionEntityType({ isPortal: false, allowExAccountDiscuss: true, exAccountDiscussEnum: 1 }), 0);

assert.deepEqual(
  u.getRecordDiscussionsCountArgs({
    worksheetId: 'ws1',
    rowId: 'row1',
    isPortal: true,
    allowExAccountDiscuss: true,
    exAccountDiscussEnum: 1,
    workId: 'w1',
    instanceId: 'i1',
  }),
  { sourceId: 'ws1|row1', sourceType: 8, entityType: 2, workId: 'w1', instanceId: 'i1' },
);

const plainArgs = u.getRecordDiscussionsCountArgs({ worksheetId: 'ws1', rowId: 'row1' });
assert.equal('workId' in plainArgs, false);
assert.equal('instanceId' in plainArgs, false);

assert.equal(u.hasHiddenTabsChanged(['logs'], ['logs']), false);
assert.equal(u.hasHiddenTabsChanged(['logs'], ['pay']), true);

assert.equal(
  u.shouldLoadRecordDiscussionCount({
    isWorksheetDiscuss: false,
    isOpenNewAddedRecord: false,
    configLoading: false,
    isHide: false,
    worksheetId: 'ws1',
    rowId: 'row1',
    hasDiscussTab: true,
  }),
  true,
);
assert.equal(
  u.shouldLoadRecordDiscussionCount({
    isWorksheetDiscuss: false,
    isOpenNewAddedRecord: false,
    configLoading: false,
    isHide: true,
    worksheetId: 'ws1',
    rowId: 'row1',
    hasDiscussTab: true,
  }),
  false,
);

assert.equal(
  u.shouldLoadRecordHeaderDiscussionCount({
    loading: false,
    sideVisible: false,
    discussVisible: true,
    portalNotHasDiscuss: false,
  }),
  true,
);
assert.equal(
  u.shouldLoadRecordHeaderDiscussionCount({
    loading: true,
    sideVisible: false,
    discussVisible: true,
    portalNotHasDiscuss: false,
  }),
  false,
);

assert.equal(u.shouldReloadDiscussionCountOnTabClick({ tabId: 1, currentStatus: 2 }), true);
assert.equal(u.shouldReloadDiscussionCountOnTabClick({ tabId: 1, currentStatus: 1 }), false);

console.log('DiscussLogFile utils tests passed');
