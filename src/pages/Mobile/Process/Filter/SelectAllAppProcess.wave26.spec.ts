import type { ComponentType } from 'react';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

test('processed approvals use the URL app only when it is in the accessible application list', async t => {
  const browser = new Window();
  const { document } = browser;
  Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  let apps = [
    { id: 'requested', name: 'Target app' },
    { id: 'other', name: 'Other app' },
  ];
  const onChange = t.mock.fn((_selection: { apkId?: string; processId?: string }) => {});
  const listProcesses = t.mock.fn(async () => []);
  const stubs: Record<string, unknown> = {
    'api/homeApp': { getAllHomeApp: async () => ({ validProject: [{ projectApps: apps }] }) },
    'ming-ui': { Icon: () => null, SvgIcon: () => null, LoadDiv: () => h('div', { 'data-loading': '' }) },
    'src/pages/workflow/api/processVersion': { list: listProcesses, listAll: listProcesses },
    'src/pages/workflow/WorkflowList/utils': { TYPES: [] },
    './styled': { SidebarWrap: 'aside' },
  };
  const code = transformFileSync(`${__dirname}/SelectAllAppProcess.tsx`)?.code;
  assert.ok(code);
  const module = { exports: {} };
  new Function('require', 'exports', '_l', code)(
    (name: string) => stubs[name] ?? require(name),
    module.exports,
    (text: string) => text,
  );
  type Props = { visible: boolean; requestAppId: string; onChange: typeof onChange };
  const { default: Filter } = module.exports as { default: ComponentType<Props> };
  const render = () => root.render(h(Filter, { visible: true, requestAppId: 'requested', onChange }));

  await act(async () => render());
  assert.deepEqual(
    onChange.mock.calls.map(call => call.arguments),
    [[{ apkId: 'requested', processId: undefined }]],
  );
  assert.match(host.textContent, /Target app/);
  assert.equal(host.querySelector('[data-loading]'), null);
  await act(() => root.render(null));

  onChange.mock.resetCalls();
  apps = [{ id: 'other', name: 'Other app' }];
  await act(async () => render());
  assert.equal(host.querySelector('[role="status"]')?.textContent, '应用不可用');
  assert.equal(host.querySelector('[data-loading]'), null);
  assert.doesNotMatch(host.textContent, /Other app/);
  assert.equal(onChange.mock.callCount(), 0);
  assert.equal(listProcesses.mock.callCount(), 0);
});
