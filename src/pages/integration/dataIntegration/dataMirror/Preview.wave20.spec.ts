const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { after, test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const browser = new Window();
const { document } = browser;
Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
after(() => browser.happyDOM.close());
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
type Result = { errorMsgList?: string[]; data?: string; tableName?: string };
type PreviewProps = { match: { params: { id: string } } };
const compiled = transformFileSync(__filename.replace('.wave20.spec.ts', '.tsx'))?.code;
assert.ok(compiled);

function fixture() {
  const requests: Array<ReturnType<typeof deferred<Result>> & { id: string; aborts: number }> = [];
  const alerts: string[] = [];
  const stubs: Record<string, unknown> = {
    'styled-components': { div: () => 'div' },
    'ming-ui': { LoadDiv: () => h('div', { 'data-loading': '1' }) },
    'ming-ui/components/DocumentTitle': () => null,
    'src/pages/integration/api/dw.js': {
      preview({ id }: { id: string }) {
        const request = { ...deferred<Result>(), id, aborts: 0 };
        requests.push(request);
        return Object.assign(request.promise, { abort: () => (request.aborts += 1) });
      },
    },
    'src/pages/worksheet/components/ControlsDataTable': ({ data }: { data: object[] }) =>
      h('div', { 'data-table': JSON.stringify(data) }),
  };
  const exports = {} as { default: import('react').ComponentType<PreviewProps> };
  new Function('require', 'exports', '_l', 'safeParse', 'alert', compiled!)(
    (id: string) => stubs[id] ?? require(id),
    exports,
    (message: string, value = '') => message.replace('%0', value),
    JSON.parse,
    (message: string) => alerts.push(message),
  );
  async function mount(t: import('node:test').TestContext, id: string) {
    const host = document.createElement('div');
    const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
    let mounted = true;
    const unmount = async () => {
      if (!mounted) return;
      mounted = false;
      await act(() => root.unmount());
    };
    t.after(unmount);
    await act(() => root.render(h(exports.default, { match: { params: { id } } })));
    const retry = async () => {
      const button = host.querySelector('button');
      assert.ok(button);
      await act(() => button.click());
    };
    return { host, unmount, retry };
  }
  return { requests, alerts, mount };
}

test('preview exits loading on business and network errors and renders data after retry with an empty error list', async t => {
  const f = fixture();
  const { host, retry } = await f.mount(t, 'A');
  assert.ok(host.querySelector('[data-loading]'));
  await act(async () => f.requests[0]!.resolve({ errorMsgList: ['invalid preview'] }));
  assert.equal(host.querySelector('[data-loading]'), null);
  assert.match(host.querySelector('[role="alert"]')!.textContent, /invalid preview/);
  assert.deepEqual(f.alerts, ['invalid preview']);

  await retry();
  assert.ok(host.querySelector('[data-loading]'));
  await act(async () => f.requests[1]!.reject(new Error('offline')));
  assert.equal(host.querySelector('[data-loading]'), null);
  assert.ok(host.querySelector('[role="alert"]'));

  await retry();
  await act(async () =>
    f.requests[2]!.resolve({ errorMsgList: [], data: '[{"record":"value"}]', tableName: 'mirror' }),
  );
  assert.equal(host.querySelector('[role="alert"]'), null);
  assert.equal(host.querySelector('[data-table]')?.getAttribute('data-table'), '[{"record":"value"}]');
  assert.deepEqual(f.alerts, ['invalid preview']);
});

test('concurrent previews never abort each other and late errors from a closed preview are ignored', async t => {
  const f = fixture();
  const a = await f.mount(t, 'A');
  const b = await f.mount(t, 'B');
  assert.deepEqual(
    f.requests.map(request => [request.id, request.aborts]),
    [
      ['A', 0],
      ['B', 0],
    ],
  );
  await a.unmount();
  assert.deepEqual(
    f.requests.map(request => request.aborts),
    [1, 0],
  );
  await act(async () => f.requests[0]!.resolve({ errorMsgList: ['obsolete'] }));
  assert.deepEqual(f.alerts, []);
  assert.ok(b.host.querySelector('[data-loading]'));
  await act(async () => f.requests[1]!.resolve({ data: '[{"record":"B"}]', tableName: 'only B' }));
  assert.equal(b.host.querySelector('[data-table]')?.getAttribute('data-table'), '[{"record":"B"}]');
});
