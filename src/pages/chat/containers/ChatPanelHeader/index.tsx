import { Component } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import type { InputJQuery } from 'src/library/jquery/types';

/** Same runtime global; the finite input-ref overload preserves nullish constructor inputs. */
declare const $: InputJQuery;
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import GroupController from 'src/api/group';
import PersonalStatus from 'src/pages/chat/components/MyStatus/PersonalStatus';
import settingGroup from 'src/pages/Group/settingGroup';
import type { AppDispatch, RootState } from 'src/redux/types';
import { pathCompletion } from 'src/utils/common';
import * as actions from '../../redux/actions';
import type { ChatSession } from '../../redux/types';
import config from '../../utils/config';
import Constant from '../../utils/constant';
import { createDiscussion } from '../../utils/group';
import * as socket from '../../utils/socket';

const PersonalStatusWrap = styled(PersonalStatus)`
  flex: 1;
  min-width: 0;
`;

const { GROUPACTION } = Constant;

export interface ChatPanelHeaderProps {
  dispatch: AppDispatch;
  session: ChatSession;
  currentSession: ChatSession;
  isWindow: boolean;
  socketState: number;
  searchText: string;
  isOpenFile: boolean;
  infoVisible: boolean;
  onSearchText: (text: string) => void;
  onOpenFile: (isOpenFile: boolean) => void;
  onSetInfoVisible: (visible: boolean) => void;
}

export interface ChatPanelHeaderState {
  searchVisible: boolean;
  focus: boolean;
  value: string;
  triggerVisible: boolean;
}

class ChatPanelHeader extends Component<ChatPanelHeaderProps, ChatPanelHeaderState> {
  declare input: HTMLInputElement | null | undefined;

  constructor(props: ChatPanelHeaderProps) {
    super(props);
    this.state = {
      searchVisible: false,
      focus: false,
      value: '',
      triggerVisible: false,
    };
  }

