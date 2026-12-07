import { Component, lazy, Suspense } from 'react';
import type { CSSProperties } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import LoadDiv from 'ming-ui/components/LoadDiv';
import type { AppDispatch, RootState } from 'src/redux/types';
import type { ChatSession, ChatToolbarConfig } from '../../redux/types';
import { requireInboxType } from '../../components/Inbox/identity';
import * as actions from '../../redux/actions';
import * as ajax from '../../utils/ajax';
import './index.less';

const Inbox = lazy(() => import('../../components/Inbox').then(module => ({ default: module.Inbox })));
const ChatPanelSession = lazy(() => import('../ChatPanelSession'));

const ClickAwayable = ClickAway;
const exceptions = [
  '.ChatList-wrapper',
  '.dialogScroll',
  '.ant-modal',
  '.mdModal',
  '.ChatPanel-Trigger',
  '.attachmentsPreview',
  '.mui-dialog-container',
  '.confirm',
  '.PositionContainer-wrapper',
  '.groupSettingAvatarSelect',
  '.ui-timepicker-list',
  '.selectUserBox',
  '.warpDatePicker',
  '.dropdownTrigger',
  '.rc-trigger-popup',
  '.workflowStepListWrap',
  '.ant-select-dropdown',
  '.ant-cascader-menus',
  '.InboxFilterWrapper',
  '.ant-picker-dropdown',
  '.addMembersMoreAction',
  '.ChatList-ContextMenu',
  '.inboxAppFilterWrapper',
];

