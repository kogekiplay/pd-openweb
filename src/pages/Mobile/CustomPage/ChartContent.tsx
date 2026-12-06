import { Fragment, useEffect, useLayoutEffect, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useDeepCompareEffect } from 'react-use';
import { Popup, SpinLoading } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import report from 'statistics/api/report';
import { reportTypes } from 'statistics/Charts/common';
import type { ReportConfiguration } from 'statistics/common/reportConfigUtils';
import { version } from 'statistics/common/reportConfigUtils';
import { fillValueMap } from 'statistics/common/reportDataUtils';
import { createLatestRequest } from 'src/common/latestRequest';
import { formatFiltersGroup } from 'src/pages/customPage/components/editWidget/filter/util';
import { formatLinkageFiltersGroup } from 'src/pages/customPage/util';
import type { RootState } from 'src/redux/types';
import { getFilledRequestParams } from 'src/utils/common';
import Chart from '../components/Chart';
import ChartFilter from '../components/Chart/Filter';
import ChartSort from '../components/Chart/Sort';
import * as actions from './redux/actions';

type MobileReportData = Partial<ReportConfiguration> &
  Pick<ReportConfiguration['filter'], 'rangeType' | 'rangeValue' | 'filterRangeId'> & {
    appType?: number | undefined;
    particleSizeType?: number | undefined;
    reportId?: string | undefined;
    status?: number | undefined;
  };

const ModalContent = styled.div`
  background-color: var(--color-background-primary);
  .itemWrapper {
    flex-wrap: wrap;
    justify-content: flex-start;
    .item {
      width: 30%;
      margin-right: 3%;
      margin-bottom: 10px;
      padding: 6px 0;
      text-align: center;
      border-radius: var(--radius-pill);
      background-color: var(--color-background-secondary);
    }
    .active {
      color: var(--color-primary-text) !important;
      background-color: var(--color-primary-10);
    }
  }
  .filterCloseBtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    cursor: pointer;
  }
  .scrollView {
    overflow: auto;
    max-height: 400px;
  }
`;

const HorizontalChartContent = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding-left: calc(var(--space-5) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-top, 0px))) !important;
  padding-right: calc(var(--space-5) + max(env(safe-area-inset-right, 0px), env(safe-area-inset-bottom, 0px))) !important;
  transform: rotate(90deg);
  transform-origin: top left;
  height: ${props => `${props.height}px`};
  width: ${props => `${props.width}px`};
  left: ${props => `${props.height}px`};
  .count {
    color: var(--color-text-title);
    font-weight: 500;
    font-size: var(--font-2xl);
    font-family:
      system-ui,
      BlinkMacSystemFont,
      segoe ui,
      Roboto,
      Helvetica,
      Arial,
      sans-serif,
      apple color emoji,
      segoe ui emoji,
      segoe ui symbol;
  }
  .allow {
    border-radius: var(--radius-circle);
    background: var(--color-background-secondary);
  }
