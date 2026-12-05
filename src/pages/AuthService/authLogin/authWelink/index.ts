import { pathCompletion } from 'src/utils/common';
import { setPssId } from 'src/utils/pssId';
import {
  ajax,
  browserIsMobile,
  checkLogin,
  checkOriginUrl,
  getGlobalMeta,
  getRequest,
  getScript,
  login,
} from 'src/utils/sso';
import { decodeSsoAccountResult } from 'src/utils/ssoTypes';

const { url, p } = getRequest();
const isMobile = browserIsMobile();

if (checkLogin()) {
  const safeUrl = checkOriginUrl(url);

  if (safeUrl) {
    location.replace(safeUrl);
  } else {
    location.replace(pathCompletion(isMobile ? `/mobile` : `/app`));
  }
} else {
  const hosts = location.host.split('.');
  const projectId = p || hosts[0];
  getScript('https://open-doc.welink.huaweicloud.com/docs/jsapi/2.0.3/hwh5-cloudonline.js', () => {
    HWH5.getAuthCode()
      .then((data: { code: string }) => {
        ajax.post({
          url: __api_server__.main + 'Login/WelinkAppLoginByApp',
          data: {
            projectId,
            code: data.code,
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
      })
      .catch((error: unknown) => {
        console.log('获取异常', error);
      });
  });
}