  override componentDidUpdate(prevProps: ChatPanelHeaderProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!this.props.searchText) {
        this.setState({
          focus: false,
          searchVisible: false,
          value: '',
        });
      }
    }
  }
  handleClosePanel() {
    this.props.dispatch(actions.setNewCurrentSession({}));
    socket.Contact.recordAction({ id: '' });
  }
  handleSearch() {
    this.setState(
      {
        searchVisible: true,
      },
      () => {
        $(this.input).focus();
      },
    );
  }
  handleSearchHidden() {
    this.setState({
      searchVisible: false,
      value: '',
    });
    this.props.onSearchText('');
  }
  handleFocus() {
    this.setState({
      focus: true,
    });
  }
  handleBlur() {
    const { value } = this.state;

    if (value) {
      return;
    }

    this.setState({
      focus: false,
      searchVisible: false,
    });
    this.props.onSearchText('');
  }
  handleChange(event: ChangeEvent<HTMLInputElement>) {
    this.setState({
      value: event.target.value,
    });
  }
  handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // ESC
    if (event.which === 27) {
      this.handleSearchHidden();
    }

    // 回车
    if (event.which === 13) {
      const { value } = this.state;

      if (value) {
        this.props.onSearchText(value);
      }
    }
  }
  handleTriggerChange(triggerVisible: boolean) {
    this.setState({
      triggerVisible,
    });
  }

  handleSettingGroup = () => {
    const { session } = this.props;
    settingGroup({
      groupID: session.id,
      isApprove: false,
      isChat: true,
      success: (type, data) => {
        switch (type) {
          case GROUPACTION.RENAME:
            this.props.dispatch(actions.resetGroupName(data.groupId, data.groupName));
            break;
          case GROUPACTION.UPDATE_AVATAR:
            this.props.dispatch(actions.updateGroupAvatar(data.groupID, data.groupAvatar));
            break;
          case GROUPACTION.UPDATE_DESC:
            this.props.dispatch(actions.updateGroupAbout(data.groupId, data.groupAbout));
            break;
          case GROUPACTION.ADD_MEMBERS:
            // this.props.dispatch(actions.updateMember(data.groupId, data.accounts.length));
            break;
          case GROUPACTION.REMOVE_MEMBER:
            // this.props.dispatch(actions.updateMember(data.groupId, -1));
            break;
          case GROUPACTION.TROUBLE_FREE:
            this.props.dispatch(actions.updateGroupPushNotice(data.groupId, data.isPushNotice));
            break;
          case GROUPACTION.FORBID_INVITE:
            // this.props.dispatch(actions.updateForbIdInvite(data.groupId, data.isForbidInvite));
            break;
          case GROUPACTION.VERIFY:
            this.props.dispatch(actions.updateVerify(data.groupId, data.isVerified));
            break;
          case GROUPACTION.UPDATE_POST:
            this.props.dispatch(actions.resetGroupIsPost(data.groupId, data.projectId));
            break;
          default:
            break;
        }
      },
    });
    this.handleTriggerChange(false);
  };

  handleUpdateGroupPushNotice() {
    const { session } = this.props;
    const isPushNotice = !session.isPushNotice;
    GroupController.updateGroupPushNotice({
      groupId: session.id,
      isPushNotice,
    }).then(() => {
      this.props.dispatch(actions.updateGroupPushNotice(session.id, isPushNotice));
      // isPushNotice ? alert(_l('已关闭消息免打扰')) : alert(_l('已开启消息免打扰'));
    });
    this.handleTriggerChange(false);
  }
  handleAddSession() {
    const { session } = this.props;
    createDiscussion(session.id, () => {});
  }
  handleOpenChatWindow() {
    const { session } = this.props;
    window.open(
      pathCompletion(
        `/windowChat?id=${session.id}&type=${session.groupId ? Constant.SESSIONTYPE_GROUP : Constant.SESSIONTYPE_USER}`,
      ),
    );
  }
  handleStick() {
    const { session } = this.props;
    const { isTop, id, groupId } = session;
    this.props.dispatch(
      actions.sendSetTop({
        type: groupId ? Constant.SESSIONTYPE_GROUP : Constant.SESSIONTYPE_USER,
        value: id,
        isTop: !isTop,
      }),
    );
    this.handleTriggerChange(false);
  }
  handleGoto() {
    const { session } = this.props;
    const { isGroup, id } = session;
    const isFileTrsnsfer = id === Constant.FILE_TRANSFER.id;

    if (isFileTrsnsfer || (isGroup && !session.isPost)) {
      return;
    }

    if (isGroup) {
      window.open(pathCompletion(`/feed?groupId=${id}`));
    } else {
      window.open(pathCompletion(`/user_${id}`));
    }
  }
  renderIcon() {
    const { session } = this.props;

    return <Icon icon={session.isPushNotice ? 'notifications_off' : 'notifications'} />;
  }
  renderMenu() {
    const { session } = this.props;
    const { isGroup, isTop, groupId } = session;
    const isSet = 'isSession' in session ? (groupId ? true : false) : true;
    // const isSet = false;
    const hideChat = md.global.SysSettings.forbidSuites.includes('6');
    return (
      <div className="ChatPanel-addToolbar-menu">
        {isSet ? (
          <div className="menuItem" onClick={this.handleStick.bind(this)}>
            <Icon icon="set_top" />
            <div className="menuItem-text overflow_ellipsis">{isTop ? _l('取消置顶') : _l('置顶')}</div>
          </div>
        ) : undefined}
        {isGroup ? (
          <div className="menuItem" onClick={this.handleUpdateGroupPushNotice.bind(this)}>
            {session.isGroup ? this.renderIcon() : undefined}
            <div className="menuItem-text overflow_ellipsis">
              {session.isPushNotice ? _l('消息免打扰') : _l('允许提醒')}
            </div>
          </div>
        ) : undefined}
        {!hideChat && isGroup ? (
          <div className="menuItem" onClick={this.handleSettingGroup}>
            <Icon icon="group" />
            <div className="menuItem-text overflow_ellipsis">{session.isPost ? _l('群组设置') : _l('聊天设置')}</div>
          </div>
        ) : undefined}
      </div>
    );
  }
  renderSetting() {
    const { triggerVisible } = this.state;
    return (
      <Trigger
        popupVisible={triggerVisible}
        onPopupVisibleChange={this.handleTriggerChange.bind(this)}
        popupClassName="ChatPanel-Trigger"
        action={['click']}
        popupPlacement="bottom"
        builtinPlacements={config.builtinPlacements}
        popup={this.renderMenu()}
        popupAlign={{ offset: [80, 10] }}
      >
        <Icon icon="settings" className={cx('colorPrimary', { iconHover: !triggerVisible })} />
      </Trigger>
    );
  }

  getGroupMessage = () => {
    const { session } = this.props;

    if (!session.project) return _l('个人群组');

    return (
      <div className="pTop5 pBottom5">
        <div>
          <span className="textSecondary">{_l('所属组织：')}</span>
          {session.project.companyName}
        </div>
        {session.mapDepartmentName && (
          <div className="mTop5">
            <span className="textSecondary">{_l('关联部门：')}</span>
            {session.mapDepartmentName}
          </div>
        )}
      </div>
    );
  };

  override render() {
    const { infoVisible, session, isWindow, isOpenFile, socketState } = this.props;
    const { searchVisible, focus, value } = this.state;
    const name = session.name || session.fullname;
    const isFileTrsnsfer = session.id === Constant.FILE_TRANSFER.id;
    const isSet = 'isSession' in session ? (session.groupId ? true : false) : true;
    const hideChat = md.global.SysSettings.forbidSuites.includes('6');
    // const isSet = session.groupId ? true : false;

    return (
      <div className="ChatPanel-header">
        {socketState === 1 && <LoadDiv className="flexRow alignItemsCenter mRight5" size="small" />}
        {socketState === 2 && (
          <Tooltip title={_l('连接失败，点击刷新重试')} placement="bottom">
            <Icon
              icon="error1"
              className="errorIcon textError pointer mRight5 Font18"
              style={{ color: 'var(--color-error)', transform: 'none' }}
              onClick={() => location.reload()}
            />
          </Tooltip>
        )}
        {session.isPost && (
          <Tooltip
            placement="bottomLeft"
            color="var(--color-background-card)"
            title={<div className="textPrimary">{this.getGroupMessage()}</div>}
          >
            <Icon
              icon={session.project ? 'business' : 'person_new'}
              className="mRight10 Font20"
              style={{ color: session.project ? 'var(--color-primary)' : 'var(--color-warning)' }}
            />
          </Tooltip>
        )}

        <div className="title overflowHidden">
          <span onClick={this.handleGoto.bind(this)} className="colorPrimary name" title={name}>
            {name}
          </span>
          {session.isGroup && !session.isPushNotice ? (
            <Tooltip placement="top" title={_l('关闭消息免打扰')}>
              <Icon icon="chat-bell-nopush" onClick={this.handleUpdateGroupPushNotice.bind(this)} />
            </Tooltip>
          ) : undefined}
          {session.onStatusOption ? (
            <PersonalStatusWrap className="noBorder pAll0 pLeft12" onStatusOption={session.onStatusOption} />
          ) : null}
          {isSet ? this.renderSetting() : undefined}
        </div>
        <div className="flex" />
        <div className="other" style={{ marginRight: isWindow ? 15 : 0 }}>
          {isFileTrsnsfer ? undefined : (
            <div className={cx('search-wrapper', { 'hidden-wrapper': !searchVisible })}>
              <Icon icon="search" onClick={this.handleSearch.bind(this)} className="colorPrimary iconHover" />
              <input
                name="chatPanelHeader"
                autoComplete="off"
                ref={input => {
                  this.input = input;
                }}
                className={cx('search-input', { borderColorPrimary: focus })}
                placeholder={session.isGroup ? _l('搜索成员、文件或聊天记录') : _l('搜索文件或聊天记录')}
                onFocus={this.handleFocus.bind(this)}
                onBlur={this.handleBlur.bind(this)}
                onChange={this.handleChange.bind(this)}
                onKeyDown={this.handleKeyDown.bind(this)}
                type="text"
                value={value}
              />
              <Icon icon="delete" onClick={this.handleSearchHidden.bind(this)} className="colorPrimary iconHover" />
            </div>
          )}
          {session.isGroup || isFileTrsnsfer || hideChat ? undefined : (
            <Tooltip title={_l('发起聊天')}>
              <Icon icon="invite" onClick={this.handleAddSession.bind(this)} className="colorPrimary iconHover" />
            </Tooltip>
          )}

          {(session.isPost || session.accountId || isFileTrsnsfer) && (
            <Tooltip title={_l('查看文件')}>
              <Icon
                icon="task-folder-solid"
                onClick={this.props.onOpenFile.bind(this, !isOpenFile)}
                className={cx('icon-task-folder-solid colorPrimary', { iconHover: !isOpenFile })}
              />
            </Tooltip>
          )}

          {session.isGroup ? (
            <Tooltip placement="top" title={infoVisible ? _l('隐藏会话详情') : _l('显示会话详情')}>
              <Icon
                icon={infoVisible ? 'sidebar-start' : 'drop_down_menu'}
                onClick={this.props.onSetInfoVisible.bind(this, !infoVisible)}
                className={cx(infoVisible ? 'icon-sidebar-start' : 'icon-drop_down_menu', 'colorPrimary iconHover')}
              />
            </Tooltip>
          ) : undefined}
          {!isFileTrsnsfer && (
            <Tooltip title={_l('新窗口聊天')}>
              <Icon
                icon="maximizing_a"
                onClick={this.handleOpenChatWindow.bind(this)}
                className="colorPrimary iconHover"
              />
            </Tooltip>
          )}
          {isWindow ? undefined : (
            <Icon icon="close" onClick={this.handleClosePanel.bind(this)} className="colorPrimary iconHover" />
          )}
        </div>
      </div>
    );
  }
}

export default connect((state: RootState) => {
  const { currentSession, isWindow, socketState } = state.chat;

  return {
    currentSession,
    isWindow,
    socketState,
  };
})(ChatPanelHeader);
