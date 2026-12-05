import type { Deferred } from '../../../../scripts/spec-fixtures/deferred';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../scripts/spec-fixtures/deferred.ts');

test('preview dispatch omits stale and destroyed responses and keeps two stores independent', async () => {
  type Result = { name: string };
  const requests: { pending: Deferred<Result>; aborts: number }[] = [];
  const module = { exports: {} };
  const compiled = transformFileSync(path.join(__dirname, 'actions.ts'));
  assert.ok(compiled?.code);
  const dependencies: Record<string, unknown> = {
    lodash: require('lodash'),
    'statistics/Charts/common': { reportTypes: { BarChart: 1 } },
    'src/utils/app': { getTranslateInfo: () => ({}) },
    '../common/reportConfigUtils': {
      initConfigDetail: (_id: string, config: Result) => ({ currentReport: config, axisControls: [] }),
      getNewReport: () => ({ reportType: 1, filter: {} }),
    },
    '../common/reportDataUtils': { fillValueMap: (result: Result) => result, mergeReportData: () => ({}) },
    '../api/reportConfig': {
      getReportConfigDetail() {
        const request = { pending: deferred<Result>(), aborts: 0 };
        requests.push(request);
        return Object.assign(request.pending.promise, {
          abort: () => {
            request.aborts++;
          },
        });
      },
    },
  };
  new Function('module', 'exports', 'require', 'window', compiled.code)(
    module,
    module.exports,
    (name: string) => dependencies[name] ?? {},
    {},
  );
  type Action = { type: string; data?: Result };
  type Thunk = (dispatch: (action: Action | Thunk) => unknown, getState: () => unknown) => Promise<void> | void;
  const actions = module.exports as { getReportConfigDetail(data: object, cb: () => void): Thunk; destroy(): Thunk };
  function store() {
    const dispatched: Action[] = [];
    const getState = () => ({ statistics: { currentReport: {}, base: { permissions: true, settingVisible: true } } });
    const dispatch = (action: Action | Thunk): unknown =>
      typeof action === 'function' ? action(dispatch, getState) : dispatched.push(action);
    const reports = () =>
      dispatched.filter(action => action.type === 'CHANGE_STATISTICS_CURRENT_REPORT').map(action => action.data?.name);
    return { dispatch, dispatched, reports };
  }
  const first = store();
  const second = store();
  const stale = first.dispatch(actions.getReportConfigDetail({ reportType: 2 }, () => assert.fail('stale callback')));
  const other = second.dispatch(actions.getReportConfigDetail({ reportType: 2 }, () => {}));
  const current = first.dispatch(actions.getReportConfigDetail({ reportType: 3 }, () => {}));
  assert.deepEqual(
    requests.map(request => request.aborts),
    [1, 0, 0],
  );
  requests[2]?.pending.resolve({ name: 'current' });
  requests[0]?.pending.resolve({ name: 'stale' });
  await Promise.all([stale, current]);
  assert.deepEqual(first.reports(), ['current']);

  const disposed = first.dispatch(
    actions.getReportConfigDetail({ reportType: 4 }, () => assert.fail('disposed callback')),
  );
  first.dispatch(actions.destroy());
  const count = first.dispatched.length;
  assert.deepEqual(
    requests.map(request => request.aborts),
    [1, 0, 0, 1],
  );
  requests[3]?.pending.resolve({ name: 'disposed' });
  requests[1]?.pending.resolve({ name: 'independent' });
  await Promise.all([other, disposed]);
  assert.equal(first.dispatched.length, count);
  assert.deepEqual(second.reports(), ['independent']);
});
