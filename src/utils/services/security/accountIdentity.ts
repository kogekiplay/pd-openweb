import { isVerifyCodeType, VERIFY_TYPE } from 'src/utils/domain/security/verification';

export const buildAccountIdentityParams = ({
  projectId = '',
  encryptedPassword,
  verifyCode = '',
  verifyType = VERIFY_TYPE.password,
  isNoneVerification = false,
  ticket,
  randStr,
  captchaType,
}: {
  projectId?: string | undefined;
  encryptedPassword?: string | undefined;
  verifyCode?: string | undefined;
  verifyType?: number | undefined;
  isNoneVerification?: boolean | undefined;
  ticket?: string | undefined;
  randStr?: string | undefined;
  captchaType?: number | undefined;
}) => {
  const baseParams = {
    projectId,
    isNoneVerification,
    type: verifyType,
  };

  if (isVerifyCodeType(verifyType)) {
    return {
      ...baseParams,
      verifyCode,
    };
  }

  if (!encryptedPassword) throw new Error('Missing encrypted password');
  return {
    ...baseParams,
    ticket,
    randStr,
    captchaType,
    password: encryptedPassword,
  };
};
