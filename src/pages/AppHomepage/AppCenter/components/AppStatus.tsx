import { Component } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { getAppStatusText } from 'src/pages/PageHeader/util';
import { browserIsMobile } from 'src/utils/common';

const AppStatus = styled.div`
  position: absolute;
  left: 50%;
  bottom: 0;
  border: 2px solid var(--color-background-primary);
  background-color: var(--color-background-inverse);
  border-radius: var(--radius-pill);
  color: var(--color-white);
  line-height: 20px;
  box-sizing: border-box;
  white-space: nowrap;
  padding: 0 10px;
  font-size: var(--font-xs);
  &.isOverdue {
    background: var(--color-background-disabled);
    color: var(--color-text-secondary);
  }
  &.fixed {
    background: var(--color-error-solid);
  }
  &.isUpgrade {
    background: var(--color-success-solid);
  }
  &.isNew {
    background-color: var(--color-background-inverse);
  }
  &.mobilePadding {
    padding: 0 var(--space-2);
  }
  &.isRecent {
    left: unset;
    bottom: -10px;
    padding: 0 6px;
  }
`;
export default class AppStatusComp extends Component<any, any> {
  static override propTypes = {};
  static defaultProps = {};
  override state = {};
  override render() {
    const { isGoodsStatus, isNew, fixed, isRecent, isUpgrade, className, appStatus } = this.props;
    const isMobile = browserIsMobile();
    const text = getAppStatusText({ isGoodsStatus, isNew, fixed, isUpgrade, appStatus });
    if (!text) return null;
    return (
      <AppStatus
        className={cx(`${className}`, {
          isOverdue: !isGoodsStatus,
          fixed: fixed || appStatus === 12,
          isUpgrade,
          mobilePadding: fixed && isMobile,
          isRecent,
        })}
      >
        {text}
      </AppStatus>
    );
  }
}
