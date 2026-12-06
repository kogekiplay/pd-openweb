import { cloneElement, Component, lazy, Suspense } from 'react';
import type { HTMLAttributes, ReactElement } from 'react';
import { shallowEqual } from 'react-redux';
import 'react-grid-layout/css/styles.css';
import {
  bottom,
  calcGridItemPosition,
  cloneLayoutItem,
  correctBounds,
  setTransform,
  verticalCompactor,
} from 'react-grid-layout/core';
import type { Layout, LayoutItem } from 'react-grid-layout/core';
import { SpinLoading } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { WaterMark } from 'ming-ui';
import homeAppApi from 'src/api/homeApp';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import customApi from 'statistics/api/custom';
import DocumentTitle from 'mobile/components/DocumentTitle';
import workflowPushSoket from 'mobile/components/socket/workflowPushSoket';
import { getEmbedValue } from 'src/components/Form/core/formUtils/helper';
import 'src/pages/customPage/reactGridLayoutOverrides.css';
import {
  CUSTOM_PAGE_IFRAME_ALLOW,
  getDefaultLayout,
  getEnumType,
  isLightColor,
  reorderComponents,
  replaceColor,
  syncThemeConfig,
} from 'src/pages/customPage/util';
import { insertPortal } from 'src/pages/customPage/util';
import { transferValue } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util';
import { embedUrlSegment } from 'src/pages/worksheet/views/CustomWidgetView/valueBoundary';
import store from 'src/redux/configureStore';
import { getTranslateInfo } from 'src/utils/app';
import { compatibleMDJS } from 'src/utils/project';
import AppPermissions from '../components/AppPermissions';
import Back from '../components/Back';
import LinkageBtn from './LinkageBtn';
import { updateFilterComponents } from './redux/actions';
const GridLayout = lazy(() => import('react-grid-layout/legacy'));
const WidgetDisplay = lazy(() => import('./WidgetDisplay'));

const gridConfig = { cols: 2, rowHeight: 40, margin: [10, 10] as [number, number] };

export function needsInteractiveGrid(layout: Layout) {
  return layout.some(item => item.isDraggable === true || item.isResizable === true);
}

export function getReadOnlyGrid(layout: Layout, width: number) {
  const { cols, rowHeight, margin } = gridConfig;
  const items = verticalCompactor.compact(correctBounds(layout.map(cloneLayoutItem), { cols }), cols);
  const rows = bottom(items);
  const params = { ...gridConfig, containerWidth: width, containerPadding: margin, maxRows: Infinity };
  return {
    height: rows * rowHeight + (rows + 1) * margin[1],
    items: items.map(item => ({
      id: item.i,
      isStatic: item.static,
      style: setTransform(calcGridItemPosition(params, item.x, item.y, item.w, item.h)),
    })),
  };
}

function CustomPageGrid({ layout, width, children }: {
  layout: Layout;
  width: number;
  children: ReactElement<HTMLAttributes<HTMLDivElement>>[];
}) {
  if (needsInteractiveGrid(layout)) {
    return (
      <Suspense fallback={<SpinLoading color="primary" />}>
        <GridLayout
          {...gridConfig}
          width={width}
          className="layout"
          isDraggable={false}
          isResizable={false}
          draggableCancel=".componentTitle"
          layout={layout}
        >
          {children}
        </GridLayout>
      </Suspense>
    );
  }

  const { height, items } = getReadOnlyGrid(layout, width);
  const itemsById = new Map(items.map(item => [item.id, item]));
  return (
    <div className="react-grid-layout layout" style={{ height }}>
      {children.map(child => {
        const item = itemsById.get(String(child.key));
        return item && cloneElement(child, {
          className: cx('react-grid-item', child.props.className, 'cssTransforms', { static: item.isStatic }),
          style: { ...child.props.style, ...item.style },
        });
      })}
    </div>
  );
}

const getLayout = (components): LayoutItem[] =>
  components.map((item: Record<string, any> = {}, index: number) => {
    const { id } = item;
    const { layout, titleVisible } = item.mobile;
    const layoutType = 'mobile';
    return layout
      ? { ...layout, i: `${id || index}` }
      : {
          ...getDefaultLayout({
            components,
            index,
            layoutType,
            titleVisible,
          }),
          i: `${id || index}`,
        };
  });

