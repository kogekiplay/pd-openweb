import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useMeasure } from 'react-use';
import cx from 'classnames';
import { findLast, findLastIndex, get, identity, isArray, isEmpty, omit } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { BgIconButton } from 'ming-ui';
import processApi from 'src/pages/workflow/api/process';
import type { ChatLoadingStatus, StreamError } from 'src/components/Mingo/ChatBot/utils';
import chatBotDefaultIcon from 'src/pages/Chatbot/assets/profile.png';
import chatbotAjax from 'src/pages/workflow/apiV2/chatbot';
import chatbotSSEApi from 'src/pages/workflow/apiV2/chatbotsse';
import { getToolName } from 'src/pages/workflow/WorkflowSettings/utils';
import useChat from 'src/pages/worksheet/hooks/useChat';
import { SpeechSynthesizer } from 'src/utils/audio';
import { emitter } from 'src/utils/common';
import { AI_FEATURE_TYPE } from 'src/utils/enum';
import MessageList from '../../ChatBot/components/MessageList';
import ResponseError from '../../ChatBot/components/ResponseError';
import Send from '../../ChatBot/components/Send';
import { resolveStreamError } from '../../ChatBot/utils';
import MobileShareOperate from '../MobileShareOperate';
import {
  appendProgressPart,
  formatChatHistory,
  type RawChatMessage,
  readConversationHistory,
  sortMessagesByCtimeAsc,
} from '../shared/messageUtils';
import ShareOperate from '../ShareOperate';
import { applySavedCredit, applyStreamCredit, getStreamPrice } from './creditPrice';
import Guide from './Guide';
import { filterToolCalls, renderToolCalls } from './ToolCalls';

const MingoContentWrap = styled.div`
  height: 100%;
  padding: 0 0 var(--space-3);
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-background-primary);
  .sectionName {
    font-weight: bold;
    margin: 26px 0 6px;
    font-size: 15px;
    color: var(--color-text-primary);
  }
  .sendCon {
    position: relative;
    padding: 0 var(--space-4);
    margin: 0 auto;
    width: 100%;
    background: var(--color-background-primary);
    .abort-button {
      position: absolute;
      top: -30px;
      left: calc(50% - 35px);
    }
    .sendHeader {
      height: 38px;
    }
    .helpTitle {
      margin: 0px;
    }
  }
  &.isMobile {
    .welcomeText {
      font-size: 17px;
      font-weight: bold;
    }
    .try-tip {
      font-size: var(--font-md) !important;
      color: var(--color-text-secondary) !important;
      margin-bottom: var(--space-3) !important;
    }
    .presetQuestions {
      gap: var(--space-2);
      .presetQuestion {
        height: 40px;
        line-height: 38px;
        padding: 0 var(--space-3);
        font-size: var(--font-md);
        font-weight: 500;
        &:hover {
          background: inherit;
        }
      }
    }
  }
`;

const ChatBotHeader = styled.div`
  margin: var(--space-4) 0 10px;
  .welcomeText {
    font-size: 15px;
    color: var(--color-text-primary);
  }
  .tryTry {
    margin-top: 15px;
    .try-tip {
      font-size: var(--font-sm);
      color: var(--color-text-tertiary);
      margin-bottom: 10px;
    }
  }
  .presetQuestions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    .presetQuestion {
      font-size: var(--font-md);
      color: var(--color-text-primary);
      cursor: pointer;
      border-radius: var(--radius-pill);
      height: 36px;
      line-height: 34px;
      padding: 0 var(--space-4);
      border: 1px solid var(--color-border-secondary);
      &:hover {
        background: var(--color-background-disabled);
      }
    }
  }
`;

const ToolCallsCon = styled.div`
  margin-top: 10px;
  .tool-calls-message-fold {
    transition: transform 0.3s ease-in;
    transform: rotate(180deg);
    &.folded {
      transform: rotate(0deg);
    }
  }
`;

