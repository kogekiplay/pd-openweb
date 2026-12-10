import { Fragment, useEffect, useMemo, useState } from 'react';
import JsonView from '@mingdaocom/json-view';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog, FunctionWrap, Icon, LoadDiv, ScrollView } from 'ming-ui';
import flowNode from '../../../api/flowNode';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import GetHelp from 'src/components/GetHelp';
import { formatNumberThousand } from 'src/utils/control';
import copy from 'src/utils/copyToClipboard';
import { ACTION_ID, AGENT_TOOLS, APP_TYPE } from '../../enum';
import { getToolName } from '../../utils';
import { decorateFailedAgentHistory, isAgentLogItemFailed, normalizeAgentErrorMessage } from './agentHistoryErrors';

const FailureTag = styled.span`
  flex-shrink: 0;
  margin-left: var(--space-2);
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-error-bg);
  color: var(--color-error-text);
  font-size: var(--font-xs);
`;

function FailureStatus({ item }: { item: { role?: string; failed?: boolean; toolCall?: { failed?: boolean } } }) {
  if (!isAgentLogItemFailed(item)) return null;
  return <FailureTag>{item.role === 'agent' ? _l('本轮未完成') : _l('失败')}</FailureTag>;
}

const DialogWrapper = styled(Dialog)`
  .mui-dialog-header {
    border-bottom: 1px solid var(--color-border-primary);
  }
  .mui-dialog-body {
    padding: 0 !important;
    flex-basis: 600px !important;
    display: flex;
    flex-direction: column;
  }
`;

const Nav = styled.div`
  width: 320px !important;
  .scrollViewContainer {
    padding: var(--space-3) var(--space-2);
  }
  li {
    height: 48px;
    display: flex;
    align-items: center;
    padding: var(--space-3) var(--space-2);
    cursor: pointer;
    border-radius: var(--radius-sm);

    &:hover,
    &.active {
      background-color: var(--color-background-hover);
    }
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
  .scrollViewContainer {
    padding: var(--space-5) var(--space-6) var(--space-5) 21px;
    background: var(--color-background-secondary);
    border-radius: 0 0 var(--radius-sm) 0;
  }
  .contentMessage {
    border-radius: var(--radius-sm);
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-primary);
    padding: var(--space-3);
    margin-left: 69px;
    margin-top: var(--space-3);
    &.success {
      border-color: var(--color-task);
      background: var(--color-success-bg);
    }
    &.error {
      border-color: var(--color-error);
    }
  }
`;

const ListIconBox = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-lg);
  color: var(--color-mingo);
  background: var(--color-mingo-transparent);
`;

const Error = styled.div`
  padding: 0 26px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-error);
  background: var(--color-error-bg);
  font-size: 15px;
  color: var(--color-error-text);
  margin: var(--space-5) auto;