`;

function ChartComponent(props) {
  const { linkageFiltersGroup = [], linkageMatch = {}, onUpdateLinkageFiltersGroup = _.noop } = props;
  const {
    widget,
    pageId,
    reportId,
    name,
    filters = [],
    pageComponents,
    appId,
    projectId,
    themeColor,
    filtersGroup = [],
    onLoad,
    isHorizontal,
    needUpdate,
  } = props;
  const mobileCount = _.get(widget, 'config.mobileCount');
  const mobileFontSize = _.get(widget, 'config.mobileFontSize');
  const [loading, setLoading] = useState(true);
  const [zoomLoading, setZoomLoading] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [data, setData] = useState<MobileReportData>({ name });
  const [zoomData, setZoomData] = useState<MobileReportData>({ name });
  const [defaultData, setDefaultData] = useState<MobileReportData>();
  const pageConfig = {
    ...props.pageConfig,
    filters: filters.length ? filters : undefined,
    filtersGroup: filtersGroup.length ? filtersGroup : undefined,
  };

  const [mainRequest] = useState(createLatestRequest);
  const [zoomRequest] = useState(createLatestRequest);

  useLayoutEffect(
    () => () => {
      mainRequest.cancel();
      zoomRequest.cancel();
    },
    [pageId, reportId],
  );

  useDeepCompareEffect(() => {
    setDefaultData(undefined);
    handleReportRequest(undefined, true);
    if (zoomVisible) handleNextReportRequest(zoomData.reportId || reportId);
  }, [pageId, reportId, filters, filtersGroup, linkageFiltersGroup, needUpdate]);

  const handleReportRequest = (param?, resetDefault = false) => {
    let requestParam = {
      pageId,
      reportId,
      version,
      filters: [
        filters.length ? filters : undefined,
        filtersGroup.length ? filtersGroup : undefined,
        linkageFiltersGroup.length ? linkageFiltersGroup : undefined,
      ].filter(_ => _),
      ...getFilledRequestParams({}),
    };

    if (param) {
      Object.assign(
        requestParam,
        {
          rangeType: data.rangeType,
          filterRangeId: data.filterRangeId,
          particleSizeType: data.particleSizeType || null,
          rangeValue: data.rangeValue,
          sorts: data.sorts,
        },
        param,
      );
    }

    setLoading(true);
    const request = report.getData(requestParam);
    const { isCurrent, finish } = mainRequest.start(request);
    return request
      .then(data => {
        if (!isCurrent()) return;
        const result = fillValueMap({ ...data, reportId });
        setData(result);
        if (resetDefault || _.isEmpty(defaultData)) setDefaultData({ ...data, reportId });
        onLoad?.({ ...data, reportId });
      })
      .catch(() => {
        if (isCurrent()) setData({ name, reportId, status: 0 });
      })
      .finally(() => {
        if (!isCurrent()) return;
        finish();
        setLoading(false);
      });
  };

  const handleNextReportRequest = (reportId, param?) => {
    let requestParam = {
      pageId,
      reportId,
      version,
      filters: [
        filters.length ? filters : undefined,
        filtersGroup.length ? filtersGroup : undefined,
        linkageFiltersGroup.length ? linkageFiltersGroup : undefined,
      ].filter(_ => _),
      ...getFilledRequestParams({}),
    };

    if (param) {
      Object.assign(
        requestParam,
        {
          rangeType: zoomData.rangeType,
          filterRangeId: zoomData.filterRangeId,
          particleSizeType: zoomData.xaxes?.particleSizeType || null,
          rangeValue: zoomData.rangeValue,
          sorts: zoomData.sorts,
        },
        param,
      );
    }

    setZoomLoading(true);
    const request = report.getData(requestParam);
    const { isCurrent, finish } = zoomRequest.start(request);
    return request
      .then(data => {
        if (isCurrent()) setZoomData(fillValueMap({ ...data, reportId }));
      })
      .catch(() => {
        // Keep the last successful zoom result available for retry.
      })
      .finally(() => {
        if (!isCurrent()) return;
        finish();
        setZoomLoading(false);
      });
  };

  const handleOpenFilterModal = () => {
    const newFilterVisible = !filterVisible;
    setFilterVisible(newFilterVisible);
  };

  const handleOpenZoomModal = () => {
    if (zoomVisible) {
      zoomRequest.cancel();
      setZoomLoading(false);
    } else {
      setZoomData(data);
      if (loading) handleNextReportRequest(reportId);
    }
    setZoomVisible(!zoomVisible);
  };

  const DialogContent = () => {
    return (
      <Fragment>
        <div className="titleWrapper flexRow valignWrapper pTop10 pBottom10 pLeft15 pRight8">
          <div className="Font13 textTertiary flex Bold">{_l('筛选与排序')}</div>
          <span className="filterCloseBtn" onClick={handleOpenFilterModal}>
            <Icon className="Font20 textTertiary" icon="cancel" />
          </span>
        </div>
        <div className="flex scrollView">
          {data.appType === 1 && (
            <ChartFilter
              data={zoomVisible ? zoomData : data}
              defaultData={defaultData}
              onChange={data => {
                if (zoomVisible) {
                  handleNextReportRequest(zoomData.reportId, data);
                } else {
                  handleReportRequest(data);
                }
              }}
            />
          )}
          {![reportTypes.CountryLayer, reportTypes.NumberChart].includes(data.reportType) && (
            <Fragment>
              <ChartSort
                currentReport={zoomVisible ? zoomData : data}
                onChangeCurrentReport={data => {
                  if (zoomVisible) {
                    handleNextReportRequest(zoomData.reportId, data);
                  } else {
                    handleReportRequest(data);
                  }
                }}
              />
            </Fragment>
          )}
        </div>
      </Fragment>
    );
  };

  const isMobileChartPage = location.href.includes('mobileChart');
  const chartProps = {
    appId,
    projectId,
    linkageMatch,
    onUpdateLinkageFiltersGroup,
    loading,
    pageConfig: {
      ...pageConfig,
      pageStyleType: pageConfig.pageStyleType || 'light',
    },
    themeColor,
    mobileFontSize,
    onOpenFilterModal: handleOpenFilterModal,
    onOpenZoomModal: handleOpenZoomModal,
  };

  return (
    <Fragment>
      <Chart
        data={data}
        widget={widget}
        mobileCount={mobileCount}
        onOpenFilterModal={handleOpenFilterModal}
        {...chartProps}
      />
      <Popup visible={zoomVisible} onClose={handleOpenZoomModal} className="h100" position="left">
        <HorizontalChartContent
          className="horizontalChartContent leftAlign pAll20"
          height={document.documentElement.clientWidth}
          width={document.documentElement.clientHeight}
        >
          {zoomVisible && (
            <Chart
              isHorizontal={!_.isUndefined(isHorizontal) ? isHorizontal : true}
              pageComponents={pageComponents}
              data={zoomData}
              widget={widget}
              {...chartProps}
              loading={zoomLoading}
              onLoadBeforeData={(index: number) => {
                const data = pageComponents[index];
                handleNextReportRequest(data.value);
              }}
              onLoadNextData={(index: number) => {
                const data = pageComponents[index];
                handleNextReportRequest(data.value);
              }}
            />
          )}
        </HorizontalChartContent>
      </Popup>
      <Popup
        destroyOnClose
        style={{
          ...(isMobileChartPage ? { height: '80%' } : {}),
          zIndex: 1010,
          ['--z-index' as string]: '1010',
        }}
        visible={filterVisible}
        onClose={handleOpenFilterModal}
        onMaskClick={handleOpenFilterModal}
        className={cx('mobileNewRecordDialog', { horizontalChartDialog: zoomVisible })}
      >
        {zoomVisible ? (
          <HorizontalChartContent
            className="horizontalChartContent"
            height={document.documentElement.clientWidth}
            width={document.documentElement.clientHeight / 2}
          >
            <ModalContent className="leftAlign flexColumn h100">{DialogContent()}</ModalContent>
          </HorizontalChartContent>
        ) : (
          <ModalContent className="leftAlign flexColumn h100">{DialogContent()}</ModalContent>
        )}
      </Popup>
    </Fragment>
  );
}

const emptyArray = [];

function ChartContent(props) {
  const { widget, filterComponents, loadFilterComponentCount } = props;
  const columnWidthConfig = _.get(widget, 'config.columnWidthConfig');
  const objectId = _.get(widget, 'config.objectId');
  const [visible, setVisible] = useState(false);
  const [sheetId, setSheetId] = useState(null);
  const filtersGroup = formatFiltersGroup(objectId, props.filtersGroup);
  const { linkageFiltersGroup = [], initiateChartIds = [] } = sheetId
    ? formatLinkageFiltersGroup({ sheetId, reportId: widget.value, objectId }, props.linkageFiltersGroup)
    : {};

  useEffect(() => {
    const root = document.querySelector('#componentsWrap');
    const chart = root?.querySelector(`.widgetContent .analysis-${widget.id}`);
    let observer: IntersectionObserver | undefined;
    if (chart && typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(
        entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            observer?.disconnect();
            setVisible(true);
          }
        },
        { root },
      );
      observer.observe(chart);
    } else {
      setVisible(true);
    }

    if (columnWidthConfig) {
      sessionStorage.setItem(`pivotTableColumnWidthConfig-${widget.value}`, columnWidthConfig);
    }

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refreshKey = `refresh-${objectId}`;
    const refresh = () => {
      setVisible(false);
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => setVisible(true), 100);
    };
    window[refreshKey] = refresh;

    return () => {
      observer?.disconnect();
      clearTimeout(refreshTimer);
      if (window[refreshKey] === refresh) delete window[refreshKey];
    };
  }, [widget.id, widget.value, objectId, columnWidthConfig]);

  if (
    !_.get(window, 'shareState.shareId') &&
    !widget.tabId &&
    filterComponents.length &&
    loadFilterComponentCount < filterComponents.length
  ) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  const isClickSearch = !!filterComponents
    .map(data => {
      const { filters, advancedSetting } = data;
      const result = _.find(filters, { objectId });
      return result && advancedSetting.clicksearch === '1';
    })
    .filter(n => n).length;

  if (isClickSearch && !filtersGroup.length) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <span className="Font15 bold textTertiary">{_l('执行查询后显示结果')}</span>
      </div>
    );
  }

  if (!visible) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  return (
    <ChartComponent
      {...props}
      linkageMatch={props.linkageFiltersGroup[widget.id]}
      filtersGroup={filtersGroup.length ? filtersGroup : emptyArray}
      linkageFiltersGroup={linkageFiltersGroup.length ? linkageFiltersGroup : undefined}
      initiateChartInfo={initiateChartIds.map(id => props.linkageFiltersGroup[id])}
      onUpdateLinkageFiltersGroup={data => {
        data.objectId = objectId;
        data.widgetId = widget.id;
        props.updateLinkageFiltersGroup(widget.id, data);
      }}
      onLoad={result => setSheetId(result.appId)}
    />
  );
}

export const StateChartContent = connect(
  (state: RootState) => ({
    filtersGroup: state.mobile.filtersGroup,
    linkageFiltersGroup: state.mobile.linkageFiltersGroup,
    filterComponents: state.mobile.filterComponents,
    loadFilterComponentCount: state.mobile.loadFilterComponentCount,
  }),
  dispatch => bindActionCreators(_.pick(actions, ['updateLinkageFiltersGroup']), dispatch),
)(ChartContent);

export default ChartComponent;
