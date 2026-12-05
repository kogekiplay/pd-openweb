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

const { code, state, url, p, pc_slide = '', ...otherParam } = getRequest();
const isPcSlide = pc_slide.includes('true');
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
        } else {
          login();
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

    function onFail(err: unknown) {
      window.alert(JSON.stringify(err));
    }

    ajax.post({
      url: __api_server__.main + 'Login/GetDingDingCorpInfo',
      data: {
        projectId,
      },
      async: true,
      decodeData: decodeSsoProviderInfo,
      success: result => {
        const { corpId, state, clientWorkingPattern } = result.data;

        if (corpId) {
          dd.ready(function () {
            dd.runtime.permission.requestAuthCode({
              corpId: corpId,
              onSuccess: function (result: { code: string }) {
                const { code } = result;
                const dingdingLoginUrl = pathCompletion(
                  `/auth/workdd?state=${state}&url=${newUrl ? encodeURIComponent(newUrl) : ''}&code=${code}&pc_slide=${pc_slide}`,
                );

                if (dd.pc && !isPcSlide) {
                  if (clientWorkingPattern === 1) {
                    document.body.innerText = '已在默认浏览器打开';
                    window.open(dingdingLoginUrl);
                    window.close();
                    dd.biz.navigation.quit({ message: '' });
                  } else {
                    location.replace(dingdingLoginUrl);
                  }
                } else {
                  location.replace(dingdingLoginUrl);
                }
              },
              onFail: onFail,
            });
          });
          dd.error(function (error: unknown) {
            onFail(error);
          });
        } else {
          login();
        }
      },
      error: login,
    });
  }
}
