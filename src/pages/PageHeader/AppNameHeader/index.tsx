import React, { Component } from 'react';
import api from 'api/homeApp';
import { SvgIcon } from 'ming-ui';
import { navigateTo } from '../../../router/navigateTo';
import './index.less';

export interface AppNameHeaderState {
  appId: string;
  data: HapApi.MD.Web.Ajax.ResultModel.App.GetDto | null;
  icon: string;
  name: string | undefined;
  iconColor: string | undefined;
  iconUrl?: string | undefined;
}

interface AppNameHeaderProps {
  match: { params: { apkId: string } };
}

export default class AppNameHeader extends Component<AppNameHeaderProps, AppNameHeaderState> {
  private appRequestId = 0;

  constructor(props: AppNameHeaderProps) {
    super(props);
    this.state = {
      appId: '',
      data: null,
      icon: '',
      name: '',
      iconColor: '',
    };
  }

  override componentDidMount() {
    this.loadApp(this.props.match.params.apkId);
  }

  override componentDidUpdate(prevProps: AppNameHeaderProps) {
    const { apkId } = this.props.match.params;
    if (apkId !== prevProps.match.params.apkId) {
      this.setState({ data: null, iconUrl: undefined, name: '', iconColor: '' });
      this.loadApp(apkId);
    }
  }

  override componentWillUnmount() {
    this.appRequestId++;
  }

  private loadApp(appId: string) {
    const requestId = ++this.appRequestId;
    api.getApp({ appId }, { silent: true }).then(
      data => {
        if (requestId !== this.appRequestId) return;

        this.setState({
          data,
          iconUrl: data.iconUrl,
          name: data.name,
          iconColor: data.iconColor,
        });
      },
      () => {},
    );
  }

  override render() {
    const { iconUrl, name, iconColor } = this.state;
    return (
      <div className="appNameHeaderBox">
        {this.state.data && (
          <React.Fragment>
            <div className="appIconWrap">
              <span
                className="appIconWrapIcon"
                style={{
                  backgroundColor: iconColor,
                }}
                onClick={() => {
                  navigateTo(`/app/${this.props.match.params.apkId}`);
                }}
              >
                <SvgIcon url={iconUrl} fill="var(--color-white)" size={24} />
              </span>
            </div>
            <div
              className="appName textPrimary Font16 Hand"
              onClick={() => {
                navigateTo(`/app/${this.props.match.params.apkId}`);
              }}
            >
              {name}
            </div>
          </React.Fragment>
        )}
      </div>
    );
  }
}
