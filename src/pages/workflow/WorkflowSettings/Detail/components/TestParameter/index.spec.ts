process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/index.tsx`)?.code;
assert.ok(code);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const browser = new Window();
Reflect.set(globalThis, 'window', browser);
Reflect.set(globalThis, 'document', browser.document);
Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
const nodeId = 'abcdefghijklmnopqrstuvwx';
const key = `$${nodeId}-code`;
const viewProps = {
  testArray: [key],
  formulaMap: { [nodeId]: { actionId: 123, name: 'node' }, [`${nodeId}-code`]: { name: 'code' } },
  connectId: 'connection',
};

function setup() {
  const timers = new Map<number, () => void>();
  const queries: ReturnType<typeof deferred<{ code?: string }>>[] = [];
  const authorizations: ReturnType<typeof deferred<{ oauth2Url: string; state: string }>>[] = [];
  const opened: string[] = [];
  let timerId = 0;
  type DialogProps = { onOk: () => void; onCancel: () => void; children: import('react').ReactNode };
  const Dialog = ({ onOk, onCancel, children }: DialogProps) => React.createElement('div', null,
    React.createElement('button', { onClick: onOk, id: 'ok' }, 'OK'),
    React.createElement('button', { onClick: onCancel, id: 'close' }, 'Close'),
    children,
  );
  type ButtonProps = { onClick: () => void; children: import('react').ReactNode };
  const Button = ({ onClick, children }: ButtonProps) => React.createElement('button', { onClick, id: 'get-code' }, children);
  const Input = ({ value }: { value: string }) => React.createElement('input', { value: value || '', readOnly: true });
  const target = { exports: {} };
  new Function('module', 'exports', 'require', 'window', 'setTimeout', 'clearTimeout', '_l', 'alert', code!)(
    target, target.exports, (request: string) => {
      if (request === 'react' || request === 'react/jsx-runtime') return require(request);
      if (request === 'styled-components') return { __esModule: true, default: { div: () => 'div' } };
      if (request === 'ming-ui') return { Dialog, Button, Input };
      if (request === '../../../enum') return { ACTION_ID: { CREDENTIALS: 123 } };
      if (request.endsWith('/oauth2')) return {
        authorize: () => {
          const request = deferred<{ oauth2Url: string; state: string }>();
          authorizations.push(request);
          return request.promise;
        },
        getCodeByState: () => {
          const request = deferred<{ code?: string }>();
          queries.push(request);
          return request.promise;
        },
      };
      return {};
    },
    { open: (url: string) => opened.push(url) },
    (fn: () => void, delay: number) => {
      assert.equal(delay, 6000);
      timers.set(++timerId, fn);
      return timerId;
    },
    (id: number) => timers.delete(id),
    (text: string) => text,
    () => {},
  );
  const tick = async () => React.act(async () => {
    for (const [id, fn] of [...timers]) {
      timers.delete(id);
      fn();
    }
  });
  const mount = async (onOk: (value: object) => void = () => {}, onClose = () => {}) => {
    const container = browser.document.createElement('div');
    browser.document.body.appendChild(container);
    const root = createRoot(container as unknown as HTMLElement);
    const Panel = (target.exports as { default: import('react').ComponentType<typeof viewProps & { onOk: typeof onOk; onClose: typeof onClose }> }).default;
    await React.act(async () => root.render(React.createElement(Panel, { ...viewProps, onOk, onClose })));
    return {
      container,
      click: (selector: string) => React.act(async () => container.querySelector<import('happy-dom').HTMLButtonElement>(selector)!.click()),
      unmount: async () => {
        await React.act(async () => root.unmount());
        assert.equal(container.childNodes.length, 0);
        container.remove();
      },
    };
  };
  const authorize = (index: number) => React.act(async () => authorizations[index]!.resolve({ oauth2Url: '/authorize', state: 'test' }));
  return { mount, authorize, tick, timers, queries, opened };
}

test('20 real mount/open/unmount cycles leave zero timers and perform zero post-unmount queries', async () => {
  const s = setup();
  for (let i = 0; i < 20; i++) {
    const panel = await s.mount();
    await panel.click('#get-code');
    await s.authorize(i);
    assert.equal(s.timers.size, 1);
    await panel.unmount();
  }
  assert.equal(s.timers.size, 0);
  await s.tick();
  assert.equal(s.queries.length, 0);
});

test('waits for each request, retries failures, settles once, and invalidates close or late authorization', async () => {
  const s = setup();
  const results: object[] = [];
  let closed = 0;
  const panel = await s.mount((value?: object) => { if (value) results.push(value); }, () => { closed++; });
  await panel.click('#get-code');
  await s.authorize(0);
  await s.tick();
  await s.tick();
  assert.equal(s.queries.length, 1);
  await React.act(async () => s.queries[0]!.reject(new Error('offline')));
  assert.equal(s.timers.size, 1);
  await s.tick();
  await React.act(async () => s.queries[1]!.resolve({ code: 'code-2' }));
  await s.tick();
  assert.equal(s.queries.length, 2);
  assert.equal(panel.container.querySelector('input')!.value, 'code-2');
  await panel.click('#ok');
  assert.deepEqual(results, [{ [key]: 'code-2' }]);

  await panel.click('#get-code');
  await s.authorize(1);
  await s.tick();
  await panel.click('#close');
  await React.act(async () => s.queries[2]!.resolve({ code: 'discard' }));
  assert.equal(closed, 1);
  assert.equal(panel.container.querySelector('input')!.value, 'code-2');
  assert.equal(s.timers.size, 0);

  await panel.click('#get-code');
  await panel.unmount();
  await s.authorize(2);
  assert.equal(s.opened.length, 2);
  assert.equal(s.queries.length, 3);
  assert.equal(s.timers.size, 0);
});
