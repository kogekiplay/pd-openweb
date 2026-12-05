const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const { after, test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const { act, createElement: h, Profiler }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');

const browser = new Window();
const { document } = browser;
Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
after(() => browser.happyDOM.close());

const { code } = transformFileSync(join(__dirname, 'index.tsx'));
const loadLogin = new Function('require', 'module', 'exports', 'window', 'location', 'md', '_l', code);
const spinner = '<div class="pre" data-size="big"></div>';
const cachedLogin = {
  loginType: 1,
  accountId: 'id',
  encryptPassword: 'cached',
  account: 'ldap',
  projectId: 'cached-org',
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

type LoginProps = { step: string; loading: boolean; emailOrTel: string; fullName: string; projectId: string };
type CallbackArgs = { data: Record<string, unknown>; onChange: (next: Partial<LoginProps>) => void };
type FixtureOptions = {
  url?: string;
  request?: Record<string, string>;
  storage?: Record<string, string>;
  initialized?: boolean;
};

async function mountLogin(t: import('node:test').TestContext, options: FixtureOptions = {}) {
  const url = new URL(options.url || 'https://example.test/network');
  const request = options.request || {};
  const storage = new Map(Object.entries(options.storage || {}));
  const md = {
    global: {
      Config: { AccountUrl: 'https://account.example.test/' },
      SysSettings: { initialized: options.initialized ?? true, enableFooterInfo: true },
    },
  };
  const siteWindow = {
    md,
    localStorage: { getItem: (key: string) => storage.get(key) ?? null },
    platformENV: { isLocal: false, isOverseas: false },
  };
  const session = deferred<boolean>();
  const auto = deferred<{ accountResult: number }>();
  const project = deferred<{ projectId?: string }>();
  const lang = deferred<unknown[]>();
  const checkLogin = t.mock.fn(() => session.promise);
  const mDAccountAutoLogin = t.mock.fn((_args: Record<string, unknown>) => auto.promise);
  const getProjectSubDomainInfo = t.mock.fn((_args: { host: string; projectId: string }) => project.promise);
  const getProjectLang = t.mock.fn((_args: { projectId: string }) => lang.promise);
  const loginSuccessRedirect = t.mock.fn();
  const loginCallback = t.mock.fn((_args: CallbackArgs) => {});
  const ssoLogin = t.mock.fn((_returnUrl: string | undefined) => {});
  const part =
    (name: string) =>
    ({ children }: { children?: import('react').ReactNode }) =>
      h('div', { 'data-login-part': name }, children);
  const Container = t.mock.fn((props: LoginProps) =>
    h('div', { 'data-login-part': 'Container', 'data-step': props.step, 'data-loading': String(props.loading) }),
  );
  const Header = t.mock.fn(part('Header'));
  const stubs: Record<string, unknown> = {
    'ming-ui': { LoadDiv: ({ className, size }) => h('div', { className, 'data-size': size }) },
    'ming-ui/components/DocumentTitle': part('DocumentTitle'),
    'ming-ui/components/PhoneNumberInput/util': {},
    'src/api/appManagement': { getProjectLang },
    'src/api/login': { checkLogin, mDAccountAutoLogin },
    'src/api/privateSysSetting': {},
    'src/api/project': { getProjectSubDomainInfo },
    'src/components/ChangeLang': part('ChangeLang'),
    'src/pages/AuthService/components/Footer.jsx': part('Footer'),
    'src/pages/AuthService/components/form.less': {},
    'src/utils/sso': { getRequest: () => request },
    '../components/Bg': part('WrapBg'),
    '../components/Header': Header,
    '../style': { WrapCom: part('WrapCom') },
    '../util': { isTel: () => false, loginSuccessRedirect },
    './config': require('./config.ts'),
    './Container': Container,
    './util': { loginCallback, ssoLogin },
  };
  const mod = { exports: { default: (() => null) as import('react').ComponentType } };
  loadLogin(
    (id: string) => (Object.hasOwn(stubs, id) ? stubs[id] : require(id)),
    mod,
    mod.exports,
    siteWindow,
    url,
    md,
    (text: string) => text,
  );

  const host = document.createElement('div');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(() => act(() => root.unmount()));
  const commits: string[] = [];
  await act(() =>
    root.render(h(Profiler, { id: 'login', onRender: () => commits.push(host.innerHTML) }, h(mod.exports.default))),
  );

  return {
    url,
    host,
    commits,
    session,
    auto,
    project,
    lang,
    checkLogin,
    mDAccountAutoLogin,
    getProjectSubDomainInfo,
    getProjectLang,
    loginSuccessRedirect,
    loginCallback,
    ssoLogin,
    Container,
    Header,
  };
}

function assertOnlySpinner(login: Awaited<ReturnType<typeof mountLogin>>) {
  assert.deepEqual(login.commits, [spinner]);
  assert.equal(login.Container.mock.callCount(), 0);
  assert.equal(login.Header.mock.callCount(), 0);
  assert.equal(login.getProjectSubDomainInfo.mock.callCount(), 0);
}

test('active session redirects once with only the spinner ever committed', async t => {
  const login = await mountLogin(t, { storage: { LoginCheckList: JSON.stringify(cachedLogin) } });
  assertOnlySpinner(login);
  assert.equal(login.checkLogin.mock.callCount(), 1);
  await act(async () => login.session.resolve(true));
  assertOnlySpinner(login);
  assert.equal(login.loginSuccessRedirect.mock.callCount(), 1);
  assert.equal(login.ssoLogin.mock.callCount(), 0);
  assert.equal(login.mDAccountAutoLogin.mock.callCount(), 0);
});

test('signed-out organization login shows the form shell and fetches project info after checking', async t => {
  const ReturnUrl = 'https://example.test/app/example';
  const login = await mountLogin(t, { request: { ReturnUrl } });
  assertOnlySpinner(login);
  await act(async () => login.session.resolve(false));
  assert.ok(login.host.querySelector('.loginBox'));
  assert.deepEqual(login.ssoLogin.mock.calls[0]?.arguments, [ReturnUrl]);
  assert.deepEqual(login.getProjectSubDomainInfo.mock.calls[0]?.arguments, [{ host: 'example.test', projectId: '' }]);
  assert.equal(login.mDAccountAutoLogin.mock.callCount(), 0);

  await act(async () => login.project.resolve({ projectId: 'org' }));
  assert.deepEqual(login.getProjectLang.mock.calls[0]?.arguments, [{ projectId: 'org' }]);
  await act(async () => login.lang.reject(new Error('language request failed')));
  assert.ok(login.host.querySelector('[data-loading="false"]'));
});

test('successful automatic login invokes the callback without committing login UI', async t => {
  const login = await mountLogin(t, {
    request: { projectId: 'route-org', s: 'source' },
    storage: { LoginCheckList: JSON.stringify(cachedLogin) },
  });
  await act(async () => login.session.resolve(false));
  assertOnlySpinner(login);
  assert.deepEqual(login.mDAccountAutoLogin.mock.calls[0]?.arguments, [{ ...cachedLogin, regFrom: 'source' }]);
  await act(async () => login.auto.resolve({ accountResult: 1 }));
  assertOnlySpinner(login);
  assert.equal(login.loginCallback.mock.callCount(), 1);
  const callback = login.loginCallback.mock.calls[0]?.arguments[0];
  assert.ok(callback);
  assert.deepEqual(callback.data, { accountResult: 1, projectId: 'route-org', modeType: 1, isNetwork: true });

  await act(() => callback.onChange({ step: 'integrationLogin', loading: false }));
  assert.ok(login.host.querySelector('.loginBox [data-step="integrationLogin"][data-loading="false"]'));
});

for (const rejected of [false, true]) {
  test(`automatic login ${rejected ? 'rejection' : 'failure response'} falls back to the organization login`, async t => {
    t.mock.method(console, 'log', () => {});
    const login = await mountLogin(t, {
      storage: { LoginCheckList: JSON.stringify(cachedLogin), LoginName: 'person@example.test', LoginLDAPName: 'ldap' },
    });
    await act(async () => login.session.resolve(false));
    assertOnlySpinner(login);
    await act(async () =>
      rejected ? login.auto.reject(new Error('auto login failed')) : login.auto.resolve({ accountResult: 0 }),
    );
    assert.ok(login.host.querySelector('.loginBox'));
    assert.equal(login.getProjectSubDomainInfo.mock.callCount(), 1);
    assert.equal(login.loginCallback.mock.callCount(), 0);
    const props = login.Container.mock.calls.at(-1)?.arguments[0];
    assert.equal(props?.emailOrTel, 'person@example.test');
    assert.equal(props?.fullName, 'ldap');

    await act(async () => login.project.reject(new Error('project request failed')));
    assert.ok(login.host.querySelector('[data-loading="false"]'));
  });
}

test('session check rejection and malformed cached JSON leave the public login ready', async t => {
  const login = await mountLogin(t, { url: 'https://example.test/login', storage: { LoginCheckList: '{' } });
  assertOnlySpinner(login);
  await act(async () => login.session.reject(new Error('session check failed')));
  assert.ok(login.host.querySelector('.loginBox [data-loading="false"]'));
  assert.equal(login.mDAccountAutoLogin.mock.callCount(), 0);
  assert.equal(login.getProjectSubDomainInfo.mock.callCount(), 0);
});

const entraRequest = { appscheme: 'mobile-app', projectintergrationtype: '7', projectid: 'entra-org' };
test('Microsoft Entra app login bypasses the session check', async t => {
  const login = await mountLogin(t, { request: entraRequest });
  assert.match(login.commits[0] || '', /class="loginBox"/);
  assert.ok(login.host.querySelector('.loginBox [data-step="integrationLogin"][data-loading="false"]'));
  assert.equal(login.Container.mock.calls.at(-1)?.arguments[0].projectId, 'entra-org');
  assert.equal(login.checkLogin.mock.callCount(), 0);
});

test('platform initialization redirect takes priority and keeps login UI hidden', async t => {
  const login = await mountLogin(t, { initialized: false, request: entraRequest });
  assertOnlySpinner(login);
  assert.equal(login.url.href, 'https://account.example.test/createPlatformAdmin');
  assert.equal(login.checkLogin.mock.callCount(), 0);
});

test('Nginx root redirect requires GET, root URI, empty args and a session cookie', () => {
  const nginx = readFileSync(join(__dirname, '../../../../docker/nginx.conf'), 'utf8');
  const location = nginx.match(/location \/ \{([\s\S]+?)include rewrite\.setting;/)?.[1];
  assert.ok(location);
  const gate = [
    'set $root_authed $request_method;',
    'if ($uri = "/") { set $root_authed "${root_authed}R"; }',
    'if ($args = "") { set $root_authed "${root_authed}N"; }',
    'if ($cookie_md_pss_id != "") { set $root_authed "${root_authed}C"; }',
    'set $root_authed "${root_authed}$mobile";',
    'if ($root_authed = "GETRNC0") { add_header Cache-Control "no-store" always; return 302 /dashboard; }',
    'if ($root_authed = "GETRNC1") { add_header Cache-Control "no-store" always; return 302 /mobile/dashboard; }',
  ].join(' ');
  assert.ok(location.replace(/\s+/g, ' ').includes(gate));
  assert.ok(location.indexOf('set $root_authed') > location.indexOf('if ($request_uri ~ "portaluser")'));
  const rewrites = readFileSync(join(__dirname, '../../../../docker/rewrite.setting'), 'utf8');
  assert.match(rewrites, /^rewrite \^\/\$ \/login\.html break;$/m);
});