function shouldSkipEnterAnimation(embed?: boolean) {
  return (
    embed ||
    typeof window === 'undefined' ||
    (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-pd-motion') === 'reduced') ||
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  );
}

/** connect 注入的 5 项 + 宿主传入的 embed */
interface ChatPanelProps {
  dispatch: AppDispatch;
  currentSession: ChatSession;
  currentSessionList: ChatSession[];
  currentInboxList: ChatSession[];
  toolbarConfig: ChatToolbarConfig;
  /** 嵌入模式（不响应点击外部关闭） */
  embed?: boolean | undefined;
}

interface ChatPanelState {
  entering: boolean;
  loading: boolean;
  isError: boolean;
  /** 来自 `_.get(error, 'errorMessage')`（接口异常信息，可能缺省） */
  error?: string | undefined;
}

class ChatPanel extends Component<ChatPanelProps, ChatPanelState> {
  declare ajax: ReturnType<typeof ajax.chatSessionItem>;
  private enterFrame: number | undefined;
  private enterTransitionFrame: number | undefined;

  constructor(props: ChatPanelProps) {
    super(props);
    this.state = {
      entering: !props.embed && !_.isEmpty(props.currentSession) && !shouldSkipEnterAnimation(props.embed),
      loading: false,
      isError: false,
      error: undefined,
    };
  }
  override shouldComponentUpdate(nextProps: ChatPanelProps, nextState: ChatPanelState) {
    if (nextState.entering !== this.state.entering) return true;

    const { currentSession } = nextProps;

    if ('isRender' in currentSession && !currentSession.isRender) {
      return false;
    }

    // 个人聊天不是好友，每次点击时拉取数据
    if ('isContact' in currentSession && !currentSession.isContact) {
      return true;
    }

    if (!_.isEqual(nextProps.toolbarConfig, this.props.toolbarConfig)) {
      return true;
    }

    if (
      nextProps.toolbarConfig.sessionListVisible !== this.props.toolbarConfig.sessionListVisible &&
      (!currentSession.value || currentSession.value !== this.props.currentSession.value)
    ) {
      return false;
    }

    return true;
  }

  override componentDidMount() {
    if (this.state.entering) {
      if (typeof window.requestAnimationFrame === 'function') {
        // 先让隐藏态完成一帧绘制，再移除关闭类名。
        this.enterFrame = window.requestAnimationFrame(() => {
          this.enterFrame = undefined;
          this.enterTransitionFrame = window.requestAnimationFrame(() => {
            this.enterTransitionFrame = undefined;
            this.setState({ entering: false });
          });
        });
      } else {
        this.setState({ entering: false });
      }
    }

    const { currentSession, currentSessionList, currentInboxList } = this.props;
    if (!currentSession.value || currentSession.isRender === false) return;
    if (
      currentSessionList.some(item => (item.groupId || item.accountId) === currentSession.value) ||
      currentInboxList.some(item => item.id === currentSession.value)
    ) {
      return;
    }
    this.loadSession(currentSession);
  }

  override componentWillUnmount() {
    if (this.enterFrame !== undefined) window.cancelAnimationFrame(this.enterFrame);
    if (this.enterTransitionFrame !== undefined) window.cancelAnimationFrame(this.enterTransitionFrame);
    this.enterFrame = undefined;
    this.enterTransitionFrame = undefined;
  }

  override componentDidUpdate(prevProps: ChatPanelProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { currentSession: newCurrentSession } = this.props;
      const { currentSession, currentSessionList, currentInboxList } = prevProps;
      const sessionSuperfluous = currentSessionList.filter(
        (item: ChatSession) => (item.groupId || item.accountId) === newCurrentSession.value,
      );
      const inboxSuperfluous = currentInboxList.filter((item: ChatSession) => item.id === newCurrentSession.value);
      const isExist = sessionSuperfluous.length || inboxSuperfluous.length;

      if (
        isExist &&
        'isContact' in newCurrentSession &&
        !newCurrentSession.isContact &&
        newCurrentSession.value !== currentSession.value
      ) {
        prevProps.dispatch(actions.removeCurrentSession(newCurrentSession.value));
        prevProps.dispatch(actions.removeMessages(newCurrentSession.value));
        this.chatSessionItem(newCurrentSession);
      }

      if (isExist || _.isEmpty(newCurrentSession)) {
        return;
      }

      if (newCurrentSession.value !== currentSession.value) {
        this.loadSession(newCurrentSession);
      }
    }
  }
  loadSession(session: ChatSession) {
    if (session.iconType) {
      this.inboxSessionItem(session);
    } else {
      this.chatSessionItem(session);
    }
  }

  chatSessionItem(session: ChatSession) {
    this.setState({ isError: false, loading: true });
    if (this.ajax && this.ajax.abort) {
      this.ajax.abort();
    }

    this.ajax = ajax.chatSessionItem(session);
    if (!this.ajax) {
      this.setState({ loading: false });
      return;
    }

    this.ajax
      .then(result => {
        this.setState({ loading: false });
        if (result!.groupId) {
          if (result!.groupId && !result!.isMember) {
            alert(_l('已不在该群组中，请联系管理员'), 2);
            this.handleClosePanel();
            return;
          }

          if (result!.groupId && result!.status !== 1) {
            alert(_l('该群组已关闭或删除'), 2);
            this.handleClosePanel();
            return;
          }

          this.props.dispatch(actions.addCurrentSession(result!));
        } else if (result!.accountId) {
          if (result!.accountId === 'file-transfer') {
            result!.isContact = true;
          }

          this.props.dispatch(actions.addCurrentSession(result!));
          if (!result!.isContact) {
            this.props.dispatch(
              actions.updateSessionList({
                // A missing session value stays missing in the update payload.
                id: session.value,
                isContact: false,
              }),
            );
          }
        }
      })
      .catch((error: ApiRejection) => {
        this.setState({
          isError: true,
          // 擦除标记：`errorMessage` 为接口异常文案（原 any 直接赋值）。
          error: _.get(error, 'errorMessage') as string | undefined,
        });
      });
  }
  inboxSessionItem(session: ChatSession) {
    this.setState({ isError: false });
    this.props.dispatch(actions.addCurrentInbox(session));
  }
  handleClosePanel() {
    this.props.dispatch(actions.closeSessionPanel());
  }
  handleClickAway() {
    this.handleClosePanel();
  }
  handleReset() {
    const { currentSession } = this.props;
    this.setState({ isError: false });
    this.chatSessionItem(currentSession);
  }
  getRightValue = () => {
    const { toolbarConfig } = this.props;
    const rightToolbarWidth = 56;

    if (toolbarConfig.sessionListVisible) {
      const drawerWidth = Number(localStorage.getItem(`sessionListDrawerWidth`) || 0) || 250;
      return drawerWidth + rightToolbarWidth;
    }

    if (toolbarConfig.mingoVisible) {
      const drawerWidth = Number(localStorage.getItem(`mingoDrawerWidth`) || 0) || 400;
      return drawerWidth + rightToolbarWidth;
    }

    if (toolbarConfig.favoriteVisible) {
      const drawerWidth = Number(localStorage.getItem(`favoriteDrawerWidth`) || 0) || 400;
      return drawerWidth + rightToolbarWidth;
    }

    return undefined;
  };
  renderInbox(item: ChatSession) {
    const { currentSession = {} } = this.props;
    return (
      <div
        className={cx('ChatPanel ChatPanel-inbox', { 'ChatPanel-active': currentSession.value === item.id })}
        key={item.id}
      >
        <Icon
          icon="close"
          onClick={this.handleClosePanel.bind(this)}
          className="ChatPanel-inbox-close colorPrimary"
        />
        <ErrorBoundary>
          <Suspense fallback={<LoadDiv size="middle" />}>
            <Inbox
              inboxType={requireInboxType(item.id)}
              count={currentSession.value === item.id ? currentSession.count : 0}
              weak_count={currentSession.value === item.id ? currentSession.weak_count : 0}
              requestNow={currentSession.value === item.id ? item.requestNow : undefined}
            />
          </Suspense>
        </ErrorBoundary>
      </div>
    );
  }
  override render() {
    const { entering, loading, isError, error } = this.state;
    const { currentSession, currentSessionList = [], currentInboxList = [], embed = false } = this.props;
    const rightOffset = embed ? undefined : this.getRightValue();
    const panelStyle: (CSSProperties & { '--chat-panel-right'?: string }) | undefined =
      rightOffset !== undefined
        ? {
            right: rightOffset,
            '--chat-panel-right': `${rightOffset}px`,
          }
        : undefined;
    return (
      <ClickAwayable
        onClickAwayExceptions={exceptions}
        onClickAway={embed ? _.noop : this.handleClickAway.bind(this)}
        style={panelStyle}
        className={cx('ChatPanel-wrapper', {
          'ChatPanel-position': !embed,
          'ChatPanel-boxShadow': !embed,
          'ChatPanel-close': _.isEmpty(currentSession) || entering,
          'ChatPanel-small': embed ? undefined : window.innerHeight < 700,
          'ChatPanel-big': embed ? undefined : window.innerHeight > 2000,
        })}
      >
        {currentSessionList.map((item: ChatSession) => (
          <ErrorBoundary key={item.id}>
            <Suspense fallback={null}>
              <ChatPanelSession session={item} />
            </Suspense>
          </ErrorBoundary>
        ))}
        {currentInboxList.map((item: ChatSession) => this.renderInbox(item))}
        {loading && (
          <div className="ChatPanel ChatPanel-loading">
            {isError ? (
              <div className="ChatPanel-error colorPrimary" onClick={error ? undefined : this.handleReset.bind(this)}>
                {error ? error : _l('加载失败，点击重新加载。')}
              </div>
            ) : (
              <LoadDiv size="middle" />
            )}
          </div>
        )}
      </ClickAwayable>
    );
  }
}

export default connect((state: RootState) => {
  const { currentSession, currentSessionList, currentInboxList, toolbarConfig } = state.chat;
  return {
    currentSession,
    currentSessionList,
    currentInboxList,
    toolbarConfig,
  };
})(ChatPanel);
