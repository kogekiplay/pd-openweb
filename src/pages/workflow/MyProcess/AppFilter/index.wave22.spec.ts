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
type Process = { id: string };
type Props = { apkId: string; onChange(id?: string): void };
type Component = {
  props: Props;
  state: { processList: Process[] };
  handleSelection(app: { id: string }): void;
  getWorkFlowList(): void;
  componentDidUpdate(previous: Props): void;
  componentWillUnmount(): void;
};
type Constructor = new (props: Props) => Component;
const tick = () => new Promise<void>(resolve => setImmediate(resolve));

const request = () => deferred<{ processList: Process[] }[]>();
const calls: { id: string; result: ReturnType<typeof request> }[] = [];
const fetchProcesses = ({ relationId }: { relationId: string }) => {
  const result = request();
  calls.push({ id: relationId, result });
  return result.promise;
};
const AppFilter = load({
  antd: {},
  'api/homeApp': {},
  'ming-ui': {},
  'ming-ui/components/Icon': {},
  '../../api/processVersion': { list: fetchProcesses, listAll: fetchProcesses },
  '../../WorkflowList/utils': {},
  'rc-trigger/assets/index.css': {},
});
const processes = (id: string) => [{ processList: [{ id }] }];

async function main() {
  const component = new AppFilter({ apkId: 'B', onChange() {} });
  Object.assign(component, {
    setState(patch: object, callback?: () => void) {
      Object.assign(component.state, patch);
      callback?.();
    },
  });
  component.handleSelection({ id: 'A' });
  component.getWorkFlowList();
  component.handleSelection({ id: 'B' });
  component.getWorkFlowList();
  assert.deepEqual(
    calls.map(call => call.id),
    ['A', 'B'],
  );
  calls[1]!.result.resolve(processes('B'));
  await tick();
  calls[0]!.result.resolve(processes('A'));
  await tick();
  assert.deepEqual(
    component.state.processList.map(item => item.id),
    ['B'],
  );

  component.getWorkFlowList();
  const previous = component.props;
  component.props = { ...previous, apkId: '' };
  component.componentDidUpdate(previous);
  calls[2]!.result.resolve(processes('cleared'));
  await tick();
  assert.deepEqual(component.state.processList, []);

  component.handleSelection({ id: 'C' });
  component.getWorkFlowList();
  component.componentWillUnmount();
  calls[3]!.result.resolve(processes('unmounted'));
  await tick();
  assert.deepEqual(component.state.processList, []);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
