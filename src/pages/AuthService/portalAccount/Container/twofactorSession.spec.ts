import type { Deferred } from '../../../../../scripts/spec-fixtures/deferred';

// React.act is available in the development build, including when invoked by release.
process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../scripts/spec-fixtures/deferred.ts');

test('two-factor information belongs to the app and state that requested it', async () => {
  const browser = new Window();
  const globals = { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const target = browser.document.createElement('div');
  browser.document.body.append(target);
  const root = createRoot(target as unknown as HTMLElement);
  const calls: { state: string; result: Deferred<{ email: string }> }[] = [];
  const compiled = transformFileSync(path.join(__dirname, 'LoginContainer.tsx'));
  assert.ok(compiled?.code);
  const module = { exports: {} };
  const modules: Record<string, unknown> = {
    'ming-ui': { Icon: () => null },
    'ming-ui/functions': {},
    'src/api/externalPortal': {
      getTwofactorInfo({ state }: { state: string }) {
        const result = deferred<{ email: string }>();
        calls.push({ state, result });
        return result.promise;
      },
    },
    'src/pages/AuthService/util.js': { getDialCode: () => '+86', getEmailOrTel: (value: string) => value },
    'src/utils/common': { browserIsMobile: () => false },
    'src/utils/sso': { getRequest: () => ({}) },
    'src/utils/services/security/encryption': {},
    '../style': { WrapUl: 'div' },
    '../util': {},
    './Content': () => React.createElement('div', null, 'regular login'),
    './Twofactor': ({ emailOrTel, loading }: { emailOrTel: string; loading: boolean }) =>
      React.createElement('div', null, loading ? 'loading' : emailOrTel),
  };
  new Function('module', 'exports', 'require', '_l', 'md', compiled.code)(
    module,
    module.exports,
    (name: string) => modules[name] ?? require(name),
    (name: string) => name,
    { global: { getCaptchaType: () => 1 } },
  );
  const { default: Login } = module.exports as { default: import('react').ComponentType<Record<string, unknown>> };
  const loginMode = { password: true };
  const render = (appId: string, state: string, status = -6) =>
    React.act(async () => {
      root.render(React.createElement(Login, { appId, state, status, loginMode }));
    });
  try {
    await render('a', 'old');
    await render('b', 'old');
    await render('b', 'new');
    await React.act(async () => calls[2]?.result.resolve({ email: 'latest@example.test' }));
    await React.act(async () => {
      calls[0]?.result.resolve({ email: 'stale-app@example.test' });
      calls[1]?.result.resolve({ email: 'stale-state@example.test' });
    });
    assert.match(target.textContent, /latest@example\.test/);
    assert.doesNotMatch(target.textContent, /stale/);
    await render('b', 'retry');
    await React.act(async () => calls[3]?.result.reject(new Error('offline')));
    const retry = target.querySelector('button');
    assert.ok(retry);
    await React.act(async () => {
      retry.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    assert.equal(calls[4]?.state, 'retry');
    await render('b', 'retry', 0);
    await React.act(async () => calls[4]?.result.resolve({ email: 'left-flow@example.test' }));
    assert.match(target.textContent, /regular login/);
    assert.doesNotMatch(target.textContent, /left-flow/);
  } finally {
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
