import { Fragment, useEffect, useState } from 'react';
import JsonView from '@mingdaocom/json-view';
import cx from 'classnames';
import { get } from 'lodash';
import styled from 'styled-components';
import { Button, Icon } from 'ming-ui';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import EmailCard from './EmailCard';
import NotificationCard from './NotificationCard';
import RecordCard from './RecordCard';

const TOOL_CALL_CARD_TYPES = {
  UPDATE_RECORD: 'update_record', // 更新记录
  CREATE_RECORD: 'create_record', // 创建记录
  API: 'wf_api_', // 集成 API
  PBP: 'wf_pbp_', // 封装业务流程
  SEND: 'wf_send_', // 发送站内通知
  EMAIL: 'wf_email_', // 发送邮件
};

const TOOL_CALL_CARD_CONFIG = {
  [TOOL_CALL_CARD_TYPES.UPDATE_RECORD]: {
    type: TOOL_CALL_CARD_TYPES.UPDATE_RECORD,
    name: _l('更新记录'),
    icon: 'icon-workflow_update',
  },
  [TOOL_CALL_CARD_TYPES.CREATE_RECORD]: {
    type: TOOL_CALL_CARD_TYPES.CREATE_RECORD,
    name: _l('新增记录'),
    icon: 'icon-playlist_add',
  },
  [TOOL_CALL_CARD_TYPES.API]: {
    type: TOOL_CALL_CARD_TYPES.API,
    name: _l('集成 API'),
    icon: 'icon-api',
  },
  [TOOL_CALL_CARD_TYPES.PBP]: {
    type: TOOL_CALL_CARD_TYPES.PBP,
    name: _l('封装业务流程'),
    icon: 'icon-pbc',
  },
  [TOOL_CALL_CARD_TYPES.SEND]: {
    type: TOOL_CALL_CARD_TYPES.SEND,
    name: _l('发送站内通知'),
    icon: 'icon-notifications',
  },
  [TOOL_CALL_CARD_TYPES.EMAIL]: {
    type: TOOL_CALL_CARD_TYPES.EMAIL,
    name: _l('发送邮件'),
    icon: 'icon-workflow_email',
  },
};

function getToolCallCardConfig(functionName: string | string[] | undefined) {
  for (const key in TOOL_CALL_CARD_CONFIG) {
    if (functionName?.includes(key)) {
      return TOOL_CALL_CARD_CONFIG[key];
    }
  }

  return null;
}

export function filterToolCalls<T extends object>(toolCalls: T[] = []) {
  return toolCalls
    .filter(item => {
      const call = item as ToolCall;
      const config = getToolCallCardConfig(get(call, 'name') || get(call, 'function.name'));
      return config;
    })
    .filter(item => !!item);
}

const Con = styled.div`
  max-width: 100%;
  > div:first-child {
    margin-top: var(--space-2);
  }
`;

const CardCon = styled.div`
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  margin-bottom: var(--space-3);
  max-width: 100%;
  .card-header {
    height: 40px;
    border-bottom: 1px solid var(--color-border-secondary);
    padding: 0 var(--space-4) 0 var(--space-3);
    .tool-icon {
      width: 24px;
      height: 24px;
      margin-right: var(--space-2);
      font-size: var(--font-lg);
      color: var(--color-white);
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-mingo-transparent);
      color: var(--color-mingo-dark);
    }
    .tool-name {
      font-size: var(--font-md);
      font-weight: bold;
      color: var(--color-text-title);
      max-width: 160px;
    }
    .secondary-tool-name {
      margin-left: 10px;
      font-size: var(--font-md);
      color: var(--color-text-title);
    }
  }
  .card-body {
  }
  &.folded {
    width: fit-content;
    border-radius: var(--radius-pill);
    overflow: hidden;
    .card-header {
      border-bottom: none;
      &.needConfirm {
        cursor: pointer;
        &:hover {
          background: var(--color-background-hover);
        }
      }
    }
  }
`;

const JSONDataCon = styled.div`
  padding: var(--space-4);
  width: 100%;
  height: 100%;
  background: var(--color-background-secondary);
  padding: 10px var(--space-4);
  .title {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
    margin-bottom: 5px;
  }
`;

interface ToolCall {
  name?: string | undefined;
  function?: { name?: string | undefined; arguments?: string | undefined } | undefined;
  toolName?: string | undefined;
}
interface ToolCardConfig { type: string; name: string; icon: string; color?: string | undefined }
interface ToolCardProps {
  chatbotId?: string | undefined;
  conversationId?: string | undefined;
  needConfirm?: boolean | undefined;
  config: ToolCardConfig;
  functionArguments: object;
  functionData?: ToolCall['function'];
  item?: ToolCall | undefined;
}
interface ToolCallOptions {
  chatbotId?: string | undefined;
  conversationId?: string | undefined;
  messageId?: string | number | null | undefined;
  needConfirm?: boolean | undefined;
  confirmToolCalls?: (() => void) | undefined;
}

