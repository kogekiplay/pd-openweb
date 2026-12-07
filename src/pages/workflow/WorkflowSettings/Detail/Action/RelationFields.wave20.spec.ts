const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { setImmediate: tick }: typeof import('node:timers/promises') = require('node:timers/promises');
const {
  deferred,
  transformFileSync,
}: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Data = {
  selectNodeId: string;
  appType: number;
  controls: Array<{ controlId: string; dataSource: string }>;
  fields: Array<{ fieldId: string }>;
  relationControls: string[];
};
type Props = { data: Data; updateSource: (patch: Partial<Data>) => void };
type Subject = {
  props: Props;
  state: { loading: boolean };
  setState: (state: { loading: boolean }) => void;
  renderRelationContent: () => { props: { onChange: (id: string) => void } };
  componentDidUpdate: (previous: Props) => void;
  componentWillUnmount: () => void;
};
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);

function fixture() {
  const requests: Array<ReturnType<typeof deferred<{ controls: string[] }>> & { appId: string }> = [];
  const noop = () => null;
  const stubs: Record<string, unknown> = {
    'ming-ui': { Dropdown: noop, LoadDiv: noop },
    '../components': {},
    '../../../api/flowNode': {
      getStartEventDeploy({ appId }: { appId: string }) {
        const request = { ...deferred<{ controls: string[] }>(), appId };
        requests.push(request);
        return request.promise;
      },
    },
  };
  const exports = {} as { default: new (props: Props) => Subject };
  new Function('require', 'exports', '_l', compiled!)(
    (id: string) => stubs[id] ?? require(id),
    exports,
    (text: string) => text,
  );
  const updates: Array<Partial<Data> | { loading: boolean }> = [];
  const subject = new exports.default({
    data: {
      selectNodeId: 'node',
      appType: 1,
      fields: [],
      relationControls: [],
      controls: ['A', 'B'].map(id => ({ controlId: id, dataSource: `sheet-${id}` })),
    },
    updateSource: patch => {
      updates.push(patch);
      subject.props = { ...subject.props, data: { ...subject.props.data, ...patch } };
    },
  });
  subject.setState = patch => {
    updates.push(patch);
    Object.assign(subject.state, patch);
  };
  return { subject, updates, requests, select: (id: string) => subject.renderRelationContent().props.onChange(id) };
}

test('relation fields accept the latest of reversed successes and the same field can be reselected', async () => {
  const f = fixture();
  f.select('A');
  f.select('B');
  assert.deepEqual(
    f.requests.map(request => request.appId),
    ['sheet-A', 'sheet-B'],
  );
  f.requests[1]!.resolve({ controls: ['B'] });
  await tick();
  const updated = [...f.updates];
  f.requests[0]!.resolve({ controls: ['A'] });
  await tick();
  assert.deepEqual(f.updates, updated);
  assert.deepEqual(f.subject.props.data.fields, [{ fieldId: 'B' }]);
  assert.deepEqual(f.subject.props.data.relationControls, ['B']);

  f.select('B');
  f.select('B');
  assert.equal(f.requests.length, 4);
  f.requests[2]!.reject(new Error('obsolete B'));
  await tick();
  assert.equal(f.subject.state.loading, true);
  f.requests[3]!.reject(new Error('latest B'));
  await tick();
  assert.equal(f.subject.state.loading, false);
  assert.deepEqual(f.subject.props.data.relationControls, ['B']);
});

test('switching nodes and unmounting invalidate pending relation responses', async () => {
  const f = fixture();
  f.select('A');
  const previous = f.subject.props;
  f.subject.props = { ...previous, data: { ...previous.data, selectNodeId: 'other' } };
  f.subject.componentDidUpdate(previous);
  assert.equal(f.subject.state.loading, false);
  const updated = [...f.updates];
  f.requests[0]!.resolve({ controls: ['obsolete'] });
  await tick();
  assert.deepEqual(f.updates, updated);
  f.select('B');
  f.subject.componentWillUnmount();
  const unmounted = [...f.updates];
  f.requests[1]!.reject(new Error('unmounted'));
  await tick();
  assert.deepEqual(f.updates, unmounted);
});
