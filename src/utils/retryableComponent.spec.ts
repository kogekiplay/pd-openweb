process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: import('../../scripts/spec-harness').SpecHarness = require('../../scripts/spec-harness.ts');

test('concurrent mounted consumers share a load and retry after failure', async () => {
  const window = new Window();
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const compiled = transformFileSync(`${__dirname}/retryableComponent.tsx`);
  assert.ok(compiled?.code);
  type Component = (props: { name: string }) => import('react').ReactNode;
  const exports = {} as {
    default: (load: () => Promise<{ default: Component }>, options: { placeholder: Component }) => Component;
  };
  new Function('exports', 'require', '_l', compiled.code)(exports, require, (text: string) => text);
  const first = deferred<never>();
  const second = deferred<{ default: (props: { name: string }) => import('react').ReactNode }>();
  let attempts = 0;
  const visited: string[] = [];
  const Boundary = exports.default(() => ++attempts === 1 ? first.promise : second.promise, {
    placeholder: ({ name }) => React.createElement('span', { 'data-placeholder': name }),
  });
  const element = (name: string) => React.createElement(Boundary, { name });
  const target = window.document.createElement('div');
  const root = createRoot(target as unknown as HTMLElement);
  try {
    assert.equal(attempts, 0);
    await React.act(async () => root.render(React.createElement('div', null, element('A'), element('B'))));
    assert.equal(attempts, 1);
    assert.equal(target.querySelectorAll('[data-placeholder]').length, 2);
    await React.act(async () => first.reject(new Error('offline')));
    assert.equal(target.querySelectorAll('[data-placeholder]').length, 0);
    assert.equal(target.querySelectorAll('button').length, 2);
    await React.act(async () => { target.querySelectorAll('button').forEach(button => button.click()); });
    assert.equal(attempts, 2);
    assert.equal(target.querySelectorAll('[data-placeholder]').length, 2);
    await React.act(async () => root.render(React.createElement('div', null, element('A'))));
    await React.act(async () => second.resolve({ default: ({ name }) => { visited.push(name); return name; } }));
    assert.equal(target.textContent, 'A');
    assert.deepEqual(visited, ['A']);
    await React.act(async () => root.render(element('C')));
    assert.equal(target.textContent, 'C');
    assert.equal(attempts, 2);
  } finally {
    await React.act(async () => root.unmount());
    await window.happyDOM.close();
  }
});
