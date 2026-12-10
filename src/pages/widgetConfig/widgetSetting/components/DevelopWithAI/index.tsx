import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import cx from 'classnames';
import { get, isFunction } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import { Modal } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import { SYSTEM_CONTROL, WORKFLOW_SYSTEM_CONTROL } from 'src/pages/widgetConfig/config/widget';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/setting';
import noAiPng from 'src/pages/widgetConfig/widgetSetting/components/DevelopWithAI/assets/noAi.png';
import ChatLLM from './ChatBot/ChatLLM';
import ReactCodeEditor from './ChatBot/ReactCodeEditor';
import ControlPreview from './ControlPreview';
import DevelopGuide from './DevelopGuide';
import DragHelper from './DragHelper';
import EditableText from './EditableText';
import EmptyHolder from './EmptyHolder';
import EnvConfig from './EnvConfig';
import { Icon, IconButton } from './styled';
import { getDefaultCompCode, getEnvControls, getFormData } from './util';

interface TitleFileNameOptions {
  title?: string | undefined;
  fileName?: string | undefined;
  isComplete?: boolean | undefined;
  messageId?: string | undefined;
}

const Con = styled.div`
  height: 100vh;
  height: 100dvh;
  background: var(--color-background-secondary);
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  height: 50px;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
  padding: 0 var(--space-4);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

const Container = styled.div`
  padding: 10px;
  display: flex;
  flex-direction: row;
  gap: 6px;
  flex: 1;
  box-sizing: border-box;
  overflow: hidden;
