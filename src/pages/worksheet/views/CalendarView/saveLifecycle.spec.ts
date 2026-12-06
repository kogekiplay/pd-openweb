const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);
type Row = { rowid: string };
type Result = { data?: Row; resultCode: number };
interface Calendar {
  props: ReturnType<typeof view>;
  state: { changeData: Row | null };
  componentDidUpdate(props: Calendar['props']): void;
  setState(patch: Partial<Calendar['state']>): void;
  updateData(controls: unknown[], id: string, callback?: (row: Row) => void): Promise<void>;
  getEventsFn(): void;
}
let CalendarComponent: new (props: Calendar['props']) => Calendar;
const results: Array<ReturnType<typeof deferred<Result>>> = [];
const calls: unknown[] = [];
const editable: boolean[] = [];
const moduleStub = { exports: {} };
new Function('module', 'exports', 'require', code)(moduleStub, moduleStub.exports, (name: string) => {
  if (['react', 'react-redux', 'lodash'].includes(name)) return require(name);
  if (name === 'ming-ui/components/AutoSize')
    return (component: typeof CalendarComponent) => {
      CalendarComponent = component;
      return component;
    };
  if (name === './util')
    return { getCanCreateRecord: () => true, getCurrentView: (props: Calendar['props']) => props.base };
  if (name === 'src/api/worksheet')
    return {
      updateWorksheetRow: (value: unknown) => {
        calls.push(value);
        const result = deferred<Result>();
        results.push(result);
        return result.promise;
      },
    };
  return {};
});
function view(viewId: string) {
  return {
    base: { viewId, appId: 'app', worksheetId: 'sheet' },
    calendarview: { calendarData: {}, calendarFormatData: [] },
    updataEditable: (value: boolean) => editable.push(value),
    getCalendarData: () => {},
    fetchExternal: () => {},
    refreshEventList: () => {},
  };
}
async function run() {
  const calendar = new CalendarComponent(view('view-a'));
  let refetches = 0;
  const callbacks: Row[] = [];
  calendar.setState = patch => {
    Object.assign(calendar.state, patch);
  };
  calendar.getEventsFn = () => {
    refetches++;
  };
  const navigate = (next: Calendar['props']) => {
    const previous = calendar.props;
    Reflect.set(calendar, 'props', next);
    calendar.componentDidUpdate(previous);
  };
  calendar.setState({ changeData: { rowid: 'row-a' } });
  const first = calendar.updateData([], 'row-a', row => callbacks.push(row));
  navigate(view('view-b'));
  const draft = { rowid: 'row-b' };
  calendar.setState({ changeData: draft });
  refetches = 0;
  results[0]!.resolve({ resultCode: 1, data: { rowid: 'row-a' } });
  await first;
  assert.equal(calendar.state.changeData, draft);
  assert.equal(refetches, 0);
  assert.deepEqual(callbacks, []);
  assert.deepEqual(editable, [false]);

  const failed = calendar.updateData([], 'row-b', row => callbacks.push(row));
  results[1]!.resolve({ resultCode: 2 });
  await failed;
  assert.equal(calendar.state.changeData, draft);
  assert.deepEqual(editable, [false, false, true]);
  assert.deepEqual(callbacks, []);
  assert.equal(refetches, 0);

  const old = calendar.updateData([], 'row-b', row => callbacks.push(row));
  const current = calendar.updateData([], 'row-b', row => callbacks.push(row));
  results[3]!.resolve({ resultCode: 1, data: draft });
  await current;
  results[2]!.resolve({ resultCode: 1, data: { rowid: 'old-b' } });
  await old;
  assert.equal(calendar.state.changeData, null);
  assert.equal(refetches, 1);
  assert.deepEqual(callbacks, [draft]);
  assert.deepEqual(calls[0], {
    appId: 'app',
    worksheetId: 'sheet',
    viewId: 'view-a',
    rowId: 'row-a',
    newOldControl: [],
  });
}
void run();
