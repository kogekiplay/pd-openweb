import { Fragment } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Button, Icon, Qr } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import PublicAppLangDropdown from 'src/components/PublicAppLangDropdown';
import { pathCompletion } from 'src/utils/common';

const Con = styled.div`
  width: 100%;
  min-height: 50px;
  padding: env(safe-area-inset-top, 0px) var(--space-5) 0;
  box-sizing: border-box;
  flex-shrink: 0;
  border-bottom: 1px solid var(--color-border-primary);
  .hap-logo {
    width: 32px;
    height: 32px;
    margin-right: 6px;
    object-fit: cover;
    border-radius: 50%;
  }
  a.logo {
    flex: 1;
    min-width: 0;
    margin-right: var(--space-4);
    color: var(--color-text-primary) !important;
    font-weight: bold;
    font-size: 17px;
    .logoTitle {
      min-width: 0;
    }
  }
  .user-info {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    overflow: hidden;
    border: 1px solid var(--color-border-secondary);
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
  &.isFooter {
    height: auto;
    min-height: 50px;
    padding: var(--space-2) max(15px, env(safe-area-inset-right, 0px))
      calc(var(--space-2) + env(safe-area-inset-bottom, 0px)) max(15px, env(safe-area-inset-left, 0px));
    border-bottom: none;
    border-top: 1px solid var(--color-border-primary);
    > div {
      flex-direction: row;
      width: 100%;
      gap: 10px;
    }
    button {
      flex: 1;
    }
  }
  &.isEmbed {
    height: 36px;
    text-align: center;
    background-color: var(--color-background-secondary);
    padding: 0 var(--space-3);
    .title {
      width: 100%;
      font-size: var(--font-sm);
      font-weight: bold;
      color: var(--color-text-title);
    }
  }
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  flex: none;
  gap: 6px;
`;

const WrappedButton = styled(Button)`
  padding: 0 10px !important;
  color: var(--color-text-primary) !important;
  border-color: var(--color-border-tertiary) !important;
  min-width: auto !important;
  display: flex !important;
  align-items: center;
  justify-content: center;

  .icon {
    font-size: var(--font-xl);
    color: var(--color-text-tertiary) !important;
    margin-right: 5px;
  }
  &.icon {
    padding: 0px !important;
    width: 36px !important;
    .icon {
      margin-right: 0px !important;
      font-size: 22px !important;
    }
  }
  &.new-chat {
    background-color: var(--color-primary-solid) !important;
    border-color: var(--color-primary-solid) !important;
    color: var(--color-on-primary) !important;
    .icon {
      color: var(--color-on-primary) !important;
    }
    &:hover {
      background-color: var(--color-primary-solid-hover) !important;
      border-color: var(--color-primary-solid-hover) !important;
    }
  }
  &.urlQrCode {
    position: relative;
    &:hover {
      .urlQrCode {
        display: block;
      }
    }
  }
`;

const QrCode = styled.div`
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  left: calc(50% - 90px);
  width: 180px;
  height: 180px;
  background-color: var(--color-white);
  border-radius: var(--radius-sm);
  padding: var(--space-4);
  border: 1px solid var(--color-border-secondary);
  box-shadow: var(--shadow-md);
  img {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover;
  }
  &.isAiAction {
    left: auto;
    right: 0;
  }
`;

interface ShareHeaderProps {
  title?: string | undefined;
  iconUrl?: string | undefined;
  error?: boolean | string | undefined;
  isAiAction?: boolean | undefined;
  isShare?: boolean | undefined;
  isFooter?: boolean | undefined;
  isSmallMode?: boolean | undefined;
  appId?: string | undefined;
  projectId?: string | undefined;
  onCopyLink?: (() => void) | undefined;
  onContinueChat?: (() => void) | undefined;
}

export default function Header({
  title = undefined,
  iconUrl = undefined,
  error,
  isAiAction,
  isShare = true,
  isFooter = false,
  isSmallMode,
  appId = undefined,
  projectId = undefined,
  onCopyLink,
  onContinueChat,
}: ShareHeaderProps) {
  const searchParams = new URL(location.href).searchParams;
  const isEmbed = !!searchParams.get('embed') || window.top !== window.self;

  if (isEmbed) {
    return (
      <Con className={cx('t-flex t-items-center t-justify-between isEmbed')}>
        <div className="title">{title}</div>
        <Icon
          icon="launch"
          className="Right Font18 textSecondary Hand"
          onClick={() => {
            const urlObj = new URL(location.href);
            window.open(location.href.replace(urlObj.search, ''), '_blank');
          }}
        />
      </Con>
    );
  }

  return (
    <Con className={cx('t-flex t-items-center t-justify-between', { isSmallMode, isFooter, isEmbed })}>
      {!isFooter && (
        <a href={pathCompletion('/')} className="logo t-flex t-items-center">
          <img className="hap-logo" src={iconUrl} alt={title} />
          <span className="logoTitle ellipsis">{title}</span>
        </a>
      )}
      <Right className="t-flex t-items-center">
        {!isFooter && !error && appId && projectId && <PublicAppLangDropdown appId={appId} projectId={projectId} />}
        {isShare && (!isSmallMode || isFooter) && !error && (
          <Fragment>
            <WrappedButton type="ghostgray" onClick={onCopyLink}>
              <Icon icon="copy" />
              {_l('复制链接')}
            </WrappedButton>
            {!isSmallMode && (
              <WrappedButton type="ghostgray" className="urlQrCode icon">
                <Icon icon="qr_code" />
                <QrCode className={cx('urlQrCode', { isAiAction })}>
                  <Qr content={window.location.href} gap={6} />
                </QrCode>
              </WrappedButton>
            )}
            {!isAiAction && (
              <WrappedButton className="new-chat" onClick={onContinueChat}>
                <Icon icon="new_chat" />
                {_l('对话')}
              </WrappedButton>
            )}
          </Fragment>
        )}
        {!isShare && md?.global?.Account?.avatar && (
          <Tooltip title={md?.global?.Account?.fullname}>
            <div
              className="user-info t-flex t-items-center"
              onClick={() => {
                if (isSmallMode) {
                  location.href = pathCompletion('/mobile/myHome');
                } else {
                  location.href = pathCompletion('/personal');
                }
              }}
            >
              <img src={md?.global?.Account?.avatar} alt="avatar" />
            </div>
          </Tooltip>
        )}
        {!md?.global?.Account?.accountId && !isFooter && !error && (
          <Button
            type="primary"
            onClick={() =>
              (location.href = pathCompletion('/login?ReturnUrl=' + encodeURIComponent(window.location.href)))
            }
          >
            {_l('登录')}
          </Button>
        )}
      </Right>
    </Con>
  );
}

Header.propTypes = {
  appId: PropTypes.string,
  projectId: PropTypes.string,
  error: PropTypes.string,
  isShare: PropTypes.bool,
  isFooter: PropTypes.bool,
  isSmallMode: PropTypes.bool,
  onCopyLink: PropTypes.func,
  onContinueChat: PropTypes.func,
};