const OperateHeader = styled.div`
  padding: 10px;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

function contentIsEmpty(content) {
  if (content === '') return true;
  if (isArray(content)) {
    return (
      content.filter(item => {
        if (item.type === 'text' && item.text === '') return undefined;
        if (item.type === 'tool_calls' && filterToolCalls(item.toolCalls).length === 0) return undefined;
        return true;
      }).length === 0
    );
  }

  return false;
}

export function formatMessages(messages: readonly RawChatMessage[]) {
  return formatChatHistory(messages, filterToolCalls);
}

export function formatMessage(message: RawChatMessage) {
  return formatMessages([message])[0];
}

function getLoadingText(name = '') {
  const toolName = getToolName(name);

  if (toolName) {
    return _l('正在调用工具：%0', toolName);
  }

  return _l('思考中');
}

function fetchConversationHistory(params: ApiArgs, abortController?: AbortController) {
  return chatbotAjax
    .getMessageList(params, {
      customParseResponse: true,
      silent: true,
      ...(abortController ? { abortController } : {}),
    })
    .then(readConversationHistory);
}

function MingoContent(props, ref) {
  const {
    appId,
    chatbotId,
    isCharge,
    isMobile,
    isTest,
    showOperateHeader = false,
    disabled = false,
    showMessagesOnly = false,
    className,
    maxWidth,
    infoLoading = false,
    defaultIsChatting = false,
    allowEdit = false,
    defaultMessages = [],
    messageListHeader,
    updateIsChatting = () => {},
    onOpenMessageLog = () => {},
    onGenerateConversation = () => {},
    onConversationUnavailable = () => {},
    onClose = () => {},
  } = props;
  const shareId = new URLSearchParams(window.location.search).get('share');
  const ShareOperateComponent = isMobile ? MobileShareOperate : ShareOperate;
  const messageListRef = useRef(null);
  const sendRef = useRef(null);
  const cache = useRef<{
    autoPlay?: boolean | undefined;
    conversationId?: string | undefined;
    isLoadingMore?: boolean | undefined;
    loadAbortController?: AbortController | undefined;
    pageAbortController?: AbortController | undefined;
    prevConversionId?: string | undefined;
    didMount?: boolean | undefined;
  }>({});
  const priceCache = useRef({ streamPrice: 0, needSync: false, sequence: 0 });
  const [isGuideVisible, setIsGuideVisible] = useState(!!sessionStorage.getItem(`chatbotNewCreate-${chatbotId}`));
  const [loadingStatus, setLoadingStatus] = useState<ChatLoadingStatus | undefined>();
  const [shareMode, setShareMode] = useState<boolean | undefined>();
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [isSelectAll, setIsSelectAll] = useState(false);
  const [conversationId, setConversationId] = useState(props.conversationId);
  const [isLoadingMessages, setIsLoadingMessages] = useState(!!props.conversationId && !showMessagesOnly);
  const onUnavailable = useRef(onConversationUnavailable);
  onUnavailable.current = onConversationUnavailable;
  const [historyError, setHistoryError] = useState<'unavailable' | 'loadFailed'>();
  const [historyRetry, setHistoryRetry] = useState(0);
  const [error, setError] = useState<StreamError | undefined>();
  const [isChatting, setIsChatting] = useState(defaultIsChatting);
  const [isExecutingToolCalls, setIsExecutingToolCalls] = useState(false);
  const [{ name, iconUrl, welcomeText, presetQuestion, uploadPermission = '11' }, setChatbotConfig] = useState(
    props.chatbotConfig || {},
  );
  const presetQuestionsList = presetQuestion?.split('\n').filter(item => item.trim()) || [];
  const showChatBotHeader = !!welcomeText || !!presetQuestionsList.length;
  const speechSynthesizer = useRef(new SpeechSynthesizer({ bufferDelay: 2000 }));
  const [conRef, { width }] = useMeasure();
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const {
    messages,
    sendMessage,
    loading,
    activeMessageId,
    handleFetch,
    isRequesting,
    abortRequest,
    clearMessages,
    confirmToolCalls,
    setMessages,
    setLoading,
    setIsRequesting,
  } = useChat({
    defaultMessages,
    aiCompletionApi: async (messages, { prevUserMessageId, toolMessageId, abortController }) => {
      return chatbotSSEApi.chat(
        {
          chatbotId: chatbotId,
          conversationId,
          messages: messages.slice(-1).map(item => {
            const result = omit(item, ['id']);

            if (result.role === 'user') {
              delete result.media;
            }

            return result;
          }),
          prevUserMessageId,
          toolMessageId,
          ...(isTest ? { pushUniqueId: get(md, 'global.Config.pushUniqueId'), debugEvents: [-1, 0, 1, 2, 3] } : {}),
        },
        {
          abortController,
          isReadableStream: true,
          noAccountIdHeader: true,
        },
      );
    },
    onMessagePipe: (messageContent, messageData, messageId: string | undefined) => {
      setIsExecutingToolCalls(false);
      const totalPrice = getStreamPrice(priceCache.current.streamPrice, messageData.usage);
      if (totalPrice > 0) {
        priceCache.current.streamPrice = totalPrice;
        priceCache.current.needSync = true;
        setMessages(prev => applyStreamCredit(prev, messageId, totalPrice));
      }
      try {
        if (cache.current.autoPlay) {
          speechSynthesizer.current.speakStream(messageContent);
        }
      } catch (error) {
        console.error('Error speaking message:', error);
      }

      if (!cache.current.conversationId && messageData.conversationId) {
        setConversationId(messageData.conversationId);
        cache.current.conversationId = messageData.conversationId;
        // 服务端一旦下发 conversationId 立即同步到 URL（而非等到 onMessageDone）。
        // 否则中途终止或报错时 onMessageDone 不触发，URL 仍停留在空会话，
        // 点击「新对话」navigate 到同一地址不会变更路由，会话无法重置。
        onGenerateConversation(messageData.conversationId);
      }

      if (messageData.step === 'TOOL') {
        setLoadingStatus({ statusText: getLoadingText(messageData.name), type: 'TOOL' });
      } else if (messageContent) {
        setLoadingStatus({});
      }
    },
    onMessageDone: (messages = []) => {
      setLoadingStatus();
      console.log('onMessageDone', messages);
      if (priceCache.current.needSync) {
        priceCache.current.needSync = false;
        const { sequence } = priceCache.current;
        const completedConversationId = cache.current.conversationId;
        const completedAnswerId = findLast(messages, message => message.role === 'assistant')?.id;
        if (completedConversationId && completedAnswerId) {
          setTimeout(() => syncTurnPrice(completedConversationId, sequence, completedAnswerId));
        }
      }
    },
    // 后端通过独立的 thinking 事件下发思考/工具调用进度，这类事件没有 choices / text-delta，
    // 在 useChat 中会被提前 return，不会进入 onMessagePipe。此时首条消息尚未产生、isRequesting
    // 也已置 false，界面会出现一段空白。这里单独兜住 thinking 事件，让思考阶段同样展示 loading。
    onEvent: (event?: { event?: string; data: string }) => {
      if (!event) return;
      const kind = event.event;
      if (!['thinking', 'reasoning', 'work-phase'].includes(kind)) return;
      const data = safeParse(event.data);
      if (!cache.current.conversationId && data.conversationId) {
        setConversationId(data.conversationId);
        cache.current.conversationId = data.conversationId;
        onGenerateConversation(data.conversationId);
      }
      if (kind === 'reasoning' || kind === 'work-phase') {
        const text = get(data, 'choices.0.delta.content') || data.text || data.delta || '';
        setMessages(prev => appendProgressPart(prev, kind, text, data.id));
        // useChat also reads this frame after onEvent. Progress deltas are displayed only in their own part.
        event.data = '{}';
        setLoadingStatus(undefined);
        return;
      }
      setLoadingStatus(
        data.step === 'TOOL'
          ? { statusText: getLoadingText(data.name), type: 'TOOL' }
          : { statusText: getLoadingText(), type: 'thinking' },
      );
    },
    onError: (error, eventData) => {
      setLoadingStatus(undefined);
      setIsExecutingToolCalls(false);
      setError(resolveStreamError(error, eventData));
    },
  });
  const handleScrollToBottom = useCallback(({ timeout = 0 } = {}) => {
    if (messageListRef.current) {
      messageListRef.current.scrollToBottom();
      setTimeout(() => {
        messageListRef.current?.scrollToBottom();
      }, timeout);
    }
  }, []);
  const loadMoreMessages = useCallback(() => {
    // 只有在已经滚动到底部后，才允许加载更多
    if (cache.current.isLoadingMore || !hasMore || !conversationId || !hasScrolledToBottom) return;

    setIsLoadingMore(true);
    cache.current.isLoadingMore = true;
    const controller = new AbortController();
    cache.current.pageAbortController = controller;
    const nextPageIndex = pageIndex + 1;

    // 保存当前滚动高度
    const scrollViewInfo = messageListRef.current?.scrollViewRef?.current?.getScrollInfo();
    const oldScrollHeight = scrollViewInfo?.scrollHeight || 0;

    fetchConversationHistory({ chatbotId, conversationId, pageIndex: nextPageIndex, pageSize: 50 }, controller)
      .then(({ unavailable, list }) => {
        if (controller.signal.aborted || cache.current.conversationId !== conversationId) return;
        if (unavailable) {
          setHasMore(false);
          setHistoryError('unavailable');
          onUnavailable.current(conversationId);
          return;
        }
        const newMessages = formatMessages(sortMessagesByCtimeAsc(list, 'desc')).filter(identity);
        if (list.length < 50) setHasMore(false);

        setMessages(prev => [...newMessages, ...prev]);
        setPageIndex(nextPageIndex);

        // 恢复滚动位置，避免跳动
        setTimeout(() => {
          if (controller.signal.aborted || cache.current.conversationId !== conversationId) return;
          const newScrollViewInfo = messageListRef.current?.scrollViewRef?.current?.getScrollInfo();
          const newScrollHeight = newScrollViewInfo?.scrollHeight || 0;
          const scrollDiff = newScrollHeight - oldScrollHeight;

          if (scrollDiff > 0 && messageListRef.current?.scrollViewRef?.current) {
            messageListRef.current.scrollViewRef.current.scrollTo({ top: scrollDiff });
          }
        }, 10);
      })
      .catch(() => {})
      .finally(() => {
        if (cache.current.pageAbortController !== controller) return;
        cache.current.pageAbortController = undefined;
        setIsLoadingMore(false);
        cache.current.isLoadingMore = false;
      });
  }, [isLoadingMore, hasMore, conversationId, pageIndex, chatbotId, hasScrolledToBottom]);

  const syncTurnPrice = (syncConversationId: string, sequence: number, answerId: string) => {
    if (syncConversationId !== cache.current.conversationId || sequence !== priceCache.current.sequence) return;
    fetchConversationHistory({ chatbotId, conversationId: syncConversationId, pageIndex: 1, pageSize: 50 })
      .then(({ unavailable, list }) => {
        if (unavailable) return;
        setMessages(prev =>
          syncConversationId === cache.current.conversationId && sequence === priceCache.current.sequence
            ? applySavedCredit(prev, list, answerId)
            : prev,
        );
      })
      .catch(() => {});
  };

  const handleSend = (newMessage, { fromMessageId, files = [], originMessageForRegenerate } = {}) => {
    if (isLoadingMessages || historyError || showMessagesOnly) return;
    if (sessionStorage.getItem(`chatbotNewCreate-${chatbotId}`)) {
      handleHideGuide();
    }

    setError();
    setIsChatting(true);
    setHasScrolledToBottom(true);
    priceCache.current = { streamPrice: 0, needSync: false, sequence: priceCache.current.sequence + 1 };
    sendMessage(newMessage, {
      fromMessageId,
      media: files.map(file => file.commonAttachment),
      fileIds: files.map(file => file.ocrId),
      originMessageForRegenerate,
    });
    setTimeout(() => {
      handleScrollToBottom();
    }, 100);
  };

  const filteredMessages = messages.filter(item => {
    if (item.hidden) return false;
    if (contentIsEmpty(item.content) && isEmpty(item.media)) return false;
    return true;
  });
  useImperativeHandle(ref, () => ({
    destroy: () => {
      abortRequest();
      clearMessages();
      // 终止正在进行的 load 请求
      if (cache.current.loadAbortController) {
        cache.current.loadAbortController.abort();
      }
      cache.current.pageAbortController?.abort();

      setIsChatting(false);
      cache.current = {};
    },
  }));
  const handleHideGuide = useCallback(() => {
    setIsGuideVisible(false);
    sessionStorage.removeItem(`chatbotNewCreate-${chatbotId}`);
  }, []);
  // 重置为「新对话」空态：清空消息、错误、会话 id 等。供「新对话」在路由不变时主动重置使用。
  const resetToNewConversation = useCallback(() => {
    cache.current.loadAbortController?.abort();
    cache.current.pageAbortController?.abort();
    setHistoryError(undefined);
    setIsLoadingMessages(false);
    setError();
    abortRequest();
    setLoadingStatus();
    setIsSelectAll(false);
    setSelectedMessageIds([]);
    setShareMode(false);
    setIsChatting(false);
    clearMessages();
    setMessages([]);
    setConversationId(undefined);
    cache.current.conversationId = undefined;
    setPageIndex(1);
    setHasMore(true);
    setHasScrolledToBottom(false);
    if (!isMobile) {
      sendRef.current && sendRef.current.focus();
    }
  }, [abortRequest, clearMessages, setMessages, isMobile]);
  // 发送报错等场景下服务端未下发 conversationId，URL 仍停留在空会话，点「新对话」navigate 到
  // 同一地址不会触发上面的 [props.conversationId] 重置副作用，需由会话列表广播事件主动重置。
  useEffect(() => {
    if (showMessagesOnly) return undefined;
    const handleNewConversation = (payload: Record<string, any> = {}) => {
      if (payload.chatbotId && payload.chatbotId !== chatbotId) return;
      resetToNewConversation();
    };

    emitter.on('CHATBOT_NEW_CONVERSATION', handleNewConversation);
    return () => emitter.off('CHATBOT_NEW_CONVERSATION', handleNewConversation);
  }, [chatbotId, showMessagesOnly, resetToNewConversation]);
  useEffect(() => {
    if (showMessagesOnly) return undefined;
    // URL 追平到当前进行中的会话（流式中途服务端下发 conversationId 后同步 URL 触发本副作用）：
    // 与当前会话一致，仅是路由补全，不能中断在途流或重载，提前返回。
    if (props.conversationId && props.conversationId == cache.current.conversationId && !shareId) return undefined;
    cache.current.pageAbortController?.abort();
    setError();
    abortRequest();
    setLoadingStatus();
    setIsSelectAll(false);
    setSelectedMessageIds([]);
    setShareMode(false);
    setHistoryError(undefined);
    cache.current.conversationId = undefined;
    if (!props.conversationId && !shareId) {
      setMessages([]);
      setConversationId(undefined);
      setPageIndex(1);
      setHasMore(true);
      setIsLoadingMessages(false);
      setHasScrolledToBottom(false);
      if (!isMobile) sendRef.current?.focus();
      return undefined;
    }

    const controller = new AbortController();
    cache.current.loadAbortController = controller;
    setIsLoadingMessages(true);
    setPageIndex(1);
    setHasMore(false);
    setHasScrolledToBottom(false);
    let conversationIdForShare: string | undefined;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    Promise.all([
      isEmpty(props.chatbotConfig)
        ? processApi.getChatbotConfig({ chatbotId }, { abortController: controller }).catch(() => ({}))
        : {},
      shareId
        ? chatbotAjax
            .shareToConversation({ chatbotId, shareConversationId: shareId }, { abortController: controller })
            .then(res => {
              conversationIdForShare = res.conversationId;
              return { unavailable: false, list: res.messages || [] };
            })
        : fetchConversationHistory(
            { chatbotId, conversationId: props.conversationId, pageIndex: 1, pageSize: 50 },
            controller,
          ),
    ])
      .then(([config, { unavailable, list }]) => {
        if (controller.signal.aborted) return;
        if (!isEmpty(config)) setChatbotConfig(config);
        if (unavailable) {
          setMessages([]);
          setHistoryError('unavailable');
          onUnavailable.current(props.conversationId);
          return;
        }
        const nextId = shareId ? conversationIdForShare : props.conversationId;
        onUnavailable.current('');
        setConversationId(nextId);
        cache.current.conversationId = nextId;
        setMessages(formatMessages(sortMessagesByCtimeAsc(list as RawChatMessage[], 'desc')));
        setHasMore(list.length === 50);
        scrollTimer = setTimeout(() => setHasScrolledToBottom(true), 500);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMessages([]);
          setHistoryError('loadFailed');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingMessages(false);
      });
    return () => {
      controller.abort();
      clearTimeout(scrollTimer);
    };
  }, [chatbotId, props.conversationId, shareId, historyRetry]);
  useEffect(() => {
    if (!isEmpty(props.chatbotConfig)) {
      setChatbotConfig(props.chatbotConfig);
      if (cache.current.didMount) {
        handleHideGuide();
      }
    }
  }, [props.chatbotConfig]);
  useEffect(() => {
    updateIsChatting(isChatting);
  }, [isChatting]);
  useEffect(() => {
    cache.current.didMount = true;
  }, []);
  if (historyError) {
    return (
      <div className="flex flexColumn alignItemsCenter justifyContentCenter textSecondary pAll20" role="status">
        <div>{historyError === 'unavailable' ? _l('会话已删除或无权访问') : _l('加载会话失败，请稍后重试')}</div>
        {historyError === 'loadFailed' && (
          <button type="button" className="colorPrimary mTop12" onClick={() => setHistoryRetry(value => value + 1)}>
            {_l('重试')}
          </button>
        )}
      </div>
    );
  }

  return (
    <MingoContentWrap className={cx(className, { isMobile })} ref={conRef}>
      {showOperateHeader && (
        <OperateHeader>
          <span />
          <BgIconButton.Group gap={10}>
            {!!messages.length && (
              <BgIconButton
                icon="clean"
                tooltip={_l('清空')}
                onClick={() => {
                  // cleanMessages();
                  setError();
                  chatbotAjax.clearConversation({ chatbotId, conversationId }).then(() => {
                    setMessages([]);
                    setHasScrolledToBottom(false);
                  });
                }}
              />
            )}
            <BgIconButton
              icon="close"
              tooltip={_l('关闭')}
              onClick={() => {
                onClose();
              }}
            />
          </BgIconButton.Group>
        </OperateHeader>
      )}
      <MessageList
        width={width}
        allowShare={!get(window, 'shareState.isPublicChatbot') && !shareId && !isTest}
        shareMode={shareMode}
        isSelectAll={isSelectAll}
        selectedMessageIds={selectedMessageIds}
        setSelectedMessageIds={setSelectedMessageIds}
        loading={loading}
        isMobile={isMobile}
        allowRegenerate={!showMessagesOnly}
        foldWorkPhase
        disableAttachmentActions={showMessagesOnly}
        useAppThemeColor
        lastMessageShowTool={isTest}
        showTokenUsage={isTest}
        showFeedback={!isTest && !showMessagesOnly}
        listContentStyle={{ paddingTop: 0 }}
        activeMessageId={activeMessageId}
        assistantName={name}
        assistantAvatar={iconUrl || chatBotDefaultIcon}
        showAssistantAvatar={false}
        assistantOperatesPlacement="bottom"
        allowEdit={allowEdit}
        maxWidth={maxWidth}
        isRequesting={isRequesting}
        isExecutingToolCalls={isExecutingToolCalls}
        isLoadingChat={infoLoading || isLoadingMessages}
        onScrollToTop={loadMoreMessages}
        isLoadingMore={isLoadingMore}
        messages={filteredMessages}
        messageListHeader={messageListHeader}
        openMessageLog={({
          messageId,
          instanceId,
          workId,
        }: {
          instanceId?: string;
          workId?: string;
          [key: string]: any;
        }) => {
          onOpenMessageLog({
            chatbotId,
            conversationId,
            messageId,
            instanceId,
            workId,
          });
        }}
        messageRecommendComp={
          showChatBotHeader && (
            <ChatBotHeader>
              {welcomeText && <div className="welcomeText">{welcomeText}</div>}
              {!!presetQuestionsList.length && (
                <div className="tryTry">
                  <div className="try-tip">{_l('试一试')}</div>
                  <div className="presetQuestions">
                    {presetQuestionsList.map(item => (
                      <div
                        key={item}
                        className="presetQuestion ellipsis"
                        onClick={() => {
                          if (window.isPublicApp) return;
                          handleSend(item);
                        }}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ChatBotHeader>
          )
        }
        errorComp={
          error ? (
            <ResponseError
              showFeedback={!!error?.sourceData}
              aiFeatureType={AI_FEATURE_TYPE.AGENT_SMART_PICK}
              error={error}
              onRetry={() => {
                setError();
                const lastUserMessage = findLast(messages, item => item.role === 'user');
                handleSend(lastUserMessage.content, {
                  fromMessageId: lastUserMessage.id,
                });
              }}
            />
          ) : null
        }
        loadingStatus={loadingStatus}
        renderToolCalls={(
          toolCalls,
          { messageId, modelMessageId, needConfirm, isLastAssistantMessage, isLastPart },
        ) => {
          const filteredToolCalls = filterToolCalls(toolCalls);

          if (isEmpty(filteredToolCalls)) {
            return null;
          }

          return (
            <ToolCallsCon>
              <div className="tool-calls-message t-flex t-flex-row t-items-center t-space-between">
                {needConfirm && isLastAssistantMessage ? _l('将执行以下操作，请确认：') : <span />}
              </div>
              {renderToolCalls(toolCalls, {
                chatbotId,
                conversationId,
                messageId,
                needConfirm: needConfirm && isLastAssistantMessage && isLastPart,
                confirmToolCalls: () => {
                  setIsExecutingToolCalls(true);
                  setMessages(prev => {
                    confirmToolCalls({ messages: prev, toolMessageId: modelMessageId });
                    return prev.map(item => {
                      if (item.id === messageId) {
                        return { ...item, hasSubmit: false };
                      }

                      return item;
                    });
                  });
                },
              })}
            </ToolCallsCon>
          );
        }}
        ref={messageListRef}
        onSend={handleSend}
        chatbotId={chatbotId}
        handleRegenerate={async ({ messageId }) => {
          const { prevUserMessageId } = await chatbotAjax.resetConversation({
            chatbotId,
            conversationId,
            messageId,
          });
          setIsRequesting(true);
          setLoading(true);
          setMessages(prev => {
            const messageIndex = findLastIndex(
              prev,
              item => item.id === messageId || item.modelMessageId === messageId,
            );
            const newMessages = [...prev.slice(0, messageIndex)];
            return newMessages;
          });
          handleFetch([], { prevUserMessageId });
        }}
        setShareMode={setShareMode}
        setIsSelectAll={setIsSelectAll}
      />
      {!disabled && !showMessagesOnly && !shareMode && !isLoadingMessages && (
        <div className="sendCon" style={{ maxWidth: maxWidth + 16 * 2 }}>
          {isGuideVisible && <Guide style={{ position: 'absolute', marginTop: -60 }} />}
          <Send
            isMobile={isMobile}
            needOcr
            useAppThemeColor
            chatbotId={chatbotId}
            conversationId={conversationId}
            allowUpload={uploadPermission !== '00'}
            uploadFileToolTip={
              {
                11: _l('支持图片和文档类型的附件：PNG、JPG、JPEG、PDF、Word、Excel。一次消息最多上传 5 个附件'),
                '01': _l('仅支持文档类型的附件：PDF、Word、Excel。一次消息最多上传 5 个附件'),
                10: _l('仅支持图片类型的附件：PNG、JPG、JPEG、HEIC。一次消息最多上传 5 个附件'),
              }[uploadPermission]
            }
            allowMimeTypes={
              {
                11: [
                  { title: 'image', extensions: 'jpg,jpeg,png,heic' },
                  { title: 'office', extensions: 'pdf,doc,docx,xls,xlsx' },
                ],
                '01': [{ title: 'office', extensions: 'pdf,doc,docx,xls,xlsx' }],
                10: [{ title: 'image', extensions: 'jpg,jpeg,png,heic' }],
              }[uploadPermission]
            }
            ref={sendRef}
            isChatting={isChatting}
            loading={loading}
            isRequesting={isRequesting}
            abortRequest={(...args) => {
              abortRequest(...args);
              // 主动终止时 onMessageDone 不会触发，需手动清掉思考/工具调用中的 loading 提示，否则会一直转
              setLoadingStatus();
              setIsExecutingToolCalls(false);
              if (!cache.current.conversationId) {
                setMessages([]);
              }
            }}
            setAutoPlay={value => {
              cache.current.autoPlay = value;
            }}
            onSend={handleSend}
          />
        </div>
      )}
      {shareMode && (
        <ShareOperateComponent
          from="chatbot"
          appId={appId}
          chatbotId={chatbotId}
          conversationId={conversationId}
          isCharge={isCharge}
          messages={filteredMessages}
          selectedMessageIds={selectedMessageIds}
          setSelectedMessageIds={setSelectedMessageIds}
          maxWidth={maxWidth + 16 * 2}
          setShareMode={setShareMode}
          isSelectAll={isSelectAll}
          setIsSelectAll={setIsSelectAll}
        />
      )}
    </MingoContentWrap>
  );
}

MingoContent.propTypes = {
  className: PropTypes.string,
  maxWidth: PropTypes.number,
  updateIsChatting: PropTypes.func.isRequired,
};

export default forwardRef(MingoContent);
