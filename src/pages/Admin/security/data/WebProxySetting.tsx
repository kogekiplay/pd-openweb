import { Component, Fragment } from 'react';
import { Checkbox, Input } from 'antd';
import styled from 'styled-components';
import { Button, Icon, LoadDiv, Switch } from 'ming-ui';
import projectSettingController from 'src/api/projectSetting';
import { encrypt } from 'src/utils/services/security/encryption';

const ipRegExp =
  /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$|^(([a-zA-Z0-9]|[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9])\.)+([A-Za-z]|[A-Za-z][A-Za-z0-9-]*[A-Za-z0-9])$/;
const portRegExp = new RegExp(
  /^([1-9](\d{0,3}))$|^([1-5]\d{4})$|^(6[0-4]\d{3})$|^(65[0-4]\d{2})$|^(655[0-2]\d)$|^(6553[0-5])$/,
);

const FormBox = styled.div`
  flex: 1;
  min-height: 0;
  padding: 0 var(--space-8) var(--space-6) var(--space-8);
  display: flex;
  flex-direction: column;
  .formModuleTitle {
    color: var(--color-text-title);
    font-size: 15px;
    font-weight: 600;
    margin: 25px 0 var(--space-8) 30px;
  }
  .formItem {
    display: flex;
    color: var(--color-text-title);
    font-size: var(--font-sm);
    margin-bottom: 10px;
    .formLabel {
      width: 140px;
      text-align: right;
      margin-right: var(--space-2);
      margin-top: var(--space-2);
      &.width135 {
        width: 135px;
        margin-right: var(--space-5);
      }
    }
    .formRight {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      .formInput {
        display: flex;
        align-items: center;
        & > input,
        & > .ant-select {
          width: 40%;
          height: 36px;
          .ant-select-content {
            width: 100%;
            height: 100%;
          }
        }
      }
      &.directionRow {
        flex-direction: row;
      }
    }
    .errorMsg {
      padding-top: var(--space-1);
      height: 25px;
      color: var(--color-error-text);
    }
  }

  .enableBtn {
    background: var(--color-success-solid);
    &:hover {
      background: var(--color-success-solid);
      filter: brightness(0.94);
    }
  }
  .closeBtn {
    border-color: var(--color-error);
    color: var(--color-error-text);
    &:hover:not(.Button--disabled) {
      color: var(--color-white);
      border-color: var(--color-error-solid);
      background: var(--color-error-solid);
    }
    &.Button--disabled {
      color: var(--color-error-text);
      background: transparent !important;
    }
  }
`;

declare module 'antd/es/input/Password' {
  interface PasswordProps {
    autocomplete?: string;
  }
}

type WebProxyProps = {
  projectId?: string | null | undefined;
  onClose?: () => void;
  apiProxyEnabled?: boolean | undefined;
  updateApiProxyEnabled: (data: boolean) => void;
};
type WebProxyState = Record<string, any> & { saveDisabled?: boolean };

export default class WebProxySetting extends Component<WebProxyProps, WebProxyState> {
  constructor(props: WebProxyProps) {
    super(props);
    this.state = {
      loading: true,
    };
  }

  override componentDidMount() {
    projectSettingController
      .getApiProxySettings({
        projectId: this.props.projectId,
      })
      .then(res => {
        if (res) {
          this.setState({
            http: res.type === 0 || res.type === 1 ? true : false,
            https: res.type === 0 || res.type === 2 ? true : false,
            ip: res.ip,
            portNumber: res.port,
            openIdentityValidate: res.openIdentityValidate,
            userName: res.userName,
            webProxyPassword: res.password,
          });
        }

        this.setState({ loading: false });
      })
      .catch(() => {
        this.setState({ loading: false });
      });
  }

  handleSaveWebProxy = (isEnable: boolean) => {
    const { http, https, ip, portNumber, openIdentityValidate, userName, webProxyPassword } = this.state;
    this.setState({ isSaveWebProxy: true });
    if (
      (!http && !https) ||
      !ip ||
      !ipRegExp.test(ip) ||
      !portRegExp.test(portNumber) ||
      !portNumber ||
      (openIdentityValidate && (!userName || !webProxyPassword))
    ) {
      return;
    }

    this.setState({ saveDisabled: true });
    projectSettingController
      .editApiProxySettings({
        type: http && https ? 0 : http ? 1 : https ? 2 : '',
        ip,
        port: portNumber,
        openIdentityValidate,
        username: openIdentityValidate ? userName : null,
        password: openIdentityValidate ? encrypt(webProxyPassword) : null,
        projectId: this.props.projectId,
      })
      .then(res => {
        if (res) {
          alert(_l('操作成功'));
          isEnable ? this.updateWebProxyState() : this.setState({ isSaveWebProxy: false, saveDisabled: false });
        } else {
          alert(_l('操作失败'), 2);
          this.setState({ isSaveWebProxy: false, saveDisabled: false });
        }
      })
      .catch(() => {
        this.setState({ saveDisabled: false });
      });
  };

  updateWebProxyState = () => {
    const { projectId, apiProxyEnabled, updateApiProxyEnabled } = this.props;

    this.setState({ saveDisabled: true });
    projectSettingController.setApiProxyState({ projectId, state: !apiProxyEnabled }).then(res => {
      if (res) {
        updateApiProxyEnabled(!apiProxyEnabled);
        this.setState({ saveDisabled: false, isSaveWebProxy: false });
      }
    });
  };

