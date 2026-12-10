import { useState } from 'react';
import type { ComponentProps } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { BgIconButton, Icon, Skeleton } from 'ming-ui';
import { AttachmentTooltip, PromptInput } from 'src/components/Agent/ui';
import AddedFiles from 'src/components/Mingo/ChatBot/components/AddedFiles';
import { useDailyBuildSuggestions } from 'src/components/Mingo/ChatBot/components/buildRecommender';
import UploadFiles from 'src/components/Mingo/ChatBot/components/UploadFiles';
import { formatResponseData } from 'src/components/UploadFiles/utils';
import type { UploaderFile } from 'src/utils/uploader/types';

const ATTACHMENT_TOKEN_TYPE = 71;
const MAX_ATTACHMENTS = 5;
const ALLOWED_MIME_TYPES = [
  { title: 'image', extensions: 'jpg,jpeg,png,webp,gif' },
  { title: 'doc', extensions: 'pdf,doc,docx,xls,xlsx,pptx,txt,md,csv,json,xml,html' },
];

const Wrapper = styled.div`
  ${() => (md.global.SysSettings.aiBrandThemeColor ? `--color-mingo: ${md.global.SysSettings.aiBrandThemeColor};` : '')}
  .aiLabel {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 10px;
    font-size: 15px;
    font-weight: 600;
    color: var(--color-mingo);
  }
  .sampleChips {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: var(--space-3);
  }
  .sampleChip {
    padding: 7px var(--space-4);
    border-radius: var(--radius-pill);
    border: 1px solid var(--color-border-primary);
    background: var(--color-background-card);
    font-size: var(--font-md);
    color: var(--color-text-primary);
    cursor: pointer;
    transition: all 0.2s ease;
    /* hover：浅灰填充，保留灰边 */
    &:hover {
      background: var(--color-background-tertiary);
    }
    /* 按下/选中：白底 + 紫边 + 紫字 */
    &:active {
      border-color: var(--color-mingo);
      background: var(--color-background-card);
      color: var(--color-mingo);
    }
  }
  /* 加载中：复用全站 ming-ui Skeleton（主题化扫光），去掉其默认内边距 / 底色，芯片间留 10px 间距 */
  .chipSkeleton {
    margin-top: var(--space-3);
    padding: 0;
    background: transparent;
    ul {
      gap: 10px;
    }
  }
  .moreLabel {
    margin: 28px 0 var(--space-3);
    font-size: var(--font-sm);
    font-weight: 600;
    color: var(--color-text-secondary);
  }
  .moreGrid {
    display: flex;
    gap: var(--space-4);
    align-items: stretch;
  }
  .bigCard {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: var(--space-5);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: all 0.2s ease;
    background: var(--color-background-card);
    &:hover {
      border-color: var(--color-border-hover);
      box-shadow: var(--shadow-sm);
    }
    .cardIcon {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: var(--space-4);
      font-size: var(--font-3xl);
    }
    .cardTitle {
      font-size: var(--font-lg);
      font-weight: 600;
      color: var(--color-text-title);
    }
    .cardDesc {
      margin-top: 6px;
      font-size: var(--font-sm);
      color: var(--color-text-secondary);
    }
  }
  .secondaryBox {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--space-1);
    padding: var(--space-2);
    border: 1px dashed var(--color-border-primary);
    border-radius: var(--radius-md);
    background: var(--color-background-tertiary);
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .secondaryRow {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px var(--space-3);
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: var(--font-md);
    color: var(--color-text-title);
    transition: background 0.2s ease;
    .rowIcon {
      font-size: var(--font-2xl);
      color: var(--color-text-secondary);
    }
    &:hover {
      background: var(--color-background-card);
    }
  }
  .createMethod.disabled {
    cursor: not-allowed;
    opacity: 0.5;
    &:hover {
      background: transparent;
      border-color: var(--color-border-secondary);
      box-shadow: none;
    }
  }
`;

