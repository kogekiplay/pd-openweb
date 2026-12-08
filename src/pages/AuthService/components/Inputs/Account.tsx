import type { AuthWarning } from './Password';
import { useEffect, useRef } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { createIntlTelInput } from 'ming-ui/components/PhoneNumberInput/util';
import { getDialCode, getEmailOrTel, isTel } from 'src/pages/AuthService/util.js';

// 无区号时的输入框左内边距（区号 trigger 隐藏或邮箱态），与 .title left 及 dialCodeInputGap 保持一致
const INPUT_PADDING_LEFT = 12;

// 'inputAccount',//手机邮箱输入框
export type AccountWarning = AuthWarning & { onClick?: () => void };
type AccountEdit = { dialCode?: string | undefined; emailOrTel?: string | undefined; focusDiv?: string; warnList?: AccountWarning[] };
type Props = AccountEdit & {
  keys: string[];
  onlyRead?: boolean | undefined;
  type?: string | undefined;
  canChangeEmailOrTel?: boolean | string | undefined;
  mobilephone?: string | undefined;
  email?: string | undefined;
  onChange?(edit: AccountEdit & Partial<{ verifyCode: string; password: string; loading: boolean; loginDisabled: boolean; verifyCodeLoading: boolean }>): void;
};

export default function (props: Props) {
  const { keys, onlyRead, type, emailOrTel, onChange = () => {}, canChangeEmailOrTel, focusDiv, warnList } = props;

  const cache = useRef<{ emailOrTel?: string | undefined }>({});
  const mobileInput = useRef<HTMLInputElement>(null);
  const phoneWindow = window as Window & { initIntlTelInput?: ReturnType<typeof createIntlTelInput> };
  const isTelMode = keys.includes('tel') && !keys.includes('email');
  const isEmailOnly = keys.includes('email') && !keys.includes('tel');
  const showIti = !isEmailOnly && isTel(emailOrTel);

  const resetToInitialState = () => {
    if (!isEmailOnly) {
      phoneWindow.initIntlTelInput?.setNumber('');
    }

    if (mobileInput.current) {
      mobileInput.current.value = '';
      mobileInput.current.style.paddingLeft = `${INPUT_PADDING_LEFT}px`;
    }
  };

  useEffect(() => {
    const input = mobileInput.current;
    if (isEmailOnly || !input) return undefined;

    const iti = createIntlTelInput(input, {
      separateDialCode: false,
      showSelectedDialCode: true,
      showDialCodeInput: true,
      dialCodeInputGap: INPUT_PADDING_LEFT,
    });
    phoneWindow.initIntlTelInput = iti;
    if (iti.dialCodeTrigger) iti.dialCodeTrigger.tabIndex = -1;

    const syncCountry = () => {
      if (cache.current.emailOrTel) setInputValue(cache.current.emailOrTel);
      safeLocalStorageSetItem('DefaultCountry', iti.getSelectedCountryData().iso2);
    };
    $(input).on('close:countrydropdown keyup', syncCountry);

    return () => {
      $(input).off('close:countrydropdown keyup', syncCountry);
      iti.destroy();
      if (phoneWindow.initIntlTelInput === iti) delete phoneWindow.initIntlTelInput;
    };
  }, [isEmailOnly]);

  useEffect(() => {
    const prevValue = cache.current.emailOrTel;
    cache.current.emailOrTel = emailOrTel;
    if (emailOrTel) {
      setInputValue(emailOrTel);
    } else if (isEmailOnly || isTelMode || isTel(prevValue)) {
      resetToInitialState();
      if (isEmailOnly && props.dialCode) onChange({ dialCode: '' });
    }
  }, [emailOrTel, isTelMode, isEmailOnly]);

  const autoCompleteData = { autoComplete: type === 'login' ? 'username' : 'off' };

  const normalizeAccount = (value: string) => (isEmailOnly ? value.replace(/\s+/g, '') : getEmailOrTel(value));

  const setInputValue = (emailOrTel: string) => {
    const input = mobileInput.current;
    if (!input) return;

    const isPhone = !isEmailOnly && isTel(emailOrTel);
    if (isPhone) {
      phoneWindow.initIntlTelInput?.setNumber(emailOrTel);
    } else {
      // 区号组件会写入行内 padding，切换为邮箱时需恢复普通输入间距。
      input.style.paddingLeft = `${INPUT_PADDING_LEFT}px`;
    }

    const value = normalizeAccount(emailOrTel);
    onChange({ emailOrTel: value, dialCode: isPhone ? getDialCode() : '' });
    input.value = value;
  };

  const onChangeAccount = (e: { target: EventTarget | null }) => {
    const { keys, warnList } = props;
    const prevValue = cache.current.emailOrTel;
    let data = _.filter(warnList, it => 'inputAccount' !== it.tipDom);
    const value = normalizeAccount((e.target as HTMLInputElement).value);

    if (!value && !isEmailOnly && (isTelMode || isTel(prevValue))) {
      resetToInitialState();
    }

    onChange({
      emailOrTel: value,
      warnList: data,
      dialCode: keys.includes('email') ? '' : getDialCode(value.indexOf('@') < 0 && !isNaN(value.replace(/\s*/g, '') as unknown as number)),
    });
    mobileInput.current!.value = value;
    mobileInput.current && mobileInput.current.focus();
  };

  const warn = _.find(warnList, it => it.tipDom === 'inputAccount');
  return (
    <div
      className={cx('mesDiv', {
        hasValue: !!emailOrTel || focusDiv === 'inputAccount',
        errorDiv: warn,
        warnDiv: warn && warn.noErr,
        errorDivCu: !!focusDiv && focusDiv === 'inputAccount',
        showIti,
      })}
    >
      <input
        type="text"
        id="txtMobilePhone"
        name="username"
        inputMode={isEmailOnly ? 'email' : undefined}
        className={cx({ onlyRead: onlyRead, showIti })}
        disabled={(onlyRead ? 'disabled' : '') as unknown as boolean}
        ref={mobileInput}
        onBlur={() => onChange({ focusDiv: '' })}
        onFocus={() => {
          if (!emailOrTel && mobileInput.current) {
            mobileInput.current.style.paddingLeft = `${INPUT_PADDING_LEFT}px`;
          }

          onChange({ focusDiv: 'inputAccount' });
        }}
        onPaste={e => onChangeAccount(e)}
        onChange={e => onChangeAccount(e)}
        {...autoCompleteData}
      />
      {!isEmailOnly && canChangeEmailOrTel && (
        <Icon
          type="swap_horiz"
          className="textTertiary Hand hoverColorPrimary changeEmailOrTel Font20"
          onClick={() => {
            const { dialCode, mobilephone, email } = props;
            let mobile = mobilephone;

            if (dialCode) {
              mobile = mobilephone!.replace(dialCode, '');
            }

            onChange({
              emailOrTel: emailOrTel === email ? mobile : email,
              dialCode: emailOrTel === email ? dialCode : '',
            });
          }}
        />
      )}
      <div className="title" onClick={() => onChange({ focusDiv: 'inputAccount' })}>
        {keys.includes('tel') ? _l('手机号') : keys.includes('email') ? _l('邮箱') : _l('手机号或邮箱')}
      </div>
      {warn && <div className={cx('warnTips')}>{warn.warnTxt}</div>}
    </div>
  );
}
