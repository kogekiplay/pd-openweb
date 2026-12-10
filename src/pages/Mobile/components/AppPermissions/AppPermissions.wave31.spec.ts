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

test('only the current mobile route may redirect, publish app info or complete language loading', async t => {
  const { root, host, browser } = mount(t);
  browser.location.href = 'http://localhost/mobile/recordList?keep=1';
  const navigations: unknown[][] = [];
  Reflect.set(browser, 'mobileNavigateTo', (...args: unknown[]) => navigations.push(args));
  const pages = new Map<string, ReturnType<typeof deferred<{ wsType: number }>>>();
  const checks: Array<{ id: string } & ReturnType<typeof deferred<number>>> = [];
  const apps = new Map<string, ReturnType<typeof deferred<{ id: string; timeZone: string }>>>();
  const languages = new Map<string, ReturnType<typeof deferred<void>>>();
  const withPermissions = load<
    (component: ComponentType<Record<string, unknown>>) => ComponentType<Record<string, unknown>>
  >('index.tsx', {
    'antd-mobile': { SpinLoading: () => h('span', { id: 'loading' }) },
    'src/pages/Mobile/App/FixedPage': () => null,
    'src/pages/worksheet/constants/enum.js': { APP_ROLE_TYPE: { ADMIN_ROLE: 100 } },
    'src/utils/retryableComponent': () => () => h('span', null, 'permission error'),
    'src/utils/app': {
      getAppLangDetail({ id }: { id: string }) {
        const request = deferred<void>();
        languages.set(id, request);
        return request.promise;
      },
    },
    'src/api/homeApp': {
      getPageInfo({ id }: { id: string }) {
        const request = deferred<{ wsType: number }>();
        pages.set(id, request);
        return request.promise;
      },
      checkApp({ appId: id }: { appId: string }) {
        const request = deferred<number>();
        checks.push({ id, ...request });
        return request.promise;
      },
      getApp({ appId }: { appId: string }) {
        const request = deferred<{ id: string; timeZone: string }>();
        apps.set(appId, request);
        return request.promise;
      },
    },
  });
  const ProtectedPage = withPermissions(({ match }) => h('output', null, JSON.stringify(match)));
  const route = (appId: string, worksheetId: string) =>
    act(async () =>
      root.render(
        h(ProtectedPage, { match: { path: '/mobile/recordList', params: { appId, groupId: 'group', worksheetId } } }),
      ),
    );
  await route('unmount-app', 'unmount');
  await act(async () => root.render(null));
  await act(async () => {
    pages.get('unmount')!.resolve({ wsType: 1 });
    checks[0]!.resolve(1);
  });
  assert.equal(apps.has('unmount-app'), false);
  assert.deepEqual(navigations, []);

  await route('A', 'old');
  await act(async () => checks[1]!.resolve(1));
  await route('B', 'middle');
  await act(async () => {
    pages.get('old')!.resolve({ wsType: 3 });
    apps.get('A')!.resolve({ id: 'A', timeZone: 'UTC' });
    checks[2]!.resolve(1);
  });
  assert.equal(Reflect.get(browser, 'appInfo'), undefined);
  assert.equal(languages.has('A'), false);
  await act(async () => apps.get('B')!.resolve({ id: 'B', timeZone: 'UTC' }));
  assert.equal(Reflect.get(browser, 'appInfo').id, 'B');

  await route('C', 'current');
  await act(async () => {
    pages.get('middle')!.resolve({ wsType: 1 });
    languages.get('B')!.resolve();
    checks[3]!.resolve(1);
  });
  assert.ok(host.querySelector('#loading'));
  assert.deepEqual(navigations, []);
  await act(async () => apps.get('C')!.resolve({ id: 'C', timeZone: 'UTC' }));
  await act(async () => {
    languages.get('C')!.resolve();
    pages.get('current')!.resolve({ wsType: 1 });
  });
  assert.equal(Reflect.get(browser, 'appInfo').id, 'C');
  assert.match(host.querySelector('output')?.textContent ?? '', /current/);
  await route('C', 'current');
  assert.deepEqual(navigations, [['/mobile/customPage/C/group/current?keep=1', true]]);
});
