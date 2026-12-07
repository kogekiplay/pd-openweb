import type { SpecHarness } from '../../../../../scripts/spec-harness';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');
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
type Option = { value: string; text: string };
type State = { selectAppId: string; selectProcessId: string; processList: Option[] };
type Element = { type: unknown; props: { children?: unknown; onChange(id: string): void } };
type Instance = {
  state: State;
  componentDidMount(): void;
  componentWillUnmount(): void;
  renderContent(): Element;
};
type Processes = { processList: { id: string; name: string }[] }[];
const requests: { appId: string; result: ReturnType<typeof deferred<Processes>> }[] = [];
const SelectProcess = load<new (props: { appId: string; companyId: string; processListType: number }) => Instance>({
  'ming-ui': { Dropdown: 'Dropdown' },
  'src/api/appManagement': { getManagerApps: () => Promise.resolve([{ appId: 'A', appName: 'A' }]) },
  '../../api/processVersion': {
    list({ relationId }: { relationId: string }) {
      const result = deferred<Processes>();
      requests.push({ appId: relationId, result });
      return result.promise;
    },
  },
});

function dropdowns(value: unknown): Element[] {
  if (Array.isArray(value)) return value.flatMap(dropdowns);
  if (!value || typeof value !== 'object' || !('props' in value)) return [];
  const element = value as Element;
  return element.type === 'Dropdown' ? [element] : dropdowns(element.props.children);
}

async function main() {
  const component = new SelectProcess({ appId: 'A', companyId: 'P', processListType: 11 });
  Object.assign(component, {
    setState(patch: Partial<State>) {
      Object.assign(component.state, patch);
    },
  });
  const changeApp = (id: string) => dropdowns(component.renderContent())[0]!.props.onChange(id);
  const process = (id: string) => [{ processList: [{ id, name: id }] }];
  component.componentDidMount();
  await tick();
  changeApp('B');
  changeApp('A');
  assert.deepEqual(
    requests.map(request => request.appId),
    ['A', 'B', 'A'],
  );
  requests[2]!.result.resolve(process('A-latest'));
  await tick();
  requests[1]!.result.resolve(process('B-stale'));
  requests[0]!.result.resolve(process('A-stale'));
  await tick();
  assert.deepEqual(
    component.state.processList.map(item => item.value),
    ['A-latest'],
  );

  dropdowns(component.renderContent())[1]!.props.onChange('A-latest');
  changeApp('B');
  assert.deepEqual([component.state.selectProcessId, component.state.processList], ['', []]);
  component.componentWillUnmount();
  requests[3]!.result.resolve(process('B-unmounted'));
  await tick();
  assert.deepEqual(component.state.processList, []);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
