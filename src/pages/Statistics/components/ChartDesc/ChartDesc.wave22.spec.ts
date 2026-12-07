import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
const loaded = { exports: {} };
Reflect.set(globalThis, '_l', (text: string) => text);

const load = (stubs: Record<string, unknown>) => {
  new Function('require', 'module', 'exports', compiled.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : /\.less$/.test(request) ? {} : require(request),
    loaded,
    loaded.exports,
  );
  return (loaded.exports as { default: Constructor }).default;
};
type Constructor = new (props: { reportId: string; desc: string; onSave(desc: string): void; onClose(): void }) => {
  state: { desc: string };
  handleSave(): void;
  componentWillUnmount(): void;
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const request = () => deferred<boolean>();
const requests: { desc: string; response: ReturnType<typeof request> }[] = [];
const events: string[] = [];
const ChartDesc = load({
  antd: { Input: {} },
  'styled-components': { div: () => null },
  '../../api/reportConfig': {
    updateReportName({ desc }: { desc: string }) {
      const response = request();
      requests.push({ desc, response });
      return response.promise;
    },
  },
});
function create() {
  return new ChartDesc({
    reportId: 'report',
    desc: 'old',
    onSave: desc => events.push('save:' + desc),
    onClose: () => events.push('close'),
  });
}
const assertDraft = (component: InstanceType<typeof ChartDesc>) => {
  assert.equal(component.state.desc, ' new ');
  assert.deepEqual(events, []);
};
async function main() {
  const component = create();
  component.state.desc = ' new ';
  component.handleSave();
  component.handleSave();
  assertDraft(component);
  assert.equal(requests.length, 1);
  requests[0]!.response.reject(new Error('save unavailable'));
  await tick();
  assertDraft(component);
  component.handleSave();
  requests[1]!.response.resolve(false);
  await tick();
  assertDraft(component);
  component.handleSave();
  requests[2]!.response.resolve(true);
  await tick();
  assert.deepEqual(
    requests.map(item => item.desc),
    ['new', 'new', 'new'],
  );
  assert.deepEqual(events, ['save:new', 'close']);
  const unmounted = create();
  unmounted.state.desc = 'late';
  unmounted.handleSave();
  unmounted.componentWillUnmount();
  requests[3]!.response.resolve(true);
  await tick();
  assert.deepEqual(events, ['save:new', 'close']);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
