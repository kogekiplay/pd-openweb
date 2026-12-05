const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  ROOT,
  transformFileSync,
  readSource,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

type Service = (options: {
  projectId?: string;
  password?: string;
  verifyType?: number;
  verifyCode?: string;
  showVerifyType?: boolean;
  isNoneVerification?: boolean;
  closeImageValidation?: boolean;
  checkNeedAuth?: boolean;
  onBioVerifyFallback?: () => void;
  success?: () => void;
  fail?: (reason?: string) => void;
}) => void;
function fixture() {
  const code = (file: string) => {
    const result = transformFileSync(`${ROOT}/${file}`)?.code;
    assert.ok(result);
    return result;
  };
  const modules: Record<string, unknown> = { lodash: require('lodash') };
  const translate = (text: string) => text;
  const load = <T>(file: string, extras: Record<string, unknown> = {}): T => {
    const result = { exports: {} };
    new Function('require', 'module', 'exports', '_l', 'md', 'alert', code(file))(
      (moduleId: string) => {
        assert.ok(moduleId in modules, `Missing fixture module ${moduleId}`);
        return modules[moduleId];
      },
      result,
      result.exports,
      translate,
      { global: { getCaptchaType: () => 1 } },
      extras['alert'] || (() => {}),
    );
    return result.exports as T;
  };
  const requests: { endpoint: string; args: Record<string, unknown> }[] = [];
  let outcome: number | Error = 1;
  let captchaCount = 0;
  let rsaLoads = 0;
  let rsaUnavailable = false;
  let duplicateCaptcha = false;
  let bioVerifyAvailable = false;
  const call = (endpoint: string) => (args: Record<string, unknown>) => {
    requests.push({ endpoint, args });
    return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
  };
  modules['src/api/account'] = { checkAccount: call('password'), checkAccountIdentity: call('identity') };
  modules['src/utils/services/security/encryptionLoader'] = {
    async loadEncryption() {
      rsaLoads++;
      if (rsaUnavailable) throw new Error('RSA chunk unavailable');
      return (text: string) => `encrypted:${text}`;
    },
  };
  modules['src/utils/platform/browser/device'] = { isBioVerifyAvailable: () => bioVerifyAvailable };
  modules['../captcha'] = (callback: (data: { ret: number; ticket: string; randstr: string }) => void, cancel: () => void) => {
    captchaCount += 1;
    callback({ ret: 0, ticket: 'ticket', randstr: 'random' });
    if (duplicateCaptcha) {
      callback({ ret: 0, ticket: 'duplicate', randstr: 'random' });
      cancel();
    }
  };
  const verification = load<{
    getVerifyValueError(options: { verifyType?: number; password?: string; verifyCode?: string }): string;
  }>('src/utils/domain/security/verification.ts');
  modules['src/utils/domain/security/verification'] = verification;
  modules['src/utils/services/security/accountIdentity'] = load('src/utils/services/security/accountIdentity.ts');
  const { default: verify } = load<{ default: Service }>('src/ming-ui/functions/verifyPassword/index.ts');
  return {
    verify,
    verification,
    requests,
    captchaCount: () => captchaCount,
    rsaLoads: () => rsaLoads,
    setRsaUnavailable: (value: boolean) => { rsaUnavailable = value; },
    duplicateCaptcha: () => { duplicateCaptcha = true; },
    enableBioVerify() {
      bioVerifyAvailable = true;
    },
    reply: (value: number | Error) => {
      outcome = value;
    },
  };
}

test('modern verification forwards each code method and keeps the legacy password contract', async () => {
  const { verify, requests, captchaCount, rsaLoads } = fixture();
  for (const verifyType of [1, 2, 3]) {
    await new Promise<void>((success, fail) =>
      verify({
        projectId: 'org',
        verifyType,
        verifyCode: ' 123456 ',
        showVerifyType: true,
        isNoneVerification: true,
        success,
        fail,
      }),
    );
    assert.deepEqual(requests.at(-1), {
      endpoint: 'identity',
      args: { projectId: 'org', type: verifyType, verifyCode: '123456', isNoneVerification: true },
    });
  }
  assert.equal(captchaCount(), 0);
  assert.equal(rsaLoads(), 0);
  await new Promise<void>((success, fail) => verify({ password: 'password', success, fail }));
  assert.equal(captchaCount(), 1);
  assert.deepEqual(requests.at(-1), {
    endpoint: 'password',
    args: {
      projectId: '',
      isNoneVerification: false,
      ticket: 'ticket',
      randStr: 'random',
      captchaType: 1,
      password: 'encrypted:password',
    },
  });
  await new Promise<void>((success, fail) =>
    verify({ projectId: 'org', password: 'password', showVerifyType: true, closeImageValidation: true, success, fail }),
  );
  assert.equal(requests.at(-1)?.args['type'], 0);
  assert.equal(requests.at(-1)?.args['projectId'], 'org');
});

