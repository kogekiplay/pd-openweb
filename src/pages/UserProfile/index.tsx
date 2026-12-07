import React from 'react';
import { Icon, ScrollView } from 'ming-ui';
import { addFriendConfirm } from 'ming-ui/functions';
import user from 'src/api/user';
import { getAppFeaturesVisible } from 'src/utils/common';
import UserProfile from './components/Profile';

interface ProfileAccount {
  accountId: string;
  userName: string;
  avatar: string;
}

interface RelatedUser {
  accountId: string;
  fullname: string;
  avatar: string;
}

interface UserEntryState {
  accountId: string;
  isMe: boolean;
  isLoading: boolean;
  userInfo: Partial<ProfileAccount> | false | null | undefined;
  rUserList: RelatedUser[];
  isFriend: boolean;
  isTask: boolean;
}

export default class UserEntryPoint extends React.PureComponent<unknown, UserEntryState> {
  declare request: ApiResultOf<ProfileAccount | false | null | undefined> | undefined;

  override state: UserEntryState = {
    accountId: '',
    isMe: false,
    isLoading: true,
    userInfo: {}, // 用户详细信息
    rUserList: [],
    isFriend: false,
    isTask: false,
  };

  override componentDidMount() {
    $('html').addClass('AppUser');
    this.getAccountId();
  }

  override componentWillUnmount() {
    $('html').removeClass('AppUser');
    if (this.request && this.request.abort) {
      this.request.abort();
    }
  }

  getAccountId = () => {
    // 获取accountId/判断是否是自己
    var accountId = (location.pathname.match(/.*\/user_(.{36})/) || '')[1] || md.global.Account.accountId;
    var isMe = accountId === md.global.Account.accountId;
    this.setState({
      isLoading: true,
    });
    this.request = user.getAccountDetail({
      accountId: accountId,
    });

    this.request
      .then(userInfo => {
        if (!userInfo) {
          const { rp } = getAppFeaturesVisible();
          this.setState({
            userInfo,
            isFriend: true,
          });
          if (rp) {
            addFriendConfirm({
              accountId: accountId,
            });
          }

          return;
        }

        var rUserList: RelatedUser[] = [];
        if (!isMe) {
          rUserList = [
            {
              accountId: userInfo.accountId,
              fullname: userInfo.userName,
              avatar: userInfo.avatar,
            },
            {
              accountId: md.global.Account.accountId,
              fullname: md.global.Account.fullname,
              avatar: md.global.Account.avatar,
            },
          ];
        }

        this.setState({
          userInfo,
          isLoading: false,
          isMe,
          accountId,
          rUserList,
          isTask: true,
        });
      })
      .catch();
  };

  override render() {
    const { isFriend, userInfo } = this.state;
    return (
      <ScrollView>
        <div className="mainUserProfile relative mTop18">
          {userInfo && <UserProfile {...this.state} getAccountId={() => this.getAccountId()} />}
          {isFriend && (
            <div className="card noticeContainer">
              <div>
                <Icon icon="error1" className="Font56" />
              </div>
              <div className="Font18 mTop10">{_l('对方不是您的联系人，无法查看')}</div>
            </div>
          )}
        </div>
      </ScrollView>
    );
  }
}
