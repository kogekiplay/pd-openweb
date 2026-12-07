import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'index.tsx'));
assert.ok(compiled?.code);
Reflect.set(globalThis, '_l', (text: string) => text);

function load<T>(stubs: Record<string, unknown>): T {
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled!.code!)(
    (request: string) =>
      Object.hasOwn(stubs, request) ? stubs[request] : request.endsWith('.less') ? {} : require(request),
    module,
    module.exports,
  );
  return (module.exports as { default: T }).default;
}

const tick = () => new Promise<void>(resolve => setImmediate(resolve));
type Item = { id: string; enabled: boolean; publishStatus: number };
type Props = { item: Item; list: Item[]; updateSource(list: Item[]): void };
type State = { publishing: boolean; dialogVisible: boolean; publishData: object };
type Instance = { state: State; switchEnabled(): void };
type PublishResult = { isPublish: boolean };
const requests: ReturnType<typeof deferred<PublishResult>>[] = [];
const alerts: [string, number][] = [];
Reflect.set(globalThis, 'alert', (text: string, code: number) => alerts.push([text, code]));
const PublishBtn = load<new (props: Props) => Instance>({
  'router/navigateTo': {},
  'ming-ui': {},
  '../../../components/PublishErrorDialog': {},
  '../../../api/process': {
    publish() {
      const result = deferred<PublishResult>();
      requests.push(result);
      return result.promise;
    },
  },
});

async function main() {
  const updates: Item[][] = [];
  const item = { id: 'workflow', enabled: false, publishStatus: 1 };
  const component = new PublishBtn({ item, list: [item], updateSource: list => updates.push(list) });
  Object.assign(component, {
    setState(patch: Partial<State>) {
      Object.assign(component.state, patch);
    },
  });
  component.switchEnabled();
  assert.equal(component.state.publishing, true);
  requests[0]!.reject(new Error('publish offline'));
  await tick();
  assert.equal(updates.length, 0);
  assert.equal(component.state.publishing, false);
  assert.deepEqual(alerts, [['操作失败', 2]]);

  component.switchEnabled();
  requests[1]!.resolve({ isPublish: true });
  await tick();
  assert.equal(updates.length, 1);
  assert.equal(updates[0]![0]!.enabled, true);
  assert.equal(component.state.publishing, false);

  component.switchEnabled();
  const invalid = { isPublish: false };
  requests[2]!.resolve(invalid);
  await tick();
  assert.equal(updates.length, 1);
  assert.equal(component.state.dialogVisible, true);
  assert.equal(component.state.publishData, invalid);
  assert.equal(component.state.publishing, false);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
