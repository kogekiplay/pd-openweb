const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { join }: typeof import('node:path') = require('node:path');
const { after, test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const {
  transformFileSync,
}: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const browser = new Window();
const { document } = browser;
Object.assign(globalThis, { window: browser, document, IS_REACT_ACT_ENVIRONMENT: true });
after(() => browser.happyDOM.close());

const { act, createElement: h, Profiler, useState }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');

type Settings = { enableEmailRegister?: boolean; enableMobilePhoneRegister?: boolean; hideRegister?: boolean };
type AccountValue = { emailOrTel: string; dialCode: string };
type AuthUtil = {
  getAccountTypes: (isLogin?: boolean) => string;
  validation: (args: { keys: string[]; type: string; isForSendCode: boolean; info: Partial<AccountValue> }) => {
    isRight: boolean;
    warnList: Array<{ tipDom: string; warnTxt: string }>;
  };
};

const emailSettings = { enableEmailRegister: true, enableMobilePhoneRegister: false, hideRegister: true };

function setup(t: import('node:test').TestContext, settings: Settings = {}) {
  const md = { global: { SysSettings: settings } };
  const url = new URL('https://auth.example.test/login');
  const iti = {
    setNumber: t.mock.fn(),
    getSelectedCountryData: () => ({ dialCode: '86', iso2: 'cn' }),
    dialCodeTrigger: document.createElement('div'),
    destroy: t.mock.fn(),
  };
  const initIntlTelInput = t.mock.fn(() => iti);
  const createIntlTelInput = t.mock.fn(() => iti);
  const telIsValidNumber = t.mock.fn(() => true);
  const commonStubs = {
    'ming-ui/components/PhoneNumberInput/util': { initIntlTelInput, createIntlTelInput, telIsValidNumber },
    'src/utils/common': { getRequest: () => Object.fromEntries(url.searchParams) },
    'src/utils/expression': {},
    'src/utils/project': {},
  };

  function load<T>(file: string, stubs: Record<string, unknown>): T {
    const code = transformFileSync(join(__dirname, file))?.code;
    assert.ok(code);
    const mod = { exports: {} as T };
    new Function('module', 'exports', 'require', 'window', 'md', '_l', code)(
      mod,
      mod.exports,
      (id: string) => (Object.hasOwn(stubs, id) ? stubs[id] : require(id)),
      browser,
      md,
      (text: string) => text,
    );
    return mod.exports;
  }

  const util = load<AuthUtil>('util.ts', commonStubs);
  return { util, url, load, commonStubs, initIntlTelInput, createIntlTelInput, telIsValidNumber };
}

test('email-only settings apply to login and registration even when registration is hidden', t => {
  const { util } = setup(t, emailSettings);
  assert.equal(util.getAccountTypes(true), 'email');
  assert.equal(util.getAccountTypes(false), 'email');
});

test('allowMobile restores both account types on the current URL', t => {
  const { util, url } = setup(t, emailSettings);
  for (const value of ['1', 'true', 'TRUE']) {
    url.search = `?allowMobile=${value}`;
    assert.equal(util.getAccountTypes(true), 'emailOrTel');
    assert.equal(util.getAccountTypes(false), 'emailOrTel');
  }

  url.search = '?allowMobile=0';
  assert.equal(util.getAccountTypes(true), 'email');
});

test('mobile-only, both-enabled and unset registration settings select the expected account types', t => {
  const cases = [
    [{ enableEmailRegister: false, enableMobilePhoneRegister: true }, 'tel'],
    [{ enableEmailRegister: true, enableMobilePhoneRegister: true }, 'emailOrTel'],
    [{ enableEmailRegister: false, enableMobilePhoneRegister: false }, 'emailOrTel'],
    [{}, 'emailOrTel'],
  ] as const;

  for (const [settings, expected] of cases) {
    const { util } = setup(t, settings);
    assert.equal(util.getAccountTypes(true), expected);
    assert.equal(util.getAccountTypes(false), expected);
  }
});

test('email-only validation skips phone initialization and the SMS consent check', t => {
  const { util, initIntlTelInput, telIsValidNumber } = setup(t);
  const cases = [
    ['', '邮箱不能为空'],
    ['13800138000', '邮箱格式错误'],
    ['admin@example.test', ''],
  ] as const;

  for (const [emailOrTel, warning] of cases) {
    const result = util.validation({
      keys: ['email', 'code'],
      type: 'register',
      isForSendCode: true,
      info: { emailOrTel, dialCode: '' },
    });
    assert.deepEqual(result, {
      isRight: !warning,
      warnList: warning ? [{ tipDom: 'inputAccount', warnTxt: warning }] : [],
    });
  }
  assert.equal(initIntlTelInput.mock.callCount(), 0);
  assert.equal(telIsValidNumber.mock.callCount(), 0);
});

test('an email-only account input keeps its label, padding and empty dial code for numeric input', async t => {
  const { util, load, commonStubs, initIntlTelInput, createIntlTelInput } = setup(t, emailSettings);
  type AccountProps = AccountValue & {
    keys: string[];
    type: string;
    onChange: (value: Partial<AccountValue>) => void;
  };
  const { default: Account } = load<{ default: import('react').ComponentType<AccountProps> }>(
    'components/Inputs/Account.tsx',
    { ...commonStubs, 'ming-ui': {}, 'src/pages/AuthService/util.js': util },
  );
  const onChange = t.mock.fn((_value: Partial<AccountValue>) => {});
  function Form() {
    const [value, setValue] = useState<AccountValue>({ emailOrTel: '', dialCode: '' });
    return h(Account, {
      ...value,
      type: 'login',
      keys: ['email', 'password'],
      onChange: patch => {
        onChange(patch);
        if (patch.emailOrTel !== undefined) setValue(previous => ({ ...previous, ...patch }));
      },
    });
  }

  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    host.remove();
  });
  await act(() => root.render(h(Form)));
  const input = host.querySelector('input');
  assert.ok(input);
  assert.equal(input.type, 'text');
  assert.equal(input.name, 'username');
  assert.equal(input.getAttribute('autocomplete'), 'username');
  assert.equal(input.getAttribute('inputmode'), 'email');
  assert.equal(host.querySelector('.title')?.textContent, '邮箱');
  assert.equal(input.style.paddingLeft, '12px');

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')?.set;
    assert.ok(setValue);
    setValue.call(input, '13800138000');
    input.dispatchEvent(new browser.Event('input', { bubbles: true }));
  });

  const changes = onChange.mock.calls.map(call => call.arguments[0]).filter(change => change.emailOrTel !== undefined);
  assert.ok(changes.length > 0);
  for (const change of changes) {
    assert.equal(change.emailOrTel, '13800138000');
    assert.equal(change.dialCode, '');
  }
  assert.equal(input.value, '13800138000');
  assert.equal(input.style.paddingLeft, '12px');
  assert.equal(host.querySelector('.showIti, .mdIntlTelDialCodeTrigger, .iti__country-container'), null);
  assert.equal(createIntlTelInput.mock.callCount(), 0);
  assert.equal(initIntlTelInput.mock.callCount(), 0);
});

test('password inputs expose the right password-manager attributes on the first commit', async t => {
  const { load, commonStubs } = setup(t);
  const { default: Password } = load<{ default: import('react').ComponentType<{ keys: string[] }> }>(
    'components/Inputs/Password.tsx',
    { ...commonStubs, 'ming-ui/components/Icon': () => null },
  );
  const host = document.createElement('div');
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(() => act(() => root.unmount()));

  const firstCommits: Array<Array<string | null>> = [];
  for (const field of ['password', 'setPassword']) {
    await act(() =>
      root.render(
        h(
          Profiler,
          {
            id: field,
            key: field,
            onRender: (_id, phase) => {
              if (phase !== 'mount') return;
              const input = host.querySelector('input');
              assert.ok(input);
              firstCommits.push(['type', 'autocomplete', 'name'].map(attr => input.getAttribute(attr)));
            },
          },
          h(Password, { keys: ['email', field] }),
        ),
      ),
    );
  }

  assert.deepEqual(firstCommits, [
    ['password', 'current-password', 'password'],
    ['text', 'new-password', 'new-password'],
  ]);
});
