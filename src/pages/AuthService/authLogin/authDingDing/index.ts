import { pathCompletion } from 'src/utils/common';
import { setPssId } from 'src/utils/pssId';
import {
  addOtherParam,
  ajax,
  browserIsMobile,
  checkLogin,
  checkOriginUrl,
  formatOtherParam,
  getGlobalMeta,
  getRequest,
  login,
} from 'src/utils/sso';
import { decodeSsoAccountResult, decodeSsoProviderInfo } from 'src/utils/ssoTypes';

const { code, state, url, p, ...otherParam } = getRequest();
const isMobile = browserIsMobile();

if (code) {
  if (checkLogin()) {
    const safeUrl = checkOriginUrl(url);

    if (safeUrl) {
      location.replace(safeUrl);
    } else {
      location.replace(pathCompletion(isMobile ? `/mobile` : `/app`));
    }
  } else {
    ajax.post({
      url: __api_server__.main + 'Login/DingDingAppLogin',
      data: {
        code,
        state,
        type: 2,
      },
      async: true,
      decodeData: decodeSsoAccountResult,
      success: result => {
        const { accountResult, sessionId } = result.data;

        if (accountResult === 1) {
          getGlobalMeta()
            .then(() => {
              setPssId(sessionId);
              const safeUrl = checkOriginUrl(url);

              if (safeUrl) {
                location.replace(safeUrl);
              } else {
                location.replace(pathCompletion(isMobile ? `/mobile` : `/app`));
              }
            })
            .catch(login);
        }
      },
      error: login,
    });
  }
} else {
  const otherParamString = formatOtherParam(otherParam);
  const newUrl = addOtherParam(url, otherParamString);

  if (checkLogin()) {
    const safeUrl = checkOriginUrl(newUrl);

    if (safeUrl) {
      location.replace(safeUrl);
    } else {
      location.replace(pathCompletion(isMobile ? `/mobile` : `/app`));
    }
  } else {
    const hosts = location.host.split('.');
    const projectId = p || hosts[0];
    ajax.post({
      url: __api_server__.main + 'Login/GetDingDingCorpInfo',
      data: {
        projectId,
      },
      async: true,
      decodeData: decodeSsoProviderInfo,
      success: result => {
        const { clientId, state } = result.data;
        const defaultCallBackUrl = 'https://login.dingtalk.com/oauth2/auth';
        const redirect_uri = (encodeURIComponent as (value: string, legacyOptions: Record<string, boolean>) => string)(
          pathCompletion(`/auth/dingding?url=${newUrl ? encodeURIComponent(newUrl) : ''}`),
          {
            hasDomain: true,
            localHasDomain: true,
          },
        );
        location.replace(
          `${defaultCallBackUrl}?redirect_uri=${redirect_uri}&response_type=code&client_id=${clientId}&scope=openid&state=${state}&prompt=consent`,
        );
      },
      error: login,
    });
  }
}