`;

const MODEL_ICON = {
  AI_Agent: {
    icon: 'icon-AI_Agent',
    color: 'var(--color-primary)',
  },
  GPT: {
    icon: 'icon-chatgpt',
    color: 'var(--color-text-primary)',
  },
  DeepSeek: {
    icon: 'icon-deepseek',
    color: 'var(--color-link)',
  },
  QWen: {
    icon: 'icon-Qwen',
    color: 'var(--color-mingo)',
  },
};

interface AgentLogItem {
  role: string;
  failed?: boolean;
  ctime?: import('moment').MomentInput;
  utime?: import('moment').MomentInput;
  text?: string;
  createBy?: { fullname: string };
  toolCall?: ApiPayload;
  errorMessage?: string;
  flowNode?: ApiPayload;
}

const LogDialog = (props: { processId: string; nodeId: string; instanceId: string; onClose: ApiPayload }) => {
  const { processId, nodeId, instanceId, onClose } = props;
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [folds, setFolds] = useState<number[]>([]);
  const [list, setList] = useState<AgentLogItem[] | false | null>(null);
  const [showConfigInfo, setShowConfigInfo] = useState(false);
  const [model, setModel] = useState('');
  const [isError, setIsError] = useState(false);
  const [support, setSupport] = useState<{ totalTokens?: number; price?: number }>({});

  const ListIcon = ({ item }: { item: ApiPayload }) => {
    const { icon, ...style } = (() => {
      if (item.role === 'memory') {
        return {
          icon: 'icon-article',
          color: 'var(--color-text-secondary)',
          backgroundColor: 'var(--color-background-tertiary)',
        };
      }

      if (item.role === 'agent') {
        return {
          icon: 'icon-AI_Agent',
          color: 'var(--color-white)',
          backgroundColor: 'var(--color-mingo)',
        };
      }

      if (item.role === 'ocr') {
        return {
          icon: 'icon-folder',
          color: 'var(--color-text-secondary)',
        };
      }

      if (item.role === 'model') {
        return {
          icon: 'icon-AI_Agent',
          color: 'var(--color-primary)',
          backgroundColor: 'var(--color-background-primary)',
          border: '1px solid var(--color-border-primary)',
        };
      }

      if (item.role === 'user' || (item.role === 'assistant' && !item.toolCall)) {
        return {
          ...(_.includes(model, 'GPT')
            ? MODEL_ICON.GPT
            : _.includes(model, 'DeepSeek')
              ? MODEL_ICON.DeepSeek
              : _.includes(model, 'QWen')
                ? MODEL_ICON.QWen
                : MODEL_ICON.AI_Agent),
          backgroundColor: 'var(--color-background-primary)',
          border: '1px solid var(--color-border-primary)',
        };
      }

      if (item.flowNode?.toolType) {
        return AGENT_TOOLS[(item.flowNode?.toolType as keyof typeof AGENT_TOOLS)];
      }

      if (item.flowNode?.appType === APP_TYPE.SHEET && item.flowNode?.toolType !== 0) {
        let icon = 'icon-AI_Agent';

        if (item.flowNode.actionId === ACTION_ID.ADD) {
          icon = 'icon-playlist_add';
        } else if (item.flowNode.actionId === ACTION_ID.EDIT) {
          icon = 'icon-workflow_update';
        } else if (item.flowNode.actionId === ACTION_ID.WORKSHEET_TOTAL) {
          icon = 'icon-task_functions';
        } else if (item.flowNode.actionId === ACTION_ID.WORKSHEET_FIND) {
          icon = 'icon-search';
        }

        return { icon };
      }

      return {
        icon: 'icon-tune',
        color: 'var(--color-text-secondary)',
      };
    })();
    const TEXT: Record<string, string> = {
      memory: _l('记忆'),
      agent: _l('Agent'),
      ocr: _l('解析文件链接'),
      model: _l('选择模型'),
    };

    return (
      <Fragment>
        <ListIconBox className="listIcon" style={style}>
          <Icon icon={(icon || '').replace(/^icon-/, '')} />
        </ListIconBox>
        <div className="flex ellipsis mLeft10 bold">
          {_.includes(['memory', 'agent', 'ocr', 'model'], item.role)
            ? TEXT[item.role]
            : item.role === 'user' || (item.role === 'assistant' && !item.toolCall)
              ? model
              : item.flowNode?.id !== item.flowNode?.name
                ? item.flowNode.name
                : getToolName(item.toolCall?.name)}
        </div>
      </Fragment>
    );
  };

  const copyText = (text: unknown) => {
    copy(text);
    alert(_l('复制成功'));
  };

  const diffTime = (item: ApiPayload, list: ApiPayload, index: number, showDesc = false) => {
    const formatTime = (diff: number) => {
      let min = 0;
      let sec: number | string = 0;

      min = Math.floor(diff / 60000);
      sec = ((diff % 60000) / 1000).toFixed(3).replace(/\.?0+$/, '');

      return `${min ? _l('%0min', min) : ''}${sec ? _l('%0s', sec) : ''}`;
    };

    const { ctime, utime } = item;
    let diff = 0;

    if (ctime) {
      if (utime) {
        diff = moment(utime).diff(moment(ctime), 'ms');
      } else if (list[index - 1].utime || list[index - 1].ctime) {
        diff = moment(ctime).diff(moment(list[index - 1].utime || list[index - 1].ctime), 'ms');
      }
    }

    return diff <= 0 ? '' : showDesc ? _l('耗时：%0', formatTime(diff)) : formatTime(diff);
  };

  const onScroll = useMemo(
    () =>
      _.debounce(() => {
        const wrapper = document.querySelector('.logDialogWrapper');
        if (!wrapper) return;

        const offsetTop = (wrapper as HTMLElement).offsetTop;
        const sections = document.querySelectorAll('.workflowSectionName');
        let sectionIndex = 0;

        sections.forEach((section, index) => {
          const rect = section.getBoundingClientRect();

          if (rect.top <= offsetTop + 80) {
            sectionIndex = index;
          }
        });

        setCurrentSectionIndex(sectionIndex);
      }, 200),
    [],
  );

  const [isDark, setIsDark] = useState<boolean>(() => isChartDarkMode());

  useEffect(() => subscribeChartThemeChange(() => setIsDark(isChartDarkMode())), []);

  useEffect(() => {
    return () => {
      onScroll.cancel();
    };
  }, [onScroll]);

  const convertObjectData = (data: string) => {
    try {
      return JSON.parse(data);
    } catch (e) {
      console.log(e);
      return '';
    }
  };

  useEffect(() => {
    let active = true;
    setList(null);
    setIsError(false);
    const request = flowNode.getAgentNodeDetailHistory({ processId, nodeId, instanceId }, { silent: true });
    request
      .then(
        ({ getModel, history, maxMessages, model, ocr, prompt, tools, totalTokens, price, failed, errorMessage }) => {
          if (!active) return;
          const decoratedHistory = decorateFailedAgentHistory<ApiPayload>(
            Array.isArray(history) ? history : [],
            errorMessage,
          );
          const hasFailedItem = decoratedHistory.some(isAgentLogItemFailed);
          const memoryData: AgentLogItem[] = maxMessages?.length
            ? [
                {
                  utime: maxMessages[0].ctime,
                  role: 'memory',
                  toolCall: {
                    responseData: JSON.stringify(
                      maxMessages.map((o: { role: ApiPayload; text: string }) => {
                        return {
                          role: o.role,
                          content: o.text,
                        };
                      }),
                    ),
                  },
                },
              ]
            : [];
          const agentData = [
            {
              role: 'agent',
              failed: failed === true,
              errorMessage: failed === true && !hasFailedItem ? normalizeAgentErrorMessage(errorMessage) : '',
              toolCall: {
                prompt,
                tools: (tools || []).map((o: ApiPayload) => ({
                  ...o,
                  inputSchema:
                    typeof o.inputSchema === 'string'
                      ? convertObjectData(o.inputSchema) || o.inputSchema
                      : o.inputSchema,
                })),
              },
            },
          ];
          const modelData = getModel ? [{ ...getModel, role: 'model' }] : [];
          const ocrData = ocr ? [{ ...ocr, role: 'ocr' }] : [];
          const merged = new Set<number>();
          const historyData = decoratedHistory.flatMap((o, index: number) => {
            if (merged.has(index) || o.isDelete) return [];
            const nextItem = decoratedHistory[index + 1];

            if (
              o.isUser &&
              nextItem?.isUser &&
              nextItem.role === 'assistant' &&
              !isAgentLogItemFailed(o) &&
              !isAgentLogItemFailed(nextItem)
            ) {
              merged.add(index + 1);
              return [
                {
                  ...o,
                  utime: nextItem.ctime,
                  toolCall: {
                    responseData: decoratedHistory
                      .slice(index + 1)
                      .filter(item => item.isUser && item.role === 'assistant' && !isAgentLogItemFailed(item))
                      .map(o => o.text)
                      .join(''),
                  },
                },
              ];
            }

            return [o];
          });

          setFolds(memoryData.length ? [0] : []);
          setList(memoryData.concat(agentData, modelData, ocrData, historyData));
          setModel(model);
          setSupport({ totalTokens, price });
        },
      )
      .catch(() => {
        if (active) {
          setList(false);
          setIsError(true);
        }
      });
    return () => {
      active = false;
      request.abort();
    };
  }, [instanceId, nodeId, processId]);

  return (
    <DialogWrapper
      className="logDialogWrapper"
      width={1060}
      visible
      title={_l('日志详情')}
      footer={null}
      onCancel={onClose}
    >
      <div className="flexRow h100 minHeight0">
        {list === null && <LoadDiv />}
        {list && (
          <Fragment>
            <Nav className="flexColumn">
              <ScrollView className="flex">
                <ul>
                  {list.map((item: AgentLogItem, index: number) => (
                    <li
                      key={index}
                      className={cx({ active: currentSectionIndex === index })}
                      onClick={() => {
                        const sections = document.querySelectorAll('.workflowSectionName');
                        sections[index]?.scrollIntoView();
                      }}
                    >
                      <ListIcon item={item} />
                      <FailureStatus item={item} />
                      {!_.includes(['memory', 'agent'], item.role) && (
                        <div className="mLeft5 textSecondary Font12">{diffTime(item, list, index)}</div>
                      )}
                    </li>
                  ))}
                </ul>
              </ScrollView>

              {window.platformENV.isPlatform && (
                <div
                  className="colorPrimary hoverColorPrimaryDark Font14 flexRow alignItemsCenter pointer pLeft16"
                  style={{ height: 40 }}
                  onClick={() => GetHelp({ type: 2, instanceId, flowNodeId: nodeId, chatbotId: processId })}
                >
                  {_l('反馈给平台')}
                </div>
              )}
            </Nav>

            <Content>
              <ScrollView onScroll={onScroll}>
                {list.map((item: AgentLogItem, index: number) => (
                  <Fragment key={index}>
                    <div className={cx('flexRow alignItemsCenter workflowSectionName', { mTop24: index !== 0 })}>
                      <div
                        className="pAll3 pointer Font0 mRight7 textTertiary hoverColorPrimary"
                        onClick={() => {
                          if (_.includes(folds, index)) {
                            setFolds(folds.filter(o => o !== index));
                          } else {
                            setFolds([...folds, index]);
                          }
                        }}
                      >
                        <Icon
                          icon={_.includes(folds, index) ? 'arrow-right-tip' : 'arrow-down'}
                          className="Font14"
                        />
                      </div>
                      <ListIcon item={item} />
                      <FailureStatus item={item} />
                      {!_.includes(['memory', 'agent'], item.role) && (
                        <div className="mLeft5 textSecondary Font12">{diffTime(item, list, index, true)}</div>
                      )}
                    </div>
                    {!_.includes(folds, index) && (
                      <Fragment>
                        {item.role === 'agent' && (
                          <div className={cx('contentMessage', isAgentLogItemFailed(item) ? 'error' : 'success')}>
                            <div className="flexRow Font13 textSecondary bold">
                              <div className="flex">{_l('总 TOKEN 数')}</div>
                              {window.platformENV.isPlatform && <div className="flex">{_l('费用')}</div>}
                            </div>
                            <div className="flexRow Font15 bold">
                              <div className="flex">
                                {_l('%0 Tokens', formatNumberThousand(support.totalTokens) || 0)}
                              </div>
                              {window.platformENV.isPlatform && (
                                <div className="flex">{_l('%0 信用点', support.price || 0)}</div>
                              )}
                            </div>
                          </div>
                        )}

                        {item.text && !isAgentLogItemFailed(item) && (
                          <div className="contentMessage">
                            <div className="flexRow alignItemsCenter">
                              <Icon
                                icon={item.role === 'user' ? 'input' : 'output'}
                                className="Font16 textTertiary"
                              />
                              <div className="bold mLeft6">
                                {item.role === 'user' ? _l('%0 输入', item.createBy!.fullname) : _l('输出')}
                              </div>
                              <div className="textSecondary Font12 mLeft6 flex">
                                {moment(item.ctime).format('YYYY/MM/DD HH:mm:ss.SSS')}
                              </div>
                              <Icon
                                icon="copy"
                                className="Font16 textTertiary hoverColorPrimary pointer"
                                onClick={() => copyText(item.text)}
                              />
                            </div>
                            <div className="mTop6 breakAll">{item.text.replace(/<\/?FINAL_ANSWER>/g, '')}</div>
                          </div>
                        )}

                        {item.toolCall && (
                          <Fragment>
                            {item.role === 'agent' && (
                              <div className="contentMessage">
                                <div className="flexRow alignItemsCenter">
                                  <Icon icon="settings" className="Font16 textTertiary" />
                                  <div className="bold mLeft6">{_l('配置信息')}</div>
                                  <Icon
                                    icon={showConfigInfo ? 'arrow-down' : 'arrow-right-tip'}
                                    className="Font14 textTertiary hoverColorPrimary pointer mLeft6"
                                    onClick={() => setShowConfigInfo(!showConfigInfo)}
                                  />
                                  <div className="flex" />
                                  <Icon
                                    icon="copy"
                                    className="Font16 textTertiary hoverColorPrimary pointer"
                                    onClick={() => copyText(JSON.stringify(item.toolCall))}
                                  />
                                </div>
                                {showConfigInfo && (
                                  <div className="mTop6">
                                    <JsonView
                                      theme={isDark ? 'dark' : 'transparent'}
                                      data={item.toolCall}
                                      enableClipboard={false}
                                    />
                                  </div>
                                )}
                              </div>
                            )}

                            {item.toolCall.arguments && (
                              <div className="contentMessage">
                                <div className="flexRow alignItemsCenter">
                                  <Icon icon="input" className="Font16 textTertiary" />
                                  <div className="bold mLeft6">{_l('输入')}</div>
                                  <div className="textSecondary Font12 mLeft6 flex">
                                    {moment(item.ctime).format('YYYY/MM/DD HH:mm:ss.SSS')}
                                  </div>
                                  <Icon
                                    icon="copy"
                                    className="Font16 textTertiary hoverColorPrimary pointer"
                                    onClick={() => copyText(item.toolCall.arguments)}
                                  />
                                </div>
                                <div className="mTop6">
                                  {convertObjectData(item.toolCall.arguments) ? (
                                    <JsonView
                                      theme={isDark ? 'dark' : 'transparent'}
                                      data={convertObjectData(item.toolCall.arguments)}
                                      enableClipboard={false}
                                    />
                                  ) : (
                                    item.toolCall.arguments
                                  )}
                                </div>
                              </div>
                            )}

                            {item.toolCall.responseData && !isAgentLogItemFailed(item) && (
                              <div className="contentMessage success">
                                <div className="flexRow alignItemsCenter">
                                  <Icon icon="output" className="Font16 textTertiary" />
                                  <div className="bold mLeft6">{_l('输出')}</div>
                                  <div className="textSecondary Font12 mLeft6 flex">
                                    {moment(item.utime).format('YYYY/MM/DD HH:mm:ss.SSS')}
                                  </div>
                                  <Icon
                                    icon="copy"
                                    className="Font16 textTertiary hoverColorPrimary pointer"
                                    onClick={() => copyText(item.toolCall.responseData)}
                                  />
                                </div>
                                <div className="mTop6 breakAll">
                                  {convertObjectData(item.toolCall.responseData) ? (
                                    <JsonView
                                      theme={isDark ? 'dark' : 'transparent'}
                                      data={convertObjectData(item.toolCall.responseData)}
                                      enableClipboard={false}
                                    />
                                  ) : (
                                    item.toolCall.responseData
                                  )}
                                </div>
                              </div>
                            )}
                          </Fragment>
                        )}
                        {isAgentLogItemFailed(item) && item.errorMessage && (
                          <div className="contentMessage error">
                            <div className="flexRow alignItemsCenter">
                              <div className="bold flex">{_l('错误信息')}</div>
                              <Icon
                                icon="copy"
                                className="Font16 textTertiary hoverColorPrimary pointer"
                                onClick={() => copyText(item.errorMessage)}
                              />
                            </div>
                            <div className="textError breakAll mTop6">{item.errorMessage}</div>
                          </div>
                        )}
                      </Fragment>
                    )}
                  </Fragment>
                ))}
              </ScrollView>
            </Content>
          </Fragment>
        )}

        {isError && (
          <Error>
            <Icon icon="workflow_failure" className="mRight5 Font20" />
            {_l('系统处理异常，未返回有效内容')}
          </Error>
        )}
      </div>
    </DialogWrapper>
  );
};

export default (props: ApiPayload) => FunctionWrap(LogDialog, { ...props });
