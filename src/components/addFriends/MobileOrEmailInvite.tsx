import { Component } from 'react';
import type { ReactNode } from 'react';
import type { CaptchaResult } from 'ming-ui/functions/captcha';
import type { AddressBookAccountLookupRow, AddressBookAccountLookupEntry } from 'src/api/addressBookTypes';
import type { InvitationAccounts } from 'src/api/invitationTypes';
import cx from 'classnames';
import _ from 'lodash';
import { Button, Icon, RadioGroup, Support } from 'ming-ui';
import { captcha } from 'ming-ui/functions';
import Requests from 'src/api/addressBook';
import InviteController from 'src/api/invitation';
import DialogSettingInviteRules from 'src/pages/Admin/user/membersDepartments/structure/components/dialogSettingInviteRules';
import EmailInput from 'src/pages/Role/PortalCon/components/Email';
import Tel from 'src/pages/Role/PortalCon/components/Tel';
import { pathCompletion } from 'src/utils/common';
import { loadRsaEncrypt } from 'src/utils/services/security/encryptionLoader';
import { DETAIL_MODE, FROM_TYPE } from './enum';
import inviteFailedDialog from './InviteFailedDialog';

const DISPLAY_OPTIONS = [
  {
    text: _l('邮箱'),
    value: 2,
  },
  {
    text: _l('手机'),
    value: 1,
  },
];

const TYPE_MODE = {
  MOBILE: 1,
  EMAIL: 2,
};

const defaultList = [{ phone: '', isErr: false }];

export interface MobileInviteProps {
  projectId?: string | null | undefined;
  fromType?: number | undefined;
  needAlert?: boolean | undefined;
  showInviteRules?: boolean | undefined;
  onCancel: () => void;
  setDetailMode: (mode: number) => void;
}
export interface MobileInviteInput { phone: string; isErr: boolean; }
export interface MobileInviteChange { value: string; isErr?: boolean | undefined; }
export interface MobileInviteState {
  list: MobileInviteInput[];
  loading: boolean;
  keywords: string;
  searchData: AddressBookAccountLookupEntry[] | null | undefined;
  selectType: number | undefined;
  showDialogSettingInviteRules?: boolean | undefined;
}

function markInvitedRows(rows: MobileInviteState['searchData'], item: AddressBookAccountLookupRow): MobileInviteState['searchData'] {
  if (rows === null || rows === undefined) return rows;
  return rows.map(i => i === null || i === undefined ? i : i.accountId === item.accountId ? { ...i, disabled: true } : i);
}

export default class MobileOrEmailInvite extends Component<MobileInviteProps, MobileInviteState> {
  private lookupVersion = 0;
  private lookupClosed = false;
  private invitePending = false;
  constructor(props: MobileInviteProps) {
    super(props);
    this.state = {
      list: defaultList,
      loading: false,
      keywords: '',
      searchData: null,
      selectType: TYPE_MODE.EMAIL,
    };
  }

  getValue = () => {
    // 邮箱或者国际号码带+
    return this.state.keywords.indexOf('@') > -1 || (this.state.keywords || '').startsWith('+')
      ? this.state.keywords
      : `+86${this.state.keywords}`;
  };

  handleSearch = () => {
    const { needAlert } = this.props;

    if (needAlert) {
      alert(_l('非付费用户不允许添加'), 2);
      return;
    }

    const _this = this;

    var throttled = function (res: CaptchaResult) {
      if (res.ret === 0) {
        if (_this.lookupClosed) return;
        const requestVersion = ++_this.lookupVersion;
        const keywords = _this.state.keywords;
        Requests.getAccountByAccount({
          account: _this.getValue(),
          ticket: res.ticket,
          randStr: res.randstr,
          captchaType: md.global.getCaptchaType(),
        })
          .then(res => {
            if (_this.lookupClosed || requestVersion !== _this.lookupVersion || keywords !== _this.state.keywords) return;
            _this.setState({ searchData: res.list });
          })
          .catch(err => {
            if (_this.lookupClosed || requestVersion !== _this.lookupVersion || keywords !== _this.state.keywords) return;
            if (err) {
              alert(_l('请输入手机号/邮箱地址'), 3);
            }
          });
      }
    };

    Reflect.construct(captcha, [throttled]);
  };

  override componentWillUnmount() {
    this.lookupClosed = true;
    this.lookupVersion += 1;
  }

  handleAdd = () => {
    const { list = [] } = this.state;
    this.setState({
      list: list.concat({ phone: '', isErr: false }),
    });
  };

  handleChange = (data: MobileInviteChange, index: number) => {
    this.setState({
      list: this.state.list.map((o, i) => {
        if (i === index) {
          return { ...o, phone: data.value, isErr: !!data.isErr };
        } else {
          return o;
        }
      }),
    });
  };

