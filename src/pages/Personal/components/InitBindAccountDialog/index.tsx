import { Component } from 'react';
import { Input } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import { Dialog } from 'ming-ui';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import { createIntlTelInput } from 'ming-ui/components/PhoneNumberInput/util';
import { captcha } from 'ming-ui/functions';
import accountController from 'src/api/account';
import { encrypt } from 'src/utils/services/security/encryption';
import RegExpValidator from 'src/utils/expression';
import './index.less';

interface InitBindAccountDialogState {
  errorMsg: ApiPayload;
  account: string;
  passwordRegexTip: ApiPayload;
  passwordRegex: ApiPayload;
  verifyCode: string;
  newPwd: string;
  isSendVerify: boolean;
  seconds: number;
  loading: boolean;
}

interface InitBindAccountDialogProps {
  onCancel: () => void;
  getData: () => void;
  title: string;
  showFooter: boolean;
}

const checkFuncs = {
  account: ([input, iti]: ApiPayload) => {
    if (iti) {
      if (!(input && iti.isValidNumber())) {
        return _l('手机号码格式错误');
      }
    }
    return undefined;
  },
  newPwd: (pwd: string|undefined) => {
    const { md = {} } = window;
    const { global = {} } = md;
    const { SysSettings = {} } = global;
    const { passwordRegexTip } = SysSettings;

    if (!(pwd && RegExpValidator.isPasswordValid(pwd))) {
      return passwordRegexTip || _l('密码，至少8-20位，且含字母+数字');
    }
  },
};

export default class InitBindAccountDialog extends Component<any, any> {
  declare iti: ReturnType<typeof createIntlTelInput>;
  declare state: Readonly<InitBindAccountDialogState>;
  declare props: Readonly<InitBindAccountDialogProps> & Record<string, unknown>;
  declare verifyCodeTimer: NodeJS.Timeout | undefined;
  declare mobile: HTMLInputElement | null | undefined;

  constructor(props: InitBindAccountDialogProps) {
    super(props);
    const { md = {} } = window;
    const { global = {} } = md;
    const { SysSettings = {} } = global;
    const { passwordRegexTip, passwordRegex } = SysSettings;
    this.state = {
      passwordRegexTip,
      passwordRegex,
      account: '',
      verifyCode: '',
      newPwd: '',
      errorMsg: {},
      isSendVerify: false,
      seconds: 60,
      loading: false,
    };
    this.handleFieldInput = this.handleFieldInput.bind(this);
    this.handleFieldBlur = this.handleFieldBlur.bind(this);
    this.clearError = this.clearError.bind(this);
  }

  override componentDidMount() {
    this.itiFn();
  }

  override componentWillUnmount() {
    if (this.verifyCodeTimer) {
      clearInterval(this.verifyCodeTimer);
    }
  }

  itiFn = () => {
    if (!this.mobile) return;
    this.iti = createIntlTelInput(this.mobile, {
      customPlaceholder: '',
      separateDialCode: true,
      showSelectedDialCode: true,
      showDialCodeInput: true,
    });
  };

  handleFieldInput(e: React.SyntheticEvent<HTMLInputElement>, field: string) {
    const val = field === 'account' ? (e.target as HTMLInputElement).value.replace(/ +/g, '') : (e.target as HTMLInputElement).value;
    this.setState({
      [field]: val,
    });
  }

  handleFieldBlur(field: string) {
    return (e: React.SyntheticEvent<HTMLInputElement>) => {
      let value;

      if (typeof e !== 'undefined') {
        value = field === 'account' ? [this.mobile, this.iti] : (e.target as HTMLInputElement).value;
      } else {
        value = field === 'account' ? [this.mobile, this.iti] : this.state[field as keyof typeof this.state];
      }

      const errorMsg = this.state.errorMsg || {};
      const checkResult = checkFuncs[field as keyof typeof checkFuncs](value);

      if (checkResult) {
        errorMsg[field] = checkResult;
      }

      this.setState({ errorMsg });
    };
  }

  clearError(field: string) {
    return () => {
      let errorMsg = this.state.errorMsg;
      delete errorMsg[field];
      this.setState({ errorMsg });
    };
  }

  getVerifyCode() {
    const _this = this;
    var throttled = _.throttle(
      function (res) {
        if (res.ret === 0) {
          accountController
            .sendChangeAccountVerifyCode({
              account: _this.iti.getNumber(),
              ticket: res.ticket,
              randStr: res.randstr,
              captchaType: md.global.getCaptchaType(),
              needCheckCode: false,
            })
            .then(data => {
              if (data === 1) {
                alert(_l('验证码发送成功'));
                _this.setState(
                  {
                    isSendVerify: true,
                    seconds: 60,
                  },
                  _this.countdown,
                );
              } else {
                if (data === 2) {
                  alert(_l('发送失败，新手机号与现有手机号一致'), 2);
                  _this.mobile!.focus();
                } else if (data === 8) {
                  alert(_l('验证码错误'), 3);
                }

                if (data === 12) {
                  alert(_l('此手机号已被其它账号绑定'), 2);
                  _this.mobile!.focus();
                } else {
                  alert(_l('验证码发送失败'), 2);
                }
              }
            })
            .catch(() => _this.setState({ isSendVerify: false }));
        }
      },
      10000,
      { leading: true },
    );

    new captcha(throttled);
  }