test('preflight sends only the organization and preserves skip-policy and failure outcomes', async () => {
  const { verify, verification, reply, requests } = fixture();
  assert.ok(verification.getVerifyValueError({ password: '   ' }));
  assert.ok(verification.getVerifyValueError({ verifyType: 3, verifyCode: '123' }));
  assert.equal(verification.getVerifyValueError({ verifyType: 3, verifyCode: '123456' }), '');
  for (const [status, expected] of [
    [6, 'showPasswordAndNoneVerification'],
    [9, 'showPassword'],
  ] as const) {
    reply(status);
    const result = await new Promise(resolve =>
      verify({ projectId: 'mobile-org', checkNeedAuth: true, fail: resolve }),
    );
    assert.equal(result, expected);
    assert.deepEqual(requests.at(-1), { endpoint: 'identity', args: { projectId: 'mobile-org' } });
  }
  reply(new Error('offline'));
  await new Promise(resolve => verify({ projectId: 'org', checkNeedAuth: true, fail: resolve }));
  const mobile = readSource(ROOT, 'src/pages/Mobile/components/RecordInfo/RecordAction/index.tsx');
  assert.match(
    mobile,
    /MobileVerifyPassword\.confirm\(\{\s*projectId,[\s\S]*?showVerifyType: true,[\s\S]*?allowNoVerify:/,
  );
});

test('native verification completes on success and returns to password on failure or cancellation', () => {
  const { verify, requests, enableBioVerify } = fixture();
  const scenarios = ['unavailable', 'success', 'cancel', 'fail', 'throw'] as const;
  let completed = 0;
  let fallback = 0;
  let failed = 0;

  for (const scenario of scenarios) {
    if (scenario !== 'unavailable') enableBioVerify();
    Reflect.set(globalThis, 'window', {
      md_js: {
        bioVerify(callbacks: Record<'success' | 'cancel' | 'fail', () => void>) {
          if (scenario === 'unavailable') assert.fail('The native SDK is unavailable');
          if (scenario === 'throw') throw new Error('native bridge unavailable');
          callbacks[scenario]();
          callbacks.success();
        },
      },
    });
    verify({
      projectId: 'org',
      verifyType: 4,
      showVerifyType: true,
      onBioVerifyFallback: () => {
        fallback += 1;
      },
      success: () => {
        completed += 1;
      },
      fail: () => {
        failed += 1;
      },
    });
  }
  Reflect.deleteProperty(globalThis, 'window');
  assert.equal(completed, 1);
  assert.equal(fallback, 4);
  assert.equal(failed, 4);
  assert.deepEqual(requests, []);
});


test('a failed RSA chunk sends zero requests and a verified retry settles once', async () => {
  const { verify, requests, setRsaUnavailable, duplicateCaptcha, rsaLoads } = fixture();
  duplicateCaptcha();
  setRsaUnavailable(true);
  let failures = 0;
  await new Promise<void>(resolve => verify({
    password: 'secret',
    success: () => assert.fail('RSA failure should fail closed'),
    fail() { failures++; resolve(); },
  }));
  assert.equal(failures, 1);
  assert.equal(requests.length, 0);
  assert.equal(rsaLoads(), 1);

  setRsaUnavailable(false);
  let successes = 0;
  await new Promise<void>((resolve, reject) => verify({
    password: 'secret',
    success() { successes++; resolve(); },
    fail: reject,
  }));
  await Promise.resolve();
  assert.equal(successes, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0]?.args['password'], 'encrypted:secret');
  assert.equal(requests[0]?.args['ticket'], 'ticket');
});
