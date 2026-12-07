import { lazy, Suspense, useRef } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import homeAppApi from 'src/api/homeApp';
import { navigateTo } from 'src/router/navigateTo';
import { getTranslateInfo } from 'src/utils/app';
import { browserIsMobile, pathCompletion } from 'src/utils/common';

const Wrap = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  background-color: var(--color-background-tertiary);
  padding: var(--space-6);
  min-width: 0;

  .SingleViewWrap {
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
    background-color: var(--color-background-card);
  }
`;
const EmptyView = styled.div`
  width: 100%;
  height: 100%;
  justify-content: center;
`;
const ViewWrap = styled.div`
  width: 100%;
  height: 100%;
  .SingleViewHeader {
    font-size: 17px;
    height: 50px;
    padding: 10px var(--space-4);
    align-items: center;
    border-bottom: 1px solid var(--color-border-secondary);
    .searchInputComp,
    .sheetHeader {
      background-color: transparent;
    }
    &.mobile {
      font-size: var(--font-md);
      height: 44px;
      background-color: var(--widget-color, var(--color-background-card));
    }
  }
  .SingleViewName {
    .name {
      color: var(--widget-title-color, var(--color-text-title));
    }
    .icon {
      pointer-events: initial;
      color: var(--widget-icon-color, var(--color-text-tertiary)) !important;
    }
  }
  .SingleViewName + div {
    display: none;
  }
  .SingleViewBody {
    border: none !important;
  }
  &.web .addRecord {
    border-color: var(--app-primary-color);
    background: var(--app-primary-color);
    &:hover,
    &:active,
    &:focus {
      border-color: var(--app-primary-hover-color);
      background: var(--app-primary-hover-color);
    }
  }
  &.hideAddRecord .addRecord,
  &.hideAddRecord .addGunterRecord,
  &.hideAddRecord .addBoardRecord,
  &.hideAddRecord .addRecordItemWrapper,
  &.hideAddRecord .gunterDirectory .addCoin,
  &.hideAddRecord .hierarchyViewLeftBoundary > div,
  &.hideAddRecord .resourceView .groupTableCon .addCoin,
  &.hideAddRecord .sheetViewTable .control-rowHead .hoverShow:last-child,
  &.hideAddRecord .groupBoardWrap .groupByControl .hoverShow:last-child,
  &.hideAddRecord .groupBoardContent .secondGroupItemWrap .addBoardRecord,
  &.hideAddRecord .mapViewWrap .addMapRecord,
  &.hideAddRecord .galleryViewContentWrap .groupByControlForGallery .hoverShow:last-child,
  &.hideAddRecord .sheetViewTable .addChildBtn.hoverShow,
  &.hideSearchRecord .icon-search,
  &.hideSearchRecord .searchWrapper,
  &.hideSearchRecord .mapSearchRecordAutoComplete {
    display: none !important;
  }
  &.hideSearchRecord .fixedMobileQuickFilter {
    display: flex !important;
  }
  &.disableSingleView {
    &.mobile,
    .SingleViewHeader,
    .SingleViewBody .columnHead .dropIcon,
    .SingleViewBody .Checkbox,
    .SingleViewBody .searchWrapper,
    .worksheetSheet .quickFilterWrap,
    .worksheetSheet .groupFilterWrap,
    .gunterView .gunterRecord,
    .gunterView .recordBlock,
    .gunterView .milepostRecordBlock,
    .structureViewWrap .nodeWrap,
    .structureViewWrap .hierarchyViewLeftBoundary,
    .worksheetBoardViewWrap .boardDataRecordItemWrap,
    .worksheetBoardViewWrap .addBoardRecord,
    .galleryViewContentWrap .galleryItem,
    .calendarCon .scheduleBtn,
    .calendarCon .worksheetFullCalendar,
    .SingleViewWrap .addRecord {
      pointer-events: none;
    }
    .mapViewWrap .addMapRecord {
      display: none !important;
    }
  }
  .mobileBoxCalendar {
    .fc-header-toolbar .fc-toolbar-chunk:nth-child(2) > div .fc-button-primary:first-child {
      padding: 0 !important;
    }
  }
