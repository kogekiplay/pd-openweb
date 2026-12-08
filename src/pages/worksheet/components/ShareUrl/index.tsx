import React, { Fragment } from 'react';
import { Popover } from 'antd';
import { saveAs } from 'file-saver';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Dialog, Icon as MingIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { TextBlock } from 'worksheet/components/Basics';
import copy from 'src/utils/copyToClipboard';
import SendToChat from './SendToChat';
import './ShareUrl.less';

const Url = styled(TextBlock)`
  overflow: hidden;
  input {
    border: none;
    background: inherit;
    font-size: inherit;
    width: 100%;
    margin-left: -1px;
    height: 36px;
    line-height: 36px;
  }
  .icon-refresh {
    &:hover {
      color: var(--color-primary) !important;
    }
  }
`;

const Icon = styled(TextBlock)`
  cursor: pointer;
  padding: 0;
  width: 36px;
  color: var(--color-text-secondary);
  font-size: var(--font-xl);
  text-align: center;
  margin-left: 6px;
  &:hover {
    color: var(--color-primary-text);
  }
  ${({ theme }) =>
    theme === 'light' &&
    `
    background: var(--color-background-card);
    border: 1px solid var(--color-border-primary);
    :hover {
      border-color: var(--color-primary);
    }
  `}
`;

const InputIcon = styled.span`
  cursor: pointer;
  color: var(--color-text-tertiary);
  font-size: var(--font-md);
  margin-left: 6px;
  &:hover {
    color: var(--color-primary-text);
  }
`;

const TextIcon = styled(TextBlock)`
  cursor: pointer;
  line-height: 36px;
  display: inline-block;
  padding: 0 var(--space-5);
  color: var(--color-text-title);
  font-size: var(--font-sm);
  font-weight: 500;
  margin-left: 6px;
  &:hover {
    color: var(--color-primary-text);
  }
  ${({ theme }) =>
    theme === 'light' &&
    `
    background: var(--color-background-card);
    border: 1px solid var(--color-border-primary);
    :hover {
      border-color: var(--color-primary);
    }
  `}
`;

const SeparateDisplayButton = styled(TextBlock)`
  cursor: pointer;
  line-height: 36px;
  width: 80px;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 5px;
  color: var(--color-text-title);
  font-size: var(--font-sm);
  font-weight: 500;
  i {
    color: var(--color-text-secondary);
    font-size: var(--font-xl);
  }

  &:hover {
    color: var(--color-primary-text);
    i {
      color: var(--color-primary-text);
    }
  }
  ${({ theme }) =>
    theme === 'light' &&
    `
    background: var(--color-background-card);
    border: 1px solid var(--color-border-primary);
    :hover {
      border-color: var(--color-primary);
    }
  `}
`;

const Danger = styled.span`
  color: var(--color-error);
`;

export interface ShareUrlState {
  showinput: boolean;
  chatVisible?: boolean | undefined;
}

interface ShareButton {
  showCompletely?: boolean;
  style?: import('react').CSSProperties;
  onClick?: () => void;
  iconStyle?: import('react').CSSProperties;
  icon?: string;
  text?: import('react').ReactNode;
  tip?: import('react').ReactNode;
  className?: string;
}

export default class ShareUrl extends React.Component<any, ShareUrlState> {
  static override propTypes = {
    copyShowText: PropTypes.bool,
    url: PropTypes.string,
    theme: PropTypes.string,
    allowSendToChat: PropTypes.bool,
    qrVisible: PropTypes.bool,
    copyTip: PropTypes.string,
    customBtns: PropTypes.arrayOf(
      PropTypes.shape({
        tip: PropTypes.string,
        icon: PropTypes.string,
        text: PropTypes.string,
        showCompletely: PropTypes.bool,
        onClick: PropTypes.func,
      }),
    ),
    className: PropTypes.string,
    style: PropTypes.shape({}),
    getCopyContent: PropTypes.func,
    showCompletely: PropTypes.shape({
      copy: PropTypes.bool,
      qr: PropTypes.bool,
    }),
    refreshShareUrl: PropTypes.func,
  };

  constructor(props: object) {
    super(props);
    this.state = {
      showinput: false,
    };
  }

  async handleCopy(content: string) {
    const { getCopyContent } = this.props;
    copy(_.isFunction(getCopyContent) ? await getCopyContent(content) : content);
    alert(_l('复制成功'));
  }

  handleRefreshShareUrl() {
    const { refreshShareUrl } = this.props;
    Dialog.confirm({
      buttonType: 'danger',
      title: <Danger> {_l('确认生成新链接吗？')} </Danger>,
      description: _l('如果您选择生成新链接，则旧链接将不再可用'),
      onOk: refreshShareUrl,
    });
  }

