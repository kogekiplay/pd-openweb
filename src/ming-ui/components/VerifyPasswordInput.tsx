import { Fragment, useEffect, useRef, useState } from 'react';
import { Input } from 'antd';
import styled from 'styled-components';
import { Checkbox, Icon } from 'ming-ui';
import { Select, Tooltip } from 'ming-ui/antd-components';
import captcha from 'ming-ui/functions/captcha';
import accountAjax from 'src/api/account';
import accountSettingAjax from 'src/api/accountSetting';
import { browserIsMobile, pathCompletion } from 'src/utils/common';
import { getSendVerifyCodeErrorMessage, getVerifyTypes, VERIFY_TYPE } from 'src/utils/domain/security/verification';
import { isBioVerifyAvailable } from 'src/utils/platform/browser/device';
import { getVerifyTypeText } from './VerifyPasswordInput/config';

const Password = styled(Input.Password)`
  box-shadow: none !important;
  line-height: 28px !important;
  border-radius: var(--radius-sm) !important;
  border: 1px solid var(--color-border-primary) !important;
  margin-bottom: 10px;
  transition: none !important;
  &.ant-input-affix-wrapper-focused {
    border-color: var(--color-primary) !important;
  }
`;

const User = styled.div`
  height: 36px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  padding: 0 10px;
`;

const CodeInput = styled(Input)`
  height: 36px;
  border-radius: var(--radius-sm);
`;

const SendCode = styled.button`
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  background: var(--color-background-primary);
  white-space: nowrap;
  &:disabled {
    color: var(--color-text-disabled);
  }
`;

const RequiredBox = styled.div`
  margin: 1px 0 0 -8px;
  color: var(--color-error);
`;

const NoPassword = styled.div`
  color: var(--color-text-tertiary);
  cursor: pointer;
  &:hover {
    color: var(--color-text-secondary);
  }
`;

const settingBtns = () => {
  return (
    <span
      className="colorPrimary Hand"
      onClick={() => {
        window.open(pathCompletion('/personal?type=account'));
      }}
    >
      {_l('前往设置')}
    </span>
  );
};

