const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { transformFileSync, deferred } = require('../../../../../scripts/spec-harness.ts');

const { code } = transformFileSync(path.join(__dirname, 'index.tsx'));
const execute = new Function('exports', 'require', 'md', '_l', code);
const Button = () => null;
const SpinLoading = () => null;
interface RenderedElement {
  type: unknown;
  props: { role?: string; children?: Array<RenderedElement>; onClick?: () => Promise<void> };
}
interface State {
  loading?: boolean;
  confirm?: boolean;
  failed?: boolean;
  declareId?: string;
}
function fixture() {
  class Component {
    state: State = {};
    updates: State[] = [];
    setState(update: State) {
      this.updates.push(update);
      this.state = { ...this.state, ...update };
    }
  }
  const attempts: ReturnType<typeof deferred>[] = [];
  const stubs: Record<string, unknown> = {
    react: { ...require('react'), Component },
    'react/jsx-runtime': require('react/jsx-runtime'),
    'antd-mobile': { Button, SpinLoading },
    'styled-components': { div: () => () => null },
    'src/api/privateLegal': {
      getDeclareByAcountId() {
        const current = deferred();
        attempts.push(current);
        return current.promise;
      },
    },
  };
  const exports: {
    default?: (content: () => null) => new () => Component & {
      componentDidMount(): void;
      componentWillUnmount(): void;
      render(): RenderedElement;
    };
  } = {};
  execute(
    exports,
    (name: string) => stubs[name] || {},
    { global: { SysSettings: { enableDeclareConfirm: true } } },
    (text: string) => text,
  );
  assert.ok(exports.default);
  const Content = () => null;
  const Wrapped = exports.default(Content);
  const page = new Wrapped();
  page.componentDidMount();
  return { page, attempts, Content };
}

const settle = () => new Promise(resolve => setImmediate(resolve));
test('a network failure blocks content and shows a working retry', async () => {
  const { page, attempts, Content } = fixture();
  attempts[0].reject(new Error('offline'));
  await settle();
  assert.equal(page.state.confirm, true);
  assert.equal(page.state.loading, false);
  const failure = page.render();
  assert.equal(failure.props.role, 'alert');
  const button = failure.props.children?.find(child => child.type === Button);
  assert.equal(typeof button?.props.onClick, 'function');
  const retry = button?.props.onClick?.();
  assert.equal(page.state.loading, true);
  assert.equal(page.state.confirm, true);
  attempts[1].resolve(null);
  await retry;
  assert.equal(page.state.confirm, false);
  assert.equal(page.state.loading, false);
  assert.equal(page.render().type, Content);
});

test('an old declaration lookup has no effect after unmount', async () => {
  for (const success of [false, true]) {
    const { page, attempts } = fixture();
    page.componentWillUnmount();
    const count = page.updates.length;
    if (success) attempts[0].resolve(null);
    else attempts[0].reject(new Error('offline'));
    await settle();
    assert.equal(page.updates.length, count);
    assert.equal(page.state.confirm, true);
  }
});
