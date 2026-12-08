import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv, SvgIcon } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import sheetApi from 'src/api/worksheet';
import { SHARE_STATE, ShareState, VerificationPass } from 'worksheet/components/ShareState';
import preall from 'src/common/preall';
import AntdThemeProvider from 'src/common/providers/theme/AntdThemeProvider';
import { applyAppTheme, resetToPlatformTheme } from 'src/common/theme/applyThemeVars';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import globalEvents from 'src/router/globalEvents';
import { getTranslateInfo, shareGetAppLangDetail } from 'src/utils/app';
import { getRequest } from 'src/utils/common';
import ViewSahre from './ViewSahre';

const Wrap = styled.div`
  .header {
    height: 44px;
    padding: 0 var(--space-6);
    box-shadow: var(--shadow-sm);
    justify-content: space-between;
    background-color: var(--color-background-primary);
    z-index: 1;
  }
  .header,
  .SingleViewHeader {
    .svgWrap {
      width: 26px;
      height: 26px;
      border-radius: var(--radius-sm);
    }
  }
  .SingleViewHeader {
    height: 44px;
    padding: 0 var(--space-6);
    background-color: var(--color-background-primary);
    .icon-task-later,
    .addRecord {
      display: none;
    }
    .pagination {
      display: flex;
      align-items: center;
    }
    .queryInput {
      margin-right: 0;
    }
    .queryInput .inputCon > i {
      font-size: var(--font-2xl) !important;
      margin-top: 2px;
    }
  }
`;

const renderSource = () => {
  return null;
};

const Entry = () => {
  const shareId = location.pathname.match(/.*\/public\/view\/(.*)/)![1]!;
  const { showHeader } = getRequest();
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState<{ data?: { appIconColor?: string; [key: string]: any }; resultCode?: number }>({});
  const [errorCode, setErrorCode] = useState<number | null>(null);

  const activeSession = useRef<object | null>(null);
  const appIconColor = share.data?.appIconColor;

  useEffect(() => {
    if (!appIconColor) return undefined;
    applyAppTheme(appIconColor);
    return resetToPlatformTheme;
  }, [appIconColor]);

  useEffect(() => {
    const session = {};
    activeSession.current = session;
    const clientId = sessionStorage.getItem(shareId);
    window.clientId = clientId!;
    getShareInfoByShareId({ clientId }, session)
      .then(result => {
        if (activeSession.current !== session) return;
        const { projectId } = result.data || {};
        localStorage.setItem('currentProjectId', projectId);
        preall({ type: 'function' }, { allowNotLogin: true, requestParams: { projectId } });
        setShare(result);
        setLoading(false);
      })
      .catch(err => {
        if (activeSession.current !== session) return;
        setLoading(false);
        setErrorCode(err?.errorCode ?? null);
      });
    globalEvents();
    return () => {
      activeSession.current = null;
    };
  }, [shareId]);

  const getShareInfoByShareId = async (data: ApiArgs, session: object) => {
    const result = await sheetApi.getShareInfoByShareId({ shareId, ...data });
    if (activeSession.current !== session) return result;
    const clientId = _.get(result, 'data.clientId');
    window.clientId = clientId!;
    if (clientId) sessionStorage.setItem(shareId, clientId);
    if (result.resultCode === 1) {
      const { appId, projectId, worksheetId, viewId, appName, worksheetName, viewName } = result.data;
      const lang = await shareGetAppLangDetail({ projectId, appId });
      if (lang && activeSession.current === session) {
        window['appInfo'] = { id: appId };
        result.data.appName = getTranslateInfo(appId, null, appId).name || appName;
        result.data.worksheetName = getTranslateInfo(appId, null, worksheetId).name || worksheetName;
        result.data.viewName = getTranslateInfo(appId, null, viewId).name || viewName;
      }
    }
    return result;
  };

  const validatePassword = async (value: string, captchaResult: ApiArgs) => {
    const session = activeSession.current;
    if (!value || !session) throw _l('请输入密码访问');
    const result = await getShareInfoByShareId({ ...captchaResult, password: value }, session).catch(error => {
      if (activeSession.current === session && error?.errorCode === 300016) setErrorCode(300016);
      throw error?.errorMessage || _l('网络错误，请稍后重试');
    });
    if (activeSession.current === session) {
      if (result.resultCode === 1) setShare(result);
      if (result.resultCode === 300016) setErrorCode(300016);
    }
    if (result.resultCode !== 1) throw SHARE_STATE[result.resultCode] || _l('无法访问，请稍后重试');
    return result;
  };

  if (loading) {
    return (
      <div className="w100 h100 flexColumn alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    );
  }

  if (errorCode === 300016 || share.resultCode === 300016) {
    return <RestrictAccessStatus />;
  }

  const renderContent = () => {
    if ([14, 18, 19].includes(share.resultCode ?? 0)) {
      return <VerificationPass validatorPassPromise={validatePassword} />;
    }

    return <ShareState code={share.resultCode} />;
  };

  const renderInfo = () => {
    const { appName, worksheetName, viewName, appIcon, appIconColor, pageTitle } = share.data || {};
    const title = pageTitle || `${appName}-${worksheetName || ''}${viewName ? `-${viewName}` : ''}`;
    return (
      <div className="Font16 bold flexRow flex alignItemsCenter">
        {appIcon && (
          <div
            className="svgWrap flexRow alignItemsCenter justifyContentCenter pTop3 mRight10"
            style={{ backgroundColor: appIconColor }}
          >
            <SvgIcon url={appIcon} fill="var(--color-white)" size={20} />
          </div>
        )}
        <div className="flex ellipsis" title={title}>
          {appName && title}
          {appName && <DocumentTitle title={title} />}
        </div>
      </div>
    );
  };

  if (share.resultCode === 1) {
    return (
      <Wrap className="h100">
        <ViewSahre data={share.data} showHeader={showHeader} headerLeft={renderInfo()} headerRight={renderSource()} />
      </Wrap>
    );
  } else {
    return (
      <Wrap className="flexColumn h100">
        <div className="header flexRow alignItemsCenter">
          {renderInfo()}
          {renderSource()}
        </div>
        {renderContent()}
      </Wrap>
    );
  }
};

const root = createRoot(document.getElementById('app')!);

root.render(
  <AntdThemeProvider>
    <Entry />
  </AntdThemeProvider>,
);
