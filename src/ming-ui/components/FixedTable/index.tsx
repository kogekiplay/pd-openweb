import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { GridImperativeAPI } from 'react-window';
import Hammer from 'hammerjs';
import _, { includes } from 'lodash';
import { OverlayScrollbars } from 'overlayscrollbars';
import { bool, func, number } from 'prop-types';
import { getScrollBarWidth } from 'src/utils/common';
import styled from 'src/utils/typedStyled';
import Skeleton from '../Skeleton';
import Grid from './Grid';
import { measureRowHeights } from './rowMeasurement';
import { computeAnchoredScrollTop, computeScrollAnchor, resolveScrollAfterResize } from './scrollAnchor';
import ScrollBar from './ScrollBar';
import type { EmptyFixedTableProps, FixedTableCache, FixedTableProps, GridId, GridProps, HammerCache } from './types';
import { useRefCache } from './useRefCache';

function wheelTarget(event: WheelEvent): Element {
  if (!(event.target instanceof Element)) throw new TypeError('Missing table wheel target');
  return event.target;
}
const EMPTY_TABLE_DATA = {};
function hasTableData<Data extends object>(
  props: FixedTableProps<Data> | EmptyFixedTableProps,
): props is FixedTableProps<Data> {
  return props.tableData !== undefined;
}

const Con = styled.div`
  position: relative;
  border-top: 1px solid var(--color-background-disabled);
  > div {
    box-sizing: border-box;
  }
  overscroll-behavior-x: none;
  &:hover {
    .scroll-x,
    .scroll-y {
      .os-scrollbar {
        visibility: visible !important;
        opacity: 1 !important;
      }
    }
  }
`;

const TableBorder = styled.div`
  border-left: 1px solid var(--color-background-secondary);
  width: 0px;
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 1;
`;

function sum(array: number[] = []): number {
  return array.reduce((a, b) => a + b, 0);
}

// 只更新 react-window 网格，滚动条 viewport 是位置来源，不能反向写回形成反馈循环。
function setScrollX(cache: FixedTableCache, newLeft: number | undefined): void {
  const left = Number(newLeft);
  const names: GridId[] = ['top-center', 'main-center', 'bottom-center'];
  names.forEach(name => {
    const el = cache[name]?.element;
    if (el && el.scrollLeft !== left) el.scrollLeft = left;
  });
}

function setScrollY(cache: FixedTableCache, newTop: number): void {
  if (newTop < 0) newTop = 0;
  const names: GridId[] = ['main-left', 'main-center', 'main-right'];
  names.forEach(name => {
    const el = cache[name]?.element;
    if (el && el.scrollTop !== newTop) el.scrollTop = newTop;
  });
}

