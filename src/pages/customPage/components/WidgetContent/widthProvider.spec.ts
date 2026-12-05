const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/widthProvider.tsx`)?.code;
assert.ok(code);
const callbackOwner: { customPageWindowResize?: () => void } = {};
const observations: unknown[] = [];
class ResizeObserver {
  observe() {
    observations.push(this);
  }
  disconnect() {
    observations.splice(observations.indexOf(this), 1);
  }
}
const moduleLike = { exports: {} };
new Function('module', 'exports', 'require', 'window', 'document', 'HTMLElement', 'ResizeObserver', code)(
  moduleLike,
  moduleLike.exports,
  require,
  callbackOwner,
  { querySelector: (selector: string) => (selector.endsWith('.content') ? {} : null) },
  class HTMLElement {},
  ResizeObserver,
);
interface WidthProviderFixture {
  setState(change: object): void;
  componentDidMount(): void;
  componentWillUnmount(): void;
  onWindowResize(): void;
}
const { default: widthProvider } = moduleLike.exports as {
  default: (render: () => null) => new (props: object) => WidthProviderFixture;
};
const WidthProvider = widthProvider(() => null);
const a = new WidthProvider({});
const b = new WidthProvider({});
a.setState = b.setState = () => {};
a.componentDidMount();
b.componentDidMount();
assert.equal(observations.length, 2);
assert.equal(callbackOwner.customPageWindowResize, b.onWindowResize);
a.componentWillUnmount();
assert.equal(observations.length, 1);
assert.equal(callbackOwner.customPageWindowResize, b.onWindowResize);
b.componentWillUnmount();
assert.equal(observations.length, 0);
assert.equal(callbackOwner.customPageWindowResize, undefined);