const LayoutContent = styled.div`
  .widgetContent {
    position: absolute;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background-color: var(--color-background-primary);
    border-radius: var(--radius-sm);
    overflow: auto;
    box-shadow: var(--shadow-sm);
    &.haveTitle {
      height: calc(100% - 40px);
    }
    &.tabs,
    &.subsection {
      overflow: inherit;
      box-shadow: none;
      background-color: transparent !important;
    }
    &.richText {
      box-shadow: none;
      background: transparent !important;
    }
  }
  .componentTitle {
    height: 32px;
    line-height: 32px;
    margin-bottom: var(--space-1);
    font-size: var(--font-lg);
    color: var(--title-color);
  }
`;
const EmptyData = styled.div`
  .iconWrap {
    width: 130px;
    height: 130px;
    border-radius: 50%;
    margin: 0 auto;
    background-color: var(--color-border-secondary);
    text-align: center;
    padding-top: 35px;
    i {
      font-size: 60px;
      color: var(--color-text-disabled);
    }
  }
`;
class CustomPage extends Component<any, any> {
  constructor(props) {
    super(props);
    this.state = {
      loading: false,
      apk: {},
      pageComponents: [],
      pageConfig: {},
      pageName: '',
      urlTemplate: '',
      isThemeDark: isChartDarkMode(),
    };
  }

  releaseWorkflowPush: (() => void) | undefined;
  unsubscribeTheme: (() => void) | undefined;
  private pageGeneration = 0;

  private reloadOnOrientationChange = () => location.reload();

