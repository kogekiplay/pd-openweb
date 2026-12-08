import type { InboxType } from '../../components/Inbox/constants';
import { Component, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ClickAway from 'ming-ui/components/ClickAway';
import LoadDiv from 'ming-ui/components/LoadDiv';
import GroupController from 'src/api/group';
import type { AppDispatch, RootState } from 'src/redux/types';
import { getRequest, pathCompletion } from 'src/utils/common';
import SessionItem from '../../components/SessionItem';
import * as actions from '../../redux/actions';
import * as utils from '../../utils/';
import * as ajax from '../../utils/ajax';
import Constant from '../../utils/constant';
import prefetchChatPanel from '../../utils/prefetchChatPanel';
import * as socket from '../../utils/socket';
import './index.less';
import type { MouseEvent, ReactNode } from 'react';
import type { ScrollViewHandle } from 'ming-ui/components/ScrollView';
import type { ChatRawSessionWire, ChatSession, ChatUserMessageWire } from '../../redux/types';

const ClickAwayable = ClickAway;

/** 右键菜单定位偏移（`getOffsetData` 的返回） */
interface OffsetData {
  x?: number | undefined;
  y?: number | undefined;
}

interface ContextMenuProps {
  visible?: boolean | undefined;
  /** 唯一用法（`SessionList.render`）总会传入；初值 `[]` 的占位在菜单打开前不会被读取 */
  offset: OffsetData;
  children?: ReactNode;
}

/**
 * 本节读写的 window 外部回调（原实现直接 `window.handleOpenChatPanel = ...` /
 * `window.setUnreadCount(...)`）。`Window` 在 `types/global.d.ts` 里带 `[key: string]: any`，
 * 点访问会触发 TS4111；这里用**擦除式**交叉类型收窄 —— 编译后仍是 `window.xxx`，运行不变。
 */
type SessionListWindow = Window & {
  handleOpenChatPanel?: ((id: string) => void) | undefined;
  setUnreadCount?: ((count: number) => void) | undefined;
};

/** `connect` 注入的 props（mapStateToProps 的返回值 + dispatch） */
interface SessionListProps {
  dispatch: AppDispatch;
  sessionList: ChatSession[];
  currentSession: ChatSession;
  currentSessionList: ChatSession[];
  socketState: number;
  messageListShowType?: number | undefined;
  isOpenCommonApp?: boolean | undefined;
  visible?: boolean | undefined;
}

interface SessionListState {
  pageIndex: number;
  loading: boolean;
  isMore: boolean;
  menuVisible: boolean;
  /** 右键菜单当前指向的会话（初始 `{}`，菜单只在真实会话上打开） */
  hoverItem: ChatSession;
  /** 定位偏移：初值是占位的 `[]`（菜单打开前不读），打开时由 `getOffsetData` 赋 `{x,y}` */
  offset: unknown;
  isFeed: boolean | undefined;
  isClear: boolean;
  chatCount: number;
  showSessionCount: number;
}
class ContextMenu extends Component<ContextMenuProps, Record<string, never>> {
  private popup: HTMLDivElement | undefined;
  private root: ReturnType<typeof createRoot> | undefined;
  private showTimer: ReturnType<typeof setTimeout> | undefined;

  override componentDidMount() {
    this.popup = document.createElement('div');
    this.popup.className = 'ChatList-ContextMenu';
    this.popup.style.display = 'none';
    // 擦除标记：body 必然存在（HTML 文档）；若真缺，appendChild 仍抛原生 TypeError。
    document.querySelector('body')!.appendChild(this.popup);
    if (this.props.visible) this.renderLayer(this.props);
  }

  override componentDidUpdate(prevProps: ContextMenuProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.visible) {
        this.renderLayer(this.props);
      } else {
        clearTimeout(this.showTimer);
        $(this.popup!).hide();
      }
    }
  }

  override componentWillUnmount() {
    clearTimeout(this.showTimer);
    this.popup?.remove();
    const root = this.root;
    // A separate React root must unmount after the parent root's commit.
    if (root) queueMicrotask(() => root.unmount());
    this.root = undefined;
    this.popup = undefined;
  }

  private renderLayer({ children, offset }: ContextMenuProps) {
    const popup = this.popup!;
    (this.root ??= createRoot(popup)).render(children);
    clearTimeout(this.showTimer);
    this.showTimer = setTimeout(() => {
      $(popup).show().css({ left: offset.x!, top: offset.y! });
    }, 200);
  }
  override render() {
    return <noscript />;
  }
}

