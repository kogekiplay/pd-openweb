import React, { lazy, Suspense, useEffect, useState } from 'react';
import chartEmptyImg from 'staticfiles/images/chart.png';
import styled from 'styled-components';
import { Icon, LoadDiv, SortableList } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import favoriteApi from 'src/api/favorite';
import { CardItem } from './utils';
import './style.less';

const ChartListWrapper = styled.div`
  min-height: 300px;
  padding: 0 var(--space-5) var(--space-2);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);

  .chartItem {
    z-index: 10;
    position: relative;
    width: calc(50% - 10px);
    height: 300px;
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-md);
    padding: 10px var(--space-5) var(--space-5) var(--space-5);
    background: var(--color-background-card);
    .dragWrap {
      display: none;
      align-items: center;
      justify-content: center;
      position: absolute;
      left: 8px;
      top: 22px;
      color: var(--color-text-tertiary);
      cursor: pointer;
      border-radius: var(--radius-xs);
      &:hover {
        color: var(--color-primary-text);
        opacity: 1;
      }
      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 2px var(--pd-focus-ring, var(--color-primary-focus));
      }
    }
    &:hover,
    &:focus-within {
      .dragWrap {
        display: inline-flex;
      }
    }
    @media (hover: none) and (pointer: coarse) {
      .dragWrap {
        display: inline-flex;
        opacity: 0.72;
      }
    }
    .reportName {
      margin-left: 5px;
    }
  }
`;
const LoadableChart = lazy(() => import('src/pages/Statistics/Card'));

export default function CollectionCharts(props) {
  const { projectId, reportAutoRefreshTimer, flag, currentTheme } = props;
  const [chartList, setChartList] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    favoriteApi
      .getAllFavorites({
        projectId,
        type: 2,
        isRefresh: 1,
      })
      .then(res => {
        if (res) {
          setChartList(res);
          setLoading(false);
        }
      });
  }, [projectId, flag]);

  const onSort = newItems => {
    setChartList(newItems);
    const newSortIds = newItems.map(item => item.favoriteId);
    favoriteApi.updateReportSort({
      projectId,
      reportIds: newSortIds,
    });
  };

  const renderItem = ({ item, DragHandle }) => {
    return (
      <React.Fragment>
        <DragHandle>
          <Tooltip title={_l('拖拽')}>
            <span className="dragWrap" role="button" tabIndex={0} aria-label={_l('拖拽排序')}>
              <Icon icon="drag" className="Font14" />
            </span>
          </Tooltip>
        </DragHandle>
        <Suspense fallback={<LoadDiv className="mTop10" />}>
          <LoadableChart
            report={{
              id: item.reportId,
            }}
            pageId={item.pageId}
            projectId={projectId}
            appId={item.appId}
            viewId={item.viewId}
            sourceType={3}
            customPageConfig={{
              refresh: reportAutoRefreshTimer,
            }}
            onCancelFavorite={() => {
              const newChartList = chartList.filter(chart => chart.favoriteId !== item.favoriteId);
              setChartList(newChartList);
            }}
          />
        </Suspense>
      </React.Fragment>
    );
  };

  return (
    <CardItem className="sortItem overflowHidden">
      <div className="cardTitle">
        <div className="titleText">
          {currentTheme.chartCollectIcon && <img src={currentTheme.chartCollectIcon} />}
          {_l('图表收藏')}
        </div>
      </div>
      {loading ? (
        <LoadDiv className="mTop10" />
      ) : chartList.length ? (
        <ChartListWrapper>
          <SortableList
            useDragHandle
            items={chartList}
            itemClassName="chartItem"
            renderItem={renderItem}
            itemKey="favoriteId"
            helperClass="chartSortItemHelper"
            onSortEnd={onSort}
          />
        </ChartListWrapper>
      ) : (
        <div className="emptyWrapper">
          <img src={chartEmptyImg} />
          <span>{_l('没有图表')}</span>
        </div>
      )}
    </CardItem>
  );
}
