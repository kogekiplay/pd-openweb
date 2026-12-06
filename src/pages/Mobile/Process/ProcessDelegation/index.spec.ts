process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { test }: typeof import('node:test') = require('node:test');
const {
  deferred,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

interface Delegation { id: string; trustee: { accountId: string } }
interface ListProps { delegationList: Delegation[]; finishDelegation: (item: Delegation) => void }

test('both concurrent completions remove their own delegation', async () => {
  const browser = new Window();
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const target = browser.document.createElement('div');
  browser.document.body.append(target);
  const root = createRoot(target as unknown as HTMLElement);
  const entries = ['A', 'B'].map(id => ({ id, trustee: { accountId: 'trustee' } }));
  const updates: string[] = [];
  const requests = new Map(entries.map(item => [item.id, deferred<{ id: string }>()]));
  const notices: string[] = [];
  const moduleFixture = { exports: {} };
  const retryable = transformFileSync(`${__dirname}/../../../../utils/retryableComponent.tsx`);
  assert.ok(retryable?.code);
  const retryableModule = { exports: {} };
  new Function('module', 'exports', 'require', '_l', retryable.code)(
    retryableModule, retryableModule.exports, require, (value: string) => value,
  );
  const compiled = transformFileSync(`${__dirname}/index.tsx`, {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const modules: Record<string, unknown> = {
    'antd-mobile': { Popup: ({ children }: { children: import('react').ReactNode }) => children },
    'ming-ui': { Icon: () => null },
    'src/pages/workflow/api/delegation': {
      getList: () => Promise.resolve(entries),
      update({ id }: { id: string }) {
        updates.push(id);
        return requests.get(id)!.promise;
      },
    },
    'src/utils/retryableComponent': retryableModule.exports,
    './TodoEntrustList': ({ delegationList, finishDelegation }: ListProps) => delegationList.map(item =>
      React.createElement('button', { key: item.id, onClick: () => finishDelegation(item) }, item.id),
    ),
    './index.less': {},
  };
  new Function('module', 'exports', 'require', '_l', 'alert', compiled.code)(
    moduleFixture, moduleFixture.exports, (name: string) => modules[name] ?? require(name),
    (value: string) => value, (value: string) => notices.push(value),
  );
  const { default: Delegation } = moduleFixture.exports as { default: import('react').ComponentType<object> };
  try {
    await React.act(async () => { root.render(React.createElement(Delegation)); });
    await React.act(async () => { target.querySelector<typeof target>('.processDelegation > div')!.click(); });
    const buttons = () => [...target.querySelectorAll('button')];
    assert.deepEqual(buttons().map(button => button.textContent), ['A', 'B']);
    await React.act(async () => { buttons().forEach(button => button.click()); });
    assert.deepEqual(updates, ['A', 'B']);

    await React.act(async () => { requests.get('A')!.resolve({ id: 'A' }); });
    assert.deepEqual(buttons().map(button => button.textContent), ['B']);
    await React.act(async () => { requests.get('B')!.resolve({ id: 'B' }); });
    assert.deepEqual(buttons(), []);
    assert.equal(notices.length, 2);
  } finally {
    await React.act(async () => { root.unmount(); });
    await browser.close();
  }
});
