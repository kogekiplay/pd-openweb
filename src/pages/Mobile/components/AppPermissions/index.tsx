import React from 'react';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import homeAppApi from 'src/api/homeApp';
import FixedPage from 'src/pages/Mobile/App/FixedPage';
import { APP_ROLE_TYPE } from 'src/pages/worksheet/constants/enum.js';
import { getAppLangDetail } from 'src/utils/app';
import retryableComponent from 'src/utils/retryableComponent';

export const AppPermissionsInfo = retryableComponent(() => import('./AppPermissionsInfo'));

export interface PermissionRoute {
  path: string;
  params: { appId: string; groupId: string; worksheetId: string };
}

const routeKey = ({ path, params: { appId, groupId, worksheetId } }: PermissionRoute) =>
  JSON.stringify([path, appId, groupId, worksheetId]);

const appPermissions = Component => {
  class AppPermissions extends React.Component<any, any> {
    requestId = 0;

    constructor(props) {
      super(props);
      this.state = {
        loading: true,
        appStatus: 1,
        fixedData: {},
        routeKey: routeKey(props.match),
      };
    }
    getLoadedAppDetail = (appId: string) => {
      const { appDetail = {}, match = {} } = this.props;
      const { detail = {}, status } = appDetail;
      const { path = '' } = match;

      if (
        status === 1 &&
        path.includes('/mobile/app') &&
        location.href.includes('mobile/app') &&
        _.get(detail, 'appNaviStyle') === 2 &&
        String(_.get(detail, 'id')) === String(appId)
      ) {
        return detail;
      }
    };
    useLoadedAppDetail = (appId: string, data) => {
      const { fixAccount, fixRemark, fixed, webMobileDisplay, permissionType, appDisplay } = data;
      const isAuthorityApp = permissionType >= APP_ROLE_TYPE.ADMIN_ROLE;

      window[`timeZone_${appId}`] = data.timeZone;
      window.appInfo = data;
      this.setState({
        loading: false,
        appStatus: 1,
        fixedData: {
          fixAccount,
          fixRemark,
          fixed: fixed && !isAuthorityApp,
          webMobileDisplay,
          appDisplay,
        },
      });
    };
    override componentDidMount() {
      this.loadPermissions();
    }

    override componentDidUpdate(previous: Readonly<{ match: PermissionRoute }>) {
      if (routeKey(previous.match) !== routeKey(this.props['match'])) this.loadPermissions();
    }

    override componentWillUnmount() {
      this.requestId++;
    }

    loadPermissions() {
      const { params, path }: PermissionRoute = this.props['match'];
      const key = routeKey({ params, path });
      const requestId = ++this.requestId;
      const isCurrent = () => requestId === this.requestId && key === routeKey(this.props['match']);
      this.setState({ loading: true, appStatus: 1, fixedData: {}, routeKey: key });
      const { appId } = params;

      if (['undefined', 'null'].includes(appId) || _.get(window, 'shareState.shareId')) {
        this.setState({ loading: false });
        return;
      }

      const loadedAppDetail = this.getLoadedAppDetail(appId);

      if (loadedAppDetail) {
        this.useLoadedAppDetail(appId, loadedAppDetail);
        return;
      }

      if (path.includes('recordList')) {
        homeAppApi
          .getPageInfo({
            appId,
            id: params.worksheetId,
            sectionId: params.groupId,
          })
          .then(data => {
            if (!isCurrent()) return;
            const { wsType } = data;

            if (wsType === 1) {
              window.mobileNavigateTo(
                `/mobile/customPage/${appId}/${params.groupId}/${params.worksheetId}${location.search}`,
                true,
              );
            }

            if (wsType === 3) {
              window.mobileNavigateTo(
                `/mobile/chatbot/${appId}/${params.groupId}/${params.worksheetId}${location.search}`,
                true,
              );
            }
          })
          .catch(() => {});
      }

      homeAppApi
        .checkApp(
          {
            appId,
          },
          {
            silent: true,
          },
        )
        .then(status => {
          if (!isCurrent()) return undefined;
          this.setState({ appStatus: status });
          return this.getApp(appId, isCurrent);
        })
        .catch(error => {
          if (isCurrent()) this.setState({ appStatus: error.errorCode, loading: false });
        });
    }
    getApp = (appId: string, isCurrent: () => boolean) => {
      return homeAppApi
        .getApp({
          appId,
          getLang: true,
        })
        .then(data => {
          if (!isCurrent()) return undefined;
          const { fixAccount, fixRemark, fixed, webMobileDisplay, permissionType, appDisplay } = data;
          const isAuthorityApp = permissionType >= APP_ROLE_TYPE.ADMIN_ROLE;
          window[`timeZone_${appId}`] = data.timeZone;
          window.appInfo = data;
          this.setState({
            fixedData: {
              fixAccount,
              fixRemark,
              fixed: fixed && !isAuthorityApp,
              webMobileDisplay,
              appDisplay,
            },
          });
          return getAppLangDetail(data).then(() => {
            if (isCurrent()) this.setState({ loading: false });
          });
        });
    };
    override render() {
      const { params } = this.props['match'];
      const { loading, appStatus, fixedData } = this.state;
      const isNoPublish = window.isMingDaoApp ? fixedData.appDisplay : fixedData.webMobileDisplay;

      if (loading || this.state['routeKey'] !== routeKey(this.props['match'])) {
        return (
          <div className="flexRow justifyContentCenter alignItemsCenter h100">
            <SpinLoading color="primary" />
          </div>
        );
      }

      if (fixedData.fixed || isNoPublish) {
        const { fixAccount, fixRemark } = fixedData;
        return <FixedPage fixAccount={fixAccount} fixRemark={fixRemark} isNoPublish={isNoPublish} />;
      }

      if (appStatus !== 1) {
        return <AppPermissionsInfo appId={params.appId} appStatus={appStatus} />;
      }

      return <Component {...this.props} />;
    }
  }
  return AppPermissions;
};

const run = () => {
  return Component => appPermissions(Component);
};

export default run();
