type AppIdentity = { appId?: string; projectId?: string; type?: string | number };
type AppGroup = { apps: AppIdentity[]; projectId?: string };
type AppData = { top: AppIdentity[]; account: AppGroup; projects: AppGroup[] };

import { Component, Fragment } from 'react';
import api from 'api/application';
import _ from 'lodash';
import { func } from 'prop-types';
import { Dialog, Icon, LoadDiv } from 'ming-ui';
import ThirdAppGroup from './ThirdAppGroup';
import './index.less';

export default class ThirdPartyApp extends Component<any, any> {
  private lifetime: object | undefined;
  private listRequest = 0;

  static override propTypes = {
    onCancel: func,
  };
  static defaultProps = {
    onCancel: _.noop,
  };
  override state: { data: Partial<AppData>; isLoading: boolean; hasError: boolean } = {
    data: {},
    isLoading: true,
    hasError: false,
  };
  override componentDidMount() {
    this.lifetime = {};
    void this.getData();
  }
  override componentWillUnmount() {
    this.lifetime = undefined;
    this.listRequest += 1;
  }
  getData = async () => {
    if (!this.lifetime) return;
    const request = ++this.listRequest;
    this.setState({ isLoading: true, hasError: false });

    try {
      const { data } = await api.getAccountApps();
      if (request === this.listRequest) this.setState({ data, isLoading: false });
    } catch {
      if (request === this.listRequest) this.setState({ isLoading: false, hasError: true });
    }
  };

  handleSetTopClick = async (isTop: boolean, para: AppIdentity) => {
    const lifetime = this.lifetime;
    if (!lifetime) return;
    const request = this.listRequest;
    try {
      const res = await api.updateAccountAppTop({ isTop, apps: [para] });
      if (res && lifetime === this.lifetime) void this.getData();
    } catch {
      if (lifetime === this.lifetime && request === this.listRequest) {
        this.setState({ isLoading: false, hasError: true });
      }
    }
  };

  renderApps = () => {
    const { data } = this.state;
    const { top: topData, account: personalData, projects: projectData } = data as AppData;
    const appsAmount = topData.length + personalData.apps.length + projectData.length;
    return !appsAmount ? (
      <div className="emptyWrap">
        <div className="emptyIconWrap">
          <Icon icon="sidebar_application_library" />
        </div>
        <div className="explain">{_l('暂无第三方应用')}</div>
      </div>
    ) : (
      <Fragment>
        {topData.length > 0 && (
          <ThirdAppGroup onSetTopClick={this.handleSetTopClick} data={{ type: 'top', apps: topData }} />
        )}
        {personalData.apps.length > 0 && (
          <ThirdAppGroup onSetTopClick={this.handleSetTopClick} data={{ type: 'account', apps: personalData.apps }} />
        )}
        {projectData &&
          projectData.map(project => (
            <ThirdAppGroup key={project.projectId} onSetTopClick={this.handleSetTopClick} data={project} />
          ))}
      </Fragment>
    );
  };

  override render() {
    const { onCancel } = this.props;
    const { isLoading, hasError } = this.state;
    return (
      <Dialog
        visible
        className="thirdAppDialog"
        title={
          <div className="thirdAppDialogHeader">
            <div className="dialogTitle">{_l('第三方应用')}</div>
          </div>
        }
        footer={null}
        onCancel={onCancel}
      >
        {isLoading ? (
          <LoadDiv className="mTop10" />
        ) : (
          <div className="thirdAppWrap">
            {hasError ? (
              <button type="button" className="Hand" onClick={this.getData}>
                {_l('加载失败，点击重试')}
              </button>
            ) : (
              this.renderApps()
            )}
          </div>
        )}
      </Dialog>
    );
  }
}
