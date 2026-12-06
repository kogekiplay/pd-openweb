import { Fragment, useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Icon, Input, TagTextarea } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import Dialog from 'ming-ui/components/Dialog';
import { SYSTEM_LIST, USER_LIST } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/config';
import { recommendAppVisual } from 'src/utils/domain/app/appIconRecommender';
import { getThemeColors } from 'src/utils/project';
import { LINK_PARA_FIELDS, PUBLISH_CONFIG_OPTIONS } from '../constant';

const Wrapper = styled.div`
  margin-top: var(--space-2);
  display: table;
  width: 100%;

  .formItem {
    display: table-row;
    &:last-child {
      .cell {
        padding-bottom: 0 !important;
      }
    }

    .cell {
      display: table-cell;
      padding-bottom: var(--space-6);
    }
    .labelText {
      position: relative;
      line-height: 36px;
      padding-right: var(--space-4);
      padding-left: var(--space-2);
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      .requiredStar {
        position: absolute;
        left: 0;
        top: 2px;
        color: var(--color-error-text);
        font-weight: bold;
      }
    }
    .ming.Input {
      font-size: var(--font-sm);
    }
  }
`;

const CustomTagTextarea = styled(TagTextarea)`
  &.tagInputarea {
    .tagInputareaIuput {
      border-radius: var(--radius-sm) 0 0 var(--radius-sm);
      height: 120px;
      /* CM6 把 CM5 的 -sizer / -lines / -code 三层并成了一个 .cm-content，
         三条规则合成一条；-scroll 对应 .cm-scroller。 */
      .cm-editor {
        .cm-content {
          padding: 3px 0;
          min-height: auto !important;
          line-height: 28px;
        }
        .cm-placeholder {
          color: var(--color-text-disabled) !important;
          line-height: 27px !important;
          /* margin-left 删掉：CM6 的 placeholder 在 .cm-line 里，
             已经继承了那 10px（比原来的 8px 多 2px，肉眼无差） */
        }
        .cm-scroller {
          min-height: 118px;
        }
      }
    }
  }
`;

const LinkIcon = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--color-border-tertiary);
  border-left: none;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  cursor: pointer;
  i {
    font-size: 22px;
    color: var(--color-text-tertiary);
  }
  &:hover {
    i {
      color: var(--color-primary-text);
    }
  }
`;

const PopupWrapper = styled.div`
  width: 320px;
  padding: 6px 0;
  background: var(--color-background-primary);
  overflow: auto;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--color-border-secondary);
  font-size: var(--font-md);
  div {
    line-height: 36px;
    padding: 0 var(--space-4);
  }
  .title {
    font-weight: bold;
  }
  .itemText {
    cursor: pointer;
    &:hover {
      color: var(--color-white);
      background: var(--color-primary-solid);
    }
  }
  .divider {
    border-top: 1px solid var(--color-border-primary);
    margin: 6px 0;
  }
`;

const TagWrapper = styled.div`
  display: flex;
  align-items: center;
  border-radius: var(--radius-pill);
  background: var(--color-primary-bg);
  color: var(--color-link-hover);
  border: 1px solid var(--color-primary-transparent);
  padding: 0 var(--space-3);
  font-size: var(--font-xs);
  box-sizing: border-box;
  height: 24px;
  max-width: 100%;