`;

const PreviewAndEditor = styled.div`
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: hidden;
`;

const Card = styled.div`
  background: var(--color-background-primary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow-y: auto;
`;

const Preview = styled(Card)`
  height: ${props => props.height || '240'}px;
`;

const Editor = styled(Card)`
  position: relative;
  padding-bottom: var(--space-5);
  flex: 1;
  display: flex;
  flex-direction: column;
  .file-name {
    margin-left: 5px;
    font-family: monospace;
  }
  hr {
    margin: 0 var(--space-5);
    border: none;
    border-top: 1px solid var(--color-border-primary);
  }
`;

const EditorHeader = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  height: 48px;
  padding: 0 var(--space-5);
  flex-shrink: 0;
`;

const CodingArea = styled.div`
  flex: 1;
  overflow: hidden;
`;

const Terminal = styled.div`
  height: ${props => props.height || '200'}px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  .header {
    height: 36px;
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    margin: 0 var(--space-5);
    border-top: 1px solid var(--color-border-primary);
    border-bottom: 1px solid var(--color-border-primary);
  }
  .content {
    flex: 1;
    padding: var(--space-1) var(--space-5);
    color: var(--color-error-text);
  }
`;

const ConfigAndLLM = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 40%;
  gap: 6px;
  flex-shrink: 0;
`;

const Config = styled(Card)`
  height: ${props => props.height || '220'}px;
  overflow-y: auto;
`;

const LLM = styled(Card)`
  flex: 1;
`;

const ExitButton = styled.div`
  cursor: pointer;
  font-weight: bold;
  border-radius: var(--radius-sm);
  padding: 0 var(--space-5);
  background: var(--color-background-secondary);
  height: 34px;
  line-height: 34px;
  font-size: var(--font-sm);
  color: var(--color-primary);
  &:hover {
    background: var(--color-border-secondary);
  }
`;

const TOP_MIN_HEIGHT = 200;
const BOTTOM_MIN_HEIGHT = 400;

function getDefaultCode(control: { controlId: string; }) {
  const isNewControl = !/\w{24}/.test(control.controlId);
  return isNewControl ? getDefaultCompCode(control) : '';
}

export default function DevelopWithAI(props: { worksheetId: string; control: ApiPayload; rest: ApiPayload; onClose: ApiPayload; defaultCode: string }) {
  const { worksheetId, control = {}, rest = {}, onClose = _.noop } = props;
  const defaultCode = props.defaultCode || getDefaultCode(control);
  const [changes, setChanges] = useState({});
  const [controlName, setControlName] = useState(control.controlName);
  const freeId = get(control, 'advancedSetting.freeid');
  const [previewHeight, setPreviewHeight] = useState(
    Number(localStorage.getItem(`preview_height_${window.screen.width}x${window.screen.height}`) || TOP_MIN_HEIGHT),
  );
  const [configHeight, setConfigHeight] = useState(
    Number(localStorage.getItem(`config_height_${window.screen.width}x${window.screen.height}`) || TOP_MIN_HEIGHT),
  );
  const { onChange } = rest;
  const llmRef = useRef<{ setInput(input: string): void; sendMessage(message: string, options: { noCode: boolean }): void } | null>(null);
  const [reference, setReference] = useState(getAdvanceSetting(control, 'reference') || []);
  const [llmIsGenerating, setLlmIsGenerating] = useState(false);
  const [terminalVisible, setTerminalVisible] = useState(false);
  const [codeFileName, setCodeFileName] = useState('Free_field.jsx');
  const [codeStore, setCodeStore] = useState<Record<string, { code: string; fileName?: string | undefined; title?: string | undefined }>>({});
  const [runnerCode, setRunnerCode] = useState(defaultCode);
  const [runFlag, setRunFlag] = useState<number | undefined>();
  const [currentCode, setCurrentCode] = useState(defaultCode);
  const [showEmptyHolder, setShowEmptyHolder] = useState(!props.defaultCode);
  const [lastCode, setLastCode] = useState<string>();
  const [error, setError] = useState<string | undefined>();
  const [mockRecord, setMockRecord] = useState();
  const [envIsMobile, setEnvIsMobile] = useState(false);
  const [envIsDisabled, setEnvIsDisabled] = useState(false);
  const formData = useMemo(
    () => getFormData(rest.allControls.concat([...SYSTEM_CONTROL, ...WORKFLOW_SYSTEM_CONTROL]), mockRecord),
    [rest.allControls, mockRecord],
  );
  const handleCodeCardClick = useCallback(
(    messageId: string|number) => {
      if (codeStore[messageId!]) {
        setCurrentCode(codeStore[messageId!]!.code);
        setCodeFileName(codeStore[messageId!]!.fileName!);
      }
    },
    [lastCode, Object.keys(codeStore)],
  );

  const handleExit = () => {
    const blobSizeOfKb = new Blob([currentCode]).size / 1024;

    if (blobSizeOfKb > 64) {
      alert(_l('代码无法保存，代码长度不能超过64KB'), 3);
      return;
    }

    onChange({ ...control, ...changes });
    onClose();
  };

  useEffect(() => {
    setChanges(prev => ({
      ...prev,
      advancedSetting: { ...((prev as typeof prev & { advancedSetting?: object }).advancedSetting || control.advancedSetting), custom_js: currentCode },
    }));
  }, [currentCode]);
  return (
    <Modal visible fullScreen bodyStyle={{ padding: 0 }} closeIcon={<span />}>
      <Con>
        <Header>
          <i className="icon-backspace Font16 mRight12 textSecondary hoverColorPrimary pointer" onClick={handleExit} />
          <EditableText
            value={control.controlName}
            onChange={(newName = '') => {
              setChanges(prev => ({ ...prev, controlName: newName }));
              setControlName(newName);
            }}
          />
          <div className="flex"></div>

          <ExitButton onClick={handleExit}>{_l('退出AI辅助开发')}</ExitButton>
        </Header>
        <Container>
          <PreviewAndEditor>
            <DragHelper
              defaultTop={previewHeight + 3}
              onChange={newValue => {
                setPreviewHeight(newValue);
                localStorage.setItem(`preview_height_${window.screen.width}x${window.screen.height}`, newValue);
              }}
              min={240}
              max={window.innerHeight - 50 - 10 - BOTTOM_MIN_HEIGHT}
            />
            <Preview height={previewHeight} style={envIsMobile ? { width: 400, margin: '0 auto' } : {}}>
              <ControlPreview
                controlName={controlName}
                currentControlId={control.controlId}
                runFlag={runFlag}
                code={runnerCode}
                formData={formData}
                reference={reference}
                isDisabled={envIsDisabled}
                isMobile={envIsMobile}
                onError={newError => {
                  setTerminalVisible(true);
                  setError(newError);
                }}
              />
            </Preview>
            <Editor>
              <EditorHeader>
                <Icon className="icon icon-react" color="var(--color-text-tertiary)" size={24} />
                <span className="file-name">{codeFileName}</span>
                <div style={{ flex: 1 }}></div>
                <IconButton
                  onClick={() => {
                    if (runnerCode === currentCode) {
                      setRunFlag(Math.random());
                    } else {
                      setRunnerCode(currentCode);
                    }
                  }}
                >
                  <Icon className="icon icon-play_circle_filled" color="var(--color-task)" />
                  <span className="text">{_l('运行')} </span>
                </IconButton>
                <IconButton
                  className={cx('mLeft15', { disabled: !lastCode || llmIsGenerating })}
                  onClick={
                    lastCode
                      ? () => {
                          setCurrentCode(lastCode);
                          setLastCode(undefined);
                        }
                      : undefined
                  }
                >
                  <Icon className="icon icon-rotate" color="var(--color-text-tertiary)" />
                  <span className="text">{_l('撤销')} </span>
                </IconButton>
                <IconButton
                  className="mLeft15"
                  textColor={terminalVisible ? 'var(--color-primary)' : 'var(--color-text-title)'}
                  onClick={() => setTerminalVisible(prevVisible => !prevVisible)}
                >
                  <Icon
                    className="icon icon-fact_check_black"
                    color={terminalVisible ? 'var(--color-primary)' : 'var(--color-text-tertiary)'}
                  />
                  <span className="text">{_l('控制台')} </span>
                </IconButton>
                <DevelopGuide />
              </EditorHeader>
              <CodingArea>
                <ReactCodeEditor value={currentCode} onChange={setCurrentCode} />
              </CodingArea>
              {terminalVisible && (
                <Terminal height={window.innerHeight - 50 - 10 - 240 - 6 - 200 < 200 ? 100 : 200}>
                  <div className="header">
                    <Icon className="icon icon-fact_check_black" color="var(--color-text-tertiary)" />
                    <span className="text mLeft4 textSecondary">{_l('控制台')} </span>
                    <div className="flex"></div>
                    <IconButton
                      textColor="var(--color-text-secondary)"
                      className={error ? '' : 'disabled'}
                      onClick={() => {
                        if (!error) {
                          return;
                        }

                        if (isFunction(get(llmRef, 'current.sendMessage'))) {
                          setShowEmptyHolder(false);
                          llmRef.current!.setInput(_l('我在运行组件时出现了如下错误，请帮忙修复。```%0```', error));
                        }
                      }}
                    >
                      <Icon className="icon icon-ai1" color="var(--color-text-secondary)" />
                      <span className="text">{_l('修复建议')} </span>
                    </IconButton>
                    <IconButton
                      textColor="var(--color-text-secondary)"
                      className={cx('mLeft15 Hand', { disabled: !error })}
                      onClick={() => setError('')}
                    >
                      <Icon className="icon icon-block" color="var(--color-text-tertiary)" />
                      <span className="text">{_l('清除')} </span>
                    </IconButton>
                    <Icon
                      className="icon icon-close mLeft15 mRight2 Hand"
                      fontSize={20}
                      color="var(--color-text-tertiary)"
                      onClick={() => setTerminalVisible(false)}
                    />
                  </div>
                  <div className="content">{error}</div>
                </Terminal>
              )}
              {showEmptyHolder && (
                <EmptyHolder
                  control={control}
                  onBeginWithMessage={message => {
                    if (isFunction(get(llmRef, 'current.sendMessage'))) {
                      setShowEmptyHolder(false);
                      setCurrentCode('');
                      setError('');
                      llmRef.current!.sendMessage(message, { noCode: true });
                    }
                  }}
                  onEnterEditor={() => {
                    setShowEmptyHolder(false);
                  }}
                />
              )}
              <hr />
            </Editor>
          </PreviewAndEditor>
          <ConfigAndLLM>
            <DragHelper
              defaultTop={configHeight + 3}
              onChange={newValue => {
                setConfigHeight(newValue);
                localStorage.setItem(`config_height_${window.screen.width}x${window.screen.height}`, newValue);
              }}
              min={220}
              max={window.innerHeight - 50 - 10 - BOTTOM_MIN_HEIGHT}
            />
            <Config height={configHeight}>
              <EnvConfig
                worksheetId={worksheetId!}
                control={control}
                rest={rest}
                reference={reference}
                setReference={setReference}
                controls={rest.allControls}
                mockRecord={mockRecord}
                setMockRecord={setMockRecord}
                envIsMobile={envIsMobile}
                envIsDisabled={envIsDisabled}
                setEnvIsMobile={setEnvIsMobile}
                setEnvIsDisabled={setEnvIsDisabled}
                onUpdate={(value: ApiPayload) =>
                  setChanges(prev => ({
                    ...prev,
                    advancedSetting: {
                      ...((prev as typeof prev & { advancedSetting?: object }).advancedSetting || control.advancedSetting),
                      reference: _.isEmpty(value) ? '' : JSON.stringify(value),
                    },
                  }))
                }
              />
            </Config>
            {md.global.SysSettings.hideAIBasicFun ? (
              <LLM className="alignItemsCenter justifyContentCenter TxtCenter flexColumn">
                <img src={noAiPng} width={209} alt="placeholder" />
                <p className="mTop36 TxtCenter textSecondary Font16">
                  {!md.global.Account.superAdmin
                    ? _l('AI服务未配置，AI对话生成代码暂不可用，请联系管理员反馈')
                    : _l('AI服务未配置，AI对话生成代码暂不可用')}
                  {md.global.Account.superAdmin && (
                    <span
                      className="colorPrimary hoverColorPrimary Hand mLeft8"
                      onClick={() => {
                        location.href = md.global.Config.PlatformUrl + 'sysconfig/hub/ai';
                      }}
                    >
                      {_l('去配置')}
                    </span>
                  )}
                </p>
              </LLM>
            ) : (
              <LLM>
                <ChatLLM
                  showEmptyHolder={showEmptyHolder}
                  {...{ worksheetId: worksheetId }}
                  control={control}
                  {...{ freeId: freeId }}
                  ref={llmRef}
                  env={{
                    controls: getEnvControls(reference, rest.allControls),
                  }}
                  currentCode={currentCode}
                  setLlmIsGenerating={setLlmIsGenerating as () => void}
                  onCodeUpdate={((newCode: string, { title, fileName, isComplete, messageId }: TitleFileNameOptions = {}) => {
                    setShowEmptyHolder(false);
                    if (!lastCode) {
                      setLastCode(currentCode);
                    }

                    setCurrentCode(newCode);
                    if (fileName) {
                      setCodeFileName(fileName!);
                    }

                    if (isComplete) {
                      if (!codeStore[messageId!]) {
                        setCodeStore(prev => ({
                          ...prev,
                          [messageId!]: {
                            code: newCode,
                            title,
                            fileName,
                          },
                        }));
                        setRunnerCode(newCode);
                      }
                    }
                  }) as unknown as () => void}
                  onCodeCardClick={handleCodeCardClick as unknown as () => void}
                />
              </LLM>
            )}
          </ConfigAndLLM>
        </Container>
      </Con>
    </Modal>
  );
}

export function openDevelopWithAI(props: ApiPayload) {
  functionWrap(DevelopWithAI, props);
}

/**
 * formData 只传配置了引用的字段
 * AI 使用别名
 * 组件加载状态
 * 组件运行时不要显示报错
 * env prompt
 * 告诉大模型环境变量
 * env 老是瞎取，取值不正确
 * 重新运行，controlPreview 值要清空
 */
