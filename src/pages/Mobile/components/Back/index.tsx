import { Component } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getRequest } from 'src/utils/common';

const Content = styled.div`
  display: flex;
  color: var(--color-primary-text);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background-color: var(--color-background-card);
  border: 1px solid var(--color-border-secondary);
  position: fixed;
  right: calc(20px + env(safe-area-inset-right, 0px));
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  z-index: 99;
  box-shadow: var(--shadow-lg);
  &.low {
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
  .icon {
    font-size: 22px;
    margin-top: -2px;
  }
  &.backBtn {
    padding-bottom: max(0px, calc(env(safe-area-inset-bottom, 0px) - var(--space-5)));
  }
`;

interface BackProps {
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  className?: string;
  style?: Omit<React.CSSProperties, 'position'> & { position?: string };
  filterWxWork?: boolean;
  icon?: string;
}

export default class Back extends Component<BackProps> {
  constructor(props: BackProps) {
    super(props);
  }
  renderContent() {
    const { onClick, className, style, icon } = this.props;

    return (
      <Content
        className={cx('flexRow alignItemsCenter justifyContentCenter card', className)}
        style={style as React.CSSProperties}
        onClick={onClick}
      >
        <Icon icon={icon ? icon : 'back'} />
      </Content>
    );
  }
  override render() {
    const { pc_slide = '' } = getRequest();

    // 钉钉、企微、飞书客户端内在侧边栏打开记录详情时，显示返回按钮
    if (
      (window.isDingTalk || window.isWxWork || window.isFeiShu) &&
      (pc_slide!.includes('true') || sessionStorage.getItem('dingtalk_pc_slide'))
    ) {
      return this.renderContent();
    }

    return null;
  }
}
