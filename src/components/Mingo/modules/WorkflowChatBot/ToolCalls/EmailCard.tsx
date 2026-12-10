import { useEffect, useState } from 'react';
import { get, isEmpty } from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import chatbotAjax from 'src/pages/workflow/apiV2/chatbot';

const Con = styled.div`
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  .data-item {
    display: flex;
    flex-direction: row;
    gap: var(--space-3);
    .data-item-label {
      width: 60px;
      font-size: var(--font-sm);
      color: var(--color-text-title);
      flex-shrink: 0;
      padding-top: 2px;
    }
    .data-item-value {
      padding-top: 2px;
      flex: 1;
      font-size: var(--font-sm);
      color: var(--color-text-title);
    }
  }
  .users {
    display: flex;
    flex-direction: row;
    gap: var(--space-3);
    flex-wrap: wrap;
    .user {
      display: flex;
      flex-direction: row;
      gap: var(--space-3);
    }
    .userName {
      font-size: var(--font-sm);
      color: var(--color-text-title);
    }
  }
`;

interface EmailArguments {
  subject?: string | undefined;
  content?: string | undefined;
  reply_email?: string | undefined;
  sender_name?: string | undefined;
  receiver?: string | undefined;
  sender?: string | undefined;
  attachments?: string | undefined;
}

interface EmailCardProps {
  chatbotId?: string | undefined;
  conversationId?: string | undefined;
  functionArguments?: unknown;
  functionData?: Record<string, unknown> | undefined;
}
type Recipient = { type: 'email'; value: string } |
  { type: 'account'; value: { fullName?: string | undefined } };

function parseReceiver(receivers: string | undefined): Recipient[] {
  return (safeParse(receivers, 'array') as string[]).map(receiver =>
    receiver[0] === '{'
      ? {
          type: 'account',
          value: [safeParse(receiver)],
        }
      : receiver[0] === '['
        ? {
            type: 'account',
            value: safeParse(receiver),
          }
        : {
            type: 'email',
            value: receiver,
          },
  );
}

function parseArguments(argumentsData: EmailArguments) {
  try {
    const subject = argumentsData.subject;
    const content = argumentsData.content;
    const replyEmail = argumentsData.reply_email;
    const senderName = argumentsData.sender_name;
    const receiverList = parseReceiver(argumentsData.receiver);
    const senderList = parseReceiver(argumentsData.sender);
    const attachments = safeParse(argumentsData.attachments, 'array');
    return {
      subject,
      content,
      senderList,
      receiverList,
      replyEmail,
      senderName,
      attachments,
    };
  } catch (error) {
    console.error(error);
    return {};
  }
}

function EmailCard({ chatbotId, conversationId, functionData = {} }: EmailCardProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ReturnType<typeof parseArguments>>({});
  useEffect(() => {
    chatbotAjax
      .handleAIRequest({
        chatbotId,
        conversationId,
        ...functionData,
      })
      .then(res => {
        const parsedArguments = parseArguments(safeParse(res.arguments));
        setData(parsedArguments);
        setLoading(false);
      });
  }, []);
  if (loading) {
    return <LoadDiv size="small" className="mTop20 mBottom20" />;
  }

  return (
    <Con>
      {!isEmpty(data.receiverList) && (
        <div className="data-item">
          <div className="data-item-label">{_l('收件人')}</div>
          <div className="data-item-value users">
            {data.receiverList!.map((receiver, index) => (
              <div key={index} className="user">
                {receiver.type === 'account' ? get(receiver, 'value.fullName') : receiver.value}
              </div>
            ))}
          </div>
        </div>
      )}
      {data.replyEmail && (
        <div className="data-item">
          <div className="data-item-label">{_l('抄送')}</div>
          <div className="data-item-value">{data.replyEmail}</div>
        </div>
      )}
      {!isEmpty(data.senderList) && (
        <div className="data-item">
          <div className="data-item-label">{_l('发件人')}</div>
          <div className="data-item-value users">
            {data.senderList!.map((sender, index) => (
              <div key={index} className="user">
                {sender.type === 'account' ? get(sender, 'value.fullName') : sender.value}
              </div>
            ))}
          </div>
        </div>
      )}
      {data.subject && (
        <div className="data-item">
          <div className="data-item-label">{_l('主题')}</div>
          <div className="data-item-value">{data.subject}</div>
        </div>
      )}
      {data.content && (
        <div className="data-item">
          <div className="data-item-label">{_l('正文')}</div>
          <div className="data-item-value">{data.content}</div>
        </div>
      )}
      {/* 附件 */}
    </Con>
  );
}

export default EmailCard;
