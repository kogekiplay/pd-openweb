import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

function load<T = ComponentType<Record<string, unknown>>>(
  file: string,
  stubs: Record<string, unknown>,
  globals: Record<string, unknown> = {},
) {
  const filename = resolve(__dirname, file);
  const code = transformFileSync(filename)?.code;
  assert.ok(code);
  const fixture = { exports: { default: undefined } };
  const localRequire = createRequire(filename);
  const overrides = {
    _l: (text: string, value: unknown) => text.replace('%0', String(value)),
    alert: () => {},
    ...globals,
  };
  new Function('module', 'exports', 'require', ...Object.keys(overrides), code)(
    fixture,
    fixture.exports,
    (name: string) => (Object.hasOwn(stubs, name) ? stubs[name] : /\.(less|css)$/.test(name) ? {} : localRequire(name)),
    ...Object.values(overrides),
  );
  return fixture.exports.default as T;
}

function mount(t: TestContext) {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.appendChild(host);
  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    location: browser.location,
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const root = createRoot(host as unknown as HTMLElement);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });
  return { browser, host, root };
}

test('only the current process generation may load fields, resolve app labels or write parent settings', async t => {
  const { root, host } = mount(t);
  type Input = { type: number; controlId: string; controlName: string };
  type Process = { inputs: Input[]; relationId: string; name: string };
  type Setting = { id: string; processId: string; config: { inputsIsEdit: boolean; inputs: unknown[] } };
  const processes = new Map<string, ReturnType<typeof deferred<Process>>>();
  const apps = new Map<string, ReturnType<typeof deferred<{ name: string }>>>();
  const conversions: Array<ReturnType<typeof deferred<unknown[]>>> = [];
  const writes: Setting[] = [];
  const ProcessSelector = load('SelectProcess.tsx', {
    'ming-ui': {
      Dropdown: ({ renderTitle }: { renderTitle?: () => import('react').ReactNode }) => h('div', null, renderTitle?.()),
      LoadDiv: () => h('span', null, 'loading'),
    },
    'src/api/homeApp': {
      getApp({ appId }: { appId: string }) {
        const request = deferred<{ name: string }>();
        apps.set(appId, request);
        return request.promise;
      },
    },
    'src/pages/workflow/api/process': {
      getProcessApiInfo({ processId }: { processId: string }) {
        const request = deferred<Process>();
        processes.set(processId, request);
        return request.promise;
      },
    },
    'src/pages/workflow/api/processVersion': {},
    'statistics/api/custom': {
      transformControlValue() {
        const request = deferred<unknown[]>();
        conversions.push(request);
        return request.promise;
      },
    },
    'src/pages/workflow/components/selectPBPDialog': () => null,
    './ProcessInput': ({ item }: { item: { text: string } }) => h('output', null, item.text),
  });
  const render = (processId: string, inputsIsEdit = true, appId = 'app', id = 'button') =>
    act(async () =>
      root.render(
        h(ProcessSelector, {
          appId,
          projectId: 'project',
          btnSetting: { id, processId, config: { inputsIsEdit, inputs: [] } },
          setBtnSetting: (value: Setting) => writes.push(value),
        }),
      ),
    );
  const result = (id: string, relationId = 'app'): Process => ({
    inputs: [{ type: 2, controlId: id, controlName: `field-${id}` }],
    relationId,
    name: `process-${id}`,
  });
  await render('A');
  await render('B');
  await act(async () => processes.get('B')!.resolve(result('B', 'external-B')));
  await act(async () => processes.get('A')!.resolve(result('A', 'external-A')));
  assert.deepEqual(
    writes.map(value => value.processId),
    ['B'],
  );
  assert.equal(host.querySelector('output')?.textContent, 'field-B');
  assert.equal(apps.has('external-A'), false);

  await render('B', true, 'other-app', 'new-button');
  await act(async () => apps.get('external-B')!.resolve({ name: 'stale-external-title' }));
  assert.doesNotMatch(host.textContent ?? '', /stale-external-title/);
  await act(async () => processes.get('B')!.resolve(result('new-B', 'other-app')));
  assert.equal(writes.at(-1)?.id, 'new-button');

  await render('C', false);
  await render('');
  await act(async () => conversions[0]!.resolve([]));
  assert.equal(processes.has('C'), false);
  assert.equal(host.querySelector('output'), null);

  await render('D');
  await render('');
  await act(async () => processes.get('D')!.resolve(result('D')));
  assert.deepEqual(
    writes.map(value => value.processId),
    ['B', 'B'],
  );
});
