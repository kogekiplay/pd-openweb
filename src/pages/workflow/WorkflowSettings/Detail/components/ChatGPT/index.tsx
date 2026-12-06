import { Fragment, useEffect, useState } from 'react';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import cx from 'classnames';
import { createParser } from 'eventsource-parser';
import _ from 'lodash';
import MarkdownIt from 'markdown-it';
import styled from 'styled-components';
import filterXss from 'xss';
import { Checkbox, Dialog, Icon, ScrollView, Textarea } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import agentApi from 'src/api/agent';
import codeAjax from 'src/api/code';
import ResponseError from 'src/components/Mingo/ChatBot/components/ResponseError';
import 'src/pages/kc/common/AttachmentsPreview/codeViewer/codeViewer.less';
import { genBotSessionId } from 'src/utils/agentSession';
import { AI_FEATURE_TYPE } from 'src/utils/enum';

const Null = styled.div`
  > div {
    opacity: 0;
  }
  .icon-ai1 {
    font-size: 80px;
  }
  .exampleBox {
    width: 480px;
    min-height: 48px;
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-lg);
    padding: 0 14px;
  }
  .animation {
    animation: fadeInUp 0.3s ease-in-out forwards;
  }
`;

const Footer = styled.div`
  textarea {
    box-shadow: var(--shadow-sm);
    border-radius: var(--radius-pill) !important;
    border-width: 0 48px 0 8px !important;
    border-color: transparent !important;
    line-height: 1.15 !important;
  }
  .clearBtn {
    width: 48px;
    height: 48px;
    margin-right: var(--space-2);
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary-solid);
    font-size: 26px;
    color: var(--color-on-primary);
  }
  .sendBtn {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--font-2xl);
    &.active {
      .icon-airplane {
        color: var(--color-primary);
      }
    }
    &:hover {
      background: var(--color-background-secondary);
      .icon-airplane {
        color: var(--color-primary);
      }
    }
    .icon-airplane {
      color: var(--color-border-primary);
    }
  }
  .stopBtn {
    position: absolute;
    top: -48px;
    left: 50%;
    transform: translateX(-50%);
    border: 1px solid var(--color-border-secondary);
    height: 32px;
    border-radius: var(--radius-pill);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-background-primary);
    padding: 0 var(--space-4);
    color: var(--color-text-secondary);
    &:hover {
      border-color: var(--color-primary);
      color: var(--color-primary-text);
    }
  }
`;

const Avatar = styled.div`
  min-width: 36px;
  width: 36px;
  height: 36px;
  margin-right: var(--space-2);
  border-radius: 50%;
  font-size: var(--font-3xl);
  color: var(--color-white);
  background: var(--color-mingo);
  display: flex;
  align-items: center;
  justify-content: center;
  .icon-ai1 {
    background: none;
    -webkit-text-fill-color: currentColor;
  }
  img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
  }
`;

const ListContent = styled.div`
  padding: 6px;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-lg);
  max-width: 100%;
  display: inline-block;
  min-height: 36px;
  .chatGPTElement {
    p {
      margin-bottom: 0;
    }
  }
  .markdown-body {
    padding: 0 !important;
    font-size: var(--font-md);
    h1 {
      font-size: var(--font-lg) !important;
      padding-bottom: 0 !important;
      border: none !important;
      line-height: normal !important;
      font-weight: normal !important;
    }
    .token.operator,
    .token.entity,
    .token.url,
    .language-css .token.string,
    .style .token.string {
      background: transparent;
    }
    span {
      white-space: pre-wrap !important;
      word-break: break-all !important;
    }
    > pre {
      border-radius: var(--radius-md) !important;
    }
  }
  [data-theme='dark'] & {
    .markdown-body.mdcode {
      pre,
      pre[class*='language-'],
      :not(pre) > code[class*='language-'] {
        background: var(--color-background-secondary);
        color: var(--color-text-primary);
      }
      .token.comment,
      .token.block-comment,
      .token.prolog,
      .token.doctype,
      .token.cdata {
        color: var(--color-text-tertiary);
        font-style: italic;
      }
      .token.punctuation {
        color: var(--color-text-secondary);
      }
      .token.tag,
      .token.attr-name,
      .token.namespace,
      .token.deleted {
        color: var(--color-error-text);
      }
      .token.function-name,
      .token.function,
      .token.operator,
      .token.entity,
      .token.url {
        color: var(--color-link-hover);
      }
      .token.boolean,
      .token.number,
      .token.property,
      .token.class-name,
      .token.constant,
      .token.symbol {
        color: var(--color-warning-text);
      }
      .token.selector,
      .token.important,
      .token.atrule,
      .token.keyword,
      .token.builtin {
        color: var(--color-mingo-light);
      }
      .token.string,
      .token.char,
      .token.attr-value,
      .token.regex,
      .token.variable,
      .token.inserted {
        color: var(--color-success-text);
      }
    }
  }
`;

const UseBtn = styled.span`
  cursor: pointer;
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  display: inline-flex;
  height: 32px;
  align-items: center;
  &:hover {
    background: var(--color-background-hover);
  }
`;

