const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { transformFileSync }: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

const compiled = transformFileSync(`${__dirname}/index.tsx`);
assert.ok(compiled?.code);
const socket = new EventEmitter();
const history = new Set<() => void>();
const dom = {
  on(event: string, selector: string, handler: () => void) {
    assert.equal(event, 'click'); assert.equal(selector, '.publishDialogOpenHistory'); history.add(handler);
  },
  off(event: string, selector: string, handler: () => void) {
    assert.equal(event, 'click'); assert.equal(selector, '.publishDialogOpenHistory'); history.delete(handler);
  },
};
const styled = new Proxy(() => () => null, { get: (_target, name) => name === '__esModule' ? undefined : () => null });
type HeaderInstance = { componentDidMount(): void; componentWillUnmount(): void; setState(): void };
const fixtureExports = {} as { default: new (props: { dispatch: (value: unknown) => void; switchTabs: (tab: number) => void }) => HeaderInstance };
new Function('exports', 'require', '$', 'IM', 'md', '_l', compiled.code)(fixtureExports, (name: string) => {
  if (name === 'react-redux') return { connect: () => (component: unknown) => component };
  if (name === 'styled-components') return styled;
  if (name === '../../redux/actions') return { updateTestRunning: (value: unknown) => value };
  if (name === 'react' || name === 'lodash' || name.startsWith('react/')) return require(name);
  return {};
}, () => dom, { socket }, { global: { Config: { pushUniqueId: 'our-client' } } }, (text: string) => text);

const switches: number[] = [];
const notifications: unknown[] = [];
const make = () => {
  const header = new fixtureExports.default({ switchTabs: tab => switches.push(tab), dispatch: value => notifications.push(value) });
  header.setState = () => {};
  return header;
};
let external = 0;
socket.on('workflow_running', () => external++);
const first = make();
first.componentDidMount();
first.componentWillUnmount();
const second = make();
second.componentDidMount();
history.forEach(handler => handler());
const result = { pushUniqueId: 'our-client' };
socket.emit('workflow_running', result);
assert.deepEqual(switches, [2]);
assert.deepEqual(notifications, [result]);
assert.equal(external, 1);
second.componentWillUnmount();
assert.equal(history.size, 0);
assert.equal(socket.listenerCount('workflow_running'), 1);
