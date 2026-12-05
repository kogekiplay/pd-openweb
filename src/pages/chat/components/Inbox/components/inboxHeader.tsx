import React, { Fragment } from 'react';
import { connect } from 'react-redux';
// antd 5 的 ESM 产物【没有默认导出】，`import antd from 'antd'` 拿到的是 undefined，
// 于是下面按命名空间访问 Dropdown 时直接抛
// 「Cannot read properties of undefined (reading 'Dropdown')」，把整个 chat 组件树炸掉 ——
// 线上表现是右侧那排图标全部点不开，而错误只出现在控制台，页面其余部分看着正常。
// 改成具名导入；本文件已从 ming-ui 导入了同名的 Dropdown，所以起别名区分。
import { Dropdown as AntdDropdown } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Dropdown, Icon } from 'ming-ui';
import Config from 'src/pages/chat/utils/config';
import * as socket from 'src/pages/chat/utils/socket';
import type { AppDispatch, RootState } from 'src/redux/types';
import type { ChatSession } from '../../../redux/types';
import { pathCompletion } from 'src/utils/common';
import * as actions from '../../../redux/actions';
import { TYPE_GROUP, TYPES } from '../constants';
import type { InboxType, InboxLoadType } from '../constants';
import { hasOwnKey } from '../identity';
import InboxFilter from './baseComponent/inboxFilter';
import type { InboxFilterValue } from '../util';


/**
 * 头部 props：`Inbox.renderHeader()` 组装的 11 项 + connect 注入的 3 项。
 * `type` 取自 `TYPES`（**字符串**数字），`inboxType` 取自 `INBOXTYPES`（字符串键）。
 */
interface InboxHeaderProps {
  dispatch: AppDispatch;
  currentSession: ChatSession;
  sessionList: ChatSession[];
  title?: string | undefined;
  type?: InboxLoadType | undefined;
  inboxFavorite?: boolean | undefined;
  inboxType: InboxType;
  filter?: InboxFilterValue | null | undefined;
  dropdownData?: readonly InboxLoadType[] | undefined;
  changeType: (type: InboxLoadType | undefined) => void;
  changeFaviorite: (favorite: boolean) => void;
  /** 筛选弹层 `handleSave` 的产物（与 `InboxFilter.onChange` 同一类型） */
  changeInboxFilter: (filter: InboxFilterValue | null) => void;
  changeUpdateNow: () => void;
}

export interface InboxHeaderState {
  settingVisible: boolean;
}

class InboxHeader extends React.Component<InboxHeaderProps, InboxHeaderState> {
  static override propTypes = {
    title: PropTypes.string,
    type: PropTypes.oneOf(_.values(TYPES)),
    inboxFavorite: PropTypes.bool,
    changeType: PropTypes.func,
    changeFaviorite: PropTypes.func,
  };

  override state = {
    settingVisible: false,
  };

  renderOverlay() {
    const { filter, inboxType } = this.props;
    return <InboxFilter inboxType={inboxType} filter={filter} onChange={this.props.changeInboxFilter} />;
  }

  renderDropDown() {
    const { type, dropdownData, inboxType, changeType } = this.props;
    const parsedData = _.map(dropdownData, (key: InboxLoadType) => {
      const dict = TYPE_GROUP[inboxType];
      const text: string | undefined = hasOwnKey(dict, key) ? dict[key] : undefined;
      return {
        text,
        value: key,
      };
    });

    if (parsedData.length <= 1) {
      // Empty options preserve the original first-item .text TypeError; no fallback label is fabricated.
      return <span>{parsedData[0]!.text}</span>;
    } else {
      return (
        <span>
          {_.get(
            _.find(parsedData, l => l.value === type),
            'text',
          )}
          <Dropdown
            value={type}
            data={parsedData}
            menuStyle={{ left: '0 !important', transform: 'translateX(-50%)' }}
            renderTitle={() => ''}
            onChange={(data: InboxLoadType | undefined) => {
              this.handleClick(false);
              // A missing option value remains missing in the parent state/request.
              changeType(data);
            }}
          />
        </span>
      );
    }
  }

  handleClick = (flag: boolean) => {
    const { inboxFavorite, changeFaviorite } = this.props;

    if (inboxFavorite !== flag) {
      changeFaviorite(flag);
    }
  };

  handleTriggerChange(visible: boolean) {
    this.setState({
      settingVisible: visible,
    });
  }

  handleStick() {
    const { type, value, top_info } = this.props.currentSession;
    const isTop = top_info ? top_info.isTop : false;
    this.props.dispatch(
      actions.sendSetTop({
        type,
        value,
        isTop: !isTop,
      }),
    );
    setTimeout(() => {
      this.handleTriggerChange(false);
    }, 500);
  }

  handleUpdatePushNotice() {
    const { currentSession } = this.props;
    const { type, isSilent } = currentSession;

    this.props.dispatch(
      actions.sendSetSlience({
        type,
        AccountID: md.global.Account.accountId,
        isSilent: !isSilent,
      }),
    );
    this.handleTriggerChange(false);
  }

