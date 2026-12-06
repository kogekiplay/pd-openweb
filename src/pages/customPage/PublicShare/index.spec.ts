import type { SpecHarness } from '../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const harness: SpecHarness = require('../../../../scripts/spec-harness.ts');

test('custom-page password submission settles on network failure, wrong password, and success', async () => {
  const browser = new Window({ url: 'https://example.test/public/page/key' });
  const { document } = browser;
  const globals = { window: browser, document, location: browser.location, IS_REACT_ACT_ENVIRONMENT: true };
  Object.assign(globalThis, globals);
  const target = document.createElement('div');
  target.id = 'app';
  document.body.append(target);
  const root = createRoot(target as unknown as HTMLElement);
  const wrapper = ({ children }: { children?: import('react').ReactNode }) =>
    React.createElement('div', null, children);
  const apiRequests: Record<string, unknown>[] = [];
  const offline = new Error('offline');
  const wrongPassword = '密码错误';
  const response = {
    resultCode: 1,
    data: { appId: 'app', projectId: 'project', sourceId: 'page', pageTitle: 'Shared' },
  };
  type Submit = (value: string, captcha: { ticket: string }) => Promise<unknown>;
  let submit: Submit;
  const modules: Record<string, unknown> = {
    'ming-ui': { LoadDiv: () => null },
    'react-dom/client': { createRoot: () => root },
    'react-redux': { Provider: wrapper },
    'styled-components': { div: () => wrapper },
    'src/common/providers/theme/AntdThemeProvider': wrapper,
    'src/common/theme/applyThemeVars': {
      applyAppTheme: () => {},
      resetToPlatformTheme: () => {},
    },
    'src/api/appManagement': {
      async getEntityShareById(request: Record<string, unknown>) {
        if (request['password']) {
          apiRequests.push(request);
          if (apiRequests.length === 1) throw offline;
          if (apiRequests.length === 2) return { resultCode: 19 };
          return response;
        }
        return { resultCode: 18, data: {} };
      },
    },
    'worksheet/components/ShareState': {
      SHARE_STATE: { 19: wrongPassword },
      VerificationPass: ({ validatorPassPromise }: { validatorPassPromise: Submit }) => {
        submit = validatorPassPromise;
        return React.createElement('span', null, 'Password form');
      },
    },
    'src/pages/PageHeader/redux/action': { changeAppColor: () => ({}), syncAppDetail: () => ({}) },
    'src/redux/configureStore': { dispatch() {} },
    'src/utils/app': { shareGetAppLangDetail: async () => undefined },
    'src/utils/common': { browserIsMobile: () => false, getRequest: () => ({}) },
    'src/pages/customPage/pageContent': ({ pageTitle }: { pageTitle: string }) =>
      React.createElement('span', null, pageTitle),
  };
  const compiled = harness.transformFileSync(path.join(__dirname, 'index.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);

  const unhandled: unknown[] = [];
  const onUnhandled = (error: unknown) => unhandled.push(error);
  process.on('unhandledRejection', onUnhandled);
  const captcha = { ticket: 'captcha' };
  const enteredPassword = 'fixture';
  try {
    await React.act(async () => {
      new Function(
        'require',
        'sessionStorage',
        'safeLocalStorageSetItem',
        'setInterval',
        'clearInterval',
        compiled.code,
      )(
        (name: string) => {
          if (Object.hasOwn(modules, name)) return modules[name];
          if (['react', 'react/jsx-runtime', 'classnames', 'lodash'].includes(name)) return require(name);
          return () => null;
        },
        browser.sessionStorage,
        () => {},
        () => 0,
        () => {},
      );
    });
    assert.match(target.textContent, /Password form$/);
    const rejectedWith = async (expected: unknown) => {
      await React.act(async () => {
        const result = await Promise.race([
          submit(enteredPassword, captcha).then(
            value => ({ value }),
            error => ({ error }),
          ),
          new Promise(resolve => setImmediate(() => resolve('pending'))),
        ]);
        assert.deepEqual(result, { error: expected });
      });
      assert.match(target.textContent, /Password form$/);
    };
    await rejectedWith(offline);
    await rejectedWith(wrongPassword);
    await React.act(async () => {
      assert.equal(await submit(enteredPassword, captcha), response);
    });
    assert.equal(target.textContent, 'Shared');
    assert.deepEqual(
      apiRequests,
      Array.from({ length: 3 }, () => ({
        id: 'key',
        sourceType: 21,
        password: enteredPassword,
        ticket: 'captcha',
      })),
    );
    assert.deepEqual(unhandled, []);
  } finally {
    process.off('unhandledRejection', onUnhandled);
    await React.act(async () => root.unmount());
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
    await browser.happyDOM.close();
  }
});
