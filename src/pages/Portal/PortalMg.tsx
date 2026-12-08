import React, { Component, lazy, Suspense } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import 'src/pages/chat/containers/ChatPanel/index.less';
import * as actions from 'src/pages/chat/redux/actions';
import * as socket from 'src/pages/chat/utils/socket';
import type { RootState } from 'src/redux/types';
import { browserIsMobile } from 'src/utils/common';

const Inbox = lazy(() => import('src/pages/chat/components/Inbox/components/Inbox'));

const Wrap = styled.div`
  .back {
    height: 50px;
    line-height: 50px;
  }
  .ChatPanel-inbox-portalCon.isM {
    height: calc(100% - 50px);
  }
`;
const ClickAwayable = ClickAway;
let PortalMg = class PortalMg extends Component<{
  dispatch?: (action: ReturnType<typeof actions.setNewCurrentSession>) => void;
  [key: string]: any;
}, { loading: boolean; isError: boolean }> {
  constructor(props: PortalMg['props']) {
    super(props);
    this.state = {
      loading: false,
      isError: false,
    };
  }

  handleClosePanel = () => {
    const { currentSession } = this.props;

    if (currentSession.value) {
      this.props.dispatch!(actions.setNewCurrentSession({}));
      socket.Contact.recordAction({
        id: '',
      });
      socket.Contact.clearAllUnread();
    }
  };
  handleClickAway = (e: Node | React.MouseEvent) => {
    this.handleClosePanel();
    (e as React.MouseEvent).stopPropagation && (e as React.MouseEvent).stopPropagation();
  };

  override render() {
    const { currentSession } = this.props;
    const exceptions = [
      '.dialogScroll',
      '.ant-modal',
      '.mdModal',
      '.ChatPanel-Trigger',
      '.attachmentsPreview',
      '.mui-dialog-container',
      '.confirm',
      '.PositionContainer-wrapper',
      '.groupSettingAvatarSelect',
      '.ui-timepicker-list',
      '.selectUserBox',
      '.warpDatePicker',
      '.dropdownTrigger',
      '.rc-trigger-popup',
      '.workflowStepListWrap',
      '.ant-select-dropdown',
      '.ant-cascader-menus',
      '.InboxFilterWrapper',
      '.ant-picker-dropdown',
    ];
    return (
      <ClickAwayable
        onClickAwayExceptions={exceptions}
        onClickAway={this.handleClickAway.bind(this)}
        className={cx('ChatPanel-wrapper ChatPanel-position tipBoxShadow portalChatPanel', {
          'ChatPanel-close': _.isEmpty(currentSession),
          'ChatPanel-small': window.innerHeight < 700,
          'ChatPanel-big': window.innerHeight > 2000,
          isMobile: browserIsMobile(),
        })}
      >
        {currentSession.iconType ? (
          <Wrap
            className={cx('ChatPanel ChatPanel-inbox ChatPanel-active', {
              flexColumn: md.global.Account.isPortal && browserIsMobile(),
            })}
          >
            {md.global.Account.isPortal && browserIsMobile() ? (
              <React.Fragment>
                <span
                  className="Font17 Hand InlineBlock back pLeft16"
                  onClick={e => {
                    this.handleClickAway(e);
                  }}
                >
                  <Icon icon="backspace mRight8 textTertiary" />
                  {_l('消息')}
                </span>
              </React.Fragment>
            ) : (
              <Icon
                icon="close"
                onClick={e => {
                  this.handleClickAway(e);
                }}
                className="ChatPanel-inbox-close colorPrimary"
              />
            )}
            <div
              className={cx('ChatPanel-inbox-portalCon', {
                isM: browserIsMobile(),
              })}
            >
              <Suspense fallback={null}>
                <Inbox inboxType={currentSession.iconType} count={currentSession.count} />
              </Suspense>
            </div>
          </Wrap>
        ) : (
          ''
        )}
      </ClickAwayable>
    );
  }
};
PortalMg = connect((state: RootState) => {
  const { currentSession, currentSessionList, visible } = state.chat as RootState['chat'] & { visible?: boolean };
  return {
    currentSession,
    currentSessionList,
    visible,
  };
})(PortalMg as React.ComponentType<Record<string, ApiPayload>>) as unknown as typeof PortalMg;
export default PortalMg;