  countdown = () => {
    const _this = this;

    if (this.verifyCodeTimer) {
      clearInterval(this.verifyCodeTimer);
    }

    this.verifyCodeTimer = setInterval(function () {
      if (_this.state.seconds <= 0) {
        _this.setState({ isSendVerify: false });
      } else {
        _this.setState({ seconds: _this.state.seconds - 1 });
      }
    }, 1000);
  };

  handleSubmit() {
    this.setState({ loading: true });
    const { verifyCode, newPwd } = this.state;
    const params = {
      account: this.iti.getNumber(),
      verifyCode,
      newPwd: encrypt(newPwd),
    };
    accountController.editIntergrationAccount(params).then(data => {
      if (data === 1) {
        alert(_l('绑定成功'));
        this.props.onCancel();
        this.props.getData();
      } else if (data === 8) {
        alert(_l('验证码错误'), 2);
      } else if (data === 9) {
        alert(_l('新账号已经被占用'), 2);
      } else if (data === 6) {
        alert(_l('密码错误，需要加密'), 2);
      } else if (data === 0) {
        alert(_l('操作失败'), 2);
      }

      this.setState({ loading: false });
    });
  }

  override render() {
    const { title, showFooter, onCancel = () => {} } = this.props;
    const { account, verifyCode, newPwd, errorMsg = {}, isSendVerify, seconds, loading } = this.state;
    const disabled = account && verifyCode && newPwd && !_.keys(errorMsg).length && !loading;

    return (
      <Dialog title={title} visible showFooter={showFooter} onCancel={onCancel} onOk={() => {}}>
        <div className="initPassowrdDialog">
          <div className="mTop12">{_l('手机号')}</div>
          <div className="inputWrap" id="txtMobilePhone">
            <input
              name="initBindAccountDialog1"
              autoComplete="off"
              className={cx('inputBox', { errors: errorMsg.account })}
              ref={mobile => { this.mobile = mobile; }}
              placeholder={_l('请输入手机号')}
              value={account}
              maxLength={("11" as unknown as number)}
              onInput={e => this.handleFieldInput(e, 'account')}
              onBlur={this.handleFieldBlur('account')}
              onFocus={this.clearError('account')}
            />
          </div>
          <div className="warnBox">{errorMsg.account && <span className="warnMsg">{errorMsg.account}</span>}</div>
          <div className="mTop10">{_l('验证码')}</div>
          <div className="inputWrap">
            <input
              name="initBindAccountDialog2"
              autoComplete="off"
              className={cx('inputBox', { errors: errorMsg.verifyCode })}
              placeholder={_l('请输入验证码')}
              maxLength={("6" as unknown as number)}
              value={verifyCode}
              onChange={e => this.handleFieldInput(e, 'verifyCode')}
              onFocus={this.clearError('verifyCode')}
            />
            <button
              type="button"
              className={cx('ming Button Button--primary codeBtn', {
                disable: !this.state.account || (this.iti && !this.iti.isValidNumber()) || isSendVerify,
              })}
              disabled={!this.state.account || (this.iti && !this.iti.isValidNumber()) || isSendVerify}
              onClick={() => this.getVerifyCode()}
            >
              {isSendVerify ? _l('%0秒后重新发送', seconds) : _l('获取验证码')}
            </button>
          </div>
          <div className="warnBox">{errorMsg.verifyCode && <span className="warnMsg">{errorMsg.verifyCode}</span>}</div>
          <div className="mTop10">{_l('设置登录密码')}</div>
          <div className="inputWrap">
            <Input.Password
              className={cx('inputBox', { errors: errorMsg.newPwd })}
              placeholder={_l('请输入密码')}
              maxLength={("20" as unknown as number)}
              value={newPwd}
              onChange={e => this.handleFieldInput(e, 'newPwd')}
              onBlur={this.handleFieldBlur('newPwd')}
              onFocus={this.clearError('newPwd')}
              autocomplete="new-password"
            />
          </div>
          <div className="warnBox">
            {errorMsg.newPwd ? (
              <span className="warnMsg">{errorMsg.newPwd}</span>
            ) : (
              <span className="textTertiary">{this.state.passwordRegexTip || _l('8-20位，需包含字母和数字')}</span>
            )}
          </div>
          <div className="clearfix">
            <button
              type="button"
              disabled={!disabled}
              className={cx('submitBtn ming Button Right Button--primary', { disable: !disabled })}
              onClick={() => this.handleSubmit()}
            >
              {_l('确认')}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }
}

export const initBindAcoount = (props: { title: string; showFooter: boolean; getData: () => void }) => FunctionWrap(InitBindAccountDialog, props);