  handleClearUnread = () => {
    const { currentSession, sessionList } = this.props;
    // 擦除标记：`|| {}` 兜底在未命中时给空对象（既有实现）；字段读取按 partial 处理。
    const item: Partial<ChatSession> = _.find(sessionList, { value: currentSession.value }) || {};

    if (item.count || item.weak_count) {
      socket.Contact.clearUnread(Object.assign({}, item)).then(() => {
        this.props.dispatch(
          actions.updateSessionList({
            id: item.value,
            clearCount: item.count,
          }),
        );
      });
    }
  };

  renderMenu = () => {
    const { currentSession } = this.props;
    const { top_info, type, isPush, isSilent } = currentSession;
    const isTop = top_info ? top_info.isTop : false;
    const isPushNotice = 'isPush' in currentSession || 'isSilent' in currentSession;
    // This is the normalized numeric session type, not the dropdown's textual load type.
    const isPushNoticeValue = type === 2 ? isPush : !isSilent;

    if (md.global.Account.isPortal && !isPushNotice) {
      return null;
    }

    return (
      <div className="ChatPanel-addToolbar-menu">
        {!md.global.Account.isPortal && (
          <div className="menuItem" onClick={this.handleStick.bind(this)}>
            <Icon icon="set_top" />
            <div className="menuItem-text ellipsis">{isTop ? _l('取消置顶') : _l('置顶')}</div>
          </div>
        )}

        {isPushNotice && (
          <div className="menuItem" onClick={this.handleUpdatePushNotice.bind(this)}>
            <Icon icon={isPushNoticeValue ? 'notifications_off' : 'notifications'} className="Font16" />
            <div className="menuItem-text ellipsis">{isPushNoticeValue ? _l('消息免打扰') : _l('允许提醒')}</div>
          </div>
        )}
      </div>
    );
  };

  renderSetting() {
    const { settingVisible } = this.state;
    const menu = this.renderMenu();
    if (!menu) return null;

    return (
      <Trigger
        popupVisible={settingVisible}
        onPopupVisibleChange={this.handleTriggerChange.bind(this)}
        popupClassName="ChatPanel-Trigger"
        action={['click']}
        popupPlacement="bottom"
        popup={menu}
        builtinPlacements={Config.builtinPlacements}
        popupAlign={{ offset: [80, 10] }}
      >
        <Icon icon="settings" className={cx('mLeft10 Hand iconSetting', { colorPrimary: settingVisible })} />
      </Trigger>
    );
  }

  override render() {
    const { inboxFavorite, title, filter, currentSession } = this.props;
    // 擦除标记：`inboxFavorite` 在 propTypes 里是 bool（原 any 直接参与 cx 真假判断）。
    const clsNameFunc = (flag: boolean | undefined) =>
      cx('inboxItem Hand', {
        'colorPrimary borderColorPrimary': flag,
        hoverColorPrimary: !flag,
      });
    const { isSilent } = currentSession;

    return (
      <div className="inboxHeader">
        <div className="inboxType Absolute">
          {isSilent && <Icon icon="notifications_off" className="textTertiary mRight10" />}
          {title}
          {this.renderSetting()}
        </div>
        <span
          className={clsNameFunc(!inboxFavorite)}
          onClick={() => {
            this.handleClick(false);
          }}
        >
          {this.renderDropDown()}
        </span>
        <span
          className={clsNameFunc(inboxFavorite)}
          onClick={() => {
            this.handleClick(true);
          }}
        >
          {_l('星标')}
        </span>
        <div className="btnWrapper flexRow alignItemsCenter">
          <Icon
            className={cx('Font20 textTertiary pointer hoverColorPrimary refreshBtn', {
              mRight15: !md.global.Account.isPortal,
            })}
            icon="task-later"
            onClick={() => {
              if (filter) {
                this.props.changeInboxFilter(null);
              } else {
                this.props.changeUpdateNow();
              }

              this.handleClearUnread();
            }}
          />
          {!md.global.Account.isPortal && (
            <AntdDropdown
              popupRender={() => this.renderOverlay()}
              trigger={['click']}
              placement="bottomRight"
              classNames={{ root: 'inboxFilterDropdown' }}
            >
              <div className={cx('filterWrapper flexRow valignWrapper mRight15', { transparent: _.isEmpty(filter) })}>
                {filter ? (
                  <Fragment>
                    <Icon className="Font20" icon="filter" />
                    <span>{_l('已筛选')}</span>
                    <Icon
                      icon="close"
                      className="Font15 mBottom2"
                      onClick={event => {
                        event.stopPropagation();
                        this.props.changeInboxFilter(null);
                      }}
                    />
                  </Fragment>
                ) : (
                  <Icon className="Font20 textTertiary pointer" icon="filter" />
                )}
              </div>
            </AntdDropdown>
          )}
          {!md.global.Account.isPortal && (
            <Icon
              className="Font20 textTertiary pointer hoverColorPrimary"
              icon="maximizing_a"
              onClick={() => {
                window.open(pathCompletion(`/windowChat?id=${currentSession.id}&type=${currentSession.type}`));
              }}
            />
          )}
        </div>
      </div>
    );
  }
}

export default connect((state: RootState) => {
  const { currentSession, sessionList } = state.chat;

  return {
    currentSession,
    sessionList,
  };
})(InboxHeader);