  invite = (accounts: InvitationAccounts, cb?: (() => void) | undefined) => {
    const { projectId, onCancel, fromType } = this.props;

    return InviteController.inviteUser({
      sourceId: projectId || md.global.Account.accountId,
      accounts,
      fromType,
    })
      .then(result => {
        if (this.lookupClosed) return;
        inviteFailedDialog({
          inviteTotal: _.isObject(accounts) ? Object.keys(accounts).length : accounts['length'],
          projectId,
          result,
        });

        // 1代表成功
        if (result && result.sendMessageResult === 1) onCancel();
        if (!this.lookupClosed && _.isFunction(cb)) cb();
      })
      .catch(() => {
        if (!this.lookupClosed) alert(_l('邀请失败'), 2);
      })
      .finally(() => {
        if (!this.invitePending && !this.lookupClosed) this.setState({ loading: false });
      });
  };

  inviteFriend = (item: AddressBookAccountLookupRow) => {
    if (item.accountId === md.global.Account.accountId) {
      alert(_l('不能添加自己为好友'), 3);
      return;
    }

    const value = this.getValue();
    void this.submitInvitation(_l('邀请失败'), async encrypt => {
      const accounts = { [String(encrypt(value))]: '' };
      await this.invite(accounts, () => {
        this.setState({ searchData: markInvitedRows(this.state.searchData, item) });
      });
    });
  };

  submit = () => {
    const { list = [], selectType } = this.state;
    const { needAlert } = this.props;

    if (needAlert) {
      alert(_l('非付费用户不允许添加'), 2);
      return;
    }

    if (list.some(i => !i.phone && !i.isErr)) {
      alert(selectType === TYPE_MODE.MOBILE ? _l('请输入正确的手机号') : _l('请输入正确的邮箱'), 3);
      return;
    }

    if (list.some(i => i.isErr)) return;

    if (this.invitePending || this.state.loading || this.lookupClosed) return;
    const accounts: string[] = [];
    for (let index = 0; index < list.length; index++) {
      if (list[index] && list[index]!.phone) {
        const account = list[index]!.phone;
        if (typeof account === 'symbol') throw new TypeError('Cannot convert a Symbol value to a string');
        accounts.push(account);
      }
    }

    void this.submitInvitation(_l('邀请发送失败'), async encrypt => {
      const accountObj: InvitationAccounts = {};
      accounts.forEach(account => {
        accountObj[String(encrypt(account))] = '';
      });
      await InviteController.getInviteAccountInfo({ accounts: accountObj });
      if (!this.lookupClosed) await this.invite(accountObj);
    });
  };

  private async submitInvitation(
    failureMessage: string,
    send: (encrypt: (value: unknown) => string | false) => Promise<void>,
  ) {
    if (this.invitePending || this.state.loading || this.lookupClosed) return;
    this.invitePending = true;
    this.setState({ loading: true });
    try {
      const encrypt = await loadRsaEncrypt();
      if (!this.lookupClosed) await send(encrypt);
    } catch {
      if (!this.lookupClosed) alert(failureMessage, 2);
    } finally {
      this.invitePending = false;
      if (!this.lookupClosed) this.setState({ loading: false });
    }
  }

  renderItem = (item: MobileInviteInput, index: number) => {
    let content: ReactNode = '';

    if (this.state.selectType === TYPE_MODE.MOBILE) {
      content = (
        <Tel
          data={item}
          inputClassName="rowTel"
          allowDropdown={true}
          onChange={(data: MobileInviteChange) => this.handleChange(data, index)}
        />
      );
    } else {
      content = (
        <EmailInput data={item} inputClassName="rowTel pLeft8" onChange={(data: MobileInviteChange) => this.handleChange(data, index)} />
      );
    }

    return (
      <div className="row">
        {content}
        <Icon
          className={cx('Font16  del colorPrimary Hand', { op0: index === 0, Hand: index !== 0 })}
          icon="close"
          onClick={() => {
            if (index !== 0) {
              this.setState({
                list: this.state.list.filter((_o, i) => i !== index),
              });
            }
          }}
        />
      </div>
    );
  };

  renderUserItem = (item: AddressBookAccountLookupRow) => {
    const isDefault = _.isEmpty(this.state.searchData);
    return (
      <div className="userItem">
        <img src={item.avatarBig} />
        <div className="userInfo ellipsis">
          <div className="Font17 Bold">{item.fullname}</div>
          {item.subInfo && <div className="textSecondary mTop8">{item.subInfo}</div>}
        </div>
        <Button disabled={item.disabled} className="inviteButton" onClick={() => this.inviteFriend(item)}>
          {item.disabled ? _l('已邀请') : isDefault ? _l('发送邀请') : _l('加为好友')}
        </Button>
      </div>
    );
  };

