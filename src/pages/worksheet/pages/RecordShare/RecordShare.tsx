import { lazy, Suspense, useEffect, useState } from 'react';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { applyAppTheme, resetToPlatformTheme } from 'src/common/theme/applyThemeVars';
import CreateByMingDaoYun from 'src/components/CreateByMingDaoYun';
import PublicAppLangDropdown from 'src/components/PublicAppLangDropdown';
import { browserIsMobile } from 'src/utils/common';

interface RecordShareData {
  appId: string;
  projectId: string;
  worksheetId: string;
  rowId: string;
  viewId?: string;
  appIconColor?: string;
}

const isMobile = browserIsMobile();
const Con = styled.div`
  height: 100vh;
  height: 100dvh;
  background: var(--color-background-secondary);
`;
const RecordCon = styled.div`
  max-width: 1200px;
  height: 100%;
  overflow: hidden;
  margin: 0px auto;
  .workSheetRecordInfo {
    height: 100%;
  }
`;
const MobileCon = styled.div`
  height: 100dvh;
  overflow: hidden;
  background: var(--color-background-primary);
`;
const MobileHeader = styled.div`
  min-height: 44px;
  padding: env(safe-area-inset-top, 0px) var(--space-3) 0;
  box-sizing: border-box;
  border-bottom: 1px solid var(--color-border-secondary);
  background: var(--color-background-primary);
  flex-shrink: 0;

  .refreshIcon {
    width: 36px;
    height: 36px;
    color: var(--color-text-tertiary);
  }
`;
const MobileRecordCon = styled.div`
  flex: 1;
  min-height: 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  box-sizing: border-box;
  overflow: hidden;
`;
const LoadableMobileRecordInfoModal = lazy(() =>
  import('src/pages/Mobile/Record').then(component => ({
    default: component.RecordInfoModal,
  })),
);
const LoadableRecordInfoWrapper = lazy(() => import('worksheet/common/recordInfo/RecordInfoWrapper'));

const RecordShare = (props: { data: RecordShareData }) => {
  const { data } = props;
  const { appId, projectId, worksheetId, rowId, viewId, appIconColor } = data;
  const [refreshKey, setRefreshKey] = useState(0);
  const Component = isMobile ? LoadableMobileRecordInfoModal : LoadableRecordInfoWrapper;

  useEffect(() => {
    if (!appIconColor) return undefined;
    applyAppTheme(appIconColor);
    return resetToPlatformTheme;
  }, [appIconColor]);

  if (isMobile) {
    return (
      <MobileCon className="flexColumn">
        <MobileHeader className="flexRow alignItemsCenter">
          <Icon
            icon="task-later"
            className="refreshIcon flexRow alignItemsCenter justifyContentCenter Hand Font20"
            onClick={() => setRefreshKey(key => key + 1)}
          />
          <div className="flex" />
          <div className="flexRow alignItemsCenter">
            <PublicAppLangDropdown className="mRight6" appId={appId} projectId={projectId} />
            <CreateByMingDaoYun />
          </div>
        </MobileHeader>
        <MobileRecordCon>
          <Suspense fallback={<LoadDiv className="mTop10" />}>
            <Component
              key={refreshKey}
              visible={true}
              notModal={true}
              appId={appId}
              worksheetId={worksheetId}
              viewId={viewId}
              rowId={rowId}
              editable={true}
            />
          </Suspense>
        </MobileRecordCon>
      </MobileCon>
    );
  }

  return (
    <Con>
      <RecordCon
        style={{
          width: window.innerWidth - 84 > 1200 ? window.innerWidth - 84 : window.innerWidth,
        }}
      >
        <Suspense fallback={<LoadDiv className="mTop10" />}>
          <Component notDialog from={2} appId={appId} worksheetId={worksheetId} viewId={viewId} recordId={rowId} />
        </Suspense>
      </RecordCon>
    </Con>
  );
};

export default RecordShare;
