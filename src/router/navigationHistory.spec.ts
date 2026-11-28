const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  installRequireHook,
}: import('../../scripts/spec-harness.ts').SpecHarness = require('../../scripts/spec-harness.ts');
const { UNSAFE_createMemoryHistory }: typeof import('react-router') = require('react-router');

installRequireHook();
type History = ReturnType<typeof UNSAFE_createMemoryHistory>;
const { guardNavigationHistory } = require('./navigationHistory.ts') as {
  guardNavigationHistory(
    history: History,
    confirm: () => boolean,
    getBrowserEntry?: () => { index: number; key: string },
  ): Pick<History, 'listen' | 'push' | 'replace' | 'go'>;
};

const history = UNSAFE_createMemoryHistory({
  initialEntries: ['/tenant/tasks', { pathname: '/tenant/contacts', state: { tab: 'hidden' } }, '/tenant/dashboard'],
  initialIndex: 1,
  v5Compat: true,
});
let allow = false;
let prompts = 0;
let committed = history.location;
const rendered: string[] = [];
const router = guardNavigationHistory(history, () => {
  prompts += 1;
  return allow;
});
const unlisten = router.listen(({ location }) => {
  committed = location;
  rendered.push(location.pathname);
});

history.go(-1);
assert.equal(history.location.pathname, '/tenant/contacts');
assert.deepEqual(committed.state, { tab: 'hidden' });
history.go(1);
assert.equal(history.location.pathname, '/tenant/contacts');
assert.deepEqual(rendered, []);
assert.equal(prompts, 2);

router.push('/tenant/other');
router.replace('/tenant/other');
assert.equal(history.location.pathname, '/tenant/contacts');
assert.equal(prompts, 4);

allow = true;
history.go(-1);
history.go(2);
assert.deepEqual(rendered, ['/tenant/tasks', '/tenant/dashboard']);
assert.equal(prompts, 6);
unlisten();

const legacyHistory = UNSAFE_createMemoryHistory({
  initialEntries: ['/admin/other', '/admin/contacts'],
  initialIndex: 1,
  v5Compat: true,
});
const withoutRouterIndices: History = {
  ...legacyHistory,
  listen: listener => legacyHistory.listen(update => listener({ ...update, delta: null })),
};
const stableEntry = () => ({ index: legacyHistory.index, key: String(legacyHistory.index) });
const unlistenLegacy = guardNavigationHistory(withoutRouterIndices, () => false, stableEntry).listen(() => {
  assert.fail('A cancelled transition to a legacy entry must never render');
});
legacyHistory.go(-1);
assert.equal(legacyHistory.location.pathname, '/admin/contacts');
unlistenLegacy();
