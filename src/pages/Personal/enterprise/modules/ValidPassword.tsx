import { Component } from 'react';
import cx from 'classnames';
import { navigateTo } from 'router/navigateTo';
import { Dialog, VerifyPasswordInput } from 'ming-ui';
import { captcha } from 'ming-ui/functions';
import account from 'src/api/account';
import { encrypt } from 'src/utils/services/security/encryption';
import './index.less';

export default class ValidPassWord extends Component<any, { password: string; disabled: boolean }> {
  constructor(props: ValidPassWord['props']) {
    super(props);
    this.state = {
      password: '',
      disabled: false,
    };
  }

  handleSubmit() {
    if (this.state.disabled) return;
    this.setState({ disabled: true });
    const { projectId, companyName } = this.props;
    let settled = false;
    const unlock = () => this.setState({ disabled: false });
    const cancelChallenge = () => {
      if (settled) return;
      settled = true;
      unlock();
    };

    new captcha(res => {
      if (settled) return;
      if (res.ret !== 0) {
        cancelChallenge();
        return;
      }
      settled = true;
      account
        .validateExitProject({
          password: encrypt(this.state.password),
          projectId,
          ticket: res.ticket,
          randStr: res.randstr,
          captchaType: md.global.getCaptchaType(),
        })
        .then(
          result => {
            if (result === 2) {
              alert(_l('密码错误'), 3);
              $('inputBox').val('').focus();
            } else if (result === 4) {
              // 需要 注销网络 [即 他是最后一个成员 也是 最后的 管理员]
              Dialog.confirm({
                title: <spam className="Font15 Bold">{_l('您是组织【%0】超级管理员', companyName)}</spam>,
                description: <span className="Font13 textPrimary">{_l('请先注销组织或交接后方可注销。')}</span>,
                okText: _l('前往注销'),
                showCancel: false,
                onOk: () => {
                  this.props['closeDialog']();
                  navigateTo('/admin/sysinfo/' + projectId);
                },
              });
            } else {
              // result
              // 1 success
              // 2 password error
              // 3 need transfter admin
              this.props['closeDialog']();
              this.props['transferAdminProject'](projectId, companyName, this.state.password, result);
            }
          },
          () => alert(_l('操作失败'), 2),
        )
        .finally(unlock);
    }, cancelChallenge);
  }

  override render() {
    const { disabled } = this.state;
    return (
      <div className="pTop15 pBottom15 TxtLeft">
        <div className="mBottom15">
          <VerifyPasswordInput autoFocus onChange={({ password }) => this.setState({ password })} />
        </div>
        <div>
          <button
            type="button"
            disabled={disabled}
            className={cx('btn ming Button Button--primary w100', { 'Button--disabled': disabled })}
            onClick={() => {
              if (!disabled) {
                this.handleSubmit();
              }
            }}
          >
            {_l('确认')}
          </button>
        </div>
      </div>
    );
  }
}
