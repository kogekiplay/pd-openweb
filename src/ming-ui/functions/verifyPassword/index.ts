import accountAjax from 'src/api/account';
import { getVerifyPasswordErrorMessage, isVerifyCodeType, VERIFY_TYPE } from 'src/utils/domain/security/verification';
import { isBioVerifyAvailable } from 'src/utils/platform/browser/device';
import { buildAccountIdentityParams } from 'src/utils/services/security/accountIdentity';
import { loadEncryption } from 'src/utils/services/security/encryptionLoader';
import captcha, { type CaptchaResult } from '../captcha';

export type VerifyInfo = {
  password?: string;
  verifyCode?: string;
  verifyType?: number;
  isNoneVerification?: boolean;
  onBioVerifyFallback?: () => void;
};

type Failure = 'showPasswordAndNoneVerification' | 'showPassword';
type BioVerifySdk = {
  bioVerify(options: { success: () => void; fail: () => void; cancel: () => void }): void;
};

export type VerifyPasswordOptions = VerifyInfo & {
  projectId?: string | undefined;
  closeImageValidation?: boolean | undefined;
  showVerifyType?: boolean | undefined;
  checkNeedAuth?: boolean | undefined;
  customActionName?: string | undefined;
  ignoreAlert?: boolean | undefined;
  success?: () => void;
  fail?: (reason?: Failure) => void;
};

export default function verifyPassword({
  projectId = '',
  password = '',
  verifyCode = '',
  verifyType = VERIFY_TYPE.password,
  closeImageValidation = false,
  isNoneVerification = false,
  showVerifyType = false,
  checkNeedAuth = false,
  customActionName = '',
  ignoreAlert = false,
  onBioVerifyFallback,
  success = () => {},
  fail = () => {},
}: VerifyPasswordOptions) {
  if (!checkNeedAuth && verifyType === VERIFY_TYPE.bioVerify) {
    let settled = false;
    const fallback = () => {
      if (settled) return;
      settled = true;
      onBioVerifyFallback?.();
      fail();
    };

    if (!isBioVerifyAvailable()) {
      fallback();
      return;
    }

    try {
      const sdk = window['md_js'] as BioVerifySdk;
      sdk.bioVerify({
        success: () => {
          if (settled) return;
          settled = true;
          success();
        },
        fail: fallback,
        cancel: fallback,
      });
    } catch {
      fallback();
    }
    return;
  }

  const usesCode = isVerifyCodeType(verifyType);
  const actionName =
    customActionName ||
    (checkNeedAuth || showVerifyType || closeImageValidation || isNoneVerification || usesCode
      ? 'checkAccountIdentity'
      : 'checkAccount');
  const request = Reflect.get(accountAjax, actionName) as ((args: ApiArgs) => Promise<number>) | undefined;

  let settled = false;
  const complete = (callback: () => void) => {
    if (settled) return;
    settled = true;
    callback();
  };
  const showCaptcha = () => {
    let answered = false;
    captcha(
      result => {
        if (answered || settled) return;
        answered = true;
        void submit(result);
      },
      () => {
        if (answered) return;
        answered = true;
        complete(fail);
      },
    );
  };
  const submit = async ({ ret, ticket, randstr }: CaptchaResult) => {
    if (ret !== 0 || !request) return complete(fail);
    let statusCode;
    try {
      const captchaType = md.global.getCaptchaType();
      const credentials = { projectId, isNoneVerification, ticket, randStr: randstr, captchaType };
      const isIdentityCheck = actionName === 'checkAccountIdentity';
      const encryptedPassword =
        !checkNeedAuth && !(isIdentityCheck && usesCode) ? (await loadEncryption())(password) : undefined;
      const args = checkNeedAuth
        ? { projectId }
        : isIdentityCheck
          ? buildAccountIdentityParams({ ...credentials, encryptedPassword, verifyType, verifyCode: verifyCode.trim() })
          : { ...credentials, password: encryptedPassword };
      statusCode = await request(args);
    } catch {
      return complete(fail);
    }
    if (statusCode === 1) {
      complete(success);
    } else if (statusCode === 10 && !checkNeedAuth && !usesCode) {
      showCaptcha();
    } else if (checkNeedAuth && (statusCode === 6 || statusCode === 9)) {
      complete(() => fail(statusCode === 6 ? 'showPasswordAndNoneVerification' : 'showPassword'));
    } else {
      if (!ignoreAlert) alert(getVerifyPasswordErrorMessage(statusCode, verifyType), 2);
      complete(fail);
    }
  };

  if (closeImageValidation || checkNeedAuth || usesCode) void submit({ ret: 0 });
  else showCaptcha();
}
