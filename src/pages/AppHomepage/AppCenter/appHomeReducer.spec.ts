import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  let aborted = 0;
  return { promise: Object.assign(promise, { abort: () => aborted++ }), resolve, reject, aborts: () => aborted };
}

async function main() {
  const code = harness.transformFileSync(path.join(__dirname, 'appHomeReducer.tsx'))?.code;
  assert.ok(code);
  const module = { exports: {} };
  const a = deferred<object>();
  const b = deferred<object>();
  const other = deferred<object>();
  const languageA = deferred<object[]>();
  const groupA = deferred<object>();
  const groupB = deferred<object>();
  const failures = { dashboard: deferred<object>(), apps: deferred<object>() };
  const project = (id: string) => ({ apps: [{ id }] });
  const mocks: Record<string, unknown> = {
    'ming-ui': {},
    'src/api/appManagement': { getProjectLangs: async () => [] },
    'src/api/homeApp': {
      myPlatform: ({ projectId }: { projectId: string }) =>
        ({ A: a, Other: other, Failure: failures.dashboard } as const)[projectId].promise,
      myPlatformLang: ({ projectId }: { projectId: string }) =>
        projectId === 'A' ? languageA.promise : Promise.resolve([{ key: projectId }]),
      getMyApp: ({ projectId }: { projectId: string }) =>
        projectId === 'Failure' ? failures.apps.promise : b.promise,
      getGroup: ({ id }: { id: string }) => id === 'GA' ? groupA.promise : groupB.promise,
    },
  };
  new Function('module', 'exports', 'require', 'md', 'localStorage', 'safeLocalStorageSetItem', 'getCurrentLangCode', 'window', code)(
    module, module.exports,
    (name: string) => name in mocks ? mocks[name] : require(name),
    { global: { Account: { accountId: 'user', lang: 'en' } } }, { removeItem() {} }, () => {}, () => 'en', {},
  );
  type State = Record<string, unknown>;
  type Action = { type: string; value?: unknown; values?: object; data?: unknown };
  const { initialState, reducer, CreateActions } = module.exports as {
    initialState: State;
    reducer: (state: State, action: Action) => State;
    CreateActions: new (args: { dispatch: (action: Action) => void; state: State }) => {
      loadDashboardInfo: (args: object) => Promise<void>;
      loadAppAndGroups: (args: object) => Promise<void>;
      loadGroup: (args: object) => Promise<void>;
    };
  };
  function store() {
    let state = initialState;
    const dispatch = (action: Action) => { state = reducer(state, action); };
    return { actions: () => new CreateActions({ dispatch, state }), state: () => state };
  }
  const mainStore = store();
  const secondStore = store();
  const pendingA = mainStore.actions().loadDashboardInfo({ projectId: 'A' });
  const pendingOther = secondStore.actions().loadDashboardInfo({ projectId: 'Other' });
  assert.equal(a.aborts(), 0);
  const pendingB = mainStore.actions().loadAppAndGroups({ projectId: 'B' });
  assert.equal(a.aborts(), 1);
  b.resolve(project('app-B'));
  await pendingB;
  a.resolve(project('app-A'));
  languageA.resolve([{ key: 'A' }]);
  other.resolve(project('app-Other'));
  await Promise.all([pendingA, pendingOther]);
  assert.deepEqual(mainStore.state()['apps'], project('app-B').apps);
  assert.deepEqual(mainStore.state()['appLang'], [{ key: 'B' }]);
  assert.deepEqual(secondStore.state()['apps'], project('app-Other').apps);

  const dashboard = mainStore.actions().loadDashboardInfo({ projectId: 'Failure' });
  failures.dashboard.reject(new Error('dashboard unavailable'));
  await dashboard;
  assert.equal(mainStore.state()['dashboardLoading'], false);
  const apps = mainStore.actions().loadAppAndGroups({ projectId: 'Failure' });
  failures.apps.reject(new Error('apps unavailable'));
  await apps;
  for (const flag of ['dashboardLoading', 'groupsLoading', 'appsLoading']) assert.equal(mainStore.state()[flag], false);

  const ga = mainStore.actions().loadGroup({ projectId: 'B', activeGroupId: 'GA' });
  const gb = mainStore.actions().loadGroup({ projectId: 'B', activeGroupId: 'GB' });
  groupB.resolve({ id: 'GB', ...project('group-B') });
  await gb;
  groupA.resolve({ id: 'GA', ...project('group-A') });
  await ga;
  assert.deepEqual(mainStore.state()['activeGroupApps'], project('group-B').apps);
  assert.equal(mainStore.state()['appsLoading'], false);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
