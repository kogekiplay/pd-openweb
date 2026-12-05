import type { Deferred } from '../../../../scripts/spec-fixtures/deferred';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../scripts/spec-fixtures/deferred.ts');

const tick = () => new Promise<void>(resolve => setImmediate(resolve));

test('chart save recovers when either stage fails and retries with its saved filter', async () => {
  const filters: { args: Record<string, unknown>; pending: Deferred<unknown> }[] = [];
  const reports: { args: Record<string, unknown>; pending: Deferred<unknown> }[] = [];
  const onRequest = (log: typeof filters) => (args: Record<string, unknown>) => {
    const pending = deferred<unknown>();
    log.push({ args, pending });
    return pending.promise;
  };
  type Dialog = {
    state: Record<string, unknown>;
    setState(patch: object): void;
    handleSaveFilter(): Promise<void>;
    componentWillUnmount(): void;
  };
  let ChartDialog: (new (props: object) => Dialog) | undefined;
  const module = { exports: {} };
  const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
  assert.ok(compiled?.code);
  const messages: string[] = [];
  const modules: Record<string, unknown> = {
    'react-redux': {
      connect: () => (component: typeof ChartDialog) => {
        ChartDialog = component;
        return component;
      },
    },
    'src/api/worksheet': { saveWorksheetFilter: onRequest(filters) },
    '../api/reportConfig': { saveReportConfig: onRequest(reports) },
    '../common/reportConfigUtils': {
      getNewReport: () => ({ filter: { filterControls: [] }, name: 'chart', reportType: 1, appId: 'worksheet' }),
    },
    'src/redux/configureStore': {},
    'worksheet/common/WorkSheetFilter/util': {},
    'src/pages/worksheet/common/WorkSheetFilter/util': { formatValuesOfOriginConditions: (value: unknown) => value },
  };
  new Function('module', 'exports', 'require', '_l', 'alert', 'window', compiled.code)(
    module,
    module.exports,
    (name: string) =>
      modules[name] ?? (['react', 'react/jsx-runtime', 'prop-types', 'lodash'].includes(name) ? require(name) : {}),
    (value: string) => value,
    (value: string) => messages.push(value),
    {},
  );
  assert.ok(ChartDialog);
  const updates: unknown[] = [];
  const instance = new ChartDialog({
    report: {},
    worksheetInfo: { worksheetId: 'worksheet' },
    filterItem: [{ id: 'criterion' }],
    base: { appType: 1 },
    updateDialogVisible: (value: unknown) => updates.push(value),
    destroy() {},
  });
  instance.setState = patch => {
    instance.state = { ...instance.state, ...patch };
  };
  const first = instance.handleSaveFilter();
  assert.equal(instance.state['saveLoading'], true);
  await instance.handleSaveFilter();
  assert.equal(filters.length, 1);
  filters[0]?.pending.reject(new Error('filter offline'));
  await first;
  assert.equal(instance.state['saveLoading'], false);
  assert.equal(reports.length, 0);

  const second = instance.handleSaveFilter();
  filters[1]?.pending.resolve({ filterId: 'saved-filter' });
  await tick();
  assert.equal(instance.state['saveLoading'], true);
  assert.equal(reports[0]?.args['filter'] && JSON.stringify(reports[0].args['filter']), '{"filterId":"saved-filter"}');
  reports[0]?.pending.reject(new Error('report offline'));
  await second;
  assert.equal(instance.state['saveLoading'], false);
  assert.deepEqual(updates, []);

  const third = instance.handleSaveFilter();
  assert.equal(filters[2]?.args['filterId'], 'saved-filter');
  filters[2]?.pending.resolve({ filterId: 'saved-filter' });
  await tick();
  reports[1]?.pending.resolve({ reportId: 'saved-report' });
  await third;
  assert.equal(instance.state['saveLoading'], false);
  assert.equal(updates.length, 1);
  assert.equal(messages.length, 2);

  const late = instance.handleSaveFilter();
  instance.componentWillUnmount();
  filters[3]?.pending.resolve({ filterId: 'saved-filter' });
  await late;
  assert.equal(reports.length, 2);
  assert.equal(updates.length, 1);
});