`;
const isMobile = browserIsMobile();

const createLoadableSingleView = (loader: () => Promise<typeof import('mobile/components/SingleView')>) => lazy(loader);

const LoadableMobileSingleView = createLoadableSingleView(() => import('mobile/components/SingleView'));
const LoadableSingleView = createLoadableSingleView(() => import('worksheet/common/SingleView'));

const navigateToView = (workSheetId: string, viewId: string) => {
  homeAppApi
    .getAppSimpleInfo({
      workSheetId,
    })
    .then(data => {
      const { appId, appSectionId } = data;

      if (window.isMingDaoApp) {
        window.location.href = pathCompletion(`/mobile/recordList/${appId}/${appSectionId}/${workSheetId}/${viewId}`);
      } else if (isMobile) {
        window.mobileNavigateTo(`/mobile/recordList/${appId}/${appSectionId}/${workSheetId}/${viewId}`);
      } else {
        navigateTo(`/app/${appId}/${appSectionId}/${workSheetId}/${viewId}`);
      }
    });
};

interface ViewProps {
  appId?: string | undefined;
  setting?: object | undefined;
  className?: string | undefined;
  layoutType?: string | undefined;
  filtersGroup?: unknown[] | undefined;
  themeColor?: string | undefined;
}

interface ViewSettings {
    id?: string | undefined;
    apkId?: string | undefined;
    value?: string | undefined;
    viewId?: string | undefined;
    config?: {
      showTitle?: boolean;
      isAddRecord?: boolean;
      searchRecord?: boolean;
      maxCount?: number;
      pageCount?: number;
      refresh?: number;
      openView?: boolean;
      name?: string;
      desc?: string;
    } | undefined;
}

export function View(props: ViewProps) {
  const { appId, setting = {}, className, layoutType, filtersGroup = [], themeColor } = props;
  const { id, apkId, value, viewId, config = {} } = setting as ViewSettings;
  const singleViewRef = useRef<any>(undefined);
  const isMobileLayout = isMobile || layoutType === 'mobile';
  const translateInfo = getTranslateInfo(appId!, null, id);
  const Component = isMobileLayout ? LoadableMobileSingleView : LoadableSingleView;
  const showTitle = config.showTitle ?? true;

  if (_.isEmpty(viewId)) {
    return (
      <EmptyView className="SingleViewWrap valignWrapper emptyView">
        <div className="Font15 textTertiary">{_l('请先选择一个视图')}</div>
      </EmptyView>
    );
  }

  return (
    <ViewWrap
      style={{
        '--app-primary-color': themeColor,
        '--app-primary-hover-color': themeColor,
      }}
      className={cx(className, [layoutType], {
        hideAddRecord: window.shareState.shareId ? true : !config.isAddRecord,
        hideSearchRecord: !config.searchRecord,
      })}
    >
      <Suspense fallback={<LoadDiv className="mTop10" />}>
        <Component
          showHeader={showTitle}
          ref={singleViewRef}
          appId={apkId || appId}
          singleAppId={appId}
          worksheetId={value}
          viewId={viewId}
          maxCount={config.maxCount}
          pageSize={config.pageCount}
          authRefreshTime={config.refresh}
          filtersGroup={filtersGroup}
          config={config}
          headerLeft={
            <div className="SingleViewName flexRow alignItemsCenter flex">
              <span
                className={cx('Font15 bold ellipsis name', {
                  pointer: config.openView,
                })}
                onClick={() => {
                  if (config.openView) {
                    navigateToView(value!, viewId!);
                  }
                }}
              >
                {translateInfo.name || config.name}
              </span>
              {config.desc && (
                <Tooltip title={config.desc} placement="bottom">
                  <Icon icon="info" className="Font18 pointer textTertiary mLeft7" />
                </Tooltip>
              )}
            </div>
          }
        />
      </Suspense>
    </ViewWrap>
  );
}

export default function Preview(props: ViewProps & { loading?: boolean | undefined; ids?: { appId?: string | undefined } }) {
  const { loading, ids = {}, setting } = props;
  const { appId } = ids;
  return (
    <Wrap>
      {loading ? (
        <EmptyView className="SingleViewWrap valignWrapper emptyView">
          <LoadDiv className="mTop10" />
        </EmptyView>
      ) : (
        <View className="disableSingleView" appId={appId} setting={setting} />
      )}
    </Wrap>
  );
}
