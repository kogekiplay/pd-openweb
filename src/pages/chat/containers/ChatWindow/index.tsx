import { Component } from 'react';
import { connect } from 'react-redux';
import LoadDiv from 'ming-ui/components/LoadDiv';
import preall from 'src/common/preall';
import type { RootState } from 'src/redux/types';
import type { AppDispatch } from 'src/redux/types';
import { socketInit } from 'src/socket';
import * as actions from '../../redux/actions';
import * as utils from '../../utils/';
import * as ajax from '../../utils/ajax';
import Constant from '../../utils/constant';
import * as socket from '../../utils/socket';
import * as socketEvent from '../../utils/socketEvent';
import type { ChatWindowSession } from '../../utils/windowSession';
import type { ChatSession, ChatUserMessageWire } from '../../redux/types';
import ChatPanelSession from '../ChatPanelSession';
import '../ChatPanel/index.less';

const userEvents = ['new message', 'shake shake', 'new withdraw usermessage'] as const;
const groupEvents = [
  'new group',
  'new group message',
  'group shake',
  'group member added',
  'group member removed',
  'removed from group',
  'can add member',
  'group admin added',
  'group admin removed',
  'new withdraw groupmessage',
  'set group notice',
] as const;

type SocketListener = (data: unknown) => void;
interface ChatSocket {
  listeners(event: string): SocketListener[];
  off(event: string, listener: SocketListener): void;
}

// connect 包过、会收到 dispatch；socketEvent 里的函数用 .call(this) 调，要求 this.props.dispatch 存在
export interface ChatWindowProps {
  dispatch: AppDispatch;
  session: ChatWindowSession;
  currentSessionList: RootState['chat']['currentSessionList'];
}

class ChatWindow extends Component<ChatWindowProps, { loading: boolean; failed: boolean }> {
  private requestId = 0;
  private disposeSession: (() => void) | undefined;

  constructor(props: ChatWindowProps) {
    super(props);
    this.state = {
      loading: true,
      failed: false,
    };
  }

  override componentDidMount() {
    this.openSession();
  }

  override componentDidUpdate(previous: ChatWindowProps) {
    if (previous.session.id === this.props.session.id && previous.session.type === this.props.session.type) return;
    this.disposeSession?.();
    this.setState({ loading: true, failed: false });
    this.openSession();
  }

  override componentWillUnmount() {
    this.requestId++;
    this.disposeSession?.();
    this.disposeSession = undefined;
  }

  private openSession() {
    const { id, type } = this.props.session;
    this.fetchSession();

    // The socket is shared for the document, while subscriptions belong to this window.
    if (!window.IM?.socket) socketInit();
    const client: ChatSocket = window.IM.socket;
    const isUser = type == Constant.SESSIONTYPE_USER;
    const events = isUser ? userEvents : groupEvents;
    const previous = events.map(event => new Set(client.listeners(event)));
    (isUser ? socketEvent.userInit : socketEvent.groupInit).call(this);
    const subscriptions = events.flatMap((event, index) =>
      client.listeners(event).filter(listener => !previous[index]?.has(listener)).map(listener => ({ event, listener })),
    );
    socket.Contact.setCurrentChat({ value: id, type: Number(type) });
    utils.chatWindow.set(id);

    let registered = true;
    const releasePresence = () => {
      if (!registered) return;
      registered = false;
      utils.chatWindow.remove(id);
      socket.Contact.setCurrentChat({});
    };
    window.addEventListener('beforeunload', releasePresence);
    this.disposeSession = () => {
      window.removeEventListener('beforeunload', releasePresence);
      subscriptions.forEach(({ event, listener }) => client.off(event, listener));
      releasePresence();
    };
  }

  private fetchSession = () => {
    const { id, type } = this.props.session;
    const requestId = ++this.requestId;
    if (this.state.failed) this.setState({ loading: true, failed: false });
    const fail = () => {
      if (requestId === this.requestId) this.setState({ loading: false, failed: true });
    };

    try {
      const request = ajax.chatSessionItem({ type, value: id });
      if (!request) {
        fail();
        return;
      }
      void request.then(result => {
        if (requestId !== this.requestId) return;
        if (!result) {
          fail();
          return;
        }

        let data: ChatUserMessageWire & ChatSession = {};

        if (type == Constant.SESSIONTYPE_USER) {
          data = {
            isGroup: false,
            uname: result.fullname,
            count: 0,
            from: result.accountId,
            logo: result.avatar,
            sysType: 1,
            msg: {
              con: '',
            },
          };
        } else if (type == Constant.SESSIONTYPE_GROUP) {
          data = {
            isGroup: true,
            groupname: result.name,
            count: 0,
            to: result.groupId,
            from: result.from,
            avatar: result.avatar,
            sysType: 1,
            msg: {
              con: '',
            },
          };
        }

        this.props.dispatch(actions.setIsWindow(true));
        this.props.dispatch(actions.addSession(data));
        this.props.dispatch(
          actions.setNewCurrentSession({
            value: id,
          }),
        );
        this.props.dispatch(actions.addCurrentSession(result));
        this.setState({ loading: false, failed: false });
      }, fail);
    } catch {
      fail();
    }
  };

  override render() {
    const { loading, failed } = this.state;
    const { currentSessionList } = this.props;
    return (
      <div className="ChatPanel-wrapper ChatPanel-window">
        {loading ? (
          <div className="ChatPanel ChatPanel-loading">
            <LoadDiv size="middle" />
          </div>
        ) : failed ? (
          <div className="ChatPanel ChatPanel-loading" role="alert">
            <span>{_l('会话加载失败')}</span>
            <button type="button" onClick={this.fetchSession}>{_l('重试')}</button>
          </div>
        ) : (
          currentSessionList.map(item => <ChatPanelSession session={item} key={item.accountId || item.groupId} />)
        )}
      </div>
    );
  }
}
export type ChatWindowState = InstanceType<typeof ChatWindow>['state'];
const PreloadedChatWindow = preall(ChatWindow);
const ConnectChatWindow = connect((state: RootState) => {
  const { currentSessionList, isWindow } = state.chat;
  return {
    currentSessionList,
    isWindow,
  };
})(PreloadedChatWindow);
export default ConnectChatWindow;