  override componentDidMount() {
    $(window).on('orientationchange', this.reloadOnOrientationChange);
    this.loadPage();
    this.unsubscribeTheme = subscribeChartThemeChange(() => {
      const nextDark = isChartDarkMode();
      if (nextDark !== this.state['isThemeDark']) {
        this.setState({ isThemeDark: nextDark });
      }
    });

    if (!window.isMingDaoApp) {
      this.releaseWorkflowPush = workflowPushSoket();
    }
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { params: newParams } = this.props.match;
      const { params } = prevProps.match;

      if (newParams.appId !== params.appId || newParams.worksheetId !== params.worksheetId) {
        this.loadPage();
      }
    }
  }

  override componentWillUnmount() {
    this.pageGeneration += 1;
    $(window).off('orientationchange', this.reloadOnOrientationChange);
    this.unsubscribeTheme?.();
    this.releaseWorkflowPush?.();
  }

  private loadPage() {
    const { props } = this;
    const { appId, worksheetId } = props['match'].params;
    const generation = ++this.pageGeneration;
    const isCurrent = () => {
      const params = this.props['match'].params;
      return this.pageGeneration === generation && params.appId === appId && params.worksheetId === worksheetId;
    };
    this.getPage(props, isCurrent);
    this.getPageInfo(props, isCurrent);
  }

  getPage(props, isCurrent: () => boolean) {
    const { params } = props.match;
    const { appNaviStyle, appSection = [] } = props;
    const currentNavWorksheetId = localStorage.getItem('currentNavWorksheetId');
    const cachedPage =
      currentNavWorksheetId === params.worksheetId
        ? localStorage.getItem(`currentNavWorksheetInfo-${currentNavWorksheetId}`)
        : null;

    if (appNaviStyle === 2 && cachedPage) {
      const currentNavWorksheetInfo = JSON.parse(cachedPage);
      const components = (currentNavWorksheetInfo || {}).components || [];
      const pageComponents = reorderComponents(components);
      const newPageComponents = (pageComponents ? pageComponents : components).filter(item => item.mobile.visible);
      this.setState({
        apk: currentNavWorksheetInfo.apk || {},
        pageComponents: newPageComponents,
        loading: false,
        pageName: currentNavWorksheetInfo.name,
        pageConfig: replaceColor(
          syncThemeConfig(currentNavWorksheetInfo.config || {}),
          _.get(currentNavWorksheetInfo.apk, 'iconColor'),
        ),
      });
      store.dispatch(updateFilterComponents(newPageComponents.filter(item => item.value && item.type === 6)));
    } else {
      this.setState({
        loading: true,
      });
      customApi
        .getPage({
          appId: params.worksheetId,
        })
        .then(result => {
          if (!isCurrent()) return;

          compatibleMDJS('workItemInfo', {
            item: result,
          });

          if (appNaviStyle === 2) {
            /* 这里原先也有一句 `sheet.appSectionId = item.appSectionId`：appSection 是
               store 里的对象，那是渲染外的原地写，一样会触发 RTK 的
               "A state mutation was detected between dispatches"。
               而且这份 navSheetList 底下只比了 workSheetId，压根没读 appSectionId ——
               盖上去的字段是【死的】，直接删掉，不需要改成拷贝。 */
            let navSheetList = _.flatten(appSection.map(item => item.workSheetInfo))
              .filter(item => [1, 3].includes(item.status) && !item.navigateHide) //左侧列表状态为1 且 角色权限没有设置隐藏
              .slice(0, 4);

            navSheetList.forEach(item => {
              if (item.workSheetId === params.worksheetId) {
                safeLocalStorageSetItem(`currentNavWorksheetInfo-${params.worksheetId}`, JSON.stringify(result));
              }
            });
          }

          const components = result.components;
          const pageComponents = reorderComponents(components);
          const newPageComponents = (pageComponents ? pageComponents : components).filter(item => item.mobile.visible);
          this.setState({
            apk: result.apk || {},
            pageComponents: newPageComponents,
            loading: false,
            pageName: result.name,
            pageConfig: replaceColor(syncThemeConfig(result.config || {}), _.get(result.apk, 'iconColor')),
          });
          store.dispatch(updateFilterComponents(newPageComponents.filter(item => item.value && item.type === 6)));
        });
    }
  }

  getPageInfo(props, isCurrent: () => boolean) {
    const { params } = props.match;
    homeAppApi
      .getPageInfo({
        appId: params.appId,
        groupId: params.groupId,
        id: params.worksheetId,
      })
      .then(data => {
        if (!isCurrent()) return;

        this.setState({
          pageName: data.name,
          urlTemplate: data.urlTemplate,
        });
      });
  }

  renderLoading() {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  renderWithoutData() {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter h100">
        <EmptyData>
          <div className="iconWrap">
            <i className="icon-widgets"></i>
          </div>
          <p className="textSecondary TxtCenter mTop16">{_l('没有内容')}</p>
        </EmptyData>
      </div>
    );
  }

  renderContent() {
    const { apk, pageConfig } = this.state;
    const allPageComponents = this.state.pageComponents;
    const pageComponents = this.state.pageComponents.filter(c => !c.sectionId);
    const { params } = this.props.match;
    const layout = getLayout(pageComponents);
    const isThemeDark = isChartDarkMode();
    const bgIsDark = pageConfig.pageBgColor ? !isLightColor(pageConfig.pageBgColor) : isThemeDark;
    const widgetIsDark = pageConfig.widgetBgColor ? !isLightColor(pageConfig.widgetBgColor) : isThemeDark;
    const useInvertedPageColors = Boolean(pageConfig.pageBgColor) && bgIsDark && !isThemeDark;
    const useInvertedWidgetColors = Boolean(pageConfig.widgetBgColor) && widgetIsDark && !isThemeDark;
    return (
      <div
        style={{
          backgroundColor: pageConfig.pageBgColor,
          '--title-color': useInvertedPageColors ? 'var(--color-white)' : 'var(--color-text-title)',
          '--icon-color': useInvertedPageColors ? 'var(--color-white)' : 'var(--color-text-tertiary)',
          '--bg-color': 'var(--color-border-primary)',
          '--widget-color': pageConfig.widgetBgColor,
          '--widget-title-color': useInvertedWidgetColors ? 'var(--color-white)' : 'var(--color-text-title)',
          '--widget-icon-color': useInvertedWidgetColors ? 'var(--color-white)' : 'var(--color-text-tertiary)',
          '--widget-icon-hover-color': useInvertedWidgetColors ? 'var(--color-white)' : 'var(--color-primary)',
          '--app-primary-color': apk.iconColor,
        }}
      >
        <CustomPageGrid width={document.documentElement.clientWidth} layout={layout}>
          {pageComponents.map((widget, index: number) => {
            const { id, type } = widget;
            const { title, titleVisible } = widget.mobile;
            const componentType = getEnumType(type);
            const isTransparent =
              (componentType === 'analysis' && _.get(widget, 'config.showType') === 1) ||
              (componentType === 'card' && _.get(widget, 'componentConfig.showType') === 1);
            const translateInfo = getTranslateInfo(
              apk.appId,
              null,
              componentType === 'analysis' ? widget.value : widget.id,
            );
            const widgetConfig = {
              ...pageConfig,
              originWidgetBgColor: pageConfig.widgetBgColor,
              widgetBgColor: isTransparent ? 'transparent' : pageConfig.widgetBgColor,
            };
            return (
              <LayoutContent key={`${id || index}`} className="resizableWrap">
                {titleVisible && (
                  <div className="componentTitle overflow_ellipsis bold">
                    {title ? translateInfo.mobileTitle || title : ''}
                  </div>
                )}
                <div
                  className={cx('widgetContent', componentType, {
                    haveTitle: titleVisible,
                  })}
                  style={{
                    backgroundColor: widgetConfig.widgetBgColor,
                  }}
                >
                  <Suspense fallback={null}>
                    <WidgetDisplay
                      pageComponents={allPageComponents}
                      pageConfig={widgetConfig}
                      componentType={componentType}
                      widget={widget}
                      apk={apk}
                      ids={{
                        appId: params.appId,
                        groupId: params.groupId,
                        worksheetId: params.worksheetId,
                      }}
                      updateComponents={newComponents => {
                        this.setState({
                          pageComponents: newComponents,
                        });
                      }}
                    />
                  </Suspense>
                </div>
              </LayoutContent>
            );
          })}
        </CustomPageGrid>
      </div>
    );
  }

  renderUrlTemplate() {
    const { params } = this.props.match;
    const { urlTemplate } = this.state;
    const dataSource = transferValue(urlTemplate);
    const urlList: string[] = [];
    dataSource.map(o => {
      if (o.staticValue) {
        urlList.push(o.staticValue);
      } else {
        urlList.push(
          embedUrlSegment(
            getEmbedValue(
              {
                // projectId: appPkg.projectId,
                appId: params.appId,
                groupId: params.groupId,
                worksheetId: params.worksheetId,
              },
              o.cid,
            ),
          ),
        );
      }
    });
    const url = urlList.join('');
    return (
      <div className="h100 w100">
        <iframe
          className="w100 h100"
          style={{
            border: 'none',
          }}
          allow={CUSTOM_PAGE_IFRAME_ALLOW}
          allowFullScreen
          src={insertPortal(url)}
        />
      </div>
    );
  }

  override render() {
    const { pageTitle, appNaviStyle } = this.props;
    const { pageComponents, loading, pageName, apk, urlTemplate } = this.state;
    return (
      <WaterMark projectId={apk.projectId}>
        <div
          id="componentsWrap"
          className="h100 w100 bgTertiary"
          style={{
            overflowY: 'auto',
          }}
        >
          <DocumentTitle title={pageTitle || pageName || _l('自定义页面')} />
          {urlTemplate
            ? this.renderUrlTemplate()
            : loading
              ? this.renderLoading()
              : pageComponents.length
                ? this.renderContent()
                : this.renderWithoutData()}
          {!window.isMingDaoApp &&
            !(appNaviStyle === 2 && location.href.includes('mobile/app') && md.global.Account.isPortal) &&
            !_.get(window, 'shareState.shareId') &&
            !location.href.includes('embed/page') && (
              <Back
                style={{
                  bottom: appNaviStyle === 2 ? '70px' : '20px',
                }}
                className="low"
                icon={appNaviStyle === 2 && location.href.includes('mobile/app') ? 'home' : 'back'}
                onClick={() => {
                  if (appNaviStyle === 2 && location.href.includes('mobile/app')) {
                    window.mobileNavigateTo('/mobile/dashboard');
                    return;
                  }

                  const { params } = this.props.match;
                  window.mobileNavigateTo(`/mobile/app/${params.appId}`);
                }}
              />
            )}
          <LinkageBtn />
        </div>
      </WaterMark>
    );
  }
}
const CustomPageWithPermissions: typeof CustomPage = AppPermissions(CustomPage);
export default CustomPageWithPermissions;
