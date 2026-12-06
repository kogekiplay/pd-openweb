const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  deferred,
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);
type ProcessProps = { countData: object; updateCountData(value: unknown): void };
interface MyProcess {
  state: { countData: object };
  bindEscEvent(): () => void;
  getTodoList(): void;
  setState(patch: Partial<MyProcess['state']>): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
}
const moduleStub = { exports: {} as { default: new (props: ProcessProps) => MyProcess } };
const counts = deferred<{ waitingApproval: number }>();
new Function('module', 'exports', 'require', 'localStorage', '_l', code)(
  moduleStub,
  moduleStub.exports,
  (name: string) => {
    if (['react', 'lodash'].includes(name)) return require(name);
    if (name === './Entry') return { getTodoCount: () => counts.promise };
    if (name === './config') return { TABS: { WAITING_APPROVE: 0, WAITING_FILL: 1, WAITING_EXAMINE: 2, COMPLETE: 4 } };
    return {};
  },
  { getItem: () => null },
  (value: string) => value,
);
function create() {
  const parent: unknown[] = [];
  const writes: unknown[] = [];
  let removed = 0;
  const instance = new moduleStub.exports.default({
    countData: {},
    updateCountData: (value: unknown) => parent.push(value),
  });
  instance.getTodoList = () => {};
  instance.bindEscEvent = () => () => {
    removed++;
  };
  instance.setState = patch => {
    writes.push(patch);
    Object.assign(instance.state, patch);
  };
  return { instance, parent, writes, removed: () => removed };
}
async function run() {
  const closed = create();
  const open = create();
  closed.instance.componentDidMount();
  open.instance.componentDidMount();
  closed.instance.componentWillUnmount();
  counts.resolve({ waitingApproval: 7 });
  await Promise.resolve();
  assert.equal(closed.removed(), 1);
  assert.deepEqual(closed.writes, []);
  assert.deepEqual(closed.parent, []);
  assert.deepEqual(closed.instance.state.countData, {});
  assert.deepEqual(open.parent, [{ waitingApproval: 7 }]);
  assert.deepEqual(open.instance.state.countData, { waitingApproval: 7 });
  open.instance.componentWillUnmount();
}
void run();
