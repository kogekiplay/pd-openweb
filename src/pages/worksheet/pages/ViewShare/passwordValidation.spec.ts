import type { Deferred } from '../../../../../scripts/spec-fixtures/deferred';

// React.act is available in the development build, including when invoked by release.
process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const React: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');
const { deferred }: { deferred: <T>() => Deferred<T> } = require('../../../../../scripts/spec-fixtures/deferred.ts');

type Response = { resultCode: number; data?: Record<string, string> };
type Validate = (value: string, captcha: Record<string, unknown>) => Promise<Response>;

for (const kind of ['ViewShare', 'RecordShare']) {
  test(
    `${kind} password checks settle on wrong password, offline, restricted access and retry`,
    { timeout: 2000 },
    async () => {
      const browser = new Window({
        url: `https://example.test/public/${kind === 'ViewShare' ? 'view' : 'record'}/share`,
      });
      const { document } = browser;
      const target = document.createElement('div');
      target.id = 'app';
      document.body.append(target);
      const root = createRoot(target as unknown as HTMLElement);
      let entry: import('react').ReactNode;
      let validator: Validate | undefined;
      const requests: { args: unknown; result: Deferred<Response> }[] = [];
      const theme: string[] = [];
      const globals = {
        window: browser,
        document,
        location: browser.location,
        localStorage: browser.localStorage,
        sessionStorage: browser.sessionStorage,
        IS_REACT_ACT_ENVIRONMENT: true,
      };
      Object.assign(globalThis, globals);
      const modules: Record<string, unknown> = {
        'react-dom/client': {
          createRoot: () => ({
            render: (element: import('react').ReactNode) => {
              entry = element;
            },
          }),
        },
        'src/api/worksheet': {
          getShareInfoByShareId(args: unknown) {
            const result = deferred<Response>();
            requests.push({ args, result });
            return result.promise;
          },
        },
        'worksheet/components/ShareState': {
          SHARE_STATE: { 14: 'wrong password' },
          ShareState: () => null,
          VerificationPass: ({ validatorPassPromise }: { validatorPassPromise: Validate }) => {
            validator = validatorPassPromise;
            return null;
          },
        },
        'src/common/preall': () => {},
        'src/common/providers/theme/AntdThemeProvider': ({ children }: { children?: import('react').ReactNode }) =>
          React.createElement(React.Fragment, null, children),
        'src/common/theme/applyThemeVars': {
          applyAppTheme: (seed: string) => theme.push(seed),
          resetToPlatformTheme: () => {},
        },
        'src/utils/common': { getRequest: () => ({}), pathCompletion: (value: string) => value },
        'src/utils/app': { shareGetAppLangDetail: () => Promise.resolve(false) },
        'src/router/globalEvents': () => {},
        'src/components/restrictAccessStatus': () => React.createElement('div', null, 'restricted'),
        './RecordShare': () => React.createElement('div', null, 'success'),
        './ViewSahre': () => React.createElement('div', null, 'success'),
        'ming-ui/components/DocumentTitle': () => null,
        'ming-ui': { LoadDiv: () => null },
      };
      const artifact = transformFileSync(path.join(__dirname, '..', kind, 'index.tsx'));
      assert.ok(artifact?.code);
      const module = { exports: {} };
      new Function('module', 'exports', 'require', '_l', artifact.code)(
        module,
        module.exports,
        (name: string) => modules[name] ?? require(name),
        (text: string) => text,
      );
      const locked = { resultCode: 14, data: { appIconColor: '#f8eeee' } };
      const unlocked = {
        resultCode: 1,
        data: { rowId: 'row', clientId: 'access', appId: 'app', projectId: 'project' },
      };
      let mounted = false;
      const mount = async () => {
        await React.act(async () => root.render(entry));
        mounted = true;
        await React.act(async () => requests.at(-1)?.result.resolve(locked));
        assert.ok(validator);
      };
      const clear = async () => {
        await React.act(async () => root.render(null));
        mounted = false;
      };
      const check = async (settle: (result: Deferred<Response>) => void, message?: string) => {
        assert.ok(validator);
        const pending = validator('test', { ticket: 'captcha' });
        const request = requests.at(-1);
        assert.ok(request);
        assert.equal((request.args as { password: string }).password, 'test');
        await React.act(async () => {
          settle(request.result);
          if (message) await assert.rejects(pending, error => error === message);
          else assert.equal(await pending, unlocked);
        });
      };
      try {
        await mount();
        if (kind === 'ViewShare') assert.deepEqual(theme, ['#f8eeee']);
        await check(result => result.resolve(locked), 'wrong password');
        await check(result => result.reject(new Error('offline')), '网络错误，请稍后重试');
        await check(result => result.resolve(unlocked));
        assert.equal(target.textContent, 'success');
        await clear();
        await mount();
        await check(result => result.reject({ errorCode: 300016 }), '网络错误，请稍后重试');
        assert.equal(target.textContent, 'restricted');
        await clear();
        await mount();
        assert.ok(validator);
        const late = validator('test', {});
        await clear();
        // The completed request may settle its caller after disposal, but it cannot write storage or the DOM.
        browser.sessionStorage.removeItem('share');
        requests.at(-1)?.result.resolve(unlocked);
        assert.equal(await late, unlocked);
        assert.equal(browser.sessionStorage.getItem('share'), null);
        assert.equal(target.textContent, '');
      } finally {
        if (mounted) await clear();
        await React.act(async () => root.unmount());
        for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
        await browser.happyDOM.close();
      }
    },
  );
}
