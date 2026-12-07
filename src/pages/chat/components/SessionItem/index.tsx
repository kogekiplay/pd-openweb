import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import type { ChatSession } from '../../redux/types';
import { parseDefaultGroupAvatarTone } from '../../utils/group';
import prefetchChatPanel from '../../utils/prefetchChatPanel';
import './index.less';

/**
 * Minimal source contract: the four props the constructor and shouldComponentUpdate actually read.
 * item is the shared ChatSession contract (no copied DTO, no "logo/name/id always present").
 * The class itself intentionally stays Component<any, any>: its body still reads several other
 * props (onOpenPanel / onContextMenu) and item.refer (unknown) / item.msg (optional) /
 * item.time (number | string); closing those needs either a producer-side type change or runtime
 * edits that this task forbids, so they stay open debt instead of a fake full closure.
 */
export interface SessionItemProps {
  item: ChatSession;
  isActive: boolean;
  isHover: boolean;
  visible?: boolean | undefined;
  onOpenPanel?: import('react').MouseEventHandler<HTMLDivElement> | undefined;
  onRemoveSession?: import('react').MouseEventHandler<HTMLDivElement> | undefined;
  onContextMenu?: import('react').MouseEventHandler<HTMLDivElement> | undefined;
}

export default class SessionItem extends Component<any, any> {
  declare props: Readonly<SessionItemProps>;
  constructor(props: SessionItemProps) {
    super(props);
  }
  override shouldComponentUpdate(nextProps: SessionItemProps) {
    const next = {
      isActive: nextProps.isActive,
      isHover: nextProps.isHover,
      visible: nextProps.visible,
      item: nextProps.item,
    };
    const current = {
      isActive: this.props.isActive,
      isHover: this.props.isHover,
      visible: this.props.visible,
      item: this.props.item,
    };

    if (_.isEqual(next, current)) {
      return false;
    }

    return true;
  }
  renderImportantInfo() {
    const { item, isActive } = this.props as SessionItemProps & {
      item: ChatSession & { refer?: { user?: { account_id?: string } } };
    };
    const isPush = 'isPush' in item ? item.isPush : true;
    const showBadge = 'showBadge' in item ? item.showBadge : 0;

    if (
      (item.refer && item.refer.user && item.refer.user.account_id === md.global.Account.accountId) ||
      (item.reflist && item.reflist.length) ||
      (showBadge === 2 && item.isSilent)
    ) {
      return <span className="msg-at msg-reply">[{_l('有人回复我')}]</span>;
    } else if ((item.atlist && item.atlist.length) || (showBadge === 1 && item.isSilent)) {
      return <span className="msg-at">[{_l('有人@我')}]</span>;
    } else if (item.sendMsg && !isActive) {
      return <span className="msg-draft">[{_l('草稿')}]</span>;
    } else if (!isPush && item.count) {
      return <span className="msg-unread">[{_l('%0条', item.count)}]</span>;
    } else {
      return undefined;
    }
  }
  renderListInfo(item: ChatSession) {
    const { isActive } = this.props;
    const { msg } = item as ChatSession & { msg: NonNullable<ChatSession['msg']> };
    const isPush = 'isPush' in item ? ('iconType' in item ? true : item.isPush) : true;
    const isDraft = item.sendMsg && !isActive;
    const isSilent = 'isSilent' in item ? item.isSilent : false;
    return (
      <div className="SessionList-info">
        <div className="name textPrimary" title={item.name}>
          {item.name}
        </div>
        <div className="time textTertiary" title={item.time as string | undefined}>
          {item.time}
        </div>
        <div className="msg textSecondary" title={msg.con}>
          {this.renderImportantInfo()}
          <span className="msg-con">{isDraft ? `${_l('我')}: ${item.sendMsg}` : msg.con}</span>
          {!isPush || isSilent ? <Icon icon="chat-bell-nopush" className="textTertiary" /> : undefined}
        </div>
      </div>
    );
  }
  renderAvatar(item: ChatSession) {
    if (item.value === 'file-transfer' || item.id === 'file-transfer') {
      return <div className="circle chat_uploadhelper" />;
    }
    const { logo, isPost } = item;

    if (logo) {
      const groupTone =
        item.isGroup !== false
          ? parseDefaultGroupAvatarTone(logo, item.groupId || item.value || item.id)
          : null;
      if (groupTone !== null) {
        return (
          <div
            className={cx('ChatGroupDefaultAvatar', { isDiscussion: isPost === false })}
            data-group-tone={groupTone}
          />
        );
      }
      return <img src={logo} className={cx({ radius: isPost !== false })} draggable={false} />;
    } else {
      if (item.iconType === 'calendar') {
        return <div className={cx('circle', `chat_${item.iconType}`)} data-date={new Date().getDate()} />;
      } else {
        return <div className={cx('circle', `chat_${item.iconType}`)} />;
      }
    }
  }
  override render() {
    const { item, visible, isActive, isHover } = this.props;
    const { top_info } = item;
    const isPush = 'isPush' in item ? item.isPush : 'weak_count' in item ? item.count : true;
    const isTop = top_info ? top_info.isTop : false;
    const isSilent = 'isSilent' in item ? item.isSilent : false;

    return (
      <div
        className={cx('SessionList-item', {
          active: isActive,
          bgTertiary: isHover,
          topBGColor: visible && isTop,
        })}
        onMouseEnter={() => prefetchChatPanel(Boolean(item.iconType))}
        onFocus={() => prefetchChatPanel(Boolean(item.iconType))}
        onClick={this.props.onOpenPanel}
        onContextMenu={this.props.onContextMenu}
        data-id={item.value}
      >
        {/*visible ? (
          <div onClick={this.props.onRemoveSession} title={_l('关闭会话')} className="delete textSecondary">
            <i className="icon-delete" />
          </div>
        ) : undefined*/}
        <div className="SessionList-avatar">
          {item.count || item.weak_count ? (
            <div
              className={cx('unread', {
                'unread-nopush': 'isSilent' in item ? isSilent || (item.weak_count && item.count === 0) : !isPush,
              })}
            >
              {item.count! > 99 ? 99 : item.count}
            </div>
          ) : undefined}
          {visible ? (
            this.renderAvatar(item)
          ) : (
            <Tooltip placement="left" title={item.name} align={{ offset: [-3, 0] }} mouseLeaveDelay={0.1}>
              {this.renderAvatar(item)}
            </Tooltip>
          )}
          {item.sendMsg && !isActive ? (
            <div className="SessionList-draft">
              <Icon icon="edit" />
            </div>
          ) : undefined}
        </div>
        {visible && this.renderListInfo(item)}
      </div>
    );
  }
}