const Cursor = styled.span`
  display: inline-block;
  width: 10px;
  height: 16px;
  background: var(--color-text-primary);
  animation: fadeIn 0.6s ease-in-out infinite;
  margin-top: 3px;
  vertical-align: top;
`;

export interface NullContentProps {
  codeType: number;
}

const NullContent = ({ codeType }: NullContentProps) => {
  return (
    <Null className="flexColumn alignItemsCenter justifyContentCenter flex h100">
      <div className="TxtCenter animation">
        <div>
          <Icon icon="ai1" />
        </div>
        <div className="mTop15 bold Font20">{_l('您好！我是 AI 代码生成助手')}</div>
        <div className="mTop10">
          {_l('请描述您要实现的功能，我将为您生成 %0 代码', codeType === 1 ? 'Javascript' : 'Python')}
        </div>
      </div>
      <div className="mTop40 animation" style={{ animationDelay: '0.2s' }}>
        <div>{_l('问题举例：')}</div>
        <div className="exampleBox mTop15 flexRow alignItemsCenter">
          {_l('输入开始日期和结束日期，请帮我把它们之间的日期输出为数组')}
        </div>
        <div className="exampleBox mTop15 flexRow alignItemsCenter">
          {_l('处理掉输入的字符串中开头和结尾的所有换行符号')}
        </div>
        <div className="textSecondary mTop15">
          {_l('如果遇到问题，您可以将代码报错信息发送给我，我会为您提供修改建议。')}
        </div>
      </div>
    </Null>
  );
};

