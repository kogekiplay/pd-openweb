import type { AccountWarning } from './Account';
import React, { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import { captcha } from 'ming-ui/functions';
import RegisterController from 'src/api/register';
import {
  ActionResult,
  CodeTypeEnum,
  shouldShowVerificationHelp,
  SupportFindVerifyCodeUrl,
} from 'src/pages/AuthService/config.js';
import { isTel, toMDApp, validation } from 'src/pages/AuthService/util.js';
import { emitter } from 'src/utils/common';
import { loadEncryption } from 'src/utils/services/security/encryptionLoader';

type CaptchaResult = { ret: number; ticket?: string; randstr?: string };
type VerifyResult = { actionResult?: number };
type StateUpdate = { warnList?: AccountWarning[] | undefined; focusDiv?: string; verifyCode?: string };
type Props = {
  warnList?: AccountWarning[] | undefined;
  verifyCode?: string | undefined;
  onChange?(value: StateUpdate & Partial<{ emailOrTel: string; dialCode: string; password: string; loading: boolean; loginDisabled: boolean; verifyCodeLoading: boolean }>): void;
  focusDiv?: string | undefined;
  maxLength?: number | string | undefined;
  keys: string[];
  type?: string | undefined;
  emailOrTel?: string | undefined;
  dialCode?: string | undefined;
  canSendCodeByTel?: boolean | undefined;
  appId?: string | undefined;
  sendVerifyCode?: ((args: ApiArgs) => Promise<VerifyResult>) | undefined;
};

// Legacy portal and password-reset wrappers derive their shared props from this export.
// Preserve the forwarding signature while checking the fields read by the input here.
export default function VerifyCode(props: ApiPayload): React.JSX.Element;
export default function VerifyCode(props: Props) {
  const {
    warnList = [],
    verifyCode,
    onChange = () => {},
    focusDiv,
    maxLength,
    keys,
    type,
    emailOrTel,
    dialCode,
    canSendCodeByTel,
  } = props;

  const [{ verifyCodeLoading, firstSendVerifyCode, verifyCodeText }, setState] = useSetState({
    verifyCodeLoading: false,
    firstSendVerifyCode: false,
    verifyCodeText: '',
  });

  const sendVerifyCodeTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const attempt = useRef<object | undefined>(undefined);
  const inputSession = useRef({});
  const appId = props.appId;

  useEffect(() => {
    setState({ verifyCodeLoading: false, verifyCodeText: '' });
    const sendByVoice = () => handleSendVerifyCode(CodeTypeEnum.voice);
    emitter.addListener('ON_SEND_VERIFYCODE_VOICE', sendByVoice);
    return () => {
      inputSession.current = {};
      attempt.current = undefined;
      clearInterval(sendVerifyCodeTimer.current);
      sendVerifyCodeTimer.current = undefined;
      emitter.removeListener('ON_SEND_VERIFYCODE_VOICE', sendByVoice);
    };
  }, [appId, emailOrTel, dialCode]);

  const warn = _.find(warnList, it => it.tipDom === 'inputCode');
  const CodeRef = useRef<HTMLInputElement>(null);

  const updateWarn = (data: AccountWarning[]) => onChange({ warnList: data });

  // 获取验证码
  const handleSendVerifyCode = async (codeType: number) => {
    if (attempt.current || (codeType !== CodeTypeEnum.voice && sendVerifyCodeTimer.current)) return;
    const session = inputSession.current;
    const current = {};
    attempt.current = current;
    const isCurrent = () => session === inputSession.current && attempt.current === current;
    const finish = () => {
      if (!isCurrent()) return;
      attempt.current = undefined;
      setState({ verifyCodeLoading: !!sendVerifyCodeTimer.current });
    };
    try {
      const validationData = await validation({
        isForSendCode: true,
        keys: keys as Parameters<typeof validation>[0]['keys'],
        type,
        info: { emailOrTel, dialCode, canSendCodeByTel },
      });
      const isValid = await validationData.isRight;
      if (!isCurrent()) return;
      onChange({ warnList: validationData.warnList });
      if (!isValid) return finish();

      const { sendVerifyCode } = props;
      const account = (isTel(emailOrTel) ? dialCode! : '') + emailOrTel;
      let handled = false;
      const callback = async (res: CaptchaResult) => {
        if (handled || !isCurrent()) return;
        handled = true;
        if (res.ret !== 0) return finish();
        setState({ verifyCodeLoading: true });

        let encryptedAccount;
        try {
          encryptedAccount = (await loadEncryption())(account);
        } catch {
          if (isCurrent()) updateWarn([{ tipDom: 'inputCode', warnTxt: _l('验证码发送失败'), isError: true }]);
          return finish();
        }
        if (!isCurrent()) return;
        let param: ApiArgs & { isFirstTime?: boolean } = {
          account: encryptedAccount,
          verifyCodeType: codeType,
          ticket: res.ticket,
          randStr: res.randstr,
          captchaType: md.global.getCaptchaType(),
          lang: getCurrentLangCode(),
        };

        const fetchCallBack = (data: VerifyResult) => {
          if (!isCurrent()) return;
          attempt.current = undefined;
          if (data.actionResult == ActionResult.success) {
            updateWarn([{ tipDom: 'code', warnTxt: _l('验证码发送成功') }]);
            countDown();
          } else if (data.actionResult == ActionResult.userAccountExists) {
            updateWarn([
              {
                tipDom: 'inputAccount',
                warnTxt: _l('账号已注册'),
                onClick: () => toMDApp(props),
              },
            ]);
          } else if (data.actionResult == ActionResult.sendMobileMessageFrequent) {
            updateWarn([
              {
                tipDom: 'code',
                warnTxt: shouldShowVerificationHelp()
                  ? _l(
                      '验证码发送过于频繁，%0收不到验证码？%1',
                      '<a href="' + SupportFindVerifyCodeUrl() + '" target="_blank">',
                      '</a>',
                    )
                  : _l('验证码发送过于频繁'),
              },
            ]);
          } else if (data.actionResult == ActionResult.userInfoNotFound) {
            if (type === 'findPassword') {
              updateWarn([
                {
                  tipDom: 'inputAccount',
                  warnTxt: _l('账号未注册'),
                },
              ]);
            } else {
              updateWarn([{ tipDom: 'code', warnTxt: _l('账号不正确') }]);
            }
          } else if (data.actionResult == ActionResult.failInvalidVerifyCode) {
            updateWarn([{ tipDom: 'code', warnTxt: _l('验证码错误') }]);
          } else {
            updateWarn([{ tipDom: 'inputCode', warnTxt: _l('验证码发送失败'), isError: true }]);
            if (data.actionResult === ActionResult.accoutRegisterClosed && type === 'portalLogin') {
              alert(_l('当前门户不在设置的注册时间范围内，暂不支持注册'), 3);
            }

            if (data.actionResult == ActionResult.balanceIsInsufficient) {
              alert(_l('当前企业账户信用点不足，无法发送短信/邮件'), 2);
            }

            // 非第一次
            if (codeType == CodeTypeEnum.message) {
              setState({ firstSendVerifyCode: false });
            }
          }

          if (data.actionResult != ActionResult.success) {
            if (codeType == CodeTypeEnum.message) {
              setState({ verifyCodeLoading: false });
            } else {
              setState({ verifyCodeLoading: false, verifyCodeText: '' });
            }
          }
        };

        const renderErr = (error: { errorMessage?: string } | null | undefined) => {
          if (!isCurrent()) return;
          finish();
          if (error?.errorMessage) {
            updateWarn([{ tipDom: 'inputCode', warnTxt: error.errorMessage, isError: true }]);
          }
        };

        if (type === 'portalLogin') {
          sendVerifyCode!({ ...param, appId })
            .then(data => fetchCallBack({ ...data, ...param }))
            .catch(renderErr);
        } else if (type !== 'findPassword') {
          param.isFirstTime = firstSendVerifyCode;
          RegisterController.sendRegisterVerifyCode(param)
            .then(data => fetchCallBack(data))
            .catch(renderErr);
        } else {
          RegisterController.sendFindPasswordVerifyCode(param)
            .then(data => fetchCallBack(data))
            .catch(renderErr);
        }
      };

      new captcha(callback, () => {
        if (!handled) finish();
      });
    } catch {
      finish();
    }
  };

  const countDown = () => {
    let seconds = 60;
    let hasWarn = false;
    CodeRef.current?.focus();
    clearInterval(sendVerifyCodeTimer.current);
    sendVerifyCodeTimer.current = setInterval(() => {
      if (seconds <= 0) {
        setState({
          verifyCodeText: '',
          verifyCodeLoading: false,
          firstSendVerifyCode: false,
        });
        if (!verifyCode) {
          updateWarn([{ tipDom: 'code', warnTxt: 'txt' }]);
        }

        clearInterval(sendVerifyCodeTimer.current);
        sendVerifyCodeTimer.current = undefined;
      } else {
        if (seconds < 22 && !hasWarn) {
          // 8秒后提示收不到验证码的帮助
          updateWarn([
            {
              tipDom: 'code',
              warnTxt: shouldShowVerificationHelp()
                ? _l(
                    '验证码发送成功，%0收不到验证码？%1',
                    '<a href="' + SupportFindVerifyCodeUrl() + '" target="_blank">',
                    '</a>',
                  )
                : _l('验证码发送成功'),
            },
          ]);
          hasWarn = true;
        }

        setState({
          verifyCodeText: _l('%0秒后重发', seconds),
        });
        seconds--;
      }
    }, 1000);
  };

  return (
    <React.Fragment>
      <div
        className={cx('mesDiv', {
          hasValue: !!verifyCode || focusDiv === 'inputCode',
          errorDiv: warn,
          warnDiv: warn && warn.noErr,
          errorDivCu: !!focusDiv && focusDiv === 'inputCode',
        })}
      >
        <input
          name="inputsVerifyCode1"
          type="text"
          maxLength={(maxLength || '4') as number}
          className="loginInput Left txtLoginCode"
          value={verifyCode}
          ref={CodeRef}
          placeholder={verifyCode}
          onBlur={() => onChange({ focusDiv: '' })}
          onFocus={() => onChange({ focusDiv: 'inputCode' })}
          onChange={e => {
            let data = _.filter(warnList, it => it.tipDom !== 'inputCode');
            onChange({
              verifyCode: e.target.value.replace(/[^\d]/g, ''),
              focusDiv: 'inputCode',
              warnList: data,
            });
          }}
          autoComplete="off"
        />
        <input
          disabled={verifyCodeLoading}
          type="button"
          tabIndex={'-1' as unknown as number}
          className={cx('btn btnSendVerifyCode Right', {
            btnDisabled: verifyCodeLoading,
            btnEnabled: !verifyCodeLoading,
          })}
          id="btnSendVerifyCode"
          value={verifyCodeText || (verifyCodeLoading ? _l('发送中...') : _l('获取验证码'))}
          onClick={() => handleSendVerifyCode(CodeTypeEnum.message)}
        />
        <input name="inputsVerifyCode2" autoComplete="off" type="text" tabIndex={'-1' as unknown as number} className="Alpha0 inputHidden" />
        <div className="title" onClick={() => CodeRef.current!.focus()}>
          {_l('验证码')}
        </div>
        {warn && <div className={cx('warnTips')}>{warn.warnTxt}</div>}
      </div>
    </React.Fragment>
  );
}