// 创建应用入口内容：AI 创建输入 + 示例提示词 + 更多创建方式（卡片 / 次级行）。
// 同时供「创建应用」弹窗（CreateAppEntryDialog）与新用户 /app/my 引导页（CreateFirstApp）复用。
export default function CreateAppEntryContent(props: CreateAppEntryProps) {
  const { actions = [], showAi = true, projectId, autoFocus = true, onAiSubmit = () => {}, onClose = () => {} } = props;
  const [draft, setDraft] = useState('');
  const [draftAttachments, setDraftAttachments] = useState<DraftAttachment[]>([]);
  const [inputId] = useState(() => `create-app-entry-prompt-${uuidv4()}`);
  // 示例提示词：按当前组织画像取 app-build-recommender 的推荐，从中随机取 3 条展示（每次打开重新随机）；
  // 空 / 失败回退静态样例。隐藏 AI 功能时连请求都不发（推荐本身由 agent 实时生成）。
  const { randomSamples: samples, status: samplesStatus } = useDailyBuildSuggestions(projectId!, showAi);

  const cards = actions.filter(a => !a.hidden && a.variant === 'card');
  const rows = actions.filter(a => !a.hidden && a.variant === 'row');

  // 点击示例：直接以该条作为消息呼出 Mingo 发送（onAiSubmit 会写 mingoInitialMessage、emit SET_MINGO_VISIBLE 并关闭弹窗），
  // 与 MingoWelcome「试一试」搭建示例点击即发起一致；带上已选附件
  const handlePickSample = (text: string) => {
    onAiSubmit(text, draftAttachments);
  };

  const runAction = (action: CreateAction) => {
    if (action.disabled) return;
    action.onClick && action.onClick();
    onClose();
  };

  const handleSubmit = () => {
    // 必须有正文才能提交：仅有附件（无文本内容）不支持发送，与 MingoWelcome / ChatPanel 一致
    if (!draft.trim()) return;
    onAiSubmit(draft, draftAttachments);
  };

  return (
    <Wrapper>
      {showAi && (
        <div className="mBottom8">
          <div className="aiLabel">
            <Icon icon="auto_awesome" className="Font18" />
            {_l('使用AI创建')}
          </div>
          <PromptInput
            {...({
            autoFocus: autoFocus,
            value: draft,
            onChange: setDraft,
            onSubmit: handleSubmit,
            placeholder: _l('告诉我您希望搭建什么样的应用？'),
            enableMention: false,
            inputId: inputId,
            minRows: 3,
            maxRows: 8,
            attachments:
              draftAttachments.length ? (
                <AddedFiles
                  files={draftAttachments}
                  onRemove={id => setDraftAttachments(prev => prev.filter(f => f.id !== id))}
                />
              ) : null,
            attachmentSlot:
              <UploadFiles
                tokenType={ATTACHMENT_TOKEN_TYPE}
                maxFilesLength={MAX_ATTACHMENTS}
                existingFiles={draftAttachments}
                allowMimeTypes={ALLOWED_MIME_TYPES}
                dropElementId={inputId}
                onAdd={(_up, files) => {
                  setDraftAttachments(prev => [
                    ...prev,
                    ...files.map(f => ({
                      id: f.id,
                      size: f.size,
                      type: f.type,
                      name: f.name,
                      status: 'added',
                      file: f,
                    })),
                  ]);
                }}
                onUploadProgress={(_up, file) => {
                  const progress = ((file.loaded / file.size) * 100).toFixed(0);

                  setDraftAttachments(prev =>
                    prev.map(f => (f.id === file.id ? { ...f, status: 'uploading', file, progress } : f)),
                  );
                }}
                onUploaded={(_up, file, response) => {
                  const commonAttachment = formatResponseData(file, response);

                  setDraftAttachments(prev =>
                    prev.map(f =>
                      f.id === file.id ? { ...f, status: 'uploaded', file, commonAttachment, url: file.url } : f,
                    ),
                  );
                }}
                onError={file => {
                  setDraftAttachments(prev => prev.map(f => (f.id === file?.id ? { ...f, status: 'error' } : f)));
                }}
                removeFile={file => {
                  setDraftAttachments(prev => prev.filter(f => f.id !== file.id));
                }}
              >
                <BgIconButton
                  style={{ borderRadius: '8px', padding: '6px' }}
                  icon="attachment"
                  tooltip={<AttachmentTooltip max={MAX_ATTACHMENTS} />}
                  popupPlacement="top"
                  onClick={() => {}}
                />
              </UploadFiles>,
            } as unknown as ComponentProps<typeof PromptInput>)}
          />
          {samplesStatus === 'loading' ? (
            <Skeleton
              className="chipSkeleton"
              direction="row"
              active
              widths={['132px', '168px', '120px']}
              height="33px"
              itemStyle={{ borderRadius: '22px', margin: 0 }}
            />
          ) : (
            !!samples.length && (
              <div className="sampleChips">
                {samples.map(text => (
                  <div key={text} className="sampleChip" onClick={() => handlePickSample(text)}>
                    {text}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {/* 「更多」是相对上方 AI 创建而言；隐藏 AI 后这些就是全部入口，标题失去参照，不再展示 */}
      {showAi && <div className="moreLabel">{_l('更多创建方式')}</div>}
      <div className="moreGrid">
        {cards.map(action => (
          <div
            key={action.id}
            className={cx('bigCard createMethod', { disabled: action.disabled })}
            onClick={() => runAction(action)}
          >
            <div
              className="cardIcon"
              style={{ color: action.iconColor, background: action.iconBg || 'var(--color-background-hover)' }}
            >
              <Icon icon={action.icon} />
            </div>
            <div className="cardTitle">{action.title}</div>
            {action.desc && <div className="cardDesc">{action.desc}</div>}
          </div>
        ))}
        {!!rows.length && (
          <div className="secondaryBox">
            {rows.map(action => (
              <div
                key={action.id}
                className={cx('secondaryRow createMethod', { disabled: action.disabled })}
                onClick={() => runAction(action)}
              >
                <Icon icon={action.icon} className="rowIcon" />
                <span>{action.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Wrapper>
  );
}

export interface DraftAttachment {
  id: string;
  size?: number | undefined;
  type?: string | undefined;
  name?: string | undefined;
  status?: string | undefined;
  file?: UploaderFile | undefined;
  progress?: string | undefined;
  commonAttachment?: unknown;
  url?: string | undefined;
}
interface CreateAction {
  id?: string | undefined;
  hidden?: boolean | undefined;
  disabled?: boolean | undefined;
  variant?: string | undefined;
  icon?: string | undefined;
  iconColor?: string | undefined;
  iconBg?: string | undefined;
  title?: string | undefined;
  desc?: string | undefined;
  onClick?: (() => void) | undefined;
}
interface CreateAppEntryProps {
  actions?: readonly CreateAction[] | undefined;
  showAi?: boolean | undefined;
  projectId?: string | undefined;
  autoFocus?: boolean | undefined;
  onAiSubmit?: { callback(text: string, files: DraftAttachment[]): void }['callback'] | undefined;
  onClose?: (() => void) | undefined;
}
