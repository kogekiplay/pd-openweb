import type { SpecHarness } from '../../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');
const compiled = transformFileSync(path.join(__dirname, 'taskLog.tsx'));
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
type Log = { type: number; msg: string; createTime: number };
type Constructor = new (props: { taskId: string }) => {
  state: { logs: Log[]; getSuccess: boolean };
  getTaskLog(): void;
  render(): { type: unknown };
};
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const request = () => deferred<{ status: boolean; data?: Log[] }>();
const calls: ReturnType<typeof request>[] = [];
const alerts: unknown[] = [];
Reflect.set(globalThis, 'alert', (message: unknown) => alerts.push(message));
const TaskLog = load({
  'ming-ui/components/LoadDiv': () => null,
  'src/api/taskCenter': {
    getTaskLog() {
      const result = request();
      calls.push(result);
      return result.promise;
    },
  },
});
async function main() {
  const component = new TaskLog({ taskId: 'task' });
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.getTaskLog();
  calls[0]!.resolve({ status: false });
  await tick();
  assert.equal(component.state.getSuccess, true);
  assert.equal(component.render().type, 'div');
  const previous = { type: 1, msg: 'old log', createTime: 0 };
  component.state.logs = [previous];
  component.getTaskLog();
  calls[1]!.reject(new Error('task logs unavailable'));
  await tick();
  assert.deepEqual(component.state.logs, [previous]);
  assert.equal(component.state.getSuccess, true);
  assert.equal(alerts.length, 2);
  component.getTaskLog();
  calls[2]!.resolve({ status: true, data: [] });
  await tick();
  assert.deepEqual(component.state.logs, []);
  assert.equal(component.render().type, 'div');
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
