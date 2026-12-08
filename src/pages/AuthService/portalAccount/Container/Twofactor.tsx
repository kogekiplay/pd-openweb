import type { AccountWarning } from '../../components/Inputs/Account';
import React from 'react';
import cx from 'classnames';
import { LoadDiv } from 'ming-ui';
import externalPortalAjax from 'src/api/externalPortal';
import { isTel } from 'src/pages/AuthService/util.js';
import { validation } from 'src/pages/AuthService/util.js';
import { encrypt } from 'src/utils/services/security/encryption';
import { setAutoLoginKey } from '../util';
import Form from './Form';

type InputState = {
  dialCode: string;
  emailOrTel: string;
  verifyCode: string;
  focusDiv: string;
  onlyRead: boolean;
  password: string;
  warnList: AccountWarning[];
};
type Props = InputState & {
  appId?: string | undefined;
  state?: string | undefined;
  isAutoLogin?: boolean | undefined;
  autoLogin?: boolean | undefined;
  customLink?: string | undefined;
  loading?: boolean | undefined;
  sending?: boolean | undefined;
  twofactorInfo: { email?: string; mobilephone?: string };
  updateWarn?: ((warnings: AccountWarning[]) => void) | undefined;
  onChange?: ((data: Partial<InputState>) => void) | undefined;
  loginCallback?: ((result: { accountResult: number; accountId?: string; state?: string }) => void) | undefined;
};

export default function (props: Props) {
  const {
    appId = '',
    state,
    isAutoLogin,
    autoLogin,
    loading,
    sending,
    twofactorInfo,
    dialCode,
    emailOrTel,
    verifyCode,
    focusDiv,
    onlyRead,
    password,
    warnList,
    updateWarn = () => {},
    onChange = () => {},
    loginCallback = () => {},
  } = props;

  const twofactorLogin = (resRet: { ticket?: string; randstr?: string } = {}) => {
    if (sending) {
      return;
    }

    const { ticket, randstr } = resRet;
    const account = (isTel(emailOrTel) ? dialCode : '') + emailOrTel;
    externalPortalAjax
      .twofactorLogin(
        {
          account: encrypt(account),
          verifyCode,
          captchaType: md.global.getCaptchaType(),
          ticket,
          randStr: randstr,
          state, // 首次登陆返回的state
          autoLogin: autoLogin && isAutoLogin,
        },
        props.customLink ? { ajaxOptions: { header: { 'Ex-custom-link-path': props.customLink } } } : {},
      )
      .then(res => {
        setAutoLoginKey({ ...res, appId });
        loginCallback(res);
      });
  };

  const { email, mobilephone } = twofactorInfo; // accountId,accountResult, email,mobilephone
  const way = (email && mobilephone) || (!email && !mobilephone) ? 'emailOrTel' : mobilephone ? 'tel' : 'email';
  const param = {
    warnList,
    focusDiv,
    dialCode,
    emailOrTel,
    verifyCode,
    password,
    onlyRead,
    type: 'portalLogin',
    onChange: (data: Partial<InputState>) => onChange({ ...data }),
  };
  return loading ? (
    <LoadDiv style={{ margin: '100px auto' }} />
  ) : (
    <React.Fragment>
      <Form
        {...param}
        type="portalLogin"
        keys={[way, 'code']}
        key={'phone_con'}
        canChangeEmailOrTel={email && mobilephone}
        appId={appId}
        sendVerifyCode={externalPortalAjax.sendVerifyCode}
      />

      <React.Fragment>
        <div
          className={cx('loginBtn mTop32 TxtCenter Hand', { sending })}
          onClick={async () => {
            let validationData = await validation({
              isForSendCode: false,
              keys: [way, 'code'] as Parameters<typeof validation>[0]['keys'],
              type: 'portalLogin',
              info: props,
            });
            let isV = await validationData.isRight;
            updateWarn(validationData.warnList);
            if (isV) {
              if (!props.verifyCode) {
                updateWarn([{ tipDom: 'inputCode', warnTxt: _l('请输入验证码！') }]);
                return;
              }

              twofactorLogin({});
            }
          }}
        >
          {_l('登录')}
          {sending ? '...' : ''}
        </div>
      </React.Fragment>
    </React.Fragment>
  );
}
