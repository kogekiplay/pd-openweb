import { VERIFY_TYPE } from 'src/utils/domain/security/verification';

export function getVerifyTypeText(type: number): string {
  switch (type) {
    case VERIFY_TYPE.mobilePhone:
      return _l('短信验证码');
    case VERIFY_TYPE.email:
      return _l('邮件验证码');
    case VERIFY_TYPE.totp:
      return _l('身份验证器');
    default:
      return _l('登录密码');
  }
}
