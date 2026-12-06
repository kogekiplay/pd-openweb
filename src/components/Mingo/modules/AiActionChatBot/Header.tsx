import { useRef } from 'react';
import { get } from 'lodash';
import styled from 'styled-components';
import { BgIconButton, Checkbox, Dialog } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { navigateTo } from 'src/router/navigateTo';
import { MODE } from './enum';

const Con = styled.div`
  ${({ isMobile }) => (isMobile ? 'padding: 10px var(--space-4);' : 'padding: 0 var(--space-5);margin-bottom: 10px;')}
  .header {
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    .title {
      font-size: 17px;
      font-weight: 600;
      color: var(--color-text-primary);
      margin-right: 6px;
    }
    .settingIcon {
      width: 28px;
      height: 28px;
      border-radius: var(--radius-sm);
      display: flex;
      justify-content: center;
      align-items: center;
      line-height: normal;
      color: var(--color-text-secondary);
      font-size: var(--font-xl);
      cursor: pointer;
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .recordTitle {
    ${({ isMobile }) => (isMobile ? '' : 'width: 100%;')}
    height: 32px;
    display: inline-flex;
    align-items: center;
    padding: 0 9px;
    background-color: var(--color-border-secondary);
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
    .icon {
      color: var(--color-text-tertiary);
      margin-right: var(--space-1);
    }
  }
`;

interface HeaderProps {
  isCharge?: boolean | undefined;
  isTest?: boolean | undefined;
  mode?: string | number | undefined;
  title?: import('react').ReactNode;
  worksheetInfo?: { worksheetId?: string | undefined } | undefined;
  activeButton?: { name?: string | undefined } | undefined;
  messages?: readonly unknown[] | undefined;
  isMobile?: boolean | undefined;
  handleClearConversation?: (() => void) | undefined;
  onBack?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
}

export default function Header({
  isCharge,
  isTest,
  mode,
  title,
  worksheetInfo,
  activeButton,
  messages = [],
  isMobile,
  handleClearConversation = () => {},
  onBack = () => {},
  onClose = () => {},
}: HeaderProps) {
  const cache = useRef<{ aiActionDisableClearConfirm?: boolean | undefined }>({});

  const renderRecordTitle = () => {
    if (!title) return null;

    return (
      <div className="recordTitle">
        <i className="icon icon-knowledge-log"></i>
        <div className="ellipsis">{title}</div>
      </div>
    );
  };

  if (isMobile) {
    return <Con isMobile>{renderRecordTitle()}</Con>;
  }

  return (
    <Con>
      <div className="header">
        <div className="t-flex t-items-center overflowHidden">
          {mode === MODE.CHAT && !isTest && (
            <i className="icon icon-arrow_back Font18 Hand textSecondary mRight10" onClick={onBack}></i>
          )}
          {mode === MODE.BUTTONS && <div className="title ellipsis">{_l('AI 动作')}</div>}
          {mode === MODE.CHAT && <div className="title ellipsis">{isTest ? _l('测试') : activeButton!.name}</div>}
          {mode === MODE.BUTTONS && isCharge && (
            <Tooltip title={_l('设置')}>
              <span className="settingIcon">
                <i
                  className="icon icon-settings"
                  onClick={() => {
                    navigateTo(`/worksheet/formSet/edit/${worksheetInfo!.worksheetId}/aiAction`);
                  }}
                />
              </span>
            </Tooltip>
          )}
        </div>
        <BgIconButton.Group gap={10}>
          {(!!messages.length || isTest) && (
            <BgIconButton
              icon={'clean'}
              tooltip={_l('清空当前会话')}
              onClick={() => {
                if (
                  isTest ||
                  localStorage.getItem(`aiActionDisableClearConfirm-${get(md, 'global.Account.accountId')}`) === 'true'
                ) {
                  handleClearConversation();
                } else {
                  Dialog.confirm({
                    title: _l('清空当前会话'),
                    description: _l('清空当前会话记录后将开始新对话。清空操作不可恢复。执行日志保留，不受该操作影响。'),
                    children: (
                      <div className="textSecondary Font13">
                        <Checkbox
                          text={_l('不再显示')}
                          size="small"
                          checked={cache.current.aiActionDisableClearConfirm}
                          onClick={() => {
                            cache.current.aiActionDisableClearConfirm = !cache.current.aiActionDisableClearConfirm;
                          }}
                        />
                      </div>
                    ),
                    buttonType: 'danger',
                    okText: _l('清空'),
                    onOk: () => {
                      handleClearConversation();
                      if (cache.current.aiActionDisableClearConfirm) {
                        localStorage.setItem(
                          `aiActionDisableClearConfirm-${get(md, 'global.Account.accountId')}`,
                          'true',
                        );
                      }
                    },
                  });
                }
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
      </div>
      {renderRecordTitle()}
    </Con>
  );
}
