import accountAjax from 'src/api/account';
import { getVerifyPasswordErrorMessage, isVerifyCodeType, VERIFY_TYPE } from 'src/utils/domain/security/verification';
import { isBioVerifyAvailable } from 'src/utils/platform/browser/device';
import { buildAccountIdentityParams } from 'src/utils/services/security/accountIdentity';
import { encrypt } from 'src/utils/services/security/encryption';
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

  const submit = ({ ret, ticket, randstr }: CaptchaResult) => {
    if (ret !== 0 || !request) {
      fail();
      return;
    }
    const captchaType = md.global.getCaptchaType();
    const credentials = { projectId, isNoneVerification, ticket, randStr: randstr, captchaType };
    const args = checkNeedAuth
      ? { projectId }
      : actionName === 'checkAccountIdentity'
        ? buildAccountIdentityParams({ ...credentials, password, verifyType, verifyCode: verifyCode.trim() })
        : { ...credentials, password: encrypt(password) };
    request(args).then(
      statusCode => {
        if (statusCode === 1) {
          success();
        } else if (statusCode === 10 && !checkNeedAuth && !usesCode) {
          captcha(submit, () => fail());
        } else if (checkNeedAuth && (statusCode === 6 || statusCode === 9)) {
          fail(statusCode === 6 ? 'showPasswordAndNoneVerification' : 'showPassword');
        } else {
          if (!ignoreAlert) alert(getVerifyPasswordErrorMessage(statusCode, verifyType), 2);
          fail();
        }
      },
      () => fail(),
    );
  };

  if (closeImageValidation || checkNeedAuth || usesCode) submit({ ret: 0 });
  else captcha(submit, () => fail());
}
