import React, { lazy, Suspense, useEffect, useState } from 'react';
import styled from 'styled-components';
import { Icon, LoadDiv, SortableList } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import favoriteApi from 'src/api/favorite';
import { CardItem } from './utils';
import './style.less';

const ChartSkeletonList = styled.div`
  padding: 0 var(--space-5) var(--space-2);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-5);

  .chartSkeletonCard {
    width: calc(50% - 10px);
    height: 300px;
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-md);
    padding: var(--space-5);
    background: var(--color-background-card);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .chartSkeletonTitle {
    width: 42%;
    height: 16px;
    border-radius: var(--radius-xs);
    background-color: var(--color-background-secondary);
  }

  .chartSkeletonBody {
    flex: 1;
    width: 100%;
    border-radius: var(--radius-md);
    background-color: var(--color-background-secondary);
  }
`;

const ChartEmptySvg = styled.svg`
  width: 80px;
  height: 80px;
  margin-bottom: var(--space-2);
  display: block;
`;

function ChartEmptyIllustration() {
  return (
    <ChartEmptySvg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <rect
        x="10"
        y="14"
        width="60"
        height="52"
        rx="10"
        fill="var(--color-background-secondary)"
        stroke="var(--color-border-primary)"
        strokeWidth="1.5"
      />
      <line x1="18" y1="30" x2="62" y2="30" stroke="var(--color-border-secondary)" strokeWidth="1.25" />
      <line x1="18" y1="43" x2="62" y2="43" stroke="var(--color-border-secondary)" strokeWidth="1.25" />
      <line
        x1="18"
        y1="56"
        x2="62"
        y2="56"
        stroke="var(--color-border-primary)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect x="23" y="42" width="8" height="14" rx="2.5" fill="var(--color-border-primary)" opacity="0.7" />
      <rect x="36" y="34" width="8" height="22" rx="2.5" fill="var(--color-border-primary)" opacity="0.9" />
      <rect
        x="49"
        y="24"
        width="8"
        height="32"
        rx="2.5"
        fill="var(--color-primary-transparent)"
        stroke="var(--color-primary)"
        strokeWidth="1.5"
      />
      <path
        d="M27 36L40 28L53 20"
        stroke="var(--color-text-tertiary)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.65"
      />
      <circle cx="53" cy="20" r="2.5" fill="var(--color-primary)" />
    </ChartEmptySvg>
  );
}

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

type CollectionChart = {
  favoriteId: string;
  reportId: string;
  pageId: string;
  appId: string;
  viewId: string;
};
type CollectionChartsProps = {
  projectId: string;
  reportAutoRefreshTimer?: number | undefined;
  flag?: boolean | number | null | undefined;
  currentTheme: { chartCollectIcon?: string | undefined };
};

export default function CollectionCharts(props: CollectionChartsProps) {
  const { projectId, reportAutoRefreshTimer, flag, currentTheme } = props;
  const [chartList, setChartList] = useState<CollectionChart[]>([]);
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

  const onSort = (newItems: CollectionChart[]) => {
    setChartList(newItems);
    const newSortIds = newItems.map(item => item.favoriteId);
    favoriteApi.updateReportSort({
      projectId,
      reportIds: newSortIds,
    });
  };

  const renderItem = ({ item, DragHandle }: { item: CollectionChart; DragHandle: import('ming-ui/components/SortableList').SortableDragHandle }) => {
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
        <ChartSkeletonList>
          {[0, 1].map(key => (
            <div key={key} className="chartSkeletonCard">
              <div className="chartSkeletonTitle pd-shimmer" />
              <div className="chartSkeletonBody pd-shimmer" />
            </div>
          ))}
        </ChartSkeletonList>
      ) : chartList.length ? (
        <ChartListWrapper>
          <SortableList
            useDragHandle
            items={chartList}
            itemClassName="chartItem"
            renderItem={renderItem as (options: import('ming-ui/components/SortableList').SortableRenderItemOptions<CollectionChart>) => React.ReactNode}
            itemKey="favoriteId"
            helperClass="chartSortItemHelper"
            onSortEnd={onSort}
          />
        </ChartListWrapper>
      ) : (
        <div className="emptyWrapper">
          <ChartEmptyIllustration />
          <span>{_l('没有图表')}</span>
        </div>
      )}
    </CardItem>
  );
}
