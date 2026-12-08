import { Fragment, useLayoutEffect, useState } from 'react';
import type { ComponentType, Ref } from 'react';
import type { AppWidget, AppWidgetLayout } from '../../redux/types';
import type { CustomPageConfig } from '../../configTypes';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import 'react-grid-layout/css/styles.css';
import type { LayoutItem, LegacyReactGridLayoutProps } from 'react-grid-layout/legacy';
import GridLayout from 'react-grid-layout/legacy';
import cx from 'classnames';
import { get, max, throttle } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import 'src/pages/customPage/reactGridLayoutOverrides.css';
import { APP_ROLE_TYPE } from 'src/pages/worksheet/constants/enum';
import type { RootState } from 'src/redux/types';
import { COLUMN_HEIGHT } from '../../config';
import * as actions from '../../redux/action';
import { getEnumType, getLayout } from '../../util';
import WidgetDisplay from './WidgetDisplay';
import WidgetTools from './WidgetTools';
import WidthProvider from './widthProvider';

const AutoWidthGridLayout = WidthProvider<Omit<LegacyReactGridLayoutProps, 'width'>>(GridLayout);

export const LayoutContent = styled.div`
  &.resizableWrap&.resizing {
    border: 1px solid var(--adm-color-primary);
    > .widgetContent > div > div.layoutInfo,
    > .widgetContent > div > div > div.layoutInfo {
      display: block;
    }
  }
  &.resizableWrap-tabs,
  &.resizableWrap-card {
    & > .react-resizable-handle {
      cursor: ew-resize !important;
    }
  }
  &:hover {
    z-index: 1;
    > .widgetContentTools {
      visibility: visible;
    }
  }
  &[richText-offset-top] {
    top: 25px;
  }
  .widgetContentTools.show {
    display: flex !important;
    visibility: visible !important;
  }
  .widgetContentTools {
    &.card,
    &.tabs {
      display: none;
    }
  }
  .widgetContentTools,
  &.resizing .widgetContentTools {
    visibility: hidden;
  }
  .widgetContent {
    position: absolute;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background-color: var(--color-background-primary);
    border-radius: var(--radius-sm);
    overflow: auto;
    transition: box-shadow 0.2s;
    &.richText {
      overflow: inherit;
      background: transparent !important;
      .editorNull {
        border: none;
      }
    }
    &.analysis,
    &.carousel {
      overflow: hidden;
    }
    &.filter {
      justify-content: center;
      padding: 0 10px;
    }
    &.view.widgetIsDark {
      .SingleViewHeader {
        border-color: transparent;
      }
      .customWidgetIframe {
        border: none;
      }
    }
    &.filter.mobile {
      background-color: transparent;
      box-shadow: none;
      padding: 0;
      + span.react-resizable-handle {
        display: none;
      }
    }
    &.tabs,
    &.card,
    &.image,
    &.subsection {
      background: transparent !important;
      > div,
      .image {
        padding: 0;
      }
    }
    &.card {
      box-shadow: none !important;
      .card {
        border-radius: 0 !important;
        background-color: transparent !important;
      }
      > div {
        padding: 0;
      }
    }
    &.haveTitle {
      height: calc(100% - 40px);
    }
    .g2-tooltip {
      position: fixed !important;
      z-index: 10 !important;
    }
  }
  .iframeNoneEvent iframe {
    pointer-events: none;
  }
  .componentTitle {
    color: var(--title-color);
    width: 100%;
    height: 32px;
    line-height: 32px;
    margin-bottom: var(--space-2);
    font-size: var(--font-lg);
    input {
      border: none;
      height: 32px;
      line-height: 32px;
      background: transparent;
      min-width: 60px;
      max-width: 100%;
      width: 100%;
      box-sizing: border-box;
      transition: width border-bottom 0.2s;
      padding-right: var(--space-4);
      font-size: var(--font-lg);
      &::placeholder {
        color: var(--color-text-disabled);
      }
      &:focus {
        border-bottom: 2px solid var(--color-primary);
      }
    }
  }
  .titleSign {
    width: 5px;
    height: 24px;
    margin: 0 10px 0 0;
    border-radius: var(--radius-sm);
  }
  .componentsWrap {
    padding: 0 0 var(--space-1) 0;
    height: 100%;
  }
  .react-resizable-handle {
    z-index: 1;
  }
`;

export const LAYOUT_CONFIG = {
  web: {
    rowHeight: COLUMN_HEIGHT,
    margin: [10, 10],
    cols: 48,
  },
  mobile: {
    rowHeight: 40,
    margin: [10, 10],
    cols: 2,
  },
};

type LayoutType = keyof typeof LAYOUT_CONFIG;
interface ChartDisplayHandle {
  getData?: (() => void) | undefined;
  handleChangeReportData: (data: object) => void;
  state?: { reportData?: object | undefined } | undefined;
}
interface WidgetContentProps {
  components: AppWidget[];
  layoutType?: LayoutType | undefined;
  ids?: object | undefined;
  editable?: boolean | undefined;
  sheetListVisible?: boolean | undefined;
  updateLayout?: typeof actions.updateLayout | undefined;
  addRecord?: (() => void) | undefined;
  editingWidget?: AppWidget | undefined;
  config?: CustomPageConfig | undefined;
  setWidget?: (() => void) | undefined;
  isFullscreen?: boolean | undefined;
  adjustScreen?: boolean | undefined;
  widgetIsDark?: boolean | undefined;
  apk: { iconColor?: string | undefined; projectId?: string | undefined };
  isCharge?: boolean | undefined;
  appPkg: {
    iconColor?: string | undefined;
    projectId?: string | undefined;
    permissionType?: number | undefined;
    isLock?: boolean | undefined;
  };
}
const ContentDisplay = WidgetDisplay as ComponentType<Record<string, unknown> & { ref?: Ref<ChartDisplayHandle> }>;

