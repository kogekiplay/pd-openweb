import type { SpecHarness } from '../../../../../scripts/spec-harness';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(path.join(__dirname, 'PortalMessage.tsx'));
assert.ok(compiled?.code);
const compiledModule = { exports: {} };
const load = new Function('require', 'module', 'exports', compiled.code);
function loadComponent<T>(stubs: Record<string, unknown>): T {
  load(
    (request: string): unknown => {
      if (Object.hasOwn(stubs, request)) return stubs[request];
      if (/\.(css|less)$/.test(request)) return {};
      return require(request);
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports as T;
}

type Session = { value: string; count: number };
type Props = { sessionList?: Session[] };
type PortalMessage = {
  props: Props;
  state: { count: number };
  componentDidMount(): void;
  componentDidUpdate(previous: Props): void;
  componentWillUnmount(): void;
};
const request = () => deferred<Session[]>();
const requests: ReturnType<typeof request>[] = [];
let writes = 0;
const { default: PortalMessage } = loadComponent<{ default: new (props: Props) => PortalMessage }>({
  'react-redux': { connect: () => (value: unknown) => value, shallowEqual: Object.is },
  'styled-components': { div: () => null },
  'src/pages/chat/redux/actions': {},
  'src/pages/chat/utils/socketEvent.js': { socketInitEvent() {} },
  'src/pages/Portal/PortalMg.jsx': {},
  'src/utils/common': {},
  'src/pages/chat/utils/ajax': {
    chatSessionList() {
      const pending = request();
      requests.push(pending);
      return pending.promise;
    },
  },
});
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const unread = (count: number): Session[] => [{ value: 'worksheet', count }];
function mount() {
  const component = new PortalMessage({});
  Object.assign(component, {
    setState(patch: { count: number }) {
      writes++;
      Object.assign(component.state, patch);
    },
  });
  component.componentDidMount();
  return component;
}
function update(component: PortalMessage, sessionList: Session[]) {
  const previous = component.props;
  component.props = { sessionList };
  component.componentDidUpdate(previous);
}

async function main() {
  const component = mount();
  update(component, unread(5));
  assert.equal(component.state.count, 5);
  update(component, unread(0));
  assert.equal(component.state.count, 0);
  update(component, unread(2));
  update(component, []);
  assert.equal(component.state.count, 0);
  update(component, unread(2));
  requests[0]!.resolve(unread(9));
  await tick();
  assert.equal(component.state.count, 2);

  const gone = mount();
  gone.componentWillUnmount();
  const writesBefore = writes;
  requests[1]!.resolve(unread(9));
  await tick();
  assert.equal(writes - writesBefore, 0);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