  override render() {
    const { projectId, fromType, setDetailMode, showInviteRules } = this.props;
    const { selectType, list, loading, keywords, searchData, showDialogSettingInviteRules } = this.state;

    // 好友邀请
    if (fromType === FROM_TYPE.PERSONAL) {
      const listData =
        keywords && searchData
          ? searchData.length > 0
            ? searchData
            : [
                {
                  accountId: 'default',
                  avatarBig: `${md.global.FileStoreConfig.pictureHost}/UserAvatar/default.gif`,
                  fullname: this.getValue(),
                  subInfo: _l('该用户未注册，你可以邀请TA加入并成为好友'),
                },
              ]
          : null;
      return (
        <div className="addFriendsContent">
          <div className="addFriendHeader">
            <div className="inputWrapper">
              <Icon icon="search" className="searchIcon" />
              <input
                name="addFriendsMobileOrEmailInvite"
                autoComplete="off"
                type="text"
                value={keywords}
                onChange={e => this.setState({ keywords: e.target.value.trim() })}
                placeholder={_l('搜索手机号 / 邮箱添加好友')}
              />
              {keywords && (
                <Icon
                  icon="delete"
                  className="searchClear Hand"
                  onClick={() => {
                    this.setState({ keywords: '', searchData: null });
                  }}
                />
              )}
            </div>
            <Button className="searchBtn" disabled={!keywords} onClick={() => this.handleSearch()}>
              {_l('搜索')}
            </Button>
          </div>

          {listData && <div className="resultContent flex">{listData.map(i => i === null || i === undefined ? null : this.renderUserItem(i))}</div>}
        </div>
      );
    }

    const text = fromType === FROM_TYPE.GROUPS ? _l('群组') : _l('组织');

    return (
      <div className="addFriendsContent">
        <div className="textSecondary mBottom20 flexRow">
          <span className="flex">{_l('邀请后，成员会收到邀请链接，验证后可加入%0', text)}</span>
          {fromType !== FROM_TYPE.GROUPS && (
            <div className="addBox mLeft10">
              <span onClick={() => setDetailMode(DETAIL_MODE.INVITE)}>
                <Icon icon="access_time" />
                {_l('邀请记录')}
              </span>
            </div>
          )}
        </div>

        {md.global.SysSettings.enableSmsCustomContent && (
          <RadioGroup
            size="middle"
            className="mBottom20"
            checkedValue={selectType}
            data={DISPLAY_OPTIONS}
            onChange={value => this.setState({ selectType: value, list: defaultList })}
          />
        )}
        {((!window.platformENV.isOverseas && !window.platformENV.isLocal) ||
          ((window.platformENV.isOverseas || window.platformENV.isLocal) &&
            md.global.SysSettings.enableSmsCustomContent)) &&
          selectType === 1 && (
            <div className="prompt flexRow mBottom20 textPrimary">
              <div className="mRight3">
                <Icon icon="info" className="Font16" />
              </div>
              <div className="flex">
                <span>
                  {_l('受运营商政策影响，含链接的邀请短信可能被拦截。如未收到短信，请通过邮箱或邀请链接发送邀请')}
                </span>
                <Support
                  type={3}
                  className="mLeft5 mBottom3"
                  href="https://blog.mingdao.com/37103.html"
                  text={_l('详细')}
                />
              </div>
            </div>
          )}
        <div className="resultContent" style={{ minHeight: 230, overflow: 'unset' }}>
          {list.map((item, index: number) => this.renderItem(item, index))}
          <div className="addBox colorPrimary">
            <span onClick={this.handleAdd}>
              <Icon icon="add1" />
              {_l('添加')}
            </span>
          </div>
        </div>

        <div className="footContainer">
          <div className="flexRow flexCenter">
            {fromType !== FROM_TYPE.GROUPS && showInviteRules && (
              <div className="addBox textTertiary mRight16">
                <span onClick={() => this.setState({ showDialogSettingInviteRules: true })}>
                  <Icon icon="settings" />
                  {_l('邀请设置')}
                </span>
              </div>
            )}
            {fromType !== FROM_TYPE.GROUPS && (
              <div className="addBox textTertiary">
                <span onClick={() => window.open(pathCompletion(`/admin/structure/${projectId}/importusers`))}>
                  <Icon icon="add_software" />
                  {_l('批量导入')}
                </span>
              </div>
            )}
          </div>
          <Button
            disabled={loading}
            onClick={evt => {
              evt.nativeEvent.stopImmediatePropagation();
              this.submit();
            }}
          >
            {_l('发送邀请')}
          </Button>
        </div>

        {showDialogSettingInviteRules && (
          <DialogSettingInviteRules
            showDialogSettingInviteRules={showDialogSettingInviteRules}
            setValue={({ showDialogSettingInviteRules }: Pick<MobileInviteState, 'showDialogSettingInviteRules'>) => this.setState({ showDialogSettingInviteRules })}
            projectId={projectId}
          />
        )}
      </div>
    );
  }
}
