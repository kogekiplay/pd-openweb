import React from 'react';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import homeAppApi from 'src/api/homeApp';
import FixedPage from 'src/pages/Mobile/App/FixedPage';
import { APP_ROLE_TYPE } from 'src/pages/worksheet/constants/enum.js';
import { getAppLangDetail } from 'src/utils/app';
import retryableComponent from 'src/utils/retryableComponent';

export const AppPermissionsInfo = retryableComponent(() => import('./AppPermissionsInfo'));

const appPermissions = Component => {
  class AppPermissions extends React.Component<any, any> {
    constructor(props) {
      super(props);
      this.state = {
        loading: true,
        appStatus: 1,
        fixedData: {},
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
      const { params, path } = this.props.match;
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
          });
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
          this.getApp(appId);
          this.setState({ appStatus: status });
        })
        .catch(error => {
          this.setState({ appStatus: error.errorCode, loading: false });
        });
    }
    getApp = (appId: string) => {
      homeAppApi
        .getApp({
          appId,
          getLang: true,
        })
        .then(data => {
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
          getAppLangDetail(data).then(() => {
            this.setState({ loading: false });
          });
        });
    };
    override render() {
      const { params } = this.props.match;
      const { loading, appStatus, fixedData } = this.state;
      const isNoPublish = window.isMingDaoApp ? fixedData.appDisplay : fixedData.webMobileDisplay;

      if (loading) {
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
