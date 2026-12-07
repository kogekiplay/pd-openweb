import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import unauthorizedPic from 'src/components/UnusualContent/unauthorized.png';
import ByUser from '../ByUser';
import Overview from '../Overview';
import './index.less';

const NoAuthorWrap = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: var(--color-background-primary);
  .imgWrap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 130px;
    height: 130px;
    line-height: 130px;
    border-radius: 50%;
    text-align: center;
    background-color: var(--color-background-secondary);
    img {
      width: 100%;
    }
  }
  .explainText {
    margin: 30px 0 50px 0;
    font-size: 17px;
    color: var(--color-text-secondary);
  }
`;

const tabs = [
  { key: 1, label: _l('总览') },
  { key: 2, label: _l('按成员') },
];
export interface AppAnalyticsState {
  currentTab: number;
  isAuthority: boolean;
}

interface AppAnalyticsProps {
  match?: { params?: { projectId?: string | undefined; appId?: string | undefined } } | undefined;
  currentAppInfo?: { appId?: string; name?: string; iconColor?: string; iconUrl?: string } | undefined;
  projectId?: string | undefined;
  onCancel?: () => void;
}

export default class AppAnalytics extends Component<AppAnalyticsProps, AppAnalyticsState> {
  declare analysisEle: Overview | null | undefined;

  constructor(props: AppAnalyticsProps) {
    super(props);
    this.state = {
      currentTab: 1,
      isAuthority: true,
    };
  }
  override componentDidMount() {
    this.getData();
  }
  override componentDidUpdate() {
    if (this.state.currentTab === 1) {
      this.getData();
    }
  }

  getData = () => {
    const overview = this.analysisEle;
    if (!overview) return;
    overview.getAppAnalysisData()
      .then(([data1, data2]) => {
        if (this.analysisEle !== overview) return;
        const { list } = data1;
        const { workflow = {}, record = {}, app = {}, attachment = {} } = data2;

        if (data1.resultCode === 7 || data2.resultCode === 7) {
          this.setState({ isAuthority: false });
        } else {
          overview.updateChartData({ workflow, record, app, attachment });
          overview.updateAppOverviewData({ list });
        }
      })
      .catch(() => {});
  };
  override render() {
    const { projectId, appId } = _.get(this.props, 'match.params') || {};
    let { currentTab, isAuthority } = this.state;

    if (!isAuthority) {
      return (
        <NoAuthorWrap>
          <div className="imgWrap">
            <img src={unauthorizedPic} alt={_l('错误图片')} />
          </div>
          <div className="explainText">{_l('无权限访问')}</div>
        </NoAuthorWrap>
      );
    }

    return (
      <div className="appAnalyticsWrapper">
        <div className="appAnalyticsContent">
          <div className="appAnalytics flexColumn">
            <div className="tabs">
              {tabs.map(item => (
                <div
                  key={item.key}
                  className={cx('tabItem Hand', { currentTab: currentTab === item.key })}
                  onClick={() => {
                    this.setState({ currentTab: item.key });
                  }}
                >
                  {item.label}
                </div>
              ))}
            </div>
            <div className="flex">
              {currentTab === 1 && (
                <Overview appId={appId} projectId={projectId} ref={ele => { this.analysisEle = ele; }} />
              )}
              {currentTab === 2 && <ByUser appId={appId} projectId={projectId} />}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