  changeValue = (val: { target: { value?: string; checked?: boolean } } | string | number | boolean, field: string, type: string) => {
    let value;

    switch (type) {
      case 'checkbox':
        value = (val as { target: { checked: boolean } }).target.checked;
        break;
      case 'switch':
        value = !val;
        break;
      case 'input':
        value = (val as React.ChangeEvent<HTMLInputElement>).target.value;
        break;
      default:
    }

    this.setState({ [field]: value });
  };

  override render() {
    const { onClose = () => {}, apiProxyEnabled } = this.props;
    const { http, https, ip, portNumber, openIdentityValidate, userName, webProxyPassword, isSaveWebProxy, loading } =
      this.state;

    return (
      <div className="orgManagementWrap">
        <div className="orgManagementHeader">
          <div className="flexRow alignItemsCenter">
            <Icon icon="backspace" className="Font22 hoverColorPrimary pointer" onClick={onClose} />
            <div className="Font17 bold flex mLeft10">{_l('API 网络代理')}</div>
          </div>
        </div>
        {loading ? (
          <div className="flex">
            <LoadDiv />
          </div>
        ) : (
          <FormBox className="formBox">
            <div className="flex">
              <div className="formModuleTitle">{_l('代理服务器设置')}</div>
              <div className="formItem">
                <div className="formLabel width135">
                  <span className="TxtMiddle Red">*</span>
                  {_l('接口类型')}
                </div>
                <div className="formRight flexRow">
                  <div className="formInput directionRow pTop8">
                    <Checkbox
                      checked={http}
                      onChange={checked => {
                        this.changeValue(checked, 'http', 'checkbox');
                      }}
                    >
                      HTTP
                    </Checkbox>
                    <Checkbox
                      checked={https}
                      onChange={checked => {
                        this.changeValue(checked, 'https', 'checkbox');
                      }}
                    >
                      HTTPS
                    </Checkbox>
                  </div>
                  <div className="errorMsg">{isSaveWebProxy && !http && !https ? _l('请选择接口类型') : ''}</div>
                </div>
              </div>
              <div className="formItem">
                <div className="formLabel width135">
                  <span className="TxtMiddle Red">*</span>
                  {_l('服务器地址')}
                </div>
                <div className="formRight">
                  <div className="formInput flexRow directionRow">
                    <Input
                      style={{ width: 180 }}
                      placeholder={_l('IP、域名')}
                      value={ip}
                      onChange={e => {
                        this.changeValue(e, 'ip', 'input');
                      }}
                    />
                    <span className="mLeft10 mRight10 LineHeight32">:</span>
                    <Input
                      style={{ width: 100 }}
                      placeholder={_l('端口号')}
                      value={portNumber}
                      onChange={e => {
                        this.changeValue(e, 'portNumber', 'input');
                      }}
                    />
                  </div>
                  <div className="errorMsg">
                    {isSaveWebProxy &&
                      (!ip || !portNumber
                        ? _l('请输入服务器地址')
                        : !ipRegExp.test(ip)
                          ? _l('地址格式不正确')
                          : !portRegExp.test(portNumber)
                            ? _l('无效的端口号')
                            : '')}
                  </div>
                </div>
              </div>
              <div className="formItem">
                <div className="formLabel width135">{_l('身份验证')}</div>
                <div className="formRight pTop8">
                  <div className="formInput">
                    <Switch
                      size="small"
                      checked={openIdentityValidate}
                      onClick={(checked: boolean) => {
                        this.changeValue(checked, 'openIdentityValidate', 'switch');
                      }}
                    />
                  </div>
                  <div className="errorMsg"></div>
                </div>
              </div>
              {openIdentityValidate && (
                <div className="formItem">
                  <div className="formLabel width135">
                    <span className="TxtMiddle Red">*</span>
                    {_l('用户名')}
                  </div>
                  <div className="formRight">
                    <div className="formInput">
                      <Input
                        placeholder={_l('用户名')}
                        style={{ width: 302 }}
                        value={userName}
                        onChange={e => {
                          this.changeValue(e, 'userName', 'input');
                        }}
                      />
                    </div>
                    <div className="errorMsg">
                      {isSaveWebProxy && openIdentityValidate && !userName ? _l('请输入用户名') : ''}
                    </div>
                  </div>
                </div>
              )}
              {openIdentityValidate && (
                <div className="formItem">
                  <div className="formLabel width135">
                    <span className="TxtMiddle Red">*</span>
                    {_l('密码')}
                  </div>
                  <div className="formRight">
                    <div className="formInput">
                      <Input.Password
                        placeholder={_l('密码')}
                        style={{ width: 302 }}
                        value={webProxyPassword}
                        autocomplete="new-password"
                        onChange={e => {
                          this.changeValue(e, 'webProxyPassword', 'input');
                        }}
                      />
                    </div>
                    <div className="errorMsg">
                      {isSaveWebProxy && openIdentityValidate && !webProxyPassword ? _l('请输入密码') : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flexRow alignItemsCenter">
              {apiProxyEnabled ? (
                <Fragment>
                  <Button
                    type="primary"
                    className="mRight10"
                    onClick={() => this.handleSaveWebProxy(false)}
                    disabled={this.state.saveDisabled}
                  >
                    {_l('更新设置')}
                  </Button>
                  <Button
                    type="ghost"
                    className="closeBtn"
                    onClick={this.updateWebProxyState}
                    disabled={this.state.saveDisabled}
                  >
                    {_l('关闭此功能')}
                  </Button>
                </Fragment>
              ) : (
                <Button
                  type="primary"
                  className="enableBtn"
                  onClick={() => this.handleSaveWebProxy(true)}
                  disabled={this.state.saveDisabled}
                >
                  {_l('启用')}
                </Button>
              )}
            </div>
          </FormBox>
        )}
      </div>
    );
  }
}
