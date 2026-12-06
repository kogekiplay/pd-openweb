import { Fragment, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import GridLayout from 'react-grid-layout/legacy';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import { defaultTitleStyles, replaceTitleStyle } from 'src/pages/customPage/components/ConfigSideWrap/util';
import { updateComponents, updatePageInfo } from 'src/pages/customPage/redux/action';
import { getEnumType, getLayout } from 'src/pages/customPage/util';
import type { RootState } from 'src/redux/types';
import { getTranslateInfo } from 'src/utils/app';
import { LAYOUT_CONFIG, LayoutContent } from '../../WidgetContent';
import WidgetTools from '../../WidgetContent/WidgetTools';

const ContentWrap = styled.div`
  &.cardWrap {
    &.cardStyleWrap,
    &.editableWrap,
    &.lucencyStyleWrap {
      .tabsHeader {
        top: 2px;
      }
      .cardsHeader {
        padding-top: 5px;
      }
    }
  }
  &.cardStyleWrap {
    border-radius: var(--radius-sm);
    border: 1px solid var(--widget-color, var(--color-background-card));
    background-color: var(--widget-color, var(--color-background-card));
    .tabsHeader {
      position: relative;
      top: -1px;
      &::after {
        content: '';
        position: absolute;
        left: 0;
        bottom: -1px;
        width: 100%;
        height: 1px;
        background: var(--bg-color, var(--color-border-secondary));
      }
    }
  }
  &.editableWrap {
    border-radius: var(--radius-sm);
    border: 1px dashed var(--border-color);
    .tabsHeader {
      position: relative;
      &::after {
        content: '';
        position: absolute;
        left: 0;
        bottom: -1px;
        width: 100%;
        height: 0;
        border-bottom: 1px dashed var(--border-color, var(--color-border-primary));
      }
    }
  }
  &.activeWrap {
    border-color: var(--color-primary);
    .bodyContent .widgetContentTools {
      display: none;
    }
    // overflow: hidden;
  }
  .tabsHeader {
    padding: 0 var(--space-3) 0;
    margin: 0 0 5px 0;
    overflow-x: auto;
    overflow-y: hidden;
    .tab {
      color: var(--widget-title-color, var(--color-text-title));
      padding: var(--space-3) 10px 6px;
      margin-right: 10px;
      white-space: pre;
      &.active,
      &:hover {
        position: relative;
        margin-bottom: 3px;
        &::after {
          content: '';
          position: absolute;
          left: 0;
          bottom: -3px;
          width: 100%;
          height: 3px;
          background: var(--app-primary-color) !important;
        }
      }
      &.active {
        color: var(--app-primary-color);
        &::after {
          opacity: 1 !important;
        }
      }
      &:hover {
        &::after {
          opacity: 0.4;
        }
      }
    }
    .cardName {
      color: var(--widget-title-color, var(--color-text-title));
    }
  }
  .cardsHeader {
    margin: 0;
    padding-top: var(--space-3);
    &::after {
      content: none !important;
    }
  }
  .tabsBody {
    position: relative;
    .overflowHidden {
      overflow: hidden;
    }
    .overflowYAuto {
      overflow-y: auto;
    }
    .bodyContent {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
    }
  }
  .cardNoSelect .cardDragLine {
    display: block;
  }
  .widgetContent {
    &.richText > .flex {
      height: 100%;
    }
    &.solidBorder {
      border: 1px solid var(--bg-color, var(--color-border-secondary));
    }
    &.dashedBorder {
      border: 1px dashed var(--bg-color, var(--color-border-secondary));
    }
  }
`;

const createLoadableWidgetDisplay = loader => lazy(loader);

const LoadableMobileWidgetDisplay = createLoadableWidgetDisplay(() => import('mobile/CustomPage/WidgetDisplay'));
const LoadableWidgetDisplay = createLoadableWidgetDisplay(() => import('../../WidgetContent/WidgetDisplay'));

export const Tabs = props => {
  const { ids, editable, themeColor, adjustScreen = false, isMobile, widget, setWidget, addRecord } = props;
  const { layoutType, components, customPageConfig = {}, activeContainerInfo = {} } = props;
  const { type, componentConfig = {}, config = {} } = widget;
  const { name, tabs = [], showType = 1, showBorder = true, showName = true } = componentConfig;

  const objectId = _.get(config, 'objectId');

  const historyTab =
    _.find(tabs, {
      id: localStorage.getItem(`${objectId}-tab-active`),
    }) || tabs[0];
  const [currentTab, setCurrentTab] = useState(_.get(historyTab, 'id'));
  const isDark = customPageConfig.pageStyleType === 'dark';
  const titleStyles = customPageConfig.titleStyles || defaultTitleStyles;
  const isTabs = type === 9 || type === 'tabs';
  const isMobileLayout = isMobile || layoutType === 'mobile';
  const tabComponents = components
    .filter(c => c.sectionId === objectId && (isTabs ? c.tabId === currentTab : true))
    .filter(c => (isMobileLayout ? _.get(c, 'mobile.visible') : true));
  const displayRefs = [];
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const WidgetDisplay = isMobile ? LoadableMobileWidgetDisplay : LoadableWidgetDisplay;
  const translateInfo = getTranslateInfo(ids.appId, ids.worksheetId, widget.id);
  useEffect(() => {
    if (
      !_.find(tabs, {
        id: currentTab,
      })
    ) {
      setCurrentTab(_.get(tabs[0], 'id'));
    }
  }, [tabs]);
  useEffect(() => {
    if (isTabs) {
      const filterComponents = components.filter(c => c.type === 6);

      if (isMobile) {
        props.updateLoadFilterComponentCount(filterComponents.length);
      } else {
        props.updatePageInfo({
          loadFilterComponentCount: filterComponents.length,
        });
      }
    }
  }, [currentTab]);
  useEffect(() => {
    const handleResize = () => {
      if (elementRef.current) {
        setWidth(elementRef.current.offsetWidth);
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);

    if (elementRef.current) {
      resizeObserver.observe(elementRef.current);
    }

    return () => {
      if (elementRef.current) {
        resizeObserver.unobserve(elementRef.current);
      }
    };
  }, []);
  useEffect(() => {
    if (!isMobileLayout && !isTabs) {
      handleLayoutChange(getLayout(tabComponents, layoutType));
    }
  }, [showName]);

  const getLayoutConfig = () => {
    const config = LAYOUT_CONFIG[layoutType];
    const wrap = isTabs
      ? document.querySelector(`.tabs-${objectId} .tabsBody`)
      : document.querySelector(`.card-${objectId} .tabsBody`);
    const data = { ...config, width: width || (wrap ? wrap.clientWidth : undefined) };

    if (adjustScreen) {
      const maxH = _.max(tabComponents.map(item => _.get(item, ['web', 'layout'])).map(layout => layout.h + layout.y));

      return { ...data, rowHeight: wrap ? (wrap.offsetHeight - 20) / maxH - 10 : undefined };
    }

    return data;
  };

  const handleLayoutChange = layouts => {
    const res = tabComponents.map((c, index: number) => {
      const data = layouts[index];
      return { ...c, [layoutType]: { ...c[layoutType], layout: _.pick(data, ['x', 'y', 'w', 'h', 'minW', 'minH']) } };
    });

    const getThresholdValue = () => {
      if (layoutType === 'web') {
        if (isTabs) {
          return 3;
        } else {
          return showName ? 2 : 1;
        }
      } else {
        return 2;
      }
    };

    const maxH =
      _.max(res.map(item => _.get(item, [layoutType, 'layout'])).map(layout => layout.h + layout.y)) +
      getThresholdValue();
    const newComponents = components.map(c => {
      const idKey = widget.id ? 'id' : 'uuid';

      let next = c;

      if (c[idKey] === widget[idKey] && [9, 10, 'tabs', 'card'].includes(c.type) && maxH) {
        // 【必须不可变更新】这里原先是直接 `c.web.layout.h = maxH` 改写对象，
        // 而 components 来自 redux store。redux-toolkit 的 immutableStateInvariant
        // 中间件会检测到并【抛异常】：
        //   A state mutation was detected between dispatches, in the path
        //   'customPage.components.N.web.layout.h'
        // 异常冒到 ErrorBoundary，<GridLayout> / <Tabs> 整棵子树被销毁重建 ——
        // 表现是自定义页面在拖动/缩放组件之后整块闪一下重新加载。
        if (layoutType === 'web' && c.web && c.web.layout) {
          next = { ...c, web: { ...c.web, layout: { ...c.web.layout, h: maxH, minH: maxH, maxH } } };
        }

        if (layoutType === 'mobile' && c.mobile && c.mobile.layout) {
          next = { ...c, mobile: { ...c.mobile, layout: { ...c.mobile.layout, h: maxH, minH: maxH, maxH } } };
        }
      }

      return (
        _.find(
          res,
          n => (isTabs ? n.tabId === c.tabId : n.sectionId === c.sectionId) && (n.id || n.uuid) === (c.id || c.uuid),
        ) || next
      );
    });
    props.updateComponents(newComponents);
  };

  const renderGrid = () => {
    const el = _.get(elementRef, 'current') ? elementRef.current.querySelector('.bodyContent') : null;

    if (el) {
      const clientWidth = el.clientWidth - 10;
      const cols = 48;
      const colWidth = clientWidth / cols;
      return (
        <Fragment>
          {Array.from({
            length: cols,
          }).map((_, index) => {
            const stripeWidth = colWidth - 10;
            const offset = stripeWidth * index + 10 + index * 10;
            return (
              <div
                key={index}
                className="cardDragLine dragLine"
                style={{
                  width: stripeWidth,
                  left: offset,
                }}
              ></div>
            );
          })}
        </Fragment>
      );
    } else {
      return null;
    }
  };

  const layout = getLayout(tabComponents, layoutType);
  return (
    <ContentWrap
      className={cx('flexColumn h100', {
        cardWrap: !isTabs,
        cardStyleWrap: showType === 2,
        lucencyStyleWrap: !editable && showType === 1,
        editableWrap: editable && showType === 1,
        activeWrap: editable && activeContainerInfo.sectionId === objectId,
      })}
      style={{
        '--app-primary-color': themeColor,
        '--border-color': isDark ? 'var(--color-on-app-paper-30)' : 'var(--color-border-hover)',
        '--hover-bg-color': isDark ? 'var(--color-on-app-paper-30)' : 'var(--color-background-hover)',
      }}
    >
      <div
        className={cx('tabsHeader flexRow', {
          cardsHeader: !isTabs,
          hide: !isTabs && !showName,
          justifyContentCenter: titleStyles.textAlign === 'center',
        })}
      >
        {tabs.length ? (
          tabs.map((tab, index) => (
            <div
              key={index}
              className={cx('tab disableDrag Font15 bold pointer', `tab-${tab.id}`, {
                active: tab.id === currentTab,
              })}
              onClick={() => {
                setCurrentTab(tab.id);
                localStorage.setItem(`${objectId}-tab-active`, tab.id);
              }}
            >
              {translateInfo[tab.id] || tab.name}
            </div>
          ))
        ) : (
          <div className="cardName" style={{ ...replaceTitleStyle(titleStyles, themeColor) }}>
            {translateInfo.name || name}
          </div>
        )}
      </div>
      <div
        className={cx('tabsBody flex', {
          overflowYAuto: adjustScreen ? true : isMobileLayout,
          // overflowHidden: adjustScreen ? false : !isMobileLayout,
          disableDrag: isTabs || (!isTabs && showName),
        })}
        ref={elementRef}
      >
        {!tabComponents.length && editable && (
          <div className="flexRow alignItemsCenter justifyContentCenter w100 h100 Font15 textSecondary">
            {_l('添加或移动组件')}
          </div>
        )}
        <div className="bodyContent">
          <GridLayout
            className="layout"
            layout={layout}
            isDraggable={editable}
            isResizable={editable}
            // 【必须同时收 .disableDrag】容器里的组件工具栏（widgetContentTools disableDrag）
            // 只带 disableDrag —— 外层网格的 draggableCancel 认这个类，内层只认
            // childrenDisableDrag，两边对不上。结果是卡片/标签页里的组件，mousedown
            // 被内层网格当成拖拽起手，click 被吞掉，设置齿轮怎么点都没反应。
            // 类名不一致是上游 7.4.0 就有的，react-grid-layout 0.17 -> 2.2.4 之后才暴露。
            // 只放宽 cancel 不会让任何原来不能拖的变成能拖，方向是安全的。
            draggableCancel=".childrenDisableDrag,.disableDrag,.chartWrapper .drag,.mui-dialog-container"
            onResizeStart={() => {
              elementRef.current.classList.add('cardNoSelect');
            }}
            onResize={handleLayoutChange}
            onResizeStop={(layout, oldItem) => {
              elementRef.current.classList.remove('cardNoSelect');

              const index = _.findIndex(layout, {
                i: oldItem?.i,
              });

              const getData = _.get(displayRefs[index], ['getData']);

              if (getData && typeof getData === 'function') {
                getData();
              }
            }}
            onLayoutChange={handleLayoutChange}
            {...getLayoutConfig()}
          >
            {tabComponents.map((widget, index: number) => {
              const { type } = widget;
              const { titleVisible } = false;
              const enumType = getEnumType(type);
              const isTransparent = enumType === 'analysis' && _.get(widget, 'config.showType') === 1;
              const widgetConfig = {
                ...customPageConfig,
                originWidgetBgColor: customPageConfig.widgetBgColor,
                widgetBgColor: isTransparent ? 'transparent' : customPageConfig.widgetBgColor,
              };
              return (
                <LayoutContent
                  key={widget.id || index}
                  className={cx('resizableWrap', {
                    disableDrag: !isTabs,
                  })}
                >
                  <WidgetTools
                    ids={ids}
                    enumType={enumType}
                    editable={editable}
                    layoutType={layoutType}
                    iconColor={themeColor}
                    components={components}
                    widget={widget}
                    setWidget={setWidget}
                    getChartData={() => {
                      const { state } = displayRefs[index] || {};
                      return _.get(state, 'reportData') || {};
                    }}
                    setChartData={data => {
                      const chartRef = displayRefs[index];

                      if (chartRef) {
                        chartRef.handleChangeReportData(data);
                      }
                    }}
                  />
                  <div
                    className={cx('widgetContent', enumType, layoutType, {
                      haveTitle: titleVisible,
                      iframeNoneEvent: enumType === 'embedUrl' && editable,
                      solidBorder: showType === 2 && showBorder,
                      dashedBorder: showType === 2 && !showBorder && editable,
                    })}
                    style={{
                      backgroundColor: widgetConfig.widgetBgColor,
                    }}
                  >
                    <div
                      className="flex"
                      style={{
                        height: 'inherit',
                      }}
                    >
                      {isMobile ? (
                        <Suspense fallback={<LoadDiv className="mTop10" />}>
                          <WidgetDisplay
                            ids={ids}
                            widget={widget}
                            pageConfig={widgetConfig}
                            pageComponents={components}
                            componentType={enumType}
                            apk={props.apk}
                            addRecord={addRecord}
                          />
                        </Suspense>
                      ) : (
                        <Suspense fallback={<LoadDiv className="mTop10" />}>
                          <WidgetDisplay
                            ids={ids}
                            widget={widget}
                            setWidget={setWidget}
                            editingWidget={props.editingWidget}
                            isCharge={props.isCharge}
                            config={widgetConfig}
                            themeColor={themeColor}
                            isLock={props.isLock}
                            permissionType={props.permissionType}
                            projectId={props.projectId}
                            editable={editable}
                            layoutType={layoutType}
                            isFullscreen={false}
                            ref={el => {
                              displayRefs[index] = el;
                            }}
                            addRecord={addRecord}
                          />
                        </Suspense>
                      )}
                    </div>
                  </div>
                </LayoutContent>
              );
            })}
          </GridLayout>
          {editable && renderGrid()}
        </div>
      </div>
    </ContentWrap>
  );
};

export default connect(
  (state: RootState) => ({
    activeContainerInfo: state.customPage.activeContainerInfo,
    components: state.customPage.components,
    adjustScreen: state.customPage.adjustScreen,
  }),
  dispatch =>
    bindActionCreators(
      {
        updateComponents,
        updatePageInfo,
      },
      dispatch,
    ),
)(Tabs);
