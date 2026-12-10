import { Fragment, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useFullscreen, useToggle } from 'react-use';
import cx from 'classnames';
import { pick } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import customApi from 'statistics/api/custom.js';
import { createLatestRequest } from 'src/common/latestRequest';
import { getEmbedValue } from 'src/components/Form/core/formUtils/helper';
import { defaultConfig } from 'src/pages/customPage/components/ConfigSideWrap/defaultConfig';
import {
  deleteLinkageFiltersGroup,
  updateEditPageVisible,
  updateLoading,
  updatePageInfo,
} from 'src/pages/customPage/redux/action';
import { CUSTOM_PAGE_IFRAME_ALLOW, enumWidgetType, updateLayout } from 'src/pages/customPage/util';
import WebLayout from 'src/pages/customPage/webLayout';
import { getAppSectionData } from 'src/pages/PageHeader/AppPkgHeader/LeftAppGroup';
import { transferValue } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util';
import { copyCustomPage } from 'src/pages/worksheet/redux/actions/sheetList';
import { deleteSheet, updateSheetList, updateSheetListAppItem } from 'src/pages/worksheet/redux/actions/sheetList';
import { embedUrlSegment } from 'src/pages/worksheet/views/CustomWidgetView/valueBoundary';
import type { RootState } from 'src/redux/types';
import type { AppWidget } from 'src/pages/customPage/redux/types';
import type { WorksheetMenuItem } from 'src/utils/worksheetTypes';
import { getTranslateInfo } from 'src/utils/app';
import { browserIsMobile, emitter } from 'src/utils/common';
import { addBehaviorLog } from 'src/utils/project';
import { findSheet } from 'src/utils/worksheet';
import { insertPortal, syncThemeConfig } from '../util';
import CustomPageHeader from './CustomPageHeader';
import 'rc-trigger/assets/index.css';

const CustomPageEditor = lazy(() => import('src/pages/customPage'));

const CustomPageContentWrap = styled.div`
  flex: 1;
  position: relative;
  header {
    display: flex;
    justify-content: space-between;
    position: relative;
    box-sizing: border-box;
    width: 100%;
    height: 44px;
    padding: 0 var(--space-6) 0 10px;
    /* 原来这里设置了顶部 3px 圆角。
       3px 在 44px 高的条上读不出「圆角容器」，而它的底色又被 CustomPageHeader
       用页面配置的 pageBgColor 覆盖掉（常常正好等于应用导航的色），
       于是整条边界本来就看不见，只在跟导航交界处留下一小段游离的弧。
       圆角现在由 #container 那块面板统一给（src/router/index.less），这里不再自己画。 */
    background-color: var(--color-background-card);
    box-shadow: var(--shadow-md);
    z-index: 1;
    .customPageDesc {
      padding: 0 var(--space-1);
    }
    .nameWrap {
      display: flex;
      align-items: center;
      min-width: 0;
      .pageName {
        color: var(--title-color);
        margin: 0 6px;
        font-size: var(--font-xl);
        font-weight: bold;
      }
    }
    .hideSide {
      vertical-align: top;
    }
    .iconWrap {
      color: var(--icon-color);
      &:hover {
        color: var(--icon-hover-color);
      }
      .icon-language {
        color: inherit !important;
      }
    }
    .svgWrap {
      width: 26px;
      height: 26px;
      border-radius: var(--radius-sm);
      justify-content: center;
      line-height: initial;
    }
    .fullRotate {
      transform: rotate(90deg);
      display: inline-block;
    }
    .hoverGray {
      width: 24px;
      height: 24px;
      display: inline-block;
      text-align: center;
      line-height: 24px;
      border-radius: var(--radius-sm);
    }
    .hoverGray:hover {
      // background: var(--color-background-secondary);
    }
    .createSource {
      & > div,
      & a {
        color: var(--title-color);
      }
    }
  }
  > .content {
    min-height: 0;
    width: 100%;
    flex: 1;
  }
  .customPageContent {
    padding: 0 var(--space-2) 0px var(--space-2);
    &.isFullscreen {
      padding-top: 0;
    }
    &.adjustScreen {
      overflow: hidden;
    }
  }
  .selectIconWrap {
    top: 40px;
    left: 10px;
  }
`;