`;

interface ExternalLinkInfo {
  name?: string | undefined;
  urlTemplate?: string | undefined;
  pcDisplay?: boolean | undefined;
  webMobileDisplay?: boolean | undefined;
  appDisplay?: boolean | undefined;
}
interface ExternalLinkDialogProps {
  isEdit?: boolean | undefined;
  onCancel: () => void;
  projectId?: string | undefined;
  createAppFromEmpty?: (data: ExternalLinkInfo & { projectId?: string | undefined; createType: number;
    icon: string; iconColor: string; navColor: string; lightColor: string }) => void;
  record?: (ExternalLinkInfo & { id: string }) | undefined;
  onAppChange?: ((data: ExternalLinkInfo & { projectId?: string | undefined; appId: string }, isEdit: boolean) => void) | undefined;
}

export default function ExternalLinkDialog(props: ExternalLinkDialogProps) {
  const { isEdit, onCancel, projectId, createAppFromEmpty, record, onAppChange } = props;
  const [popupVisible, setPopupVisible] = useState(false);
  const [appInfo, setAppInfo] = useSetState<ExternalLinkInfo>(
    isEdit ? _.omit(record!, ['id']) : { pcDisplay: false, webMobileDisplay: true, appDisplay: true },
  );
  const tagTextAreaRef = useRef<any>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const onSave = () => {
    if (!appInfo.name) {
      alert(_l('页面名称不能为空'), 3);
      return;
    }

    if (!appInfo.urlTemplate) {
      alert(_l('链接不能为空'), 3);
      return;
    }

    if (isEdit) {
      onAppChange!({ projectId, appId: record!.id, ...appInfo }, true);
    } else {
      const visual = recommendAppVisual(appInfo.name || _l('未命名应用'), {
        allowedColors: getThemeColors(projectId!),
      });
      createAppFromEmpty!({
        projectId,
        icon: visual.icon,
        iconColor: visual.iconColor,
        navColor: visual.navColor,
        lightColor: visual.lightColor,
        createType: 1, //外部链接类型
        ...appInfo,
      });
    }

    onCancel();
  };

  return (
    <Dialog
      visible
      title={isEdit ? _l('设置外部链接') : _l('添加外部链接')}
      okText={_l('保存')}
      width={640}
      onOk={onSave}
      onCancel={onCancel}
    >
      <Wrapper>
        <div className="formItem">
          <div className="labelText cell">
            <span className="requiredStar">*</span>
            <span>{_l('应用名称')}</span>
          </div>
          <div className="cell w100">
            <Input
              manualRef={inputRef}
              className="w100"
              placeholder={_l('请输入')}
              value={appInfo.name}
              onChange={(name: string) => setAppInfo({ name })}
            />
          </div>
        </div>
        <div className="formItem">
          <div className="labelText cell">
            <span className="requiredStar">*</span>
            <span>{_l('链接')}</span>
          </div>
          <div className="cell">
            <div className="flexRow">
              <CustomTagTextarea
                className="flex"
                defaultValue={appInfo.urlTemplate}
                placeholder={_l('输入完整链接，以http://或https://开头')}
                renderTag={(tag: string) => {
                  const tagName = _.get(
                    _.find(USER_LIST.concat(SYSTEM_LIST), i => i.id === tag),
                    'text',
                  );
                  return <TagWrapper className="overflow_ellipsis">{tagName}</TagWrapper>;
                }}
                ref={tagTextAreaRef}
                onChange={(_err: unknown, value: string) => setAppInfo({ urlTemplate: value.trim() })}
              />
              <Trigger
                action={['click']}
                popupVisible={popupVisible}
                onPopupVisibleChange={visible => setPopupVisible(visible)}
                popupAlign={{
                  points: ['tr', 'br'],
                  offset: [0, 5],
                  overflow: { adjustX: true, adjustY: true },
                }}
                popup={
                  <PopupWrapper>
                    {LINK_PARA_FIELDS.map(({ type, title, fields }, index) => {
                      return (
                        <Fragment key={type}>
                          <div className="title">{title}</div>
                          {fields.map(({ text, value }) => (
                            <div
                              key={value}
                              className="itemText"
                              onClick={() => tagTextAreaRef && tagTextAreaRef.current.insertColumnTag(value)}
                            >
                              {text}
                            </div>
                          ))}
                          {index === 0 && <div className="divider" />}
                        </Fragment>
                      );
                    })}
                  </PopupWrapper>
                }
              >
                <Tooltip title={_l('使用动态参数')} placement="bottom">
                  <LinkIcon>
                    <Icon icon="workflow_other" />
                  </LinkIcon>
                </Tooltip>
              </Trigger>
            </div>
          </div>
        </div>
        <div className="formItem">
          <div className="labelText cell">{_l('发布到')}</div>
          <div className="cell">
            <div className="flexRow alignItemsCenter">
              {PUBLISH_CONFIG_OPTIONS.map((item, index) => (
                <Checkbox
                  key={index}
                  className="pRight24"
                  checked={!appInfo[item.key]}
                  onClick={() => setAppInfo({ [item.key]: !appInfo[item.key] })}
                  text={item.text}
                />
              ))}
            </div>
            <div className="textTertiary  mTop8">{_l('设置用户在哪些设备环境下可见此应用，管理员在PC端始终可见')}</div>
          </div>
        </div>
      </Wrapper>
    </Dialog>
  );
}
