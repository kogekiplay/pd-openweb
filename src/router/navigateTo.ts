import _ from 'lodash';
import login from 'src/api/login';
import { browserIsMobile, getPathWithoutSubPath, pathCompletion } from 'src/utils/common';
import { confirmNavigation } from './NavigationPrompt';

export function redirect(url, navigate = toUrl => (location.href = toUrl)) {
  if (getPathWithoutSubPath(url).split(/(?=[?#])/)[0] === '/app/my') {
    const latestGroup = safeParse(localStorage.getItem(`latest_group_${md.global.Account.accountId}`));

    if (!_.isEmpty(latestGroup)) {
      navigate(`/app/my/group/${latestGroup.projectId}/${latestGroup.groupType}/${latestGroup.groupId}`);
      return true;
    }
  }
  return undefined;
}

/** 跳转到 url */
export function navigateTo(url, isReplace = false, noRedirect = false) {
  if (!window.redirected) {
    window.redirected = true;
  }

  if (!noRedirect) {
    if (redirect(url, navigateTo)) {
      return;
    }
  }

  url = pathCompletion(url, { hasDomain: false });

  if (url === location.href || url === location.pathname + location.search + location.hash) {
    return;
  }

  if (window.reactRouterHistory) {
    if (isReplace) {
      window.reactRouterHistory.replace(String(url.replace(location.origin, '')));
    } else {
      window.reactRouterHistory.push(String(url.replace(location.origin, '')));
    }
  } else if (confirmNavigation()) {
    if (isReplace) {
      window.location.replace(url);
    } else {
      window.location.assign(url);
    }
  }
}

/** 获取登录地址  */
const getLoginUrl = (redirectUrl?: string | undefined) => {
  if (redirectUrl) return redirectUrl;

  if (_.get(md, 'global.Account.isSSO') && _.get(md, 'global.SysSettings.enableSso')) {
    return browserIsMobile() ? _.get(md, 'global.SysSettings.ssoAppUrl') : _.get(md, 'global.SysSettings.ssoWebUrl');
  }

  return '';
};

/** 跳转到 登录页 */
let pendingCheckLogin: string | NodeJS.Timeout | undefined;
let loadingLoginFailDialog = false;

/* 参数类型必须显式写：「解构 + = {} 默认值」只会把带默认值的 needReturnUrl 推进参数类型，
   needSecondCheck / redirectUrl 被整个丢掉，于是全仓传这两个选项的调用点都报「不是已知属性」——
   可函数体里明明读了它们。 */
export function navigateToLogin({
  needSecondCheck,
  needReturnUrl = true,
  redirectUrl,
}: { needSecondCheck?: boolean; needReturnUrl?: boolean; redirectUrl?: string } = {}) {
  const handleNavigate = (newTab = false) => {
    const link = needReturnUrl ? `?ReturnUrl=${encodeURIComponent(location.href)}` : ``;
    let isSubDomain = true;

    //if (!_.includes(['meihua.mingdao.com', 'www.mingdao.com'], host)) {
    //  isSubDomain = project.checkSubDomain({ host }, { ajaxOptions: { sync: true } });
    //}

    let loginUrl = getLoginUrl(redirectUrl);

    const url = loginUrl
      ? loginUrl
      : isSubDomain
        ? pathCompletion(`/network${link}`, { hasDomain: false })
        : pathCompletion(`/login${link}`, { hasDomain: false });

    if (newTab) {
      window.open(url + '#autoClose=true');
    } else {
      location.href = url;
      window.isWaiting = true;
    }
  };

  const checkLogin = isDialogClick => {
    login.checkLogin().then(isLogin => {
      const isNewTab =
        !!$('.workSheetNewRecord').length || !!$('.workSheetRecordInfo').length || !!$('.customWidgetContainer').length;

      if (!isLogin) {
        const isExecute =
          browserIsMobile() ||
          _.get(md, 'global.SysSettings.sessionExpireRedirectType') === 2 ||
          window.isMDClient ||
          window.isDingTalk ||
          window.isWxWork ||
          window.isWeLink ||
          window.isFeiShu ||
          window.isWeiXin;

        if (isDialogClick) {
          handleNavigate(isNewTab);
          return;
        }

        if (window.allowNotLogin) return;

        isExecute ? handleNavigate() : loginFailDialog();
      } else if (!isNewTab) {
        location.reload();
      }

      pendingCheckLogin = '';
    });
  };

  const loginFailDialog = async () => {
    const hasDialog = () => document.getElementsByClassName('loginFailDialog').length > 0;
    if (loadingLoginFailDialog || hasDialog()) return;

    loadingLoginFailDialog = true;
    try {
      const { default: Dialog } = await import(/* webpackChunkName: "conditional-dialog" */ 'ming-ui/components/Dialog');
      if (window.allowNotLogin || window.isWaiting || hasDialog()) return;
      Dialog.confirm({
        className: 'loginFailDialog',
        title: _l('登录已失效'),
        description: _l('重新登录以继续使用'),
        width: 360,
        onlyClose: true,
        closable: false,
        removeCancelBtn: true,
        buttonType: 'ghostgray',
        okText: _l('登录'),
        onOk: () => checkLogin(true),
      });
    } catch {
      alert(_l('加载失败，请重试'), 2);
    } finally {
      loadingLoginFailDialog = false;
    }
  };

  if (needSecondCheck) {
    if (pendingCheckLogin) return;

    pendingCheckLogin = setTimeout(checkLogin, 2000);
  } else {
    handleNavigate();
  }
}

/** 跳转到 登出页 */
export function navigateToLogout() {
  location.href = pathCompletion(`/logout?ReturnUrl=${encodeURIComponent(getLoginUrl() || location.href)}`);
}
