import type { ComponentType } from 'react';
import type { TestContext } from 'node:test';
import type { SpecHarness } from '../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { act, createElement: h }: typeof import('react') = require('react');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { resolve }: typeof import('node:path') = require('node:path');
const { createRequire }: typeof import('node:module') = require('node:module');
const { transformFileSync, deferred }: SpecHarness = require('../../../../../scripts/spec-harness.ts');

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

test('record permissions follow effective app and sheet, and a failed request can be retried', async t => {
  const { root, host } = mount(t);
  const requests: Array<{ appId: string; worksheetId: string } & ReturnType<typeof deferred<string[]>>> = [];
  const identity = (component: unknown) => component;
  const RowLand = load(
    'WorksheetRowLand.tsx',
    {
      'react-redux': { connect: () => identity, shallowEqual: Object.is },
      'ming-ui/components/LoadDiv': () => h('div', null, 'loading'),
      'src/api/homeApp': {},
      'src/api/worksheet': {
        getSwitchPermit(params: { appId: string; worksheetId: string }) {
          const request = deferred<string[]>();
          requests.push({ ...params, ...request });
          return request.promise;
        },
      },
      'src/components/FixedContent': () => null,
      'src/pages/worksheet/redux/actions/util': { canEditApp: () => true },
      'src/router/navigateTo': {},
      '../../../../router/withRouter': identity,
      '../../common/recordInfo/RecordInfoWrapper': ({
        appId,
        worksheetId,
        recordId,
        sheetSwitchPermit,
      }: {
        appId: string;
        worksheetId: string;
        recordId: string;
        sheetSwitchPermit: string[];
      }) => h('output', null, [appId, worksheetId, recordId, ...sheetSwitchPermit].join('/')),
    },
    { md: { global: { Account: { isPortal: false } } } },
  );
  const appPkg = { permissionType: 1 };
  const route = (worksheetId: string, rowId: string, appId = 'app') =>
    act(async () => root.render(h(RowLand, { appPkg, match: { params: { appId, worksheetId, rowId } } })));

  await route('A', 'a');
  await route('B', 'b');
  assert.deepEqual(
    requests.map(({ worksheetId }) => worksheetId),
    ['A', 'B'],
  );
  assert.equal(host.querySelector('output'), null);
  await act(async () => requests[1]!.resolve(['permit-B']));
  assert.equal(host.querySelector('output')?.textContent, 'app/B/b/permit-B');
  await act(async () => requests[0]!.resolve(['permit-A']));
  assert.equal(host.querySelector('output')?.textContent, 'app/B/b/permit-B');
  await route('B', 'next-row');
  assert.equal(requests.length, 2);
  assert.equal(host.querySelector('output')?.textContent, 'app/B/next-row/permit-B');

  await route('B', 'next-row', 'other-app');
  assert.equal(requests[2]!.appId, 'other-app');
  assert.equal(host.querySelector('output'), null);
  await act(async () => requests[2]!.reject(new Error('offline')));
  assert.match(host.querySelector('button')?.textContent ?? '', /重试/);
  await act(async () => host.querySelector('button')!.click());
  await act(async () => requests[3]!.resolve(['permit-other']));
  assert.equal(host.querySelector('output')?.textContent, 'other-app/B/next-row/permit-other');

  await route('C', 'c');
  await act(async () => root.render(null));
  await route('D', 'd');
  await act(async () => requests[4]!.resolve(['unmounted-permit']));
  assert.equal(host.querySelector('output'), null);
  await act(async () => requests[5]!.resolve(['permit-D']));
  assert.equal(host.querySelector('output')?.textContent, 'app/D/d/permit-D');
});
