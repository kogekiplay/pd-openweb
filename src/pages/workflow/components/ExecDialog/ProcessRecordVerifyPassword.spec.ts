const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const React: typeof import('react') = require('react');
const {
  ROOT,
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

type Props = Record<string, unknown>;
type Verification = {
  projectId: string;
  checkNeedAuth?: boolean;
  success: () => void;
  fail: (result?: string) => void;
} & Props;

function fixture() {
  const requests: Verification[] = [];
  const alerts: string[] = [];
  const dialogs: Props[] = [];
  const sheets: { extra: unknown; closed: boolean }[] = [];
  const verifyPassword = (request: Verification) => {
    requests.push(request);
  };
  const VerifyPasswordInput = () => null;
  const MobileButton = () => null;
  const dependencies: Record<string, unknown> = {
    'ming-ui': { VerifyPasswordInput, VerifyPasswordConfirm: { confirm: (props: Props) => dialogs.push(props) } },
    'ming-ui/functions/verifyPassword': verifyPassword,
    'antd-mobile': {
      Button: MobileButton,
      ActionSheet: {
        show({ extra }: { extra: unknown }) {
          const sheet = { extra, closed: false };
          sheets.push(sheet);
          return {
            close() {
              sheet.closed = true;
            },
          };
        },
      },
    },
  };

  function load<T>(path: string): T {
    const code = transformFileSync(`${ROOT}/${path}`)?.code;
    assert.ok(code);
    const module = { exports: {} };
    new Function('module', 'exports', 'require', '_l', 'alert', code)(
      module,
      module.exports,
      (name: string) => {
        if (name in dependencies) return dependencies[name];
        if (['react', 'react/jsx-runtime', 'lodash', 'classnames', 'moment', 'prop-types'].includes(name))
          return require(name);
        return {};
      },
      (text: string) => text,
      (message: string) => alerts.push(message),
    );
    return module.exports as T;
  }

  dependencies['src/utils/domain/security/verification'] = load('src/utils/domain/security/verification.ts');
  const { default: Header } = load<{
    default: new (props: { projectId: string }) => { safeAuthentication(onVerified: () => void): void };
  }>('src/pages/workflow/components/ExecDialog/Header.tsx');
  const { default: Footer } = load<{
    default: new (props: { instance: { companyId: string; flowNode: { encrypt: boolean } } }) => {
      handleClick(id: string): void;
      request(action: string): void;
    };
  }>('src/pages/Mobile/ProcessRecord/Footer/index.tsx');
  return { Header, Footer, VerifyPasswordInput, MobileButton, dialogs, sheets, requests, alerts };
}

function findElement(
  tree: unknown,
  match: (element: import('react').ReactElement<Props>) => boolean,
): Props | undefined {
  if (Array.isArray(tree)) {
    for (const child of tree) {
      const props = findElement(child, match);
      if (props) return props;
    }
  }
  if (!React.isValidElement<Props>(tree)) return undefined;
  return match(tree) ? tree.props : findElement(tree.props['children'], match);
}

test('ExecDialog uses the organization preflight to configure the shared verification dialog', () => {
  const { Header, requests, dialogs } = fixture();
  const header = new Header({ projectId: 'approval-org' });
  let approved = 0;
  const submit = () => {
    approved += 1;
  };

  header.safeAuthentication(submit);
  const preflight = requests.at(-1);
  assert.ok(preflight);
  assert.equal(preflight.projectId, 'approval-org');
  assert.equal(preflight.checkNeedAuth, true);
  preflight.success();
  assert.equal(approved, 1);
  assert.equal(dialogs.length, 0);

  for (const [reason, allowNoVerify] of [
    ['showPassword', false],
    ['showPasswordAndNoneVerification', true],
  ] as const) {
    header.safeAuthentication(submit);
    requests.at(-1)?.fail(reason);
    assert.deepEqual(dialogs.at(-1), {
      title: '安全认证',
      projectId: 'approval-org',
      isRequired: true,
      showVerifyType: true,
      closeImageValidation: true,
      allowNoVerify,
      onOk: submit,
    });
  }
  header.safeAuthentication(submit);
  requests.at(-1)?.fail();
  assert.equal(dialogs.length, 2);
});

test('ProcessRecord forwards the organization and complete verification values when submitting', () => {
  const { Footer, VerifyPasswordInput, MobileButton, requests, sheets, alerts } = fixture();
  const footer = new Footer({ instance: { companyId: 'record-org', flowNode: { encrypt: true } } });
  const submitted: string[] = [];
  footer.request = action => submitted.push(action);

  for (const [reason, allowNoVerify, credentials] of [
    ['showPassword', false, { verifyType: 0, password: 'password', isNoneVerification: false }],
    ['showPasswordAndNoneVerification', true, { verifyType: 1, verifyCode: '123456', isNoneVerification: true }],
    ['showPassword', false, { verifyType: 2, verifyCode: '123456', isNoneVerification: false }],
    ['showPassword', false, { verifyType: 3, verifyCode: '123456', isNoneVerification: false }],
    ['showPassword', false, { verifyType: 4, onBioVerifyFallback: () => {} }],
  ] as const) {
    footer.handleClick('submit');
    const preflight = requests.at(-1);
    assert.ok(preflight);
    assert.equal(preflight.projectId, 'record-org');
    assert.equal(preflight.checkNeedAuth, true);
    preflight.fail(reason);
    const sheet = sheets.at(-1);
    assert.ok(sheet);
    const input = findElement(sheet.extra, element => element.type === VerifyPasswordInput);
    assert.ok(input);
    assert.equal(input['showVerifyType'], true);
    assert.equal(input['allowNoVerify'], allowNoVerify);
    const change = input['onChange'] as (value: Props) => void;
    const button = findElement(
      sheet.extra,
      element => element.type === MobileButton && element.props['color'] === 'primary',
    );
    assert.ok(button);
    const confirm = button['onClick'] as () => void;

    confirm();
    assert.equal(requests.at(-1), preflight);
    assert.equal(alerts.at(-1), '请输入密码');

    change(credentials);
    const attempts = requests.length;
    confirm();
    confirm();
    assert.equal(requests.length, attempts + 1);
    const verification = requests.at(-1);
    assert.ok(verification);
    for (const [key, value] of Object.entries(credentials)) assert.equal(verification[key], value);
    assert.equal(verification.projectId, 'record-org');
    assert.equal(verification.showVerifyType, true);
    assert.equal(verification.closeImageValidation, true);
    verification.success();
    assert.equal(sheet.closed, true);
  }
  assert.deepEqual(submitted, Array<string>(5).fill('submit'));
});