const getOffsetData = function (rootW: number, rootH: number, nativeEvent: { clientX: number; clientY: number }): OffsetData {
  const { clientX, clientY } = nativeEvent;
  const screenW = window.innerWidth;
  const screenH = window.innerHeight;
  const right = screenW - clientX > rootW;
  const left = !right;
  const top = screenH - clientY > rootH;
  const bottom = !top;
  const offset: OffsetData = {};

  if (right) {
    offset.x = clientX + 5;
  }

  if (left) {
    offset.x = clientX - rootW - 5;
  }

  if (top) {
    offset.y = clientY + 5;
  }

  if (bottom) {
    offset.y = clientY - rootH - 5;
  }

  return offset;
};

class SessionList extends Component<SessionListProps, SessionListState> {
  declare isWindowChat: boolean;
  declare resizeObserver: ResizeObserver | undefined;
  declare sessionListWrap: HTMLDivElement | null | undefined;
  declare loading: boolean | undefined;
  /** ScrollView 实例（ref 注入；当前代码只存不读） */
  declare scrollView: ScrollViewHandle | null | undefined;

  constructor(props: SessionListProps) {
    super(props);
    this.state = {
      pageIndex: 1,
      loading: false,
      isMore: true,
      menuVisible: false,
      offset: [],
      hoverItem: {},
      isFeed: false,
      isClear: false,
      chatCount: 0,
      showSessionCount: 0,
    };
    this.isWindowChat = location.href.includes('windowChat');
  }
  override componentDidMount() {
    // const { visible } = this.props;
    // 会话列表
    this.getChatSessionList(this.state.pageIndex);
    // 全局打开会话窗口
    (window as SessionListWindow).handleOpenChatPanel = this.handleOpenChatPanel.bind(this);
    // !visible && this.handleResizeObserver();
  }
  override componentWillUnmount() {
    this.resizeObserver && this.resizeObserver.unobserve(this.sessionListWrap!);
  }