export default function VerifyPasswordInput(props: {
  className?: string | undefined;
  showSubTitle?: boolean | undefined;
  isRequired?: boolean | undefined;
  autoFocus?: boolean | undefined;
  allowNoVerify?: boolean | undefined;
  showAccountEmail?: boolean | undefined;
  showVerifyType?: boolean | undefined;
  onChange?: (info: import('src/components/verifyPassword').VerifyInfo & { password: string }) => void;
}) {
  const {
    className,
    showSubTitle,
    isRequired,
    autoFocus,
    allowNoVerify,
    showAccountEmail,
    showVerifyType = false,
    onChange = () => {},
  } = props;
  const mobilePhone = md.global.Account.mobilePhone;
  const email = md.global.Account.email || '';
  const maskedEmail = email.replace(/(.{3}).*(@.*)/, '$1***$2');
  const bioVerifyAvailable = showVerifyType && isBioVerifyAvailable();
  const [verifyType, setVerifyType] = useState(bioVerifyAvailable ? VERIFY_TYPE.bioVerify : VERIFY_TYPE.password);
  const [password, setPassword] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendTimes, setSendTimes] = useState<Record<number, number>>({});
  const [now, setNow] = useState(Date.now);
  const [isNoneVerification, setIsNoneVerification] = useState(false);
  const sendPending = useRef(false);
  const bioVerifyInitialized = useRef(false);
  const isMobile = browserIsMobile();
  const actualType = showVerifyType ? verifyType : VERIFY_TYPE.password;
  const isPassword = actualType === VERIFY_TYPE.password;
  const isBioVerify = actualType === VERIFY_TYPE.bioVerify;
  const isSendCode = actualType === VERIFY_TYPE.email || actualType === VERIFY_TYPE.mobilePhone;
  const codeWait = Math.max(0, Math.ceil(((sendTimes[actualType] || 0) - now) / 1000));

  useEffect(() => {
    if (!showVerifyType) return undefined;
    const request = accountSettingAjax.getAccountSettings({}, { silent: true });
    let active = true;
    request
      .then(settings => {
        if (active) setTotpEnabled(Boolean(settings?.twoAuthenticationTotpEnabled));
      })
      .catch(() => {});
    return () => {
      active = false;
      request.abort();
    };
  }, [showVerifyType]);

  useEffect(() => {
    if (!codeWait) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [Boolean(codeWait)]);

  const change = (update: {
    password?: string;
    verifyCode?: string;
    verifyType?: number;
    isNoneVerification?: boolean;
  }): void => {
    const type = update.verifyType ?? actualType;
    onChange({
      password,
      ...(showVerifyType ? { verifyType: actualType, verifyCode } : {}),
      ...update,
      isNoneVerification:
        Boolean(allowNoVerify) && type !== VERIFY_TYPE.bioVerify && (update.isNoneVerification ?? isNoneVerification),
      ...(type === VERIFY_TYPE.bioVerify ? { onBioVerifyFallback: () => selectVerifyType(VERIFY_TYPE.password) } : {}),
    });
  };

  function selectVerifyType(type: number) {
    setVerifyType(type);
    setPassword('');
    setVerifyCode('');
    setNow(Date.now());
    change({ verifyType: type, password: '', verifyCode: '' });
  }

  useEffect(() => {
    if (!isBioVerify || bioVerifyInitialized.current) return;
    bioVerifyInitialized.current = true;
    change({ verifyType: VERIFY_TYPE.bioVerify });
  }, [isBioVerify]);

  const sendCode = () => {
    if (sendPending.current || codeWait) return;
    sendPending.current = true;
    setSending(true);
    const finish = () => {
      sendPending.current = false;
      setSending(false);
    };
    captcha(({ ret, ticket, randstr }) => {
      if (ret !== 0) {
        finish();
        return;
      }
      accountAjax
        .sendVerifyCode({ type: actualType, ticket, randStr: randstr, captchaType: md.global.getCaptchaType() })
        .then(statusCode => {
          if (statusCode === 1) {
            const sentAt = Date.now();
            setNow(sentAt);
            setSendTimes(times => ({ ...times, [actualType]: sentAt + 60_000 }));
          } else {
            alert(getSendVerifyCodeErrorMessage(statusCode), 2);
          }
        })
        .catch(() => {})
        .finally(finish);
    }, finish);
  };

  const vertifyCheckBox = () => {
    return (
      <span className="mTop5 InlineBlock">
        <Checkbox
          className="InlineBlock TxtTop textPrimary"
          text={_l('一小时内免验证')}
          checked={isNoneVerification}
          onClick={(checked: boolean) => {
            setIsNoneVerification(!checked);
            change({ isNoneVerification: !checked });
          }}
        />
      </span>
    );
  };

  return (
    <div className={className}>
      {showSubTitle && <div className="Font17 bold mBottom16 verifyPasswordTitle">{_l('安全验证')}</div>}

      <div className={`Font13 textPrimary label ${isMobile ? 'bold' : ''}`}>{_l('账号')}</div>
      <User className="mTop10 flexRow alignItemsCenter">
        {actualType === VERIFY_TYPE.email || (showAccountEmail && email && isPassword)
          ? maskedEmail
          : mobilePhone || maskedEmail}
      </User>

      {showVerifyType && (
        <>
          <div className="Font13 textPrimary label mTop20 mBottom10">{_l('验证方式')}</div>
          <Select
            className="w100"
            value={actualType}
            onChange={selectVerifyType}
            options={getVerifyTypes({ mobilePhone, email, totpEnabled, bioVerifyAvailable }).map(type => ({
              value: type,
              label: type === VERIFY_TYPE.bioVerify ? _l('App生物识别') : getVerifyTypeText(type),
            }))}
          />
        </>
      )}

      {!isBioVerify && (
        <div className="Font13 mTop20 mBottom10 relative flexRow alignItemsCenter">
          {isRequired && <RequiredBox className="Absolute">*</RequiredBox>}
          <span className={`flex Font13 textPrimary label ${isMobile ? 'bold' : ''}`}>
            {isPassword ? _l('密码') : getVerifyTypeText(actualType)}
          </span>
          {isPassword && (
            <Tooltip
              title={
                <Fragment>
                  {isRequired ? (
                    <div>
                      {_l('- 如果你希望提高安全性，可在个人中心设置密码。设置后将必须输入密码进行安全验证')}
                      {settingBtns()}
                    </div>
                  ) : (
                    <div>
                      <div>{_l('如果你是集成帐号，还没有设置过当前平台密码：')}</div>
                      <div>{_l('- 不需要输入，不进行安全验证')}</div>
                      <div>
                        {_l('- 如果你希望提高安全性，可在个人中心设置密码。设置后将必须输入密码进行安全验证')}
                        {settingBtns()}
                      </div>
                    </div>
                  )}
                </Fragment>
              }
            >
              <NoPassword className="flexRow alignItemsCenter">
                <Icon icon="help" className="mRight5 Font16" />
                <span>{_l('没有密码')}</span>
              </NoPassword>
            </Tooltip>
          )}
        </div>
      )}

      {isBioVerify ? null : isPassword ? (
        <>
          <div style={{ height: 0, overflow: 'hidden' }}>
            <input name="verifyPasswordInput" autoComplete="off" type="text" />
          </div>
          <Password
            autoFocus={autoFocus}
            autoComplete="new-password"
            placeholder={_l('请输入当前用户的密码')}
            value={password}
            onChange={(e: import('react').ChangeEvent<HTMLInputElement>) => {
              setPassword(e.target.value);
              change({ password: e.target.value });
            }}
          />
        </>
      ) : (
        <div className="flexRow mBottom10">
          <CodeInput
            autoFocus={autoFocus}
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={actualType === VERIFY_TYPE.totp ? 6 : undefined}
            value={verifyCode}
            placeholder={actualType === VERIFY_TYPE.totp ? _l('请输入6位验证码') : _l('请输入验证码')}
            onChange={(e: import('react').ChangeEvent<HTMLInputElement>) => {
              setVerifyCode(e.target.value);
              change({ verifyCode: e.target.value });
            }}
          />
          {isSendCode && (
            <SendCode type="button" className="mLeft10" disabled={sending || codeWait > 0} onClick={sendCode}>
              {codeWait > 0 ? _l('%0 秒后重试', codeWait) : _l('发送验证码')}
            </SendCode>
          )}
        </div>
      )}

      {/* 一小时免验证 */}
      {allowNoVerify && !isBioVerify ? (
        isMobile ? (
          vertifyCheckBox()
        ) : (
          <Tooltip placement="bottom" title={_l('此后1小时内在当前设备上应用和审批操作无需再次验证')}>
            {vertifyCheckBox()}
          </Tooltip>
        )
      ) : (
        ''
      )}
    </div>
  );
}