export default ({ processId, nodeId, codeType = 1, onSave = () => {}, onClose = () => {} }) => {
  const [keywords, setKeywords] = useState('');
  const [list, setList] = useState([]);
  const [controller, setController] = useState<AbortController | null>(null);
  const [clearParams, setClearParams] = useState(true);
  const [error, setError] = useState<{ errorMsg: string; sourceData: string } | undefined>();

  const generateCode = async () => {
    if (!list.length || !controller) return;

    let gptResponseContent = '';
    let hasStreamError = false;
    let isGeneratedFinished = false;
    const messageList = _.takeRight(
      list.filter(item => item.content),
      11,
    ).map(({ role, content }) => {
      return {
        role,
        content,
      };
    });

    const finishGenerateCode = () => {
      if (isGeneratedFinished || hasStreamError || !gptResponseContent) {
        return;
      }

      isGeneratedFinished = true;
      const newList = [].concat(list);

      newList[list.length - 1].content = gptResponseContent;
      setList(newList);
      setController(null);
      saveGenerateCodeRecord(newList);
    };

    // eventsource-parser 4 把单函数回调换成了 { onEvent, onError, onComment } 对象，
    // 且 onEvent 收到的对象【没有 type 字段】——v1 的 `event.type === 'event'` 守卫在 v4 恒为 false，
    // 留着会让整段处理逻辑静默永不执行。注释现在走独立的 onComment，所以守卫本身也不再需要。
    const parser = createParser({
      onEvent: event => {
        if (event.data === '[DONE]') {
          finishGenerateCode();
          return;
        }

        if (event.event === 'error') {
          hasStreamError = true;
          setError({
            errorMsg: _l('模型调用失败'),
            sourceData: event.data,
          });
          return;
        }

        let source: Record<string, any> = {};

        try {
          source = JSON.parse(event.data);
        } catch {
          return;
        }

        if (!source || source.EventType !== 'text-delta') {
          return;
        }

        gptResponseContent += source.Delta || '';
        $('.chatGPTElement:last .markdown-body').html(getMarkdownContent(gptResponseContent));
        $('.chatGPTDialog .scroll-viewport').scrollTop(10000000);
      },
    });

    const requestData = {
      message: (_.findLast(messageList, item => item.role === 'user') || {}).content || '',
      agentName: codeType === 1 ? 'js-code-agent' : 'python-code-agent',
      sessionId: genBotSessionId(),
      context: {
        codeType,
        lang: 0,
        messageList,
      },
    };

    const resp = await agentApi.agentExecuteStream(requestData, {
      abortController: controller,
    });

    const reader = resp.body.getReader();

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const result = new TextDecoder().decode(value);

        parser.feed(result);
      }

      finishGenerateCode();
    } finally {
      setController(null);
      reader.releaseLock();
    }
  };

  const getMarkdownContent = text => {
    const md = new MarkdownIt({
      html: false,
      maxNesting: 20,
      highlight(str) {
        return highlight(str, languages.js);
      },
    });
    md.validateLink = url => !/^data:/i.test(url.trim()) && MarkdownIt.prototype.validateLink(url);
    md.renderer.rules.s_open = () => '<del>';
    md.renderer.rules.s_close = () => '</del>';

    md.renderer.rules.link_open = (tokens, idx, options, _env, renderer) => {
      tokens[idx].attrSet('target', '_blank');
      return renderer.renderToken(tokens, idx, options);
    };

    return filterXss(md.render(text));
  };

  const saveGenerateCodeRecord = list => {
    codeAjax.saveGenerateCodeRecord({ workflowId: processId, nodeId, messageList: list });
  };

  const getGeneratedCode = content => {
    const codeReg = codeType === 1 ? /```(?:javascript|js)\s*\n([\s\S]*?)```/i : /```(?:python|py)\s*\n([\s\S]*?)```/i;

    return (content.match(codeReg) || [])[1] || '';
  };

  useEffect(() => {
    codeAjax.getGenerateCodeRecord({ workflowId: processId, nodeId }).then(result => {
      if (result) {
        setList(result.messageList);
      }
    });
  }, []);

  useEffect(() => {
    generateCode();
  }, [controller]);

  return (
    <Dialog
      type="fixed"
      title={_l('AI 生成代码')}
      visible
      width={800}
      footer={null}
      overlayClosable={false}
      onCancel={onClose}
    >
      <div className="flexColumn h100">
        <ScrollView className="flex chatGPTDialog">
          {!list.length ? (
            <NullContent codeType={codeType} />
          ) : (
            list.map((item, index) => {
              const code = getGeneratedCode(item.content);
              const lastShowError = !!error && item.role === 'assistant' && index === list.length - 1;
              return (
                <div className="flexRow mBottom25" key={index}>
                  <Avatar>
                    {item.role === 'user' ? <img src={md.global.Account.avatar} /> : <Icon icon="ai1" />}
                  </Avatar>
                  <div className="flex">
                    {!lastShowError && (
                      <ListContent
                        className={cx(
                          'chatGPTElement',
                          {
                            'borderColorPrimary bgColorPrimary textWhite Font14': item.role === 'user',
                          },
                          { w100: item.role !== 'user' },
                        )}
                      >
                        {item.role === 'user' ? (
                          item.content
                        ) : (
                          <Fragment>
                            <div
                              className="markdown-body mdcode"
                              dangerouslySetInnerHTML={{ __html: getMarkdownContent(item.content) }}
                            />
                            {code && (
                              <div className="mTop8 mBottom5 flexRow alignItemsCenter">
                                <Checkbox
                                  className="InlineBlock"
                                  text={_l('使用时清空现有input参数与代码块')}
                                  checked={clearParams}
                                  onClick={(checked: boolean) => setClearParams(!checked)}
                                />
                                <div className="flex" />
                                <UseBtn
                                  className="colorPrimary mLeft20"
                                  onClick={() => {
                                    const inputData: Record<string, string> = {};

                                    if (codeType === 1) {
                                      (code.match(/input\..*?[),;\n ]/g) || []).forEach(key => {
                                        inputData[key.replace(/(input.)|([),;\n ])/g, '')] = '';
                                      });
                                    } else {
                                      (code.match(/input\[.*\]/g) || []).forEach(key => {
                                        inputData[key.replace(/(input\[")|("\])/g, '')] = '';
                                      });
                                    }

                                    onSave({ clearParams, code, inputData });
                                  }}
                                >
                                  {_l('使用')}
                                </UseBtn>
                              </div>
                            )}
                            {!item.content && index === list.length - 1 && controller && <Cursor />}
                          </Fragment>
                        )}
                      </ListContent>
                    )}
                    {lastShowError && (
                      <ResponseError
                        style={{ marginTop: 0 }}
                        aiFeatureType={AI_FEATURE_TYPE.CODEGEN_WORKFLOW_NODE}
                        error={error}
                        showFeedback
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </ScrollView>
        <Footer className="mTop10 flexRow relative">
          {!!list.length && (
            <Tooltip title={_l('重新开始')}>
              <div
                className="clearBtn"
                onClick={() => {
                  saveGenerateCodeRecord([]);
                  setList([]);
                }}
              >
                <Icon icon="cleaning_services" />
              </div>
            </Tooltip>
          )}
          {controller && (
            <div
              className="stopBtn"
              onClick={() => {
                controller.abort();
                setController(null);
              }}
            >
              <Icon icon="wc-stop" className="mRight5" />
              {_l('停止')}
            </div>
          )}
          <Textarea
            className="flex"
            isFocus
            minHeight={0}
            style={{ paddingTop: 16, paddingBottom: 16 }}
            maxHeight={240}
            placeholder={_l('请输入…')}
            value={keywords}
            onChange={setKeywords}
            onKeyDown={event => {
              if (!event.shiftKey && event.keyCode === 13 && !controller) {
                if (event.currentTarget.value.trim().replace(/\r\n/, '')) {
                  setController(new AbortController());
                  setList(
                    list.concat([
                      { role: 'user', content: keywords.trim() },
                      { role: 'assistant', content: '' },
                    ]),
                  );
                }

                setTimeout(() => {
                  setKeywords('');
                }, 0);
              }
            }}
          />
          <div
            className={cx('sendBtn', { active: keywords.trim() })}
            onClick={() => {
              if (!keywords.trim() || controller) {
                return;
              }

              setKeywords('');
              setController(new AbortController());
              setList(
                list.concat([
                  { role: 'user', content: keywords.trim() },
                  { role: 'assistant', content: '' },
                ]),
              );
            }}
          >
            <Icon icon="airplane" />
          </div>
        </Footer>
      </div>
    </Dialog>
  );
};
