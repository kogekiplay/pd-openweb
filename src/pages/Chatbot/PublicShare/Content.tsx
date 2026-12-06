import { useEffect, useState } from 'react';
import cx from 'classnames';
import moment from 'moment';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import { readConversationHistory, sortMessagesByCtimeAsc } from 'src/components/Mingo/modules/shared/messageUtils';
import { formatMessages } from 'src/components/Mingo/modules/WorkflowChatBot';
import WorkflowChatBot from 'src/components/Mingo/modules/WorkflowChatBot';
import chatbotAjax from 'src/pages/workflow/apiV2/chatbot';

const MessageListHeader = styled.div`
  padding: var(--space-5) 0 6px;
  max-width: 880px;
  margin: 0 auto;
  .title {
    font-size: 26px;
    font-weight: bold;
    color: var(--color-text-primary);
  }
  .updateTime {
    margin-top: 6px;
    font-size: var(--font-sm);
    color: var(--color-text-secondary);
  }
  &.isSmallMode {
    padding-top: 2px;
  }
`;

export default function Content({ isSmallMode = undefined, title, updateTime, chatbotId, conversationId }: { title?: string | undefined; [key: string]: any }) {
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ReturnType<typeof formatMessages>>([]);
  const [historyUnavailable, setHistoryUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setHistoryUnavailable(false);
    chatbotAjax
      .getMessageList(
        { chatbotId, conversationId },
        {
          customParseResponse: true,
          silent: true,
          abortController: controller,
        },
      )
      .then(response => {
        if (controller.signal.aborted) return;
        const { list, unavailable } = readConversationHistory(response);
        setMessages(formatMessages(sortMessagesByCtimeAsc(list, 'desc')));
        setHistoryUnavailable(unavailable);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHistoryUnavailable(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [chatbotId, conversationId]);
  if (historyUnavailable) {
    return <div className="flex TxtCenter pAll20 textSecondary">{_l('会话已删除或无权访问')}</div>;
  }
  if (isLoading) {
    return (
      <div className="t-flex t-flex-col t-flex-1 t-items-center t-justify-center">
        <LoadDiv />
      </div>
    );
  }

  return (
    <div className="t-flex t-flex-col t-flex-1 t-overflow-hidden">
      <WorkflowChatBot
        chatbotId={chatbotId}
        conversationId={conversationId}
        showMessagesOnly
        defaultMessages={messages}
        maxWidth={720}
        messageListHeader={
          !isLoading ? (
            <MessageListHeader className={cx({ isSmallMode })}>
              <div className="title">{title}</div>
              <div className="updateTime">{moment(updateTime).format('lll')}</div>
            </MessageListHeader>
          ) : null
        }
      />
      {/* <MessageList
        messages={messages}
        maxWidth={720}
        showAssistantAvatar={false}
        messageListHeader={
          !isLoading ? (
            <MessageListHeader className={cx({ isSmallMode })}>
              <div className="title">{title}</div>
              <div className="updateTime">{moment(updateTime).format('lll')}</div>
            </MessageListHeader>
          ) : null
        }
      /> */}
    </div>
  );
}
