import type { SpecHarness } from '../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { setImmediate: flush }: typeof import('node:timers/promises') = require('node:timers/promises');
const { test }: typeof import('node:test') = require('node:test');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

type Row = { rowid: string };
type Props = { match: { params: { appId: string; worksheetId: string; viewId: string } } };
type State = { loading: boolean; requestError: boolean; rows: Row[]; pageIndex: number };
type Search = {
  props: Props;
  state: State;
  setState: (next: Partial<State>, done?: () => void) => void;
  componentDidMount: () => void;
  componentDidUpdate: () => void;
  componentWillUnmount: () => void;
  retrySearch: () => Promise<void>;
};

const compiled = harness.transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);

function fixture() {
  const navigation: unknown[][] = [];
  let query = { keyWords: 'first' };
  const requests: {
    params: Record<string, unknown>;
    response: ReturnType<typeof harness.deferred<{ data: Row[] }>>;
  }[] = [];
  const mocked: Record<string, unknown> = {
    'src/api/worksheet': {
      getWorksheetInfo: async () => ({ template: { controls: [] }, views: [] }),
      getFilterRows(params: Record<string, unknown>) {
        const response = harness.deferred<{ data: Row[] }>();
        requests.push({ params, response });
        return response.promise;
      },
    },
    'src/pages/worksheet/common/WorkSheetFilter/util': { formatValuesOfOriginConditions: () => [] },
    'src/utils/common': { getRequest: () => query },
    'antd-mobile': {},
    'mobile/RecordList/RecordCard': {},
    '../RecordList/SheetRows': {},
    './index.less': {},
  };
  const module = { exports: {} };
  new Function('module', 'exports', 'require', 'window', compiled.code)(
    module,
    module.exports,
    (name: string) => (Object.hasOwn(mocked, name) ? mocked[name] : require(name)),
    { mobileNavigateTo: (...args: unknown[]) => navigation.push(args) },
  );
  const { default: SearchPage } = module.exports as { default: new (props: Props) => Search };
  const page = new SearchPage({ match: { params: { appId: 'a', worksheetId: 's', viewId: 'v' } } });
  const stateChanges: Partial<State>[] = [];
  page.setState = (next, done) => {
    stateChanges.push(next);
    page.state = { ...page.state, ...next };
    done?.();
  };
  page.componentDidMount();
  return {
    page,
    requests,
    navigation,
    stateChanges,
    search: (keyWords: string) => {
      query = { keyWords };
    },
  };
}

test('a singleton response after unmount cannot navigate or update the search', async () => {
  const { page, requests, navigation, stateChanges } = fixture();
  await flush();
  assert.equal(requests.length, 1);
  page.componentWillUnmount();
  const updateCount = stateChanges.length;
  requests[0].response.resolve({ data: [{ rowid: 'old' }] });
  await flush();
  assert.deepEqual(navigation, []);
  assert.equal(stateChanges.length, updateCount);
});

for (const change of ['query', 'route']) {
  test(`a stale singleton cannot navigate, append, or stop loading after a ${change} change`, async () => {
    const { page, requests, navigation, search } = fixture();
    await flush();
    const keyWords = change === 'query' ? 'second' : 'first';
    const viewId = change === 'route' ? 'next' : 'v';
    search(keyWords);
    page.props.match.params.viewId = viewId;
    requests[0].response.resolve({ data: [{ rowid: 'old' }] });
    await flush();
    assert.deepEqual(navigation, []);
    assert.deepEqual(page.state.rows, []);
    assert.equal(page.state.loading, true);

    page.componentDidUpdate();
    await flush();
    assert.equal(requests[1].params['keyWords'], keyWords);
    assert.equal(requests[1].params['viewId'], viewId);
    requests[1].response.resolve({ data: [{ rowid: 'new' }] });
    await flush();
    assert.deepEqual(navigation, [[`/mobile/record/a/s/${viewId}/new`, true]]);
    assert.equal(page.state.loading, false);
  });
}

test('the current request can be retried after rejection on the same page', async () => {
  const { page, requests, navigation } = fixture();
  await flush();
  requests[0].response.reject(new Error('offline'));
  await flush();
  assert.equal(page.state.loading, false);
  assert.equal(page.state.requestError, true);

  const retry = page.retrySearch();
  assert.equal(page.state.loading, true);
  assert.deepEqual(requests[1].params, requests[0].params);
  requests[1].response.resolve({ data: [{ rowid: 'one' }, { rowid: 'two' }] });
  await retry;
  assert.equal(page.state.loading, false);
  assert.equal(page.state.requestError, false);
  assert.equal(page.state.pageIndex, 2);
  assert.equal(page.state.rows.length, 2);
  assert.deepEqual(navigation, []);
});
