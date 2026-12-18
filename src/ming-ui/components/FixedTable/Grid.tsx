import { Fragment, useCallback, useMemo, useRef } from 'react';
import { Grid as WindowGrid } from 'react-window';
import type { CellComponentProps, GridImperativeAPI } from 'react-window';
import { includes, isFunction } from 'lodash';
import { normalizeGridCellStyle, RESET_V2_CONTAINER_BOX } from '../gridCellStyle';
import type { FixedTableCellProps, GridProps } from './types';

function sum(array: number[] = []): number {
  return array.reduce((a, b) => a + b, 0);
}

function cx(obj: Record<string, boolean | undefined>): string {
  return Object.keys(obj)
    .filter(key => obj[key])
    .join(' ');
}

export default function Grid<Data extends object>(props: GridProps<Data>) {
  const {
    isGroupTableView,
    id,
    leftFixed,
    topFixed,
    rightFixed,
    bottomFixed,
    width,
    height,
    columnHeadHeight,
    rowCount,
    columnCount,
    topFixedCount,
    bottomFixedCount,
    rightFixedCount,
    rowHeight,
    getColumnWidth,
    getRowHeight,
    Cell,
    tableData,
    setRef,
    renderCustomComp,
    cache,
  } = props;
  let leftFixedCount = props.leftFixedCount;
  let leftFixedWidth = leftFixedCount ? sum([...new Array(leftFixedCount)].map((_n, i) => getColumnWidth(i))) : 0;

  if (leftFixedWidth > width && leftFixedCount > 2) {
    leftFixedCount = isGroupTableView ? 2 : 1;
    leftFixedWidth = leftFixedCount ? sum([...new Array(leftFixedCount)].map((_n, i) => getColumnWidth(i))) : 0;
  }

  const rightFixedWidth = rightFixedCount
    ? sum([...new Array(rightFixedCount)].map((_n, i) => getColumnWidth(columnCount - rightFixedCount + i)))
    : 0;
  let topFixedHeight = topFixedCount ? topFixedCount * columnHeadHeight : 0;
  let bottomFixedHeight = bottomFixedCount ? bottomFixedCount * 28 : 0;
  let gridHeight = topFixed
    ? topFixedHeight
    : bottomFixed
      ? bottomFixedHeight
      : height - topFixedHeight - bottomFixedHeight;

  if (includes(id, 'main') && gridHeight < 60) {
    gridHeight = 60;
  }

  const config = {
    left: leftFixed ? 0 : rightFixed ? width - rightFixedWidth : leftFixedWidth,
    top: topFixed ? 0 : bottomFixed ? height - bottomFixedHeight : topFixedHeight,
    width: leftFixed ? leftFixedWidth : rightFixed ? rightFixedWidth : width - leftFixedWidth - rightFixedWidth,
    height: gridHeight,
    columnCount: leftFixed
      ? leftFixedCount
      : rightFixed
        ? rightFixedCount
        : columnCount - leftFixedCount - rightFixedCount,
    rowCount: topFixed || bottomFixed ? 1 : rowCount,
  };

  // key 含宽度：行数/滚动条状态变化（如子表筛选）导致宽度变时 grid 会整体重挂。
  // center 列是横向滚动区，重挂若回到 0 而表头/内容不同步重挂就会横向错位；
  // 用缓存的横向位置初始化，使重挂后直接落在原位置，不依赖异步的 setScrollX 纠正。
  const initialScrollLeft = id.endsWith('center') ? (cache && cache.left) || 0 : 0;

  // react-window 2 没有 initialScrollLeft，也没有 v1 那种「ref 拿到的就是组件实例」的时机。
  // 实测它填充 gridRef 的时机晚于父组件的 useLayoutEffect / useEffect，甚至晚于它自己的
  // onResize / onCellsRendered（那时 api.element 还是 null），所以只能在 gridRef 回调里
  // 拿到 api 的那一刻立即设初始横向位置。
  // 回调必须标识稳定（useCallback 空依赖），否则每次渲染都会被 React 当成新 ref 反复调用。
  const appliedInitialScroll = useRef(false);
  // 这两个值每次渲染都可能变，但回调标识必须稳定，所以用 ref 读最新值。
  // setRef 由 FixedTable/index.tsx 每次渲染重新创建（它只是往 cache 里塞引用），
  // 直接闭包捕获会调到过期的那个。
  const initialScrollLeftRef = useRef(initialScrollLeft);
  initialScrollLeftRef.current = initialScrollLeft;
  const setRefRef = useRef(setRef);
  setRefRef.current = setRef;

  const handleGridRef = useCallback((api: GridImperativeAPI | null) => {
    if (isFunction(setRefRef.current)) {
      setRefRef.current(api);
    }

    if (!api || appliedInitialScroll.current) return;

    const el = api.element;

    if (!el) return;

    appliedInitialScroll.current = true;

    if (initialScrollLeftRef.current) {
      el.scrollLeft = initialScrollLeftRef.current;
    }
  }, []);

  // v2 会把格子的 ariaAttributes 一起传给 cellComponent，而这里的 Cell 是外部传进来的
  // 业务组件（WorksheetTable 的 Cell、ImportFileToChildTable 的内联 Cell），都不认识它。
  // 顺手在同一层把坐标还原成 v1 的 left / top（见 gridCellStyle.ts）。
  // 必须 useMemo：包装组件的标识就是 v2 memo 的依赖，每次渲染换新的会让所有格子重挂。
  const NormalizedCell = useMemo(
    () =>
      function GridCell({
        ariaAttributes: _ariaAttributes,
        style,
        ...rest
      }: CellComponentProps<{ data: FixedTableCellProps<Data>['data'] }>) {
        return <Cell {...rest} style={normalizeGridCellStyle(style)} />;
      },
    [Cell],
  );

  /* 【cellProps 必须是稳定对象，而且 grid 里只放真正被用到的字段】
     react-window 2 对单元格是做了 memo 的：cellProps 走 useMemo(() => e, Object.values(e))，
     单元格外面套 memo + 浅比较。所以只要这里每次渲染都给一个新对象，那层 memo 就必然落空 ——
     左侧分组面板一折叠，全部单元格重渲一遍（实测 210 个格子 → 198~220 次渲染）。

     要断的只是【随宽度变】的那部分，也就是 ...config（left / top / width / height /
     columnCount / rowCount）—— 留着它就等于「一改宽 → grid 变 → data 变 → 全表重渲」，
     上面的稳定化做了也白做。

     【下面这七个字段一个都不能少】Cell 里是 `getIndex({ columnIndex, rowIndex, ...grid })`，
     靠它们把「分区内的局部列号」换算成全局列号。我第一版只留了 id 和 leftFixedCount
     （grep `grid\.\w+` 得出的结论），结果左固定区丢了 leftFixed:true，掉进
     `columnIndex = leftFixedCount + columnIndex` 那条分支 —— 左固定列显示成了中间区的第一列，
     肉眼就是「同一列渲染了两次」。
     教训：grep 属性访问查不出【整个对象被 ...spread 下去】的用法。 */
  const cellProps = useMemo(
    () => ({
      data: {
        ...tableData,
        grid: {
          id,
          tableColumnCount: columnCount,
          leftFixed,
          rightFixed,
          topFixed,
          bottomFixed,
          rightFixedCount,
          leftFixedCount,
        },
      },
    }),
    [tableData, id, columnCount, leftFixed, rightFixed, topFixed, bottomFixed, rightFixedCount, leftFixedCount],
  );

  if (!config.width || !config.height) {
    return undefined;
  }

  return (
    <Fragment>
      <WindowGrid
        gridRef={handleGridRef}
        className={id + ' ' + cx({ leftFixed, rightFixed, topFixed, bottomFixed }) + '' + id}
        /* 【key 里不能带宽度】曾经写成 `${id}-${config.width}`，本意是「宽度变了让 grid 整体重挂，
           好让 react-window 重新测量」。代价是：左侧分组面板一折叠、窗口一改宽，整个 grid 连同
           【所有单元格】全部重新挂载，上面那套 cellProps 稳定化、以及 react-window 自带的
           单元格 memo，统统作废。实测就是它把单元格渲染次数按在 200 上下下不来的。

           v2 其实不需要这一手：它自己测量容器（没有 width/height prop，尺寸只走 style），
           宽度改了它会自行重新布局；尺寸缓存也另有失效途径（columnWidth 这个尺寸函数每次渲染
           都是新的箭头函数，标识一变缓存就失效）。
           重挂带来的横向错位问题也随之消失 —— 不重挂就不会回到 scrollLeft 0，
           下面 initialScrollLeft 那套兜底只在真正首次挂载时才会用到。 */
        key={id}
        overscanCount={10}
        // v2 没有 width / height prop——它自测量容器，尺寸只能通过 style 给。
        // overflow: hidden 是刻意的：这套表格用的是自绘的覆盖式滚动条（见同目录 ScrollBar.tsx），
        // 滚动完全由 FixedTable/index.tsx 命令式驱动，不依赖原生滚动条。
        style={{
          ...RESET_V2_CONTAINER_BOX,
          position: 'absolute',
          left: config.left,
          top: config.top,
          width: config.width,
          height: config.height,
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-primary)',
        }}
        columnCount={config.columnCount}
        // v2 的尺寸函数签名是 (index, cellProps)，多出来的参数忽略即可。
        columnWidth={i => {
          let index = i;

          if (id.endsWith('center')) {
            index = i + leftFixedCount;
          } else if (id.endsWith('right')) {
            index = i + columnCount - rightFixedCount;
          }

          return getColumnWidth(index);
        }}
        rowHeight={getRowHeight || (() => rowHeight)}
        rowCount={config.rowCount}
        cellComponent={NormalizedCell}
        // v2 把 cellProps【展开】传给 cell（cell 收到的是
        // { ariaAttributes, columnIndex, rowIndex, style, ...cellProps }），
        // 所以这里把整包数据放在 `data` 键下——Cell 组件里 `const { data } = props` 的写法
        // 与 v1 的 itemData 完全一致，一行都不用改。
        cellProps={cellProps}
      />
      {isFunction(renderCustomComp) && (
        <div style={{ left: 0, top: 0, display: 'inline-block' }}>{renderCustomComp()}</div>
      )}
    </Fragment>
  );
}