type DisplaySheet = WorksheetMenuItem & { urlTemplate?: string | undefined };
type PageProps = Pick<RootState['customPage'],
  'loading' | 'visible' | 'adjustScreen' | 'config' | 'imageUrl' | 'previewUrl' | 'apk' | 'pageName'
> & {
  appPkg: RootState['appPkg'];
  updatePageInfo: typeof updatePageInfo;
  updateLoading: typeof updateLoading;
  id?: string | undefined;
  groupId?: string | undefined;
  className?: string | undefined;
  pageTitle?: string | undefined;
  ids?: { appId?: string | undefined; groupId?: string | undefined; worksheetId?: string | undefined };
  sheetList?: DisplaySheet[] | undefined;
  currentSheet?: DisplaySheet | undefined;
  appName?: string | undefined;
  match?: { params: { worksheetId?: string; appId?: string }; path?: string };
};

function CustomPageContent(props: PageProps) {
  const {
    appPkg,
    loading,
    visible,
    adjustScreen,
    config,
    imageUrl,
    previewUrl,
    updatePageInfo,
    updateLoading,
    apk,
    id,
    groupId,
    className,
    pageTitle,
    ids = {},
  } = props;
  const pageId = id!;
  const appName = getTranslateInfo(appPkg.id!, null, appPkg.id).name || props.appName || apk.appName || '';
  const ref = useRef(document.body);
  const configRef = useRef(config);
  const [pageRequest] = useState(createLatestRequest);
  const [show, toggle] = useToggle(false);

  const showFullscreen = () => {
    document.body.classList.add('customPageFullscreen');
    toggle(true);
    window.parent.postMessage({ type: 'showFullscreen' }, md.global.Config.MarketUrl!);
  };

  const closeFullscreen = () => {
    document.body.classList.remove('customPageFullscreen');
    toggle(false);
  };

  const isFullscreen = useFullscreen(ref, show, { onClose: closeFullscreen });
  const isMobile = browserIsMobile();
  const sheetList = [1, 3].includes(appPkg.currentPcNaviStyle!) ? getAppSectionData(groupId!) : props.sheetList;
  const currentSheet: DisplaySheet = findSheet(id, sheetList) || props.currentSheet || {};
  const pageName = getTranslateInfo(appPkg.id!, null, pageId).name || props.pageName || currentSheet.workSheetName || '';
  const { urlTemplate } = currentSheet;

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    const handler = (value: Parameters<typeof syncThemeConfig>[1]) => {
      if (value === _.get(configRef.current, 'pageStyleType') || !configRef.current) return;
      updatePageInfo({
        config: syncThemeConfig(configRef.current, value),
      });
    };

    emitter.addListener('CHANGE_THEME_MODE', handler);
    return () => {
      emitter.removeListener('CHANGE_THEME_MODE', handler);
    };
  }, []);

  useEffect(() => {
    if (id && isFullscreen) {
      closeFullscreen();
    }
  }, [id]);

  useEffect(() => {
    if (urlTemplate) {
      updatePageInfo({
        config: {
          fullScreenVisible: true,
        },
      });
      updateLoading(false);
    } else {
      updateLoading(true);
      pageId && getPage();
    }

    return () => {
      pageRequest.cancel();

      updateLoading(true);
    };
  }, [pageId]);

  const getPage = () => {
    const request = customApi.getPage({
      appId: pageId,
    });

    const { isCurrent, finish } = pageRequest.start(request);
    request
      .then(({ components, desc, apk, adjustScreen, urlParams, name, config, version, imageUrl, previewUrl }) => {
        if (!isCurrent()) return;

        const componentsData: AppWidget[] = isMobile
          ? (components as AppWidget[]).filter(item => item.mobile!.visible)
          : updateLayout(components, config);
        addBehaviorLog('customPage', pageId, {}, true);
        updatePageInfo({
          components: componentsData,
          desc,
          adjustScreen,
          urlParams,
          pageId,
          apk: apk || {},
          imageUrl,
          previewUrl,
          config: syncThemeConfig(
            config ? { ...config, webNewCols: 48, orightWebCols: config.webNewCols } : defaultConfig,
          ),
          pageName: name,
          filterComponents: componentsData.filter(item => item.value && item.type === enumWidgetType.filter),
          version,
        });
        if (window.shareState.shareId && !adjustScreen && className && className.includes('hideHeader')) {
          document.body.classList.add('bodyScroll');
        }
      })
      .catch(() => {
        // The API handles error feedback.
      })
      .finally(() => {
        if (!isCurrent()) return;
        finish();
        updateLoading(false);
      });
  };

  const resetPage = () => {
    updatePageInfo({ loadFilterComponentCount: 0 });
    updateLoading(true);
    getPage();
  };

  const renderContent = () => {
    if (urlTemplate) {
      const dataSource = transferValue(urlTemplate);
      const urlList: string[] = [];
      dataSource.map(o => {
        if (o.staticValue) {
          urlList.push(o.staticValue);
        } else {
          const embedValue = embedUrlSegment(
            getEmbedValue(
              {
                projectId: appPkg.projectId,
                appId: ids.appId,
                groupId: ids.groupId,
                worksheetId: ids.worksheetId,
              },
              o.cid,
            ),
          );
          urlList.push(encodeURIComponent(embedValue));
        }
      });
      const url = urlList.join('');
      return (
        <div className="customPageContent h100 pAll0">
          <iframe
            className="w100 h100"
            style={{ border: 'none' }}
            allow={CUSTOM_PAGE_IFRAME_ALLOW}
            allowFullScreen
            src={insertPortal(url)}
          />
        </div>
      );
    }

    if (visible) return null;
    if (loading) return <LoadDiv style={{ marginTop: '60px' }} />;

    return (
      <WebLayout
        layoutType={isMobile ? 'mobile' : 'web'}
        adjustScreen={adjustScreen}
        config={config}
        imageUrl={imageUrl}
        previewUrl={previewUrl}
        appPkg={appPkg}
        className={cx('customPageContent', { isFullscreen })}
        from="display"
        ids={ids}
        isFullscreen={isFullscreen}
        editable={false}
        emptyPlaceholder={
          <div className="empty">
            <div className="iconWrap">
              <i className="icon-widgets"></i>
            </div>
            <p className="mTop16">{_l('暂未添加组件')}</p>
          </div>
        }
      />
    );
  };

  return (
    <Fragment>
      <CustomPageContentWrap className={cx('CustomPageContentWrap flexColumn', className)}>
        {(appName || pageName) && (
          <DocumentTitle title={pageTitle || `${pageName}${pageName && appName ? ' - ' : ''}${appName}`} />
        )}
        {!loading && (
          <CustomPageHeader {...props} currentSheet={currentSheet} toggle={showFullscreen} resetPage={resetPage} />
        )}
        <div className="content">{renderContent()}</div>
      </CustomPageContentWrap>
      {visible && !urlTemplate && (
        <Suspense fallback={<LoadDiv style={{ marginTop: '60px' }} />}>
          <CustomPageEditor name={pageName} ids={ids} currentSheet={currentSheet} />
        </Suspense>
      )}
    </Fragment>
  );
}

export default connect(
  ({ appPkg, customPage, sheet: { isCharge, base }, sheetList: { data } }: RootState) => ({
    ...pick(customPage, [
      'loading',
      'visible',
      'desc',
      'adjustScreen',
      'urlParams',
      'apk',
      'pageName',
      'flag',
      'config',
      'imageUrl',
      'previewUrl',
      'version',
      'linkageFiltersGroup',
    ]),
    isCharge,
    appName: appPkg.name,
    sheetList: data,
    appPkg,
    groupId: base.groupId,
  }),
  dispatch =>
    bindActionCreators(
      {
        updatePageInfo,
        updateLoading,
        copyCustomPage,
        deleteSheet,
        updateSheetList,
        updateSheetListAppItem,
        updateEditPageVisible,
        deleteLinkageFiltersGroup,
      },
      dispatch,
    ),
)(CustomPageContent);
