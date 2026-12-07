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
type State = { loading: boolean; errorState: boolean };
type Element = { type: unknown; props: { children?: unknown; text?: string; className?: string } };
type Instance = { state: State; componentDidMount(): void; componentWillUnmount(): void; render(): Element };
type Props = { match: { params: { processId?: string; currentNodeId?: string; selectNodeId?: string } } };
let response = deferred<unknown>();
const WebHookCheatSheet = load<new (props: Props) => Instance>({
  '@mingdaocom/json-view': 'JsonView',
  'ming-ui': { LoadDiv: 'LoadDiv', ScrollView: 'ScrollView' },
  '../../api/flowNode': { getWebHookData: () => response.promise },
  'src/common/theme/chartTheme': {
    isChartDarkMode: () => false,
    subscribeChartThemeChange: () => () => {},
  },
  'src/components/errorPage/errorState': 'ErrorState',
  'src/utils/common': {},
});

function listItems(value: unknown): Element[] {
  if (Array.isArray(value)) return value.flatMap(listItems);
  if (!value || typeof value !== 'object' || !('props' in value)) return [];
  const element = value as Element;
  return element.type === 'li' ? [element] : listItems(element.props.children);
}

async function check(settle: () => void, success = false) {
  response = deferred();
  const component = new WebHookCheatSheet({ match: { params: { processId: 'P', selectNodeId: 'N' } } });
  Object.assign(component, {
    setState(patch: Partial<State>) {
      Object.assign(component.state, patch);
    },
  });
  component.componentDidMount();
  assert.equal(component.render().type, 'LoadDiv');
  settle();
  await tick();
  assert.equal(component.state.loading, false);
  const view = component.render();
  if (success) {
    assert.equal(view.props.className, 'c-workflowWebHookCheatSheet');
    assert.deepEqual(
      listItems(view).map(item => item.props.className),
      ['header Font14'],
    );
  } else {
    assert.equal(view.type, 'ErrorState');
    assert.equal(view.props.text, '参数错误');
  }
  component.componentWillUnmount();
}

async function main() {
  const app = { name: 'Worksheet' };
  const process = { name: 'Workflow' };
  await check(() => response.resolve(null));
  await check(() => response.resolve({ app, process }));
  await check(() => response.resolve({ app, process, formatData: {} }));
  await check(() => response.resolve({ app, formatData: [] }));
  await check(() => response.resolve({ process, formatData: [] }));
  await check(() => response.reject(new Error('offline')));
  await check(() => response.resolve({ app, process, data: {}, formatData: [] }), true);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
