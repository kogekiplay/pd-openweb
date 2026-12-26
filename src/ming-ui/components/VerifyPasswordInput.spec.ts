import type { ComponentType, ReactNode } from 'react';
import type { HTMLInputElement } from 'happy-dom';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');

const harness: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');

function loadModule<T>(filePath: string, resolveLocal: (req: string) => unknown): T {
  const compiled = harness.transformFileSync(filePath);
  assert.ok(compiled && typeof compiled.code === 'string', `failed to transform ${filePath}`);
  const mod: { exports: Record<string, unknown> } = { exports: {} };
  new Function('module', 'exports', 'require', '__dirname', '__filename', compiled.code)(
    mod,
    mod.exports,
    resolveLocal,
    path.dirname(filePath),
    filePath,
  );
  return mod.exports as T;
}

test('VerifyPasswordInput and SecretKey expose current-password and password-manager ignore attributes', async t => {
  const browser = new Window();
  const previousGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    HTMLElement: globalThis.HTMLElement,
    HTMLInputElement: Reflect.get(globalThis, 'HTMLInputElement'),
    IS_REACT_ACT_ENVIRONMENT: Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT'),
    getComputedStyle: Reflect.get(globalThis, 'getComputedStyle'),
    _l: Reflect.get(globalThis, '_l'),
    md: Reflect.get(globalThis, 'md'),
  };

  Object.assign(globalThis, {
    window: browser,
    document: browser.document,
    HTMLElement: browser.HTMLElement,
    HTMLInputElement: browser.HTMLInputElement,
    IS_REACT_ACT_ENVIRONMENT: true,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    _l: (text: string) => text,
    md: {
      global: {
        Account: {
          mobilePhone: '13800138000',
          email: 'owner@example.com',
        },
        getCaptchaType: () => 0,
      },
    },
  });

  const React: typeof import('react') = require('react');
  const { act, createElement } = React;
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const antd = require('antd');
  const styled = require('styled-components');

  const passthrough = ({ children }: { children?: ReactNode }) => createElement('div', null, children ?? null);
  const stubCheckbox = () => null;
  const stubIcon = () => null;

  const verification = require(path.join(harness.ROOT, 'src/utils/domain/security/verification.ts'));
  const verifyConfig = require(path.join(__dirname, 'VerifyPasswordInput/config.ts'));

  const RealInput = loadModule<{ default: ComponentType<Record<string, unknown>> }>(
    path.join(__dirname, 'Input.tsx'),
    req => {
      if (req === 'react') return React;
      if (req === 'antd') return antd;
      if (req === 'src/utils/control') return { formatNumberFromInput: (value: string) => value };
      return require(req);
    },
  ).default;

  const RealVerifyPasswordInput = loadModule<{ default: ComponentType<Record<string, unknown>> }>(
    path.join(__dirname, 'VerifyPasswordInput.tsx'),
    req => {
      if (req === 'react') return React;
      if (req === 'antd') return antd;
      if (req === 'styled-components') return styled;
      if (req === 'ming-ui') return { Checkbox: stubCheckbox, Icon: stubIcon };
      if (req === 'ming-ui/antd-components') return { Select: passthrough, Tooltip: passthrough };
      if (req === 'ming-ui/functions/captcha') return () => {};
      if (req === 'src/api/account') return { sendVerifyCode: () => Promise.resolve(1) };
      if (req === 'src/api/accountSetting') {
        return { getAccountSettings: () => Object.assign(Promise.resolve({}), { abort() {} }) };
      }
      if (req === 'src/utils/common') return { browserIsMobile: () => false, pathCompletion: (p: string) => p };
      if (req === 'src/utils/domain/security/verification') return verification;
      if (req === 'src/utils/platform/browser/device') return { isBioVerifyAvailable: () => false };
      if (req === './VerifyPasswordInput/config') return verifyConfig;
      return require(req);
    },
  ).default;

  const RealSecretKey = loadModule<{ default: ComponentType<Record<string, unknown>> }>(
    path.join(harness.ROOT, 'src/pages/worksheetApi/components/SecretKey/index.tsx'),
    req => {
      if (req === 'react') return React;
      if (req === 'styled-components') return styled;
      if (req === 'ming-ui') {
        return {
          Checkbox: stubCheckbox,
          Dialog: ({ children, className }: { children?: ReactNode; className?: string }) =>
            createElement('div', { className, 'data-testid': 'secret-key-dialog' }, children ?? null),
          Icon: stubIcon,
          Input: RealInput,
          LoadDiv: () => null,
          RadioGroup: () => null,
          SvgIcon: () => null,
          Switch: () => null,
          VerifyPasswordInput: RealVerifyPasswordInput,
        };
      }
      if (req === 'src/api/appManagement') return {};
      if (req === 'src/components/verifyPassword') return () => {};
      if (req === 'src/pages/worksheet/constants/enum') return { VIEW_DISPLAY_TYPE: {}, VIEW_TYPE_ICON: [] };
      if (req === 'src/utils/app') return { getTranslateInfo: () => ({}) };
      return require(req);
    },
  ).default;

  const container = browser.document.createElement('div');
  browser.document.body.appendChild(container);
  const root = createRoot(container);

  const setInputValue = async (input: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')?.set;
    assert.ok(setter, 'HTMLInputElement value setter must exist');
    await act(() => {
      setter.call(input, value);
      input.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
  };

  try {
    await t.test('VerifyPasswordInput renders current-password input without decoy and emits onChange', async () => {
      const changes: Array<Record<string, unknown>> = [];
      await act(() => {
        root.render(
          createElement(RealVerifyPasswordInput, {
            onChange: (info: Record<string, unknown>) => changes.push(info),
          }),
        );
      });

      const inputs = [...container.querySelectorAll<HTMLInputElement>('input')];
      assert.equal(inputs.length, 1, 'should render only the real password input without a decoy input');
      assert.equal(container.querySelector('input[name="verifyPasswordInput"]'), null);

      const passwordInput = container.querySelector<HTMLInputElement>('input[type="password"]');
      assert.ok(passwordInput, 'should render a real password input');
      assert.equal(passwordInput.getAttribute('autocomplete'), 'current-password');
      assert.equal(passwordInput.getAttribute('name'), 'current-password');
      assert.equal(
        inputs.some(input => input.getAttribute('autocomplete') === 'new-password'),
        false,
        'no input should use autocomplete="new-password"',
      );

      await setInputValue(passwordInput, 'CurrentPass123!');
      assert.equal(passwordInput.value, 'CurrentPass123!');
      assert.deepEqual(changes.at(-1), {
        password: 'CurrentPass123!',
        isNoneVerification: false,
      });
    });

    await t.test('SecretKey dialog marks name input to ignore password managers alongside current-password', async () => {
      await act(() => {
        root.render(
          createElement(RealSecretKey, {
            appId: 'app-1',
            getAuthorizes: () => {},
            onClose: () => {},
          }),
        );
      });

      const nameInput = container.querySelector<HTMLInputElement>('input[name="authorizeName"]');
      assert.ok(nameInput, 'SecretKey name input should render with name="authorizeName"');
      assert.equal(nameInput.getAttribute('autocomplete'), 'off');
      assert.equal(nameInput.hasAttribute('data-1p-ignore'), true);
      assert.equal(nameInput.getAttribute('data-1p-ignore'), 'true');
      assert.equal(nameInput.getAttribute('data-lpignore'), 'true');
      assert.equal(nameInput.getAttribute('data-bwignore'), 'true');

      const passwordInput = container.querySelector<HTMLInputElement>('input[type="password"]');
      assert.ok(passwordInput, 'SecretKey should render VerifyPasswordInput password field');
      assert.equal(passwordInput.getAttribute('autocomplete'), 'current-password');
      assert.equal(passwordInput.getAttribute('name'), 'current-password');
      assert.equal(container.querySelector('input[name="verifyPasswordInput"]'), null);
      assert.equal(container.querySelector('input[autocomplete="new-password"]'), null);
    });
  } finally {
    await act(() => root.unmount());
    container.remove();
    Object.assign(globalThis, previousGlobals);
    await browser.happyDOM.close();
  }
});