  override render() {
    const {
      url,
      style,
      inputBtns = [],
      customBtns = [],
      className = '',
      theme = 'default',
      copyText,
      copyShowText,
      allowSendToChat = false,
      qrVisible = true,
      copyTip,
      chatCard,
      editUrl,
      editTip,
      showCompletely = {},
      refreshShareUrl,
    } = this.props;
    const { showinput, chatVisible } = this.state;
    const encodeUrl = encodeURIComponent(url);
    const qrurl = md.global.Config.AjaxApiUrl + `code/CreateQrCodeImage?url=${encodeUrl}`;
    const qrurlDownload = md.global.Config.AjaxApiUrl + `code/CreateQrCodeImage?url=${encodeUrl}&size=20&download=true`;

    const renderButtons = (btn: ShareButton, index: number) =>
      btn.showCompletely ? (
        <SeparateDisplayButton key={index} style={btn.style} theme={theme} onClick={btn.onClick}>
          <MingIcon style={btn.iconStyle} icon={btn.icon} />
          <span>{btn.text}</span>
        </SeparateDisplayButton>
      ) : (
        <Tooltip key={index} placement="bottom" title={btn.tip}>
          <Icon style={btn.style} theme={theme} className={btn.className} onClick={btn.onClick}>
            <MingIcon style={btn.iconStyle} icon={btn.icon} />
          </Icon>
        </Tooltip>
      );

    const renderCopy = () => {
      const renderCopyDom = () => {
        return (
          <SeparateDisplayButton theme={theme} onClick={() => this.handleCopy(url)} style={showCompletely.style}>
            <MingIcon icon="content-copy" style={showCompletely.iconStyle} />
            <span className="text">{copyText || _l('复制')}</span>
          </SeparateDisplayButton>
        );
      };

      return !copyTip ? (
        renderCopyDom()
      ) : (
        <Tooltip placement="bottomLeft" title={copyTip}>
          {renderCopyDom()}
        </Tooltip>
      );
    };

    return (
      <Fragment>
        <div className={`flexRow ${className}`} style={style}>
          <Url className="flex flexRow shareInput" title={url}>
            {showinput ? (
              <input
                type="text"
                id="linkContent"
                onBlur={() => this.setState({ showinput: false })}
                value={url}
                {...{ readonly: 'readonly' }}
                ref={input => {
                  if (input) input.select();
                }}
              />
            ) : (
              <React.Fragment>
                <div
                  className="flex ellipsis"
                  onClick={() => {
                    this.setState({ showinput: true });
                    copy(url);
                    alert(_l('复制成功'));
                  }}
                >
                  {url}
                </div>
                {refreshShareUrl && (
                  <Tooltip placement="bottom" title={_l('重新生成链接')}>
                    <MingIcon
                      icon="refresh"
                      className="Font18 InlineBlock Hand textTertiary LineHeight36 mLeft10"
                      onClick={() => this.handleRefreshShareUrl()}
                    />
                  </Tooltip>
                )}
                {editUrl && (
                  <Tooltip placement="bottom" title={editTip}>
                    <MingIcon
                      icon="edit"
                      className="Font18 InlineBlock Hand textTertiary LineHeight36"
                      onClick={e => {
                        e.stopPropagation();
                        editUrl();
                      }}
                    />
                  </Tooltip>
                )}
              </React.Fragment>
            )}
            {inputBtns.map((btn: ShareButton, index: number) => (
              <Tooltip key={index} placement="bottom" title={btn.tip}>
                <InputIcon theme={theme} onClick={btn.onClick}>
                  <MingIcon style={btn.iconStyle} icon={btn.icon} />
                </InputIcon>
              </Tooltip>
            ))}
          </Url>
          <div className="flexRow">
            {customBtns.map(renderButtons)}
            {showCompletely.copy ? (
              renderCopy()
            ) : copyShowText ? (
              !copyTip ? (
                <TextIcon theme={theme} className="copy" onClick={() => this.handleCopy(url)}>
                  <span className="text">{copyText || _l('复制')}</span>
                </TextIcon>
              ) : (
                <Tooltip placement="bottom" title={copyTip}>
                  <TextIcon theme={theme} className="copy" onClick={() => this.handleCopy(url)}>
                    <span className="text">{copyText || _l('复制')}</span>
                  </TextIcon>
                </Tooltip>
              )
            ) : (
              <Tooltip placement="bottom" title={_l('复制链接')}>
                <Icon theme={theme} className="copy" onClick={() => this.handleCopy(url)}>
                  <MingIcon icon="content-copy" />
                </Icon>
              </Tooltip>
            )}
            {qrVisible && (
              <Popover
                classNames={{ root: 'qrHoverPanel' }}
                placement="bottomRight"
                align={{
                  overflow: { adjustX: true, adjustY: true },
                }}
                content={
                  <React.Fragment>
                    <img src={qrurl} />
                    <p className="colorPrimary pBottom8">
                      <span
                        className="Hand"
                        onClick={() => {
                          saveAs(qrurlDownload, 'qrcode.jpg');
                        }}
                      >
                        {_l('点击下载')}
                      </span>
                    </p>
                  </React.Fragment>
                }
              >
                {showCompletely.qr ? (
                  <SeparateDisplayButton theme={theme} style={showCompletely.style}>
                    <MingIcon icon="qr_code" className="Font22 LineHeight36" style={showCompletely.iconStyle} />
                    <span className="text">{_l('二维码')}</span>
                  </SeparateDisplayButton>
                ) : (
                  <Icon theme={theme} className="Hand qrCode">
                    <MingIcon icon="qr_code" className="Font22 LineHeight36" />
                  </Icon>
                )}
              </Popover>
            )}

            {allowSendToChat && !md.global.SysSettings.forbidSuites.includes('6') && (
              <Tooltip placement="bottom" title={_l('发消息')}>
                <Icon
                  style={chatVisible ? { borderColor: 'var(--color-primary)' } : {}}
                  theme={theme}
                  onClick={() => {
                    this.setState({ chatVisible: !chatVisible });
                  }}
                >
                  <MingIcon
                    style={chatVisible ? { color: 'var(--color-primary)' } : { color: 'var(--color-warning)' }}
                    icon={chatVisible ? 'arrow-up-border' : 'replyto'}
                  />
                </Icon>
              </Tooltip>
            )}
          </div>
        </div>
        {chatVisible && <SendToChat card={chatCard} url={url} onClose={() => this.setState({ chatVisible: false })} />}
      </Fragment>
    );
  }
}
