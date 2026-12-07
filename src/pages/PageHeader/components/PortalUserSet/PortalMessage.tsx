import React, { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import styled from 'styled-components';
import * as actions from 'src/pages/chat/redux/actions';
import * as ajax from 'src/pages/chat/utils/ajax';
import * as socketEvent from 'src/pages/chat/utils/socketEvent.js';
import PortalMg from 'src/pages/Portal/PortalMg.jsx';
import type { RootState } from 'src/redux/types';
import type { AppDispatch } from 'src/redux/types';
import { getAppFeaturesVisible } from 'src/utils/common';
import './index.less';

const Wrap = styled.div`
  width: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  color: var(--color-white);
  margin-right: 15px;
  .unread {
    position: absolute;
    border-radius: var(--radius-pill);
    text-align: center;
    line-height: 12px;
    background-color: var(--color-background-primary);
    color: var(--color-primary-text);
    z-index: 1;
    left: 22px;
    top: 50%;
    padding: 1px 5px;
    transform: translate(0px, -100%);
    font-size: var(--font-xs);
    &.isMobile {
      background-color: var(--color-error-solid);
      color: var(--color-white);
    }
  }
  .isMobile {
    color: var(--color-text-tertiary);
  }
`;

// connect 包过、会收到 dispatch；socketEvent 里的函数用 .call(this) 调，要求 this.props.dispatch 存在
class PortalMessage extends Component<{ dispatch: AppDispatch; sessionList?: RootState['chat']['sessionList']; [key: string]: any }, any> {
  constructor(props: PortalMessage['props']) {
    super(props);
    this.state = {
      count: 0,
    };
  }
  override componentDidMount() {
    // 注册事件
    socketEvent.socketInitEvent.call(this);
    this.getChatCount();
  }

  override componentDidUpdate(prevProps: PortalMessage['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      const { sessionList = [] } = this.props;
      const count = ((Array.isArray(sessionList) ? sessionList : []).find((o: RootState['chat']['sessionList'][number]) => o.value === 'worksheet') || {}).count;
      const countProps = (
        (Array.isArray(prevProps.sessionList) ? prevProps.sessionList : []).find((o: RootState['chat']['sessionList'][number]) => o.value === 'worksheet') || {}
      ).count;

      if (count! > 0 && countProps !== count) {
        this.setState({
          count,
        });
      }
    }
  }
  getChatCount = () => {
    ajax
      .chatSessionList({
        pageIndex: 1,
        pageSize: 100,
      })
      .then((sessionList: RootState['chat']['sessionList']) => {
        const count = ((Array.isArray(sessionList) ? sessionList : []).find(o => o && o.value === 'worksheet') || {})
          .count;

        if (count! > 0) {
          this.setState({
            count,
          });
        }
      })
      .catch(() => {});
  };
  override render() {
    const { rp } = getAppFeaturesVisible();
    const { isMobile } = this.props;
    const { count = 0 } = this.state;
    return (
      <React.Fragment>
        <Wrap
          onClick={() => {
            this.setState(
              {
                count: 0,
              },
              () => {
                this.props.dispatch(
                  actions.setNewCurrentSession({
                    id: 'worksheet',
                    value: 'worksheet',
                    iconType: 'worksheet',
                  }),
                );
              },
            );
          }}
        >
          {count > 0 && <div className={cx('unread Hand', { isMobile })}>{count > 99 ? '99+' : count}</div>}
          <i className={cx('icon icon-notifications Font20 Hand', { textTertiary: isMobile })} onClick={() => {}}></i>
        </Wrap>
        <div id="chatPanel">{rp && <PortalMg />}</div>
      </React.Fragment>
    );
  }
}
export default connect((state: RootState) => {
  const { currentSession, visible, sessionList } = state.chat as RootState['chat'] & { visible?: boolean };
  return {
    currentSession,
    visible,
    sessionList,
  };
})(PortalMessage);