function FixedTable(props: EmptyFixedTableProps): ReactElement;
function FixedTable<Data extends object>(props: FixedTableProps<Data>): ReactElement;
function FixedTable<Data extends object>(props: FixedTableProps<Data> | EmptyFixedTableProps): ReactElement {
  const ref = props.ref;
  const {
    noRenderEmpty,
    isGroupTableView,
    isSubList,
    loading,
    showLoadingMask,
    loadingMaskChildren = null,
    className,
    showHead,
    showFoot,
    width,
    columnHeadHeight = 34,
    rowCount,
    disableYScroll,
    columnCount,
    barWidth = getScrollBarWidth(),
    sheetColumnWidths = {},
    rowHeight = 34,
    getColumnWidth,
    getRowHeight: customGetRowHeight,
    rowMeasurement: providedRowMeasurement,
    leftFixedCount = 0,
    rightFixedCount = 0,
    hasSubListFooter,
    defaultScrollLeft, // 默认横向滚动距离
    renderEmpty, // 渲染空状态
    disablePanVertical,
    tableFooter,
    onScroll = () => {},
    renderCompInMainCenter,
  } = props;
  const getRowHeight = useCallback(
    (index: number) => (customGetRowHeight ? customGetRowHeight(index) : rowHeight || 34),
    [customGetRowHeight, rowHeight],
  );
  let height = props.height;
  let withFooterHeight = props.height;
  const hasFooter = tableFooter && tableFooter.height;

  if (hasFooter) {
    withFooterHeight += tableFooter.height;
  }

  const bottomFixedCount = showFoot ? 1 : 0;
  const topFixedCount = showHead ? 1 : 0;
  const conRef = useRef<HTMLDivElement>(null);
  const tableContainer = (): HTMLDivElement => {
    if (!conRef.current) throw new TypeError('Missing table container');
    return conRef.current;
  };
  // 滚动槽可在翻页或布局变化时重挂，事件中使用当前 viewport。
  const getViewport = (axis: 'x' | 'y') =>
    conRef.current?.querySelector<HTMLElement>(`.scroll-${axis} .scroll-viewport`);
  const [hammerCache, setHammer] = useRefCache<HammerCache>({});
  const [cache, set] = useRefCache<FixedTableCache>({
    left: 0,
    top: 0,
    needUpdated: {},
  });
  // 递增它只为触发一次重渲，从而让所有可见网格重新测量——见下面 forceUpdate 的说明。
  const [, bumpSizeVersion] = useState(0);
  const rowMeasurement = useMemo(
    () => providedRowMeasurement ?? measureRowHeights(rowCount, rowHeight, customGetRowHeight),
    [providedRowMeasurement, rowCount, rowHeight, customGetRowHeight],
  );
  const tableSize = {
    width: useMemo(
      () => sum([...new Array(columnCount)].map((_a, i) => getColumnWidth(i) || 200)),
      [getColumnWidth, columnCount, sheetColumnWidths, width],
    ),
    height: rowMeasurement.totalHeight - (hasSubListFooter ? 8 : 0),
  };
  const prevMeasureRef = useRef<{
    rowHeight: number;
    columnHeadHeight: number;
    getRowHeight: typeof getRowHeight;
    rowCount: number;
    totalHeight: number;
    uniformHeight: number | undefined;
    width: number;
    xIsScroll: boolean;
    maxScrollTop: number;
  } | null>(null);
  const pendingScroll = useRef<ReturnType<typeof resolveScrollAfterResize> | null>(null);
  const skipWidthUpdate = useRef(false);
  const XIsScroll = useMemo(
    () => tableSize.width > width,
    [width, tableSize.width, leftFixedCount, rightFixedCount, columnCount],
  );
  const verticalSpacerHeight = tableSize.height + (XIsScroll ? 10 : 0);
  const YIsScroll = useMemo(
    () =>
      !disableYScroll && tableSize.height > height - (showHead ? columnHeadHeight : 0) - (bottomFixedCount ? 28 : 0),
    [height, tableSize.height, topFixedCount, columnHeadHeight, bottomFixedCount, rowCount],
  );
  const tableConfigs: Array<{
    id: GridId;
    visible: boolean;
    topFixed?: boolean;
    bottomFixed?: boolean;
    leftFixed?: boolean;
    rightFixed?: boolean;
    renderCustomComp?: (() => ReactNode) | undefined;
  }> = [
    {
      id: 'top-left',
      topFixed: true,
      leftFixed: true,
      visible: leftFixedCount > 0 && topFixedCount > 0,
    },
    {
      id: 'top-center',
      topFixed: true,
      visible: topFixedCount > 0,
    },
    {
      id: 'top-right',
      topFixed: true,
      rightFixed: true,
      visible: rightFixedCount > 0 && topFixedCount > 0,
    },
    {
      id: 'main-left',
      leftFixed: true,
      visible: leftFixedCount > 0 && rowCount > 0,
    },
    { id: 'main-center', visible: rowCount > 0, renderCustomComp: renderCompInMainCenter },
    { id: 'main-right', rightFixed: true, visible: rightFixedCount > 0 && rowCount > 0 },
    {
      id: 'bottom-left',
      bottomFixed: true,
      leftFixed: true,
      visible: leftFixedCount > 0 && bottomFixedCount > 0 && rowCount > 0,
    },
    {
      id: 'bottom-center',
      bottomFixed: true,
      visible: bottomFixedCount > 0 && rowCount > 0,
    },
    {
      id: 'bottom-right',
      bottomFixed: true,
      rightFixed: true,
      visible: rightFixedCount > 0 && bottomFixedCount > 0 && rowCount > 0,
    },
  ];
  // react-window 2 删掉了 resetAfterRowIndex / resetAfterColumnIndex。
  // 实测 v2 的尺寸缓存有两个失效条件：尺寸函数的标识，以及 cellProps 的标识。
  // Grid.tsx 每次渲染都会重建 cellProps 对象，所以让本组件重渲一次就会让所有可见网格
  // 整体重新测量——效果等价于原来对每个网格逐个调 reset，而且不再需要持有网格实例。
  const forceUpdate = useCallback(() => {
    bumpSizeVersion(n => n + 1);
  }, []);
  const tables = tableConfigs
    .filter(item => item.visible && (!loading || includes(item.id, 'top')))
    .map(t => {
      // key 用 tableConfigs 里那个稳定的 id（top-left / bottom-right …）
      const grid: Omit<GridProps<Data>, 'Cell' | 'tableData'> = Object.assign(t, {
        isGroupTableView,
        width: YIsScroll ? width - barWidth : width,
        height: XIsScroll ? height + barWidth * -1 : height,
        columnHeadHeight,
        rowCount,
        columnCount,
        topFixedCount,
        bottomFixedCount,
        leftFixedCount,
        rightFixedCount,
        rowHeight,
        cache, // 用来更新指定位置
        getColumnWidth,
        getRowHeight,
        setRef: (ref: GridImperativeAPI | null) => {
          cache[t.id] = ref;
        },
      });
      if (hasTableData(props)) return <Grid<Data> key={t.id} {...grid} Cell={props.Cell} tableData={props.tableData} />;
      return <Grid<object> key={t.id} {...grid} Cell={props.Cell} tableData={EMPTY_TABLE_DATA} />;
    });
  function syncTop(top: number) {
    set('top', top);
    setScrollY(cache, top);
  }

  function syncLeft(left: number) {
    set('left', left);
    setScrollX(cache, left);
  }

  const verticalScroll = useMemo(
    () => (
      <ScrollBar
        {...{
          type: 'y',
          barWidth,
          style: {
            right: 0,
            top: topFixedCount * columnHeadHeight,
            bottom: bottomFixedCount * 28 + (hasFooter ? tableFooter.height : 0),
            height: 'auto',
          },
          contentStyle: {
            height: verticalSpacerHeight,
          },
          setRef: ref => {
            cache.scrollY = ref;
          },
          setScrollY: syncTop,
          onScroll: onScroll,
        }}
      />
    ),
    [verticalSpacerHeight, bottomFixedCount, topFixedCount, columnHeadHeight],
  );
  const horizontalScroll = useMemo(
    () => (
      <ScrollBar
        {...{
          type: 'x',
          style: {
            left: 0,
            right: 0,
            bottom: 0,
          },
          contentStyle: {
            width: tableSize.width + (YIsScroll ? 10 : 0),
          },
          barWidth,
          setRef: ref => {
            cache.scrollX = ref;
          },
          setScrollX: syncLeft,
          onScroll: onScroll,
        }}
      />
    ),
    [tableSize.width, YIsScroll, leftFixedCount],
  );
  // 缓存滚动元素引用，避免重复查询
  const scrollElementsRef = useRef<{
    $scrollX: HTMLElement | null | undefined;
    $scrollY: HTMLElement | null | undefined;
  }>({ $scrollX: null, $scrollY: null });

  // 更新滚动元素缓存
  const updateScrollElements = useCallback(() => {
    if (conRef.current) {
      scrollElementsRef.current.$scrollX = cache.scrollX;
      scrollElementsRef.current.$scrollY = cache.scrollY;
    }
  }, []);

  // 强制 OverlayScrollbars 重新测量。
  // 子表在记录详情等弹层中挂载时，os 实例可能在容器尺寸/可见性尚未稳定时初始化，
  // 测出“无溢出”后把滚动条置为隐藏态，导致滚动正常但滚动条不显示。
  // 在布局绘制后及关键尺寸变化时 update(true) 重新测量即可纠正。
  const refreshScrollbars = useCallback(() => {
    if (!conRef.current) {
      return;
    }

    ['x', 'y'].forEach(type => {
      const host = tableContainer().querySelector<HTMLElement>(`.scroll-${type}`);
      const osInstance = host && OverlayScrollbars(host);

      if (osInstance && _.isFunction(osInstance.update)) {
        osInstance.update(true);
      }
    });
  }, []);

  // 连续 wheel 可能赶在 customScroll 之前到达。逐次读写真实偏移，同步固定区与主网格。
  const performMouseWheel = useCallback(
    (e: WheelEvent) => {
      if (wheelTarget(e).closest('.scrollInTable')) return;

      const { deltaX, deltaY } = e;
      const shift = window.isWindows && e.shiftKey;
      if (shift || Math.abs(deltaX) > Math.abs(deltaY)) {
        const $scrollX = getViewport('x');
        if (!$scrollX) return;
        const { scrollLeft, scrollWidth, clientWidth } = $scrollX;
        const max = scrollWidth > 0 && clientWidth > 0 ? scrollWidth - clientWidth : Infinity;
        $scrollX.scrollLeft = Math.max(0, Math.min(max, scrollLeft + (shift ? deltaY : deltaX)));
        syncLeft($scrollX.scrollLeft);
      } else {
        const $scrollY = getViewport('y');
        if (!$scrollY) return;
        const { scrollTop, scrollHeight, clientHeight } = $scrollY;
        // 抵达边界的这一笔仍由子表消费，下一笔向外的滚动才交给父容器。
        if (isSubList && ((deltaY < 0 && scrollTop <= 0) || (deltaY > 0 && scrollTop + clientHeight >= scrollHeight))) {
          return;
        }
        const max = scrollHeight > 0 ? scrollHeight - clientHeight : Infinity;
        $scrollY.scrollTop = Math.max(0, Math.min(max, scrollTop + deltaY));
        syncTop($scrollY.scrollTop);
      }
      e.preventDefault();
      e.stopPropagation();
    },
    [cache, isSubList],
  );

  // hammer event
  function handlePanMove(e: HammerInput): void {
    if (window['disableTableScroll']) {
      return;
    }

    const $scrollX = getViewport('x');
    const $scrollY = getViewport('y');
    // Hammer 的 delta 从本次手势起点累计。起点可能已被滚轮或滚动条移动。
    if (hammerCache.leftForHammer === undefined) {
      setHammer('leftForHammer', $scrollX?.scrollLeft || 0);
      setHammer('topForHammer', $scrollY?.scrollTop || 0);
    }
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      if ($scrollY) {
        $scrollY.scrollTop = Number(hammerCache.topForHammer) - e.deltaY;
        syncTop($scrollY.scrollTop);
      }
    } else if ($scrollX) {
      $scrollX.scrollLeft = Number(hammerCache.leftForHammer) - e.deltaX;
      syncLeft($scrollX.scrollLeft);
    }
  }

  function handlePanEnd() {
    setHammer('leftForHammer', undefined);
    setHammer('topForHammer', undefined);
  }

  useImperativeHandle(ref, () => ({
    dom: conRef,
    forceUpdate,
    setScroll: (left, top) => {
      const $scrollX = getViewport('x');
      const $scrollY = getViewport('y');

      if (!_.isUndefined(left) && $scrollX) {
        $scrollX.scrollLeft = left;
      }

      if (!_.isUndefined(top) && $scrollY) {
        $scrollY.scrollTop = top;
      }
    },
    setScrollX: syncLeft,
  }));
  useLayoutEffect(() => {
    if (cache.scrollX?.scrollLeft) {
      setTimeout(() => {
        setScrollX(cache, cache.scrollX?.scrollLeft);
      }, 10);
    }
  }, [loading]);
  useLayoutEffect(() => {
    const previous = prevMeasureRef.current;
    const viewport = getViewport('y');
    const contentViewportHeight = Math.max(0, height - (showHead ? columnHeadHeight : 0) - (bottomFixedCount ? 28 : 0));
    const nextMaxScrollTop = Math.max(
      0,
      viewport && viewport.clientHeight > 0
        ? viewport.scrollHeight - viewport.clientHeight
        : verticalSpacerHeight - contentViewportHeight,
    );
    const measurement = {
      rowHeight,
      columnHeadHeight,
      getRowHeight,
      rowCount,
      totalHeight: tableSize.height,
      uniformHeight: rowMeasurement.uniformHeight,
      width: tableSize.width,
      xIsScroll: XIsScroll,
      maxScrollTop: nextMaxScrollTop,
    };
    prevMeasureRef.current = measurement;
    const dimensionsChanged =
      previous?.rowCount &&
      rowCount > 0 &&
      (previous.rowHeight !== rowHeight || previous.columnHeadHeight !== columnHeadHeight);
    let restore = pendingScroll.current;
    pendingScroll.current = null;
    if (dimensionsChanged) {
      const viewportTop = viewport?.scrollTop ?? cache.top;
      // A shorter scroll range can clamp the viewport before this layout effect runs.
      const wasClamped =
        nextMaxScrollTop < previous.maxScrollTop && viewportTop >= nextMaxScrollTop && viewportTop < cache.top;
      const effectivePrevTop = wasClamped ? cache.top : viewportTop;
      restore = resolveScrollAfterResize(effectivePrevTop, previous.maxScrollTop, nextMaxScrollTop, () => {
        const anchor = computeScrollAnchor(
          effectivePrevTop,
          previous.rowCount,
          previous.getRowHeight,
          previous.uniformHeight,
        );
        // A zero viewport leaves the full row range available. The scrollbar supplies the actual bound.
        return computeAnchoredScrollTop(anchor, rowCount, getRowHeight, 0, rowMeasurement.uniformHeight);
      });
      pendingScroll.current = restore;
      skipWidthUpdate.current = previous.width !== tableSize.width;
      forceUpdate();
    }
    if (!restore || rowCount <= 0) return;

    // Reapply after the remeasure commit in case the grids still had their old scroll range on the first write.
    const top = restore.atBottom ? nextMaxScrollTop : Math.min(restore.top, nextMaxScrollTop);
    if (viewport) viewport.scrollTop = top;
    syncTop(top);
    if (measurement.xIsScroll) syncLeft(cache.scrollX?.scrollLeft ?? cache.left);
  });
  useEffect(() => {
    if (skipWidthUpdate.current) {
      skipWidthUpdate.current = false;
      return;
    }
    forceUpdate();
  }, [tableSize.width]);

  // 当表格结构变化时更新滚动元素缓存
  useEffect(() => {
    updateScrollElements();
  }, [updateScrollElements, loading, rowCount]);

  useLayoutEffect(() => {
    cache.didMount = true;
    if (document.body) document.body.style.overscrollBehaviorX = 'none';

    // 初始化滚动元素缓存
    updateScrollElements();

    const container = tableContainer();
    container.addEventListener('wheel', performMouseWheel, { passive: false });
    const hammer = new Hammer(container, { inputClass: Hammer.TouchInput });
    hammer.get('pan').set({ direction: disablePanVertical ? Hammer.DIRECTION_HORIZONTAL : Hammer.DIRECTION_ALL });
    hammer.on('panmove', handlePanMove);
    hammer.on('panend', handlePanEnd);
    hammer.on('pancancel', handlePanEnd);

    setTimeout(() => {
      if (defaultScrollLeft) {
        const viewport = getViewport('x');
        if (viewport) {
          setScrollX(cache, defaultScrollLeft);
          viewport.scrollLeft = defaultScrollLeft;
        }
      }
    }, 0);
    return () => {
      container.removeEventListener('wheel', performMouseWheel);
      hammer.off('panmove', handlePanMove);
      hammer.off('panend', handlePanEnd);
      hammer.off('pancancel', handlePanEnd);
      hammer.destroy();
      handlePanEnd();
    };
  }, [updateScrollElements, performMouseWheel]);
  useEffect(() => {
    if (!XIsScroll && cache.scrollX) {
      syncLeft(0);
    }
  }, [XIsScroll]);
  // 翻页先清空数据，纵向滚动条随之卸载再以 0 重新挂载，同步重置滚动缓存。
  useEffect(() => {
    if (!YIsScroll) {
      set('top', 0);
      setHammer('topForHammer', 0);
    }
  }, [YIsScroll, set, setHammer]);
  // 布局绘制后（下一帧）及尺寸/溢出输入变化时重新测量，纠正初始化时机带来的滚动条不显示
  useEffect(() => {
    const raf = requestAnimationFrame(refreshScrollbars);
    return () => cancelAnimationFrame(raf);
  }, [
    refreshScrollbars,
    YIsScroll,
    XIsScroll,
    tableSize.height,
    tableSize.width,
    height,
    width,
    loading,
    rowCount,
    columnHeadHeight,
  ]);
  return (
    <Con ref={conRef} className={className} style={{ width, height: hasFooter ? withFooterHeight : height }}>
      <TableBorder
        className="tableBorder"
        style={{
          left: 0,
          bottom: XIsScroll ? barWidth : 0,
        }}
      />
      <TableBorder
        className="tableBorder"
        style={{
          right: 0,
          bottom: XIsScroll ? barWidth : 0,
        }}
      />
      {/* 表格 */}
      {tables}
      {tableFooter && tableFooter.comp && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            width: width,
            height: tableFooter.height - 2,
            bottom: XIsScroll ? barWidth : 0,
          }}
        >
          {tableFooter.comp}
        </div>
      )}
      {/* 滚动条 */}
      {YIsScroll && verticalScroll}
      {XIsScroll && horizontalScroll}
      {/* 空状态 */}
      {loading && (
        <div
          style={{
            position: 'absolute',
            top: columnHeadHeight,
            width: '100%',
            height: `calc(100% - ${columnHeadHeight}px)`,
            overflow: 'hidden',
            backgroundColor: 'var(--color-background-primary)',
          }}
        >
          <Skeleton
            style={{ flex: 1 }}
            direction="column"
            widths={['30%', '40%', '90%', '60%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
        </div>
      )}
      {/* 加载遮罩 */}
      {showLoadingMask && (
        <div
          className="flexCenter justifyContentCenter"
          style={{
            position: 'absolute',
            top: 0,
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            backgroundColor: 'var(--color-background-secondary)',
            color: 'var(--color-text-secondary)',
          }}
        >
          {loadingMaskChildren}
        </div>
      )}
      {!loading &&
        rowCount === 0 &&
        !noRenderEmpty &&
        (
          renderEmpty ||
          (() => {
            throw new TypeError('Missing table empty renderer');
          })
        )({
          style: {
            top: columnHeadHeight,
            ...(XIsScroll ? { height: 'auto', bottom: barWidth } : {}),
          },
        })}
      {}
    </Con>
  );
}

FixedTable.propTypes = {
  width: number.isRequired,
  height: number.isRequired,
  columnCount: number.isRequired,
  rowCount: number.isRequired,
  rowHeight: number.isRequired,
  getColumnWidth: func.isRequired,
  disablePanVertical: bool,
};

export type { FixedTableHandle, FixedTableProps, EmptyFixedTableProps, FixedTableCellProps } from './types';
export default FixedTable;