function renderToolArguments({ chatbotId, conversationId, config, functionArguments, functionData }: ToolCardProps) {
  if (config.type === TOOL_CALL_CARD_TYPES.CREATE_RECORD || config.type === TOOL_CALL_CARD_TYPES.UPDATE_RECORD) {
    return (
      <RecordCard
        chatbotId={chatbotId}
        conversationId={conversationId}
        config={config}
        functionArguments={functionArguments}
        functionData={functionData}
      />
    );
  } else if (config.type === TOOL_CALL_CARD_TYPES.SEND) {
    return (
      <NotificationCard
        chatbotId={chatbotId}
        conversationId={conversationId}
        functionArguments={functionArguments}
        functionData={functionData}
      />
    );
  } else if (config.type === TOOL_CALL_CARD_TYPES.EMAIL) {
    return (
      <EmailCard
        chatbotId={chatbotId}
        conversationId={conversationId}
        {...{ functionArguments }}
        functionData={functionData}
      />
    );
  }

  return null;
}

function JSONDataComp({ data }: { data: object }) {
  const [isDark, setIsDark] = useState<boolean>(() => isChartDarkMode());

  useEffect(() => subscribeChartThemeChange(() => setIsDark(isChartDarkMode())), []);

  return (
    <JSONDataCon>
      <div className="title">json</div>
      <JsonView theme={isDark ? 'dark' : 'light'} data={data} />
    </JSONDataCon>
  );
}

function FunctionCallCard(props: ToolCardProps) {
  const { chatbotId, conversationId, needConfirm, config, functionArguments, functionData } = props;
  const [isFolded, setIsFolded] = useState(!needConfirm);
  return (
    <CardCon color={config.color} className={isFolded ? 'folded' : ''}>
      <div
        className={cx('card-header t-flex t-flex-row t-items-center', { needConfirm })}
        onClick={() => {
          if (isFolded) {
            setIsFolded(false);
          }
        }}
      >
        <div className="tool-icon">
          <Icon icon={config.icon} />
        </div>
        <div className="tool-name ellipsis">{config.name}</div>
        {(config.type === TOOL_CALL_CARD_TYPES.CREATE_RECORD || config.type === TOOL_CALL_CARD_TYPES.UPDATE_RECORD) && (
          <RecordCard
            chatbotId={chatbotId}
            conversationId={conversationId}
            showAsTitle={true}
            config={config}
            functionArguments={functionArguments}
          />
        )}
        {!isFolded && (
          <Fragment>
            <div className="t-flex-1"></div>
            <div className="tool-calls-message-fold textSecondary Font20 Hand" onClick={() => setIsFolded(true)}>
              <Icon icon="arrow-up-border1" />
            </div>
          </Fragment>
        )}
      </div>
      {!isFolded && (
        <div className="card-body">
          {renderToolArguments({
            chatbotId,
            conversationId,
            config,
            functionArguments,
            functionData,
          }) || <JSONDataComp data={functionArguments} />}
        </div>
      )}
    </CardCon>
  );
}

export function renderToolCalls(
  toolCalls: ToolCall[] = [],
  { chatbotId, conversationId, needConfirm = false, confirmToolCalls = () => {} }: ToolCallOptions = {},
) {
  const toolCallsData = toolCalls
    .map(item => {
      const config = getToolCallCardConfig(get(item, 'function.name'));
      const functionArguments = safeParse(get(item, 'function.arguments'));
      const functionData = get(item, 'function');

      if (!config) {
        return null;
      }

      return {
        config,
        functionArguments,
        functionData,
        item,
      };
    })
    .filter(item => !!item);
  return (
    <Con>
      {toolCallsData.map(({ config, functionArguments, item, functionData }, index) => {
        return (
          <FunctionCallCard
            chatbotId={chatbotId}
            conversationId={conversationId}
            key={index}
            needConfirm={needConfirm}
            config={{
              ...config,
              name: item.toolName || config.name,
            }}
            functionArguments={functionArguments}
            item={item}
            functionData={functionData}
          />
        );
      })}
      {needConfirm && !!toolCallsData.length && (
        <Button
          type="primary"
          size="mdnormal"
          className="mTop2 mBottom10"
          onClick={() => {
            confirmToolCalls();
          }}
        >
          {_l('确定')}
        </Button>
      )}
    </Con>
  );
}

/**
 * 发送邮件
 *   原始数据
 *   （测试下来支持邮箱和明道用户id）
 *   {
  "subject": "温馨提醒",
  "content": "该吃饭了",
  "receiver": [
    "c12ad989-53f9-49ca-a4f7-676c33e683fa" // 也支持邮箱
  ]
}
 * 发送站内通知
{
  "users": [
    "c12ad989-53f9-49ca-a4f7-676c33e683fa"
  ],
  "message": "该吃饭了"
}
 * 封装业务流程
 * 集成 API
 */