function WidgetContent(props: WidgetContentProps) {
  const {
    layoutType = 'web',
    ids = {},
    editable = true,
    sheetListVisible = false,
    updateLayout = _.noop,
    addRecord = _.noop,
    editingWidget = {},
    config = {},
    setWidget = _.noop,
    isFullscreen = false,
    adjustScreen,
    widgetIsDark,
    apk,
    isCharge,
    appPkg,
  } = props;
  const components = props.components.filter(c => !c.sectionId);
  const [, setHeight] = useState(window.innerHeight);
  const displayRefs: Array<ChartDisplayHandle | null> = [];

  useLayoutEffect(() => {
    const handle = () => {
      const height = window.innerHeight;

      setHeight(lastHeight => (Math.abs(height - lastHeight) >= COLUMN_HEIGHT ? height : lastHeight));
    };

    const throttledHandle = throttle(handle);

    window.addEventListener('resize', throttledHandle);
    return () => {
      window.removeEventListener('resize', throttledHandle);
      throttledHandle.cancel();
    };
  }, []);

  const getLayoutConfig = () => {
    const config = LAYOUT_CONFIG[layoutType] as { rowHeight: number; margin: [number, number]; cols: number };
    const $wrap = document.getElementById('componentsWrap');
    if (layoutType !== 'web' || !adjustScreen || !$wrap) return config;
    const maxH = max(components.map(item => get(item, ['web', 'layout']) as AppWidgetLayout).map(layout => layout.h! + layout.y!));
    return { ...config, rowHeight: ((isFullscreen ? window.screen.height : $wrap.offsetHeight) - 10) / maxH! - 10 };
  };

  const handleLayoutChange = (layouts: readonly LayoutItem[]) => {
    setTimeout(() => updateLayout({ layouts: layouts as LayoutItem[], layoutType, components, adjustScreen }));
  };

  const layout = getLayout(components, layoutType);

  return (
    <Fragment>
      <AutoWidthGridLayout
        className="layout"
        sheetListVisible={sheetListVisible}
        isDraggable={editable}
        isResizable={editable}
        isFullscreen={isFullscreen}
        layoutType={layoutType}
        draggableCancel=".disableDrag,.chartWrapper .drag,.mui-dialog-container"
        onResizeStart={() => {
          document.body.classList.add('pageNoSelect');
        }}
        onResizeStop={(layout, oldItem) => {
          document.body.classList.remove('pageNoSelect');
          const index = _.findIndex(layout, { i: oldItem?.i });
          const getData = _.get(displayRefs[index], ['getData']);

          if (getData && typeof getData === 'function') {
            getData();
          }
        }}
        layout={layout}
        onResize={handleLayoutChange}
        onLayoutChange={handleLayoutChange}
        {...getLayoutConfig()}
      >
        {components.map((widget, index: number) => {
          const { id, type } = widget;
          const { titleVisible } = widget[layoutType] || {};
          const enumType = getEnumType(type);
          const iconColor = appPkg.iconColor || apk.iconColor;
          const isTransparent = enumType === 'analysis' && _.get(widget, 'config.showType') === 1;
          const widgetConfig = {
            ...config,
            originWidgetBgColor: config.widgetBgColor,
            widgetBgColor: isTransparent ? 'transparent' : config.widgetBgColor,
          };
          return (
            <LayoutContent key={`${id || index}`} className={cx('resizableWrap', `resizableWrap-${enumType}`)}>
              <WidgetTools
                ids={ids}
                enumType={enumType}
                editable={editable}
                layoutType={layoutType}
                iconColor={iconColor}
                components={components}
                widget={widget}
                setWidget={setWidget}
                getChartData={() => {
                  const { state } = displayRefs[index] || {};
                  return _.get(state, 'reportData') || {};
                }}
                setChartData={(data: object) => {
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
                  widgetIsDark,
                })}
                style={{
                  backgroundColor: widgetConfig.widgetBgColor,
                }}
              >
                <ContentDisplay
                  widget={widget}
                  setWidget={setWidget}
                  editingWidget={editingWidget}
                  ids={ids}
                  isCharge={isCharge && !(appPkg.isLock || appPkg.permissionType === APP_ROLE_TYPE.RUNNER_ROLE)}
                  config={widgetConfig}
                  themeColor={iconColor}
                  isLock={appPkg.isLock}
                  permissionType={appPkg.permissionType}
                  projectId={appPkg.projectId || apk.projectId}
                  ref={el => {
                    displayRefs[index] = el;
                  }}
                  editable={editable}
                  layoutType={layoutType}
                  isFullscreen={isFullscreen}
                  addRecord={addRecord}
                />
              </div>
            </LayoutContent>
          );
        })}
      </AutoWidthGridLayout>
    </Fragment>
  );
}

export default ErrorBoundary.wrap(
  connect(
    (state: RootState) => ({
      sheetListVisible: state.sheetList.isUnfold,
      isCharge: state.sheet.isCharge || state.appPkg.permissionType === 2,
      appPkg: state.appPkg,
    }),
    dispatch => bindActionCreators(actions, dispatch),
  )(WidgetContent),
);
