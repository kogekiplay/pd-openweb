import type { Deferred } from '../../../../../../../scripts/spec-fixtures/deferred';
import type { SpecHarness } from '../../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const harness: SpecHarness = require('../../../../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../../../scripts/spec-fixtures/deferred.ts');

type SearchResult = { users: string[] };
type State = { current: { projectId: string }; entities: { showDisabledDepartment: boolean }; search: SearchState };
type SearchState = { isSearching: boolean; result: Partial<SearchResult> };
type Action = { type: string; projectId?: string; searchUsers?: string[] };
type Dispatch = (action: Action) => void;
type SearchActions = {
  fetchSearchResult(keywords: string): (dispatch: Dispatch, getState: () => State) => Promise<unknown>;
  clearSearchKeywords(): Action;
};

function load(filename: string, imports: Record<string, unknown>) {
  const artifact = harness.transformFileSync(path.resolve(__dirname, filename));
  assert.ok(artifact?.code);
  const module = { exports: {} };
  new Function('module', 'exports', 'require', artifact.code)(
    module,
    module.exports,
    (name: string) => imports[name],
  );
  return module.exports;
}

test('department search commits only the current query in the current project and clears loading on failure', async () => {
  const requests: Array<{ keywords: string; projectId: string; result: Deferred<SearchResult> }> = [];
  const actions = load('search.ts', {
    'src/api/department': {
      searchDeptAndUsers(params: { keywords: string; projectId: string }) {
        const result = deferred<SearchResult>();
        requests.push({ ...params, result });
        return result.promise;
      },
    },
  }) as SearchActions;
  const { default: reducer } = load('../reducers/search.ts', { '../actions/search': actions }) as {
    default(state: SearchState | undefined, action: Action): SearchState;
  };
  const state: State = {
    current: { projectId: 'project-a' },
    entities: { showDisabledDepartment: true },
    search: reducer(undefined, { type: 'UPDATE_PROJECT_ID', projectId: 'project-a' }),
  };
  const updates: string[][] = [];
  const dispatch: Dispatch = action => {
    if (action.type === 'UPDATE_PROJECT_ID' && action.projectId) state.current.projectId = action.projectId;
    if (action.searchUsers) updates.push(action.searchUsers);
    state.search = reducer(state.search, action);
  };
  const search = (keywords: string) => actions.fetchSearchResult(keywords)(dispatch, () => state);

  const first = search('A');
  const second = search('B');
  assert.equal(state.search.isSearching, true);
  requests[1]!.result.resolve({ users: ['B'] });
  await second;
  requests[0]!.result.resolve({ users: ['A'] });
  await first;
  assert.deepEqual(updates, [['B']]);
  assert.deepEqual(state.search.result, { users: ['B'] });
  assert.equal(state.search.isSearching, false);

  const cleared = search('cleared');
  dispatch(actions.clearSearchKeywords());
  requests[2]!.result.resolve({ users: ['cleared'] });
  await cleared;
  assert.deepEqual(state.search.result, {});
  assert.equal(state.search.isSearching, false);

  const previousProject = search('old project');
  dispatch({ type: 'UPDATE_PROJECT_ID', projectId: 'project-b' });
  const newProject = search('new project');
  requests[3]!.result.resolve({ users: ['old project'] });
  await previousProject;
  assert.equal(state.search.isSearching, true);
  requests[4]!.result.reject(new Error('new project offline'));
  await newProject;
  assert.equal(state.search.isSearching, false);
  assert.deepEqual(state.search.result, {});
  assert.deepEqual(updates, [['B']]);
  assert.deepEqual(requests.map(request => request.projectId), ['project-a', 'project-a', 'project-a', 'project-a', 'project-b']);
});
