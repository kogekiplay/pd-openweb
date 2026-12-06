import { Component, createElement } from 'react';
import type { ComponentType } from 'react';
import { shallowEqual, Provider } from 'react-redux';
import { Route, BrowserRouter as Router, Routes } from 'react-router';
import type { Location, NavigateFunction } from 'react-router';
import { Dialog, Modal } from 'antd-mobile';
import _ from 'lodash';
import store from 'src/redux/configureStore';
import genRouteComponent from 'src/router/genRouteComponent';
import { socketInit } from 'src/socket/mobileSocketInit';
import { getRequest, pathCompletion } from 'src/utils/common';
import { loadFormIntegrationSdk } from 'src/utils/platform/browser/formIntegrationSdk';
import withRouter from '../../router/withRouter';
import type { MobileFallbackProps } from './index';
import { PORTAL, ROUTE_CONFIG } from './config';

export interface MobileRuntimeProps {
  Fallback: ComponentType<MobileFallbackProps>;
}

interface MobileAppProps extends MobileRuntimeProps {
  location: Location;
  formatPortalHref?: typeof import('src/pages/Portal/util').formatPortalHref | undefined;
  history: { push: NavigateFunction; replace: NavigateFunction };
}

class App extends Component<MobileAppProps> {
  genRouteComponent = genRouteComponent();

  override componentDidMount() {
    this.switchPath(this.props.location);
    this.initPageEnv();
    this.initSession();
    this.clearNavWorksheetCache();
    this.registerMobileNavigateTo();
  }

  override componentDidUpdate(prevProps: MobileAppProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.location.pathname !== prevProps.location.pathname) {
        Dialog.clear();
        Modal.clear();
        this.switchPath(this.props.location);
      }
    }
  }

  switchPath(url: Location) {
    const { hash } = url;

    if (hash.includes('noredirect')) {
      sessionStorage.setItem('noredirect', 'true');
      return;
    } else if (sessionStorage.getItem('noredirect')) {
      return;
    }
  }

  initPageEnv() {
    socketInit();
    loadFormIntegrationSdk();
    document.body.classList.add('bgPrimary');
  }

  initSession() {
    sessionStorage.setItem('entryUrl', location.href);

    const { pc_slide = '' } = getRequest() ?? {};

    if (pc_slide?.includes('true')) {
      sessionStorage.setItem('dingtalk_pc_slide', 'true');
    }
  }

  clearNavWorksheetCache() {
    Object.keys(localStorage).forEach(key => {
      if (key.indexOf('currentNavWorksheetInfo') > -1) {
        localStorage.removeItem(key);
      }
    });
  }

  registerMobileNavigateTo() {
    window.mobileNavigateTo = (url, isReplace) => {
      const path = pathCompletion(url, {
        hasDomain: false,
      });

      const target = window.isPublicApp && !new URL('http://z.z' + path).hash
        ? path + '#publicapp' + window.publicAppAuthorization
        : path;

      if (isReplace) {
        this.props.history.replace(target);
      } else {
        this.props.history.push(target);
      }
    };
  }

  override render() {
    const { Fallback, formatPortalHref } = this.props;
    const isPortal = !!md.global.Account.isPortal;
    const ROUTER = isPortal ? _.pick(ROUTE_CONFIG, PORTAL) : ROUTE_CONFIG;
    return createElement(
      Routes,
      null,
      this.genRouteComponent(ROUTER, formatPortalHref),
      createElement(Route, { path: '*', element: createElement(Fallback, { isPortal }) }),
    );
  }
}

export default async function loadMobileRuntime() {
  const RoutedApp = withRouter(App);
  const [portal, legal] = await Promise.all([
    md.global.Account.isPortal && import('src/pages/Portal/util'),
    md.global.SysSettings.enableDeclareConfirm && import('./components/DeclareConfirm'),
  ]);
  const Content = legal ? legal.default(RoutedApp) : RoutedApp;
  const formatPortalHref = portal ? portal.formatPortalHref : undefined;
  return {
    default: ({ Fallback }: MobileRuntimeProps) => {
      const app = createElement(Content, { Fallback, formatPortalHref });
      return createElement(Provider, { store, children: createElement(Router, null, app) });
    },
  };
}