  override componentDidUpdate(prevProps: SessionListProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { chatCount } = this.state;
      const { sessionList, currentSession } = this.props;

      if (!sessionList.length) {
        this.getChatSessionList(1);
        return;
      }

      const currentChatCount = sessionList.reduce((count: number, item: ChatSession) => {
        if (item.count && 'isSilent' in item) {
          return item.isSilent ? count : (count += item.count);
        } else if (item.count && ('isPush' in item ? item.isPush : true)) {
          return (count += item.count);
        } else {
          return count;
        }
      }, 0);
      (window as SessionListWindow).setUnreadCount && (window as SessionListWindow).setUnreadCount!(currentChatCount);
      if (currentChatCount !== chatCount) {
        this.setState({
          chatCount: currentChatCount,
        });
      }

      if (prevProps.currentSession.id && currentSession.id !== prevProps.currentSession.id) {
        const { id } = getRequest() as { id?: string | undefined };

        if (this.isWindowChat && id) {
          history.replaceState(null, '', window.location.pathname);
        }
      }

      if (prevProps.messageListShowType !== this.props.messageListShowType) {
        // 显示方式变化时，已格式化的列表按原路径再格式化；入口合同同时接受两种有限形状。
        prevProps.dispatch(actions.setSessionList(sessionList));
      }

      if (this.isWindowChat && sessionList.length && _.isEmpty(currentSession)) {
        const { id, type } = getRequest() as { id?: string | undefined; type?: number | string | undefined };

        const target = _.find(sessionList, {
          value: id,
        });

        if (target) {
          this.handleOpenPanel(target);
        } else if (utils.getIsInbox(id)) {
          id &&
            this.addInbox({
              id,
              type,
            });
        } else {
          id &&
            this.addSession({
              id,
              type,
            });
        }
      }
    }
  }
  handleResizeObserver() {
    this.resizeObserver = new ResizeObserver(() => {
      const { clientHeight } = this.sessionListWrap!;
      const sessionHeight = 42;
      const marginBottom = 5;
      // 擦除标记：`parseInt` 的声明形参是 string，但其内部 ToString 对 number 与 String() 等价；
      // 运行期结果与基线完全一致（保留原算式）。
      const count = parseInt(((clientHeight + marginBottom) / sessionHeight) as unknown as string);
      this.setState({
        showSessionCount: count > 0 ? count - 1 : count,
      });
    });
    if (this.sessionListWrap) {
      this.resizeObserver.observe(this.sessionListWrap);
    }
  }
  getChatSessionList(pageIndex: number) {
    const { loading, isMore } = this.state;

    if (this.loading || loading || !isMore) {
      return;
    }

    this.loading = true;
    this.setState({
      loading: true,
    });
    ajax
      .chatSessionList({
        pageIndex,
        pageSize: 30,
      })
      .then((sessionList: ChatRawSessionWire[]) => {
        if (_.isEmpty(sessionList)) {
          this.setState({
            isMore: false,
          });
        }

        if (pageIndex === 1) {
          this.props.dispatch(actions.setSessionList(sessionList));
        } else {
          this.props.dispatch(actions.addSessionList(sessionList));
        }

        this.setState({
          pageIndex: pageIndex + 1,
          loading: false,
        });
        this.loading = false;
        // 页面刚加加载完看是否存在未读消息，有的话加新消息提醒
        if (pageIndex === 1 && sessionList.length) {
          for (let i = 0; i < sessionList.length; i++) {
            const session: ChatRawSessionWire = sessionList[i] || {};
            // 擦除标记：`in` 收窄后该属性落到索引签名（unknown）；真实 wire 上它是 boolean（见 ChatRawSessionWire）
            const hasPush = 'isPush' in session ? (session as { isPush?: boolean }).isPush : true;
            // 擦除标记：`showBadge` 值域含 boolean（见 ChatSession）；`includes(boolean)` 恒 false，与基线一致。
            const notSilient = 'isSilent' in session ? !session.isSilent || [1, 2].includes(session.showBadge as number) : true;

            if (session && session.count && hasPush && notSilient) {
              utils.flashTitle();
              continue;
            }
          }
        }
      });
  }
  addInbox = ({ id, type }: { id: InboxType; type?: number | string | undefined }) => {
    const message = {
      count: 0,
      id,
      type: Number(type),
      dtype: id,
    };
    socket.Contact.recordAction({
      id: message,
      type: 3,
    });
    socket.Contact.clearUnread({
      type: message.type,
      value: id,
    }).then(() => {
      this.props.dispatch(
        actions.updateSessionList({
          id,
          clearCount: 0,
        }),
      );
    });
    this.props.dispatch(actions.addSysSession(id, message));
  };
  addSession = ({ id, type = 1 }: { id: string; type?: number | string | undefined }) => {
    ajax
      .chatSessionItem({
        type,
        value: id,
      })! // 擦除标记：`chatSessionItem` 在未知 type 分支落空返回 undefined；落空时 `.then` 仍抛原生 TypeError
      .then(result => {
        // 【有限联合】该对象同时被 `actions.addSession`（原始 wire）与 `handleOpenPanel`（会话消费）使用：
        // 前者要求 `from` 为 id 字符串，后者要求 `ChatSession` 形状；运行期是同一对象，故如实写成交叉。
        let data: ChatUserMessageWire & ChatSession = {};

        if (type == Constant.SESSIONTYPE_USER) {
          data = {
            isGroup: false,
            uname: result!.fullname,
            count: 0,
            from: result!.accountId,
            logo: result!.avatar,
            sysType: 1,
            msg: { con: '' },
          };
        } else if (type == Constant.SESSIONTYPE_GROUP) {
          data = {
            isGroup: true,
            groupname: result!.name,
            count: 0,
            to: result!.groupId,
            from: result!.from,
            avatar: result!.avatar,
            sysType: 1,
            msg: { con: '' },
          };
        }

        this.props.dispatch(actions.addSession(data));
        // this.props.dispatch(actions.addCurrentSession(result));
        this.handleOpenPanel(data);
      });
  };
  handleScrollEnd() {
    this.getChatSessionList(this.state.pageIndex);
  }
  handleRemoveFlashTitle(value: string | undefined) {
    const { sessionList } = this.props;
    utils.removeFlashTitle(value, sessionList);
  }
  handleOpenChatPanel(id: string) {
    const { sessionList } = this.props;
    const item = sessionList.filter(item => item.value === id)[0];
    item && this.handleOpenPanel(item);
  }
  handleOpenPanel(item: ChatSession) {
    prefetchChatPanel(Boolean(item.iconType));
    // 看是否打开过全局窗口
    // if (utils.chatWindow.is(item.value)) {
    //   return;
    // }
    // 设置当前会话窗口
    // 原来是直接 item.showBadge = 0，而 item 来自 props.sessionList，也就是 redux 里的
    // chat.sessionList 元素；在事件回调里改它 = 在两次 dispatch 之间改 store，
    // RTK 的 immutableStateInvariantMiddleware 会抛错而不是警告（见 configureStore.ts）。
    // 这里改成复制一份再往下用，后面读到的 showBadge 也就跟着是 0，行为不变。
    if ('showBadge' in item) {
      item = { ...item, showBadge: 0 };
    }

    this.props.dispatch(actions.setNewCurrentSession(item));

    // 同步窗口
    const sessionType = Number(item.type) || (item.isGroup ? Constant.SESSIONTYPE_GROUP : Constant.SESSIONTYPE_USER);
    const param: { id?: string | undefined; type: number; showBadge?: number | undefined } = {
      id: item.value,
      type: sessionType,
    };

    if ('showBadge' in item) {
      param.showBadge = 0;
    }

    socket.Contact.recordAction(param);

    // 清除计数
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

    // 清除 @
    if (item.atlist && item.atlist.length) {
      this.props.dispatch(
        actions.updateSessionList({
          id: item.value,
          atlist: [],
        }),
      );
    }

    // 清除回复我
    if (item.refer) {
      this.props.dispatch(
        actions.updateSessionList({
          id: item.value,
          refer: null,
        }),
      );
    }

    // 如果不存在其他计数关闭新消息提醒
    this.handleRemoveFlashTitle(item.value);
  }
  handleRemoveSession(item: ChatSession, event: MouseEvent) {
    event.stopPropagation();
    // 看是否打开过全局窗口
    // if (utils.chatWindow.is(item.value)) {
    //   return;
    // }
    utils.chatWindow.remove(item.value);
    socket.Contact.remove({
      id: item.value,
      type: item.type,
    }).then(() => {});
  }
  handleContextMenu(item: ChatSession, event: MouseEvent) {
    event.preventDefault();
    // 擦除标记：真实会话的 `type` 恒有值；若缺省，`undefined > 2` 为 false（与基线一致），不改分支。
    const isFeed = 'isPost' in item ? item.isPost : (item.type as number) > 2 ? false : true;
    const isFileTransfer = item.value === Constant.FILE_TRANSFER.id;
    const rootW = 190;
    const rootH = isFeed ? 150 : 110;
    const offset = getOffsetData(rootW, rootH, event.nativeEvent);
    this.setState({
      offset,
      menuVisible: true,
      hoverItem: item,
      isFeed: isFileTransfer ? false : isFeed,
    });
  }
  handleContextClearMenu(event: MouseEvent) {
    event.preventDefault();
    const rootW = 190;
    const rootH = 110;
    const offset = getOffsetData(rootW, rootH, event.nativeEvent);
    this.setState({
      offset,
      menuVisible: true,
      isClear: true,
    });
  }
  handleMenuChange() {
    const { menuVisible } = this.state;
    this.setState({
      menuVisible: !menuVisible,
    });
  }
  handleClickAway() {
    const { menuVisible } = this.state;

    if (menuVisible) {
      this.setState({
        menuVisible: false,
        hoverItem: {},
        isClear: false,
      });
    }
  }
  handleStick() {
    const { type, value, top_info } = this.state.hoverItem;
    const isTop = top_info ? top_info.isTop : false;
    this.props.dispatch(
      actions.sendSetTop({
        type,
        value,
        isTop: !isTop,
      }),
    );
    this.handleClickAway();
  }
  handleOpenFeed() {
    const { hoverItem } = this.state;
    const { type, value } = hoverItem;

    if (type === Constant.SESSIONTYPE_USER) {
      window.open(pathCompletion(`/user_${value}`));
    } else if (type === Constant.SESSIONTYPE_GROUP) {
      window.open(pathCompletion(`/feed?groupId=${value}`));
    }

    this.handleClickAway();
  }
  handleClearAllCount(visible: boolean | undefined) {
    const { chatCount } = this.state;

    if (visible) {
      chatCount && socket.Contact.clearAllUnread();
      this.handleClickAway();
    } else {
      this.handleGotoSession();
    }
  }
  handleGotoSession() {
    // const { chatCount } = this.state;
    // const { sessionList } = this.props;
    // const scrollView = this.scrollView;
    // if (chatCount) {
    //   const sessions = sessionList.filter(item => item.count);
    //   const sessionEls = sessions.map(item => {
    //     const el = $(`[data-id=${item.value}]`);
    //     return el.size() ? el.position().top : 0;
    //   });
    //   const { contentScrollTop } = scrollView;
    //   const gotoCount = this.gotoCount || 0;
    //   if (gotoCount === sessionEls.length - 1) {
    //     this.gotoCount = 0;
    //   } else {
    //     this.gotoCount = gotoCount + 1;
    //   }
    //   this.scrollView.current.scrollTo(sessionEls[gotoCount] + contentScrollTop);
    // } else {
    //   this.scrollView.current.scrollTo(0);
    // }
  }
  handleUpdatePushNotice() {
    const { hoverItem } = this.state;
    const { type, isPush, value, isSilent } = hoverItem;

    switch (type) {
      case Constant.SESSIONTYPE_GROUP:
        GroupController.updateGroupPushNotice({
          groupId: value,
          isPushNotice: !isPush,
        }).then(() => {
          this.props.dispatch(actions.updateGroupPushNotice(value, !isPush));
          this.handleClickAway();
        });
        break;
      default:
        this.props.dispatch(
          actions.sendSetSlience({
            type,
            AccountID: md.global.Account.accountId,
            isSilent: !isSilent,
          }),
        );
        setTimeout(() => {
          this.handleClickAway();
        }, 500);
        break;
    }
  }
  renderMenu() {
    const { isFeed, hoverItem } = this.state;
    const { top_info, type, isPush, isSilent } = hoverItem;
    const isTop = top_info ? top_info.isTop : false;
    const isSet = 'isSession' in hoverItem ? (type === Constant.SESSIONTYPE_GROUP ? true : false) : true;
    const isPushNotice = ('isPush' in hoverItem && type === Constant.SESSIONTYPE_GROUP) || 'isSilent' in hoverItem;
    const isPushNoticeValue = type === 2 ? isPush : !isSilent;

    return (
      <div className="ChatPanel-addToolbar-menu">
        {isSet ? (
          <div className="menuItem" onClick={this.handleStick.bind(this)}>
            <Icon icon={isTop ? 'unpin' : 'set_top'} className="Font16" />
            <div className="menuItem-text">{isTop ? _l('取消置顶') : _l('置顶')}</div>
          </div>
        ) : undefined}
        {isFeed ? (
          <div className="menuItem" onClick={this.handleOpenFeed.bind(this)}>
            <Icon icon="chat1" className="Font16" />
            <div className="menuItem-text">{_l('查看动态')}</div>
          </div>
        ) : undefined}
        {isPushNotice && (
          <div className="menuItem" onClick={this.handleUpdatePushNotice.bind(this)}>
            <Icon icon={isPushNoticeValue ? 'notifications_off' : 'notifications'} className="Font16" />
            <div className="menuItem-text">{isPushNoticeValue ? _l('消息免打扰') : _l('允许提醒')}</div>
          </div>
        )}
        <div
          className="menuItem"
          onClick={event => {
            this.handleRemoveSession(this.state.hoverItem, event);
            this.handleClickAway();
          }}
        >
          <Icon icon="clear" className="Font16" />
          <div className="menuItem-text">{_l('移除会话')}</div>
        </div>
      </div>
    );
  }
  renderClearMenu() {
    return (
      <div className="ChatPanel-addToolbar-menu">
        <div className="menuItem" onClick={this.handleClearAllCount.bind(this, true)}>
          <div className="menuItem-text">{_l('忽略全部消息')}</div>
        </div>
      </div>
    );
  }
  renderEmpty() {
    return (
      <div className="ChatList-sessionList-nodata">
        <div className="image"></div>
        <div className="text">{_l('添加人员进行聊天吧')}</div>
      </div>
    );
  }
  renderClearAllCount() {
    const { chatCount } = this.state;
    const { visible, socketState } = this.props;

    if (visible) {
      return (
        <div className="SessionList-clearAll bgPrimary">
          {socketState === 0 && (
            <Fragment>
              <div onClick={this.handleGotoSession.bind(this)}>
                <h3 className="textPrimary">{_l('消息')}</h3>
                <div className={cx('text', { red: chatCount })}>
                  {chatCount ? _l('%0条新消息', chatCount) : _l('暂无新消息')}
                </div>
              </div>
              <Tooltip title={_l('忽略全部消息')} placement="left">
                <div className="clearAll" onClick={this.handleClearAllCount.bind(this, visible)}>
                  <Icon icon="clean_all" className="colorPrimary" />
                </div>
              </Tooltip>
            </Fragment>
          )}
          {socketState === 1 && (
            <Fragment>
              <div>
                <h3 className="textPrimary">{_l('消息')}</h3>
                <div className="text red">{_l('网络已断开，正在重新连接')}</div>
              </div>
              <div className="clearAll">
                <LoadDiv size="small" />
              </div>
            </Fragment>
          )}
          {socketState === 2 && (
            <Fragment>
              <div>
                <h3 className="textPrimary">{_l('消息')}</h3>
                <div className="text red">{_l('网络已断开')}</div>
              </div>
              <Tooltip title={_l('刷新页面')} placement="left">
                <div className="clearAll" onClick={() => location.reload()}>
                  <Icon icon="network_disconnection" className="red" />
                </div>
              </Tooltip>
            </Fragment>
          )}
        </div>
      );
    } else {
      return (
        <div
          className="SessionList-clearAll bgPrimary"
          onClick={socketState === 0 ? this.handleClearAllCount.bind(this, visible) : undefined}
          onContextMenu={event => {
            socketState === 0 && this.handleContextClearMenu(event);
          }}
        >
          {socketState === 0 && (
            <Tooltip placement="left" title={chatCount ? _l('%0条未读消息', chatCount) : _l('暂无新消息')}>
              <div className="SessionList-bell" style={{ cursor: chatCount ? 'pointer' : 'initial' }}>
                <Icon icon="notifications" />
                {chatCount ? <span>{chatCount >= 99 ? '99+' : chatCount}</span> : undefined}
              </div>
            </Tooltip>
          )}
          {socketState === 1 && (
            <Tooltip placement="left" title={_l('网络已断开，正在重新连接')}>
              <div className="SessionList-bell">
                <LoadDiv size="small" />
              </div>
            </Tooltip>
          )}
          {socketState === 2 && (
            <Tooltip placement="left" title={_l('网络已断开，点击刷新页面')}>
              <div className="SessionList-bell" onClick={() => location.reload()}>
                <Icon icon="network_disconnection" className="red Font20" />
              </div>
            </Tooltip>
          )}
        </div>
      );
    }
  }
  override render() {
    const { loading, menuVisible, offset, hoverItem, isClear, chatCount } = this.state;
    const { currentSession, visible, sessionList, isOpenCommonApp } = this.props;
    return (
      <div
        className={cx('ChatList-sessionList-wrapper flexColumn minHeight0', {
          'ChatList-sessionList-show': visible,
        })}
        ref={el => {
          this.sessionListWrap = el;
        }}
      >
        <div className="flex minHeight0">
          <ScrollView
            onScrollEnd={this.handleScrollEnd.bind(this)}
            className="SessionList-scrollView"
            options={{ scrollbars: visible ? {} : { visibility: 'hidden' } }}
            ref={scrollView => {
              this.scrollView = scrollView;
            }}
          >
            {sessionList.map((item: ChatSession) => (
              <SessionItem
                onOpenPanel={this.handleOpenPanel.bind(this, item)}
                onRemoveSession={this.handleRemoveSession.bind(this, item)}
                onContextMenu={(event: MouseEvent) => {
                  this.handleContextMenu(item, event);
                }}
                item={item}
                visible={visible}
                key={item.value}
                isActive={item.value === currentSession.value}
                isHover={item.value === hoverItem.value}
              />
            ))}
            {!sessionList.length && visible && !loading ? this.renderEmpty() : undefined}
            {loading && (
              <div className={cx('ChatList-sessionList-loading', { visible: !visible, nodata: !sessionList.length })}>
                <LoadDiv size="small" />
              </div>
            )}
            <ClickAwayable
              onClickAway={this.handleClickAway.bind(this)}
              onClickAwayExceptions={['.ChatPanel-addToolbar-menu']}
            >
              <ContextMenu visible={menuVisible} offset={offset as OffsetData}>
                {isClear ? this.renderClearMenu() : this.renderMenu()}
              </ContextMenu>
            </ClickAwayable>
          </ScrollView>
        </div>
        {!visible && (isOpenCommonApp ? !!chatCount : true) && (
          <div
            className="flexRow alignItemsCenter justifyContentCenter mTop5"
            onClick={() => {
              // 擦除标记：工具栏节点由父级布局渲染；若真缺，`.click()` 仍抛原生 TypeError。
              document.querySelector<HTMLElement>('.toolbarWrap .sessionList')!.click();
            }}
          >
            <Tooltip title={chatCount ? _l('未读消息') : _l('展开')} placement="left" align={{ offset: [-3, 0] }}>
              <div className="countWrap pointer Font12">
                {chatCount ? chatCount >= 99 ? '99+' : chatCount : <Icon icon="arrow-left-border" />}
              </div>
            </Tooltip>
          </div>
        )}
      </div>
    );
  }
}

export default connect((state: RootState) => {
  const { currentSession, currentSessionList, sessionList, socketState, toolbarConfig } = state.chat;
  return {
    currentSession,
    currentSessionList,
    sessionList,
    socketState,
    messageListShowType: toolbarConfig.messageListShowType,
    isOpenCommonApp: toolbarConfig.isOpenCommonApp && toolbarConfig.hideOpenCommonApp !== true,
  };
})(SessionList);
