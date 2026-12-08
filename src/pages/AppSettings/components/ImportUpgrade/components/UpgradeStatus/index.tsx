import { Component, Fragment } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, Skeleton, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import UpgradeContent from 'src/components/UpgradeContent';
import CommonUserHandle from 'src/pages/PageHeader/components/CommonUserHandle';
import HomepageIcon from 'src/pages/PageHeader/components/HomepageIcon';
import MyProcessEntry from 'src/pages/PageHeader/components/MyProcessEntry';

declare module 'src/components/UpgradeContent' {
  // The upgrade UI treats an omitted isMobile flag as desktop.
  export default function UpgradeContent<Props extends { appPkg: unknown }>(
    props: Props & { showLeftSkeleton?: boolean; isMobile?: boolean },
  ): import('react').JSX.Element;
}

const Wrap = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--color-background-primary);
  z-index: 1000;
  overflow: auto;
  .homepageIconWrap {
    isplay: flex;
    align-items: center;
    padding: var(--space-2);
    background: var(--color-overlay-ink-10);
    border-radius: var(--radius-md);
    margin: 0 5px 0 10px;
    cursor: pointer;
    width: max-content;
  }
  .appDetailWrap {
    position: relative;
    display: flex;
    height: 100%;
    align-items: center;
  }
  .appIconAndName {
    display: flex;
    height: 100%;
    align-items: center;
    cursor: pointer;
    color: var(--color-white);
  }
  .appIconWrap {
    idth: 30px;
    height: 30px;
    border-radius: var(--radius-sm);
    flex-shrink: 0;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .appName {
    font-size: var(--font-xl);
    margin: 0 2px 0 6px;
  }
  .isUpgrade {
    border-radius: var(--radius-pill);
    color: var(--color-white);
    line-height: 22px;
    box-sizing: border-box;
    white-space: nowrap;
    font-weight: bold;
    padding: 0 10px;
    font-size: var(--font-xs);
    margin-left: 5px;
    background: var(--color-success-solid);
  }
  .count {
    color: var(--color-white);
    border-radius: var(--radius-pill);
    min-width: 20px;
    height: 20px;
    /* 徽标底用实心档：白字压 --color-error 只有 3.68，而徽标是 12px 白字、要 4.5；换成 --color-error-solid 后 5.62。
       这一档明暗同值 —— 文字档暗色下是浅粉，当背景用方向正好反了（实测白字只剩 2.15）。 */
    background-color: var(--color-error-solid);
    width: auto;
    padding: 0 6px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .commonUserHandleWrap {
    display: flex;
    height: 100%;
    align-items: center;
    position: relative;
    flex-shrink: 0;
    padding: 0 var(--space-5) 0 0;
  }
  .appPkgHeaderSearch,
  .workflowHelpIconWrap {
    width: 27px;
    height: 27px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
  }
  .appPkgHeaderSearch {
    cursor: pointer;
  }
  .workflowHelpIconWrap {
    margin-left: 15px;
  }
  .appPkgHeaderWrap .commonUserHandleWrap .appPkgHeaderSearch .icon,
  .appPkgHeaderWrap .commonUserHandleWrap .workflowHelpIconWrap .icon {
    color: var(--color-white);
  }
  &.commonWrap {
    .appPkgHeaderWrap {
      height: 50px;
      display: flex;
      align-items: center;
      height: 50px;
      justify-content: space-between;
      box-shadow: var(--shadow-md);
    }
    .appName {
      margin: 0 2px;
      font-size: 15px;
      font-weight: bold;
      max-width: 200px;
    }
  }
  &.leftWrap {
    .appPkgHeaderWrap {
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .loadingSkeleton {
      opacity: 0.8;
      background-color: transparent;
    }
    .commonUserHandleWrap {
      height: 50px;
      justify-content: space-around;
      padding: 10px;
      width: 100%;
      box-sizing: border-box;
    }
  }
`;

export interface UpgradeStatusState {
  indexSideVisible?: boolean | undefined;
}

export default class UpgradeStatus extends Component<any, UpgradeStatusState> {
  declare timer: NodeJS.Timeout | undefined;

  constructor(props: any) {
    super(props);
    this.state = {};
  }
  changeIndexVisible = (visible = true) => {
    this.timer = setTimeout(() => {
      if (window.disabledSideButton) return;
      this.setState({ indexSideVisible: visible });
    }, 100);
  };

  renderHomepageIconWrap = () => {
    return (
      <div
        className="homepageIconWrap"
        onClick={() => {
          window.disabledSideButton = false;
          this.changeIndexVisible();
        }}
        onMouseEnter={this.changeIndexVisible as unknown as React.MouseEventHandler<HTMLDivElement>}
        onMouseLeave={() => {
          window.disabledSideButton = false;
          clearTimeout(this.timer);
        }}
      >
        <HomepageIcon />
      </div>
    );
  };
  renderAppDetailWrap = ({
    themeType,
    iconUrl,
    pcNaviStyle,
    name,
    description,
    iconColor,
  }: {
    name?: string;
    [key: string]: any;
  }) => {
    return (
      <Fragment>
        <div className={cx('appDetailWrap pointer overflowHidden')}>
          <div className="appIconAndName pointer overflow_ellipsis">
            <div className="appIconWrap">
              <SvgIcon
                url={iconUrl}
                fill={['black', 'light'].includes(themeType) ? iconColor : 'var(--color-white)'}
                size={pcNaviStyle === 1 ? 28 : 24}
              />
            </div>
            <span className="appName overflow_ellipsis">{name}</span>
          </div>
        </div>
        <div className="isUpgrade">{_l('升级中')}</div>
        {description && (
          <Tooltip title={pcNaviStyle === 1 ? '' : _l('应用说明')}>
            <Icon className="appIntroIcon pointer Font16 mLeft5" icon="info" />
          </Tooltip>
        )}
      </Fragment>
    );
  };

  renderAppInfoWrap = () => {
    const { appPkg = {} } = this.props;
    const { pcNaviStyle, appStatus } = appPkg;

    if (pcNaviStyle === 1) {
      const renderContent = ({ count, waitingExamine }: any, onClick: any) => {
        if (appStatus === 4) {
          return (
            <div className="flexRow alignItemsCenter pointer backlogWrap" style={{ color: 'var(--color-white)' }}></div>
          );
        }

        return (
          <div
            className="flexRow alignItemsCenter pointer backlogWrap"
            style={{ color: 'var(--color-white)' }}
            onClick={onClick}
          >
            <Icon icon="task_alt" className="Font18" />
            <div className="mLeft5 mRight5 bold">{_l('待办')}</div>
            {!!count && <div className="count">{count}</div>}
            {!!waitingExamine && !count && <div className="weakCount"></div>}
          </div>
        );
      };

      return (
        <div className="appInfoWrap flexColumn pLeft10 pRight10 mBottom8">
          <div className="flexRow alignItemsCenter pTop10">
            <div className="flex">{this.renderHomepageIconWrap()}</div>
            <MyProcessEntry type="appPkg" renderContent={renderContent} />
          </div>
          <div className="flexRow alignItemsCenter pTop10 Relative">{this.renderAppDetailWrap(appPkg)}</div>
        </div>
      );
    } else {
      return (
        <div className="appInfoWrap flexRow alignItemsCenter">
          {this.renderHomepageIconWrap()}
          {this.renderAppDetailWrap(appPkg)}
        </div>
      );
    }
  };

  renderHeader = () => {
    const { appPkg } = this.props;
    const { pcNaviStyle, themeType, navColor } = appPkg;

    return (
      <div
        className={cx('appPkgHeaderWrap', themeType)}
        style={{
          backgroundColor: navColor,
          width: pcNaviStyle === 1 ? 240 : undefined,
        }}
      >
        {this.renderAppInfoWrap()}
        {pcNaviStyle === 1 && (
          <div className="LeftAppGroupWrap w100 flex">
            <Skeleton active={false} />
          </div>
        )}
        <CommonUserHandle type="appPkg" {...appPkg} />
      </div>
    );
  };

  override render() {
    const { appPkg } = this.props;
    const { pcNaviStyle } = appPkg;

    if (pcNaviStyle === 1) {
      return (
        <Wrap className="leftWrap flexRow">
          {this.renderHeader()}
          <div className="flex" style={{ background: 'var(--color-background-secondary)' }}>
            <UpgradeContent appPkg={appPkg} showLeftSkeleton={false} />
          </div>
        </Wrap>
      );
    }

    return (
      <Wrap className="flexColumn commonWrap">
        {this.renderHeader()}
        <UpgradeContent appPkg={appPkg} />
      </Wrap>
    );
  }
}
