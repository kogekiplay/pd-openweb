import React, { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import Icon from 'ming-ui/components/Icon';
import RegExpValidator from 'src/utils/expression';

// 'inputPassword',//密码
export interface AuthWarning {
  tipDom: string;
  warnTxt?: string;
  noErr?: boolean;
  isError?: boolean;
}

export interface PasswordProps {
  warnList?: AuthWarning[];
  password?: string;
  onChange?: (update: { focusDiv?: string; password?: string; warnList?: AuthWarning[] }) => void;
  focusDiv?: string;
  keys: string[];
}

export default function (props: PasswordProps) {
  const { warnList = [], password, onChange = () => {}, focusDiv, keys } = props;
  const isSetPassword = keys.includes('setPassword');
  const [{ isOpen, inputType }, setState] = useSetState({
    isOpen: false,
    inputType: isSetPassword ? 'text' : 'password',
  });

  const warn = _.find(warnList, it => it.tipDom === 'inputPassword');
  const InputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setState({
      inputType: isSetPassword && (isOpen || !password) ? 'text' : 'password',
    });
  }, [isSetPassword, isOpen, password]);

  const passwordOnWarn = (txt: string, changeWarn: boolean, info: { focusDiv: string } | { password: string }) => {
    if (isSetPassword || (changeWarn && keys.includes('password'))) {
      let data = _.filter(warnList, it => !('inputPassword' === it.tipDom));

      //设置密码时，提示密码规则 符合验证则不再提示
      if (!RegExpValidator.isPasswordValid(txt) && isSetPassword) {
        data = data.concat({
          tipDom: 'inputPassword',
          noErr: true,
          warnTxt:
            _.get(window, 'md.global.SysSettings.passwordRegexTip') ||
            `${_l('· 密码长度为8-20 字符')}<br/>${_l('· 需包含字母和数字，区分大小写')}`,
        });
      }

      onChange({ ...info, warnList: data });
    } else {
      onChange({ ...info });
    }
  };

  return (
    <React.Fragment>
      <div
        className={cx('mesDiv', {
          hasValue: !!password || focusDiv === 'inputPassword',
          errorDiv: warn,
          warnDiv: warn && warn.noErr,
          errorDivCu: !!focusDiv && focusDiv === 'inputPassword',
        })}
      >
        <input
          name={isSetPassword ? 'new-password' : 'password'}
          type={inputType}
          className="passwordIcon"
          ref={InputRef}
          onBlur={() => {
            let data = _.filter(warnList, it => !('inputPassword' === it.tipDom && it.noErr));
            onChange({ focusDiv: '', warnList: data });
          }}
          onFocus={e => passwordOnWarn(e.target.value, false, { focusDiv: 'inputPassword' })}
          onChange={e => passwordOnWarn(e.target.value, true, { password: e.target.value })}
          autoComplete={isSetPassword ? 'new-password' : 'current-password'}
        />
        <div className="title" onClick={() => onChange({ focusDiv: 'inputPassword' })}>
          {_l('密码')}
        </div>
        {isSetPassword && (
          <span className="passwordTip Hand" onClick={() => setState({ isOpen: !isOpen })}>
            <Icon type={!isOpen ? 'eye_off' : 'eye'} />
          </span>
        )}
        {warn && (
          <div
            className={cx('warnTips', { noIcon: !!warn.noErr })}
            dangerouslySetInnerHTML={{ __html: warn.warnTxt! }}
          ></div>
        )}
      </div>
    </React.Fragment>
  );
}
