import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import homeAppApi from 'api/homeApp';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import worksheet from 'src/api/worksheet';
import preall from 'src/common/preall';
import { applyAppTheme, resetToPlatformTheme } from 'src/common/theme/applyThemeVars';
import socketInit from 'src/socket';
import { getTranslateInfo } from 'src/utils/app';
import { browserIsMobile } from 'src/utils/common';

const MobileSingleView = lazy(() => import(/* webpackChunkName: 'viewembed-mobile-view' */ 'mobile/components/SingleView'));
const SingleView = lazy(() => import(/* webpackChunkName: 'viewembed-desktop-view' */ 'worksheet/common/SingleView'));

const Con = styled.div`
  height: 100%;
  background: var(--color-background-primary);
  .SingleViewHeader {
    padding-right: 10px;
    padding-top: calc(6px + env(safe-area-inset-top, 0px));
    min-width: 0;
    .svgWrap {
      width: 26px;
      height: 26px;
      border-radius: var(--radius-sm);
    }
  }
  .queryInput .inputCon > i {
    font-size: var(--font-2xl) !important;
    margin-top: 2px;
  }
`;

export default function ViewLand() {
  $('body').addClass('fixedScreen');
  const pathname = location.pathname.split('/').slice(-3);
  const [appId, worksheetId, viewId] = pathname;
  const [loading, setLoading] = useState(true);
  const [showHeader, setShowHeader] = useState(true);
  const [worksheetInfo, setWorksheetInfo] = useState<
    { worksheetName: string | undefined; viewName: string; appColor: string | undefined } | undefined
  >();
  const isMobile = browserIsMobile();
  const Component = isMobile ? MobileSingleView : SingleView;

  useEffect(() => {
    // 不能把 useEffect 的回调写成 async：React 会拿到一个 Promise，函数体里 return 的
    // 清理函数根本不会被注册（window.hideColumnHeadFilter 永远复位不了）。
    const load = async () => {
      const data = await homeAppApi.getApp({
        appId,
        getLang: true,
      });

      const { langInfo } = data;

      if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
        const lang = await appManagementApi.getAppLangDetail({
          projectId: data.projectId,
          appId,
          appLangId: langInfo.appLangId,
        });
        window[`langData-${appId}`] = lang.items;
        window[`langVersion-${appId}`] = langInfo.version;
      }

      worksheet.getWorksheetInfo({ worksheetId, getViews: true }).then(worksheetInfo => {
        worksheetInfo.name = getTranslateInfo(appId!, null, worksheetId!).name || worksheetInfo.name;
        worksheetInfo.views!.forEach(view => {
          view.name = getTranslateInfo(appId!, worksheetId!, view.viewId!).name || view.name;
        });
        const view = _.find(worksheetInfo.views, v => v.viewId === viewId);
        const isSingleRecordDetailView = _.get(view, 'viewType') === 6 && String(_.get(view, 'childType')) === '1';
        setShowHeader(isMobile ? true : !isSingleRecordDetailView);
        setWorksheetInfo({
          worksheetName: worksheetInfo.name,
          viewName: view?.name || '',
          appColor: data.iconColor,
        });
        setLoading(false);
      });
    };

    socketInit();
    window.hideColumnHeadFilter = true;
    load();

    return () => {
      window.hideColumnHeadFilter = false;
    };
  }, []);

  const appColor = worksheetInfo?.appColor;
  useEffect(() => {
    if (!appColor) return undefined;
    applyAppTheme(appColor);
    return resetToPlatformTheme;
  }, [appColor]);

  if (loading) {
    return <LoadDiv />;
  }

  return (
    <Suspense fallback={<LoadDiv />}>
      <Con>
        <Component
          showPageTitle
          showHeader={showHeader}
          headerLeft={
            !!worksheetInfo && (
              <div
                className={cx('Font16 bold flexRow alignItemsCenter ellipsis', { mLeft24: !isMobile })}
                style={{ minWidth: 0 }}
              >
                {`${worksheetInfo.worksheetName}-${worksheetInfo.viewName}`}
              </div>
            )
          }
          appId={appId}
          worksheetId={worksheetId}
          viewId={viewId}
        />
      </Con>
    </Suspense>
  );
}

const Comp = preall(ViewLand);
const root = createRoot(document.getElementById('app')!);

root.render(<Comp />);
