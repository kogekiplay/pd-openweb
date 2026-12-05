const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: import('../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const code = transformFileSync(`${__dirname}/launch.ts`)?.code;
assert.ok(code?.includes("import('./index')"));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const flush = () => new Promise<void>(resolve => setImmediate(resolve));
function setup() {
  const window = new Window({ url: 'https://example.test/app/1' });
  const actions: string[] = [];
  const alerts: string[] = [];
  const dialog = {
    default: () => actions.push('open'),
    toggleGlobalSearch: () => actions.push('toggle'),
  };
  const request = deferred<typeof dialog>();
  let loads = 0;
  const target = { exports: {} };
  new Function('exports', 'window', 'load', 'alert', '_l', code!.replace("import('./index')", 'load()'))(
    target.exports, window, () => { loads++; return request.promise; },
    (message: string) => alerts.push(message), (text: string) => text,
  );
  type Launch = (props?: { onClose?: () => void }, action?: 'open' | 'toggle') => void;
  return {
    open: (target.exports as { default: Launch }).default,
    request, dialog, actions, window, loads: () => loads, alerts,
  };
}

test('first click loads once and subsequent requests use the mounted module', async () => {
  const s = setup();
  assert.equal(s.loads(), 0);
  s.open();
  s.open();
  assert.equal(s.loads(), 1);
  assert.deepEqual(s.actions, []);
  s.request.resolve(s.dialog);
  await flush();
  assert.deepEqual(s.actions, ['open']);
  s.open({}, 'toggle');
  assert.deepEqual(s.actions, ['open', 'toggle']);
  assert.equal(s.loads(), 1);
});

for (const cause of ['second shortcut', 'Escape', 'browser Back'] as const) {
  test(`${cause} cancels while the search chunk is pending`, async () => {
    const s = setup();
    let closed = 0;
    s.open({ onClose: () => closed++ }, cause === 'second shortcut' ? 'toggle' : 'open');
    if (cause === 'second shortcut') s.open({}, 'toggle');
    if (cause === 'Escape') s.window.dispatchEvent(new s.window.KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    if (cause === 'browser Back') {
      s.window.history.pushState({}, '', '/app/2');
      s.window.history.back();
      await s.window.happyDOM.waitUntilComplete();
    }
    assert.equal(closed, 1);
    s.request.resolve(s.dialog);
    await flush();
    assert.deepEqual(s.actions, []);
    s.open();
    assert.deepEqual(s.actions, ['open']);
  });
}

test('a failed chunk load settles the pending intent', async () => {
  const s = setup();
  let closed = 0;
  s.open({ onClose: () => closed++ });
  s.request.reject(new Error('offline'));
  await flush();
  assert.deepEqual(s.actions, []);
  assert.equal(closed, 1);
  assert.equal(s.alerts.length, 1);
});
