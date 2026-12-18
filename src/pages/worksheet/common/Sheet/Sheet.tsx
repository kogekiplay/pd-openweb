import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { Skeleton } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import DragMask from 'worksheet/common/DragMask';
import { getSheetFilterIdFromUrl } from 'worksheet/common/WorkSheetFilter/util';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import {
  fireWhenViewLoaded,
  loadWorksheet,
  openNewRecord,
  refreshSheet,
  updateFilters,
  updateGroupFilter,
  updateQuickFilter,
} from 'worksheet/redux/actions';
import { canEditApp, canEditData } from 'worksheet/redux/actions/util.js';
import type { WorksheetFilterCondition, WorksheetView } from 'worksheet/types';
import View from 'worksheet/views';
import { defaultNavCloseW, defaultNavOpenW, MaxNavW, MinNavW } from 'src/pages/worksheet/common/ViewConfig/config.js';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import type { RootState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import { getTranslateInfo } from 'src/utils/app';
import { emitter as globalEmitter } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import { needHideViewFilters } from 'src/utils/filter';
import retryableComponent from 'src/utils/retryableComponent';
import SheetContext from './SheetContext';
import SheetFooter from './SheetFooter';
import SheetHeader from './SheetHeader';
import ViewControl from './ViewControl';
import './style.less';

const { sheet, gallery, board, calendar, gunter, detail, customize, map, resource, structure } = VIEW_DISPLAY_TYPE;

const GroupFilter = retryableComponent(() => import(/* webpackChunkName: 'worksheet-group-filter' */ './GroupFilter'));
type FastFilter = WorksheetFilterCondition & { control?: FormControl };
type QuickFilterProps = {
  controls: FormControl[];
  filters: FastFilter[];
  view: WorksheetView;
  sheetConRef: React.RefObject<HTMLDivElement | null>;
  pending: boolean;
  showTextAdvanced: boolean;
};

type LayoutProps = QuickFilterProps & { colNum: number };
const QuickFilter = retryableComponent<LayoutProps>(
  () => import(/* webpackChunkName: 'worksheet-quick-filter' */ './QuickFilter'),
  { placeholder: QuickFilterPlaceholder },
);

const filterHeights = new Map<string, number>();
function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function columns(width: number) {
  return width > 1220 ? 4 : width > 1000 ? 3 : width > 500 ? 2 : 1;
}

function isFullLine(filter: FastFilter) {
  return String(filter.advancedSetting?.['direction']) === '1';
}

const isExpanded = () => readStorage('QUICK_FILTER_FULL_SHOW') === 'true';
const heightKey = (view: WorksheetView, cols: number) => `${view.viewId}:${cols}:${isExpanded() ? 1 : 0}`;

// 和 QuickFilter 的折叠截断、Conditions 的 flex 换行保持一致。整行项会结束前后两行。
function QuickFilterPlaceholder({ controls, filters, view, colNum }: LayoutProps) {
  const items = controls.length
    ? filters.filter(filter => {
        const control = filter.control || controls.find(c => c.controlId === filter.controlId);
        if (!control) return false;
        const { type, sourceControlType, enumDefault2 } = control;
        return !(
          window.shareState?.shareId &&
          [26, 27, 48].includes((type === 30 ? sourceControlType : type === 53 ? enumDefault2 : type)!)
        );
      })
    : filters;
  const query = view.advancedSetting?.['enablebtn'] === '1';
  const limit = colNum - Number(query);
  const expand = items.length > limit || (items.length > 1 && items.some(isFullLine));
  const fullShow = expand && isExpanded();
  const height = filterHeights.get(heightKey(view, colNum));
  const rows: number[] = [];
  let used = 0;
  for (const item of fullShow ? items : items.slice(0, limit)) {
    const full = isFullLine(item);
    if (!fullShow && full && rows.length) break;
    if (full || !used) rows.push(0);
    rows[rows.length - 1]!++;
    used = full ? 0 : (used + 1) % colNum;
    if (!fullShow && full) break;
  }
  const hasOperate = (query || expand) && rows.length > 0;
  const operateIsNewLine = !used;
  return (
    <div
      className="quickFilterPlaceholder"
      aria-hidden="true"
      style={height ? { height, overflow: 'hidden' } : undefined}
    >
      {rows.map((count, i) => (
        <div
          key={i}
          className={cx('quickFilterPlaceholderRow', {
            withOperate: hasOperate && !operateIsNewLine && i === rows.length - 1,
          })}
        >
          {_.times(count, j => (
            <div key={j} className="quickFilterPlaceholderItem" />
          ))}
        </div>
      ))}
      {hasOperate && operateIsNewLine && <div className="quickFilterPlaceholderOperate" />}
    </div>
  );
}

function QuickFilterCon(props: QuickFilterProps) {
  const { sheetConRef, view, pending } = props;
  const quickFilterConRef = useRef<HTMLDivElement>(null);
  const getColumns = () =>
    columns(
      quickFilterConRef.current?.clientWidth ||
        sheetConRef.current?.clientWidth ||
        (typeof window !== 'undefined' ? window.innerWidth - 280 : 1280),
    );
  const [colNum, setCols] = useState(getColumns);
  useLayoutEffect(() => {
    const con = quickFilterConRef.current!;
    const measure = () => {
      const cols = getColumns();
      setCols(cols);
      // 异步组件可独立从占位切到真实内容，不能把骨架或失败重试按钮的高度写进缓存。
      if (con.querySelector('.quickFilterWrap') && con.clientHeight > 0) {
        filterHeights.set(heightKey(view, cols), con.clientHeight);
        if (filterHeights.size > 100) filterHeights.delete(filterHeights.keys().next().value!);
      }
    };
    measure();
    if (!window.ResizeObserver) return undefined;
    const observer = new window.ResizeObserver(measure);
    observer.observe(con);
    // 等高替换时容器尺寸没变，骨架节点移除仍会触发回调。
    if (con.firstElementChild) observer.observe(con.firstElementChild);
    return () => observer.disconnect();
  }, [view.viewId, pending]);

  const Filter = pending ? QuickFilterPlaceholder : QuickFilter;
  return (
    <div ref={quickFilterConRef} className="quickFilterCon">
      <Filter {...props} colNum={colNum} />
    </div>
  );
}

function getKeyOfFiltersGroup(filtersGroup) {
  function getKey(f) {
    return JSON.stringify(
      _.pick(f, ['controlId', 'value', 'values', 'minValue', 'maxValue', 'filterType', 'dateRange']),
    );
  }

  return (
    filtersGroup?.[0]?.groupFilters
      ? _.flatMap(filtersGroup, item => _.map(item.groupFilters, getKey))
      : _.map(filtersGroup, getKey)
  ).join('|');
}

const previewFallbackView = { viewId: '__preview_all__', viewType: 0, name: _l('全部'), advancedSetting: {} };

function Sheet(props) {
  const {
    loading,
    error,
    emitter,
    appId,
    groupId,
    worksheetId,
    activeWorksheetId,
    worksheetInfo,
    flag,
    type = 'common',
    views,
    activeViewStatus,
    isCharge,
    authRefreshTime,
    updateGroupFilter,
    fireWhenViewLoaded,
    refreshSheet,
    updateFilters,
    config = {},
    appPkg = {},
    filtersGroup,
    chartId,
    showControlIds,
    showAsSheetView,
    quickFilter,
    quickFilterWithDefault,
    navGroupFilters,
    openNewRecord,
    updateQuickFilter,
    setLoadRequest = () => {},
    abortPrevWorksheetInfoRequest = () => {},
    controls = [],
    sheetButtons,
    printList,
    sheetSwitchPermit,
    viewRowsLoading,
    viewId,
    loadWorksheet,
  }: { controls: FormControl[]; [key: string]: any } = props;
  const isDevAndOps = canEditApp(appPkg.permissionType) || canEditData(appPkg.permissionType);
  const sheetConRef = useRef<HTMLDivElement>(null);
  const cache = useRef<{ prevFastFilters?: FastFilter[]; prevFiltersGroup?: unknown; embedNeedUpdate?: unknown }>(
    {},
  ).current;
  const [viewConfigVisible, setViewConfigVisible] = useState(false);
  const [viewConfigTab, setViewConfigTab] = useState('');
  const [dragMaskVisible, setDragMaskVisible] = useState(false);
  const [isOpenGroup, setIsOpenGroup] = useState(() => (readStorage('navGroupIsOpen') || 'true') === 'true');
  const [groupFilterWidth, setGroupFilterWidth] = useState<number | string | undefined>();
  const single = type === 'single';
  const common = type === 'common';
  const { shareState } = window;
  // AI 实时预览（previewMode=ai）：建表与建视图之间 views 为空。预览在多张表间切换时，
  // base.viewId 还残留上一张表的 24 位 viewId（见 redux/reducers/index.js base 的短路），
  // 导致按 viewId 命不中、又因 viewId 为真跳过 !viewId 兜底 → view={} → UnNormal「无视图」。
  // 这里在预览态放宽：命不中就退回首个可用视图；连 views 都空则合成一个内置「全部」表格视图。
  const isAIPreview = /[?&]previewMode=ai(?:&|$)/.test(window.location?.search || '');
  const view =
    _.find(views, { viewId }) ||
    ((!viewId || isAIPreview) &&
      !chartId &&
      (views.find((v: WorksheetView) => {
        const showhide = v.advancedSetting?.['showhide'] || '';
        return !showhide.includes('hpc') && !showhide.includes('hide');
      }) ||
        views[0])) ||
    (isAIPreview && !chartId ? previewFallbackView : {});
  const { navGroup, fastFilters, advancedSetting, childType } = view;
  const { isRequestingRelationControls, projectId } = worksheetInfo;
  const viewType = String(view.viewType);
  const navData = worksheetInfo.template?.controls?.find((o: FormControl) => o.controlId === navGroup?.[0]?.controlId);
  const worksheetName = getTranslateInfo(appId, null, worksheetId).name || worksheetInfo.name || '';
  const isStructure = viewType === structure && childType !== 2;
  const hasGroupFilter =
    navGroup?.length > 0 && ([sheet, gallery, customize, map].includes(viewType) || isStructure) && navData;
  const waitingDefaults = _.isEmpty(quickFilterWithDefault);
  const pendingFastFilters = waitingDefaults ? fastFilters || [] : quickFilterWithDefault;
  const showQuickFilter =
    !_.isEmpty(pendingFastFilters) &&
    ([sheet, gallery, board, calendar, gunter, customize, resource, map].includes(viewType) ||
      (viewType === detail && childType === 2) ||
      isStructure) &&
    !chartId &&
    (viewType !== customize || view.pluginInfo?.switchSettings?.showFastFilter === '1');
  useEffect(() => {
    if (showQuickFilter && isRequestingRelationControls) QuickFilter.preload();
  }, [showQuickFilter, isRequestingRelationControls]);
  const noRecords = _.isEqual(filtersGroup, [{}]);
  const hasFiltersGroup = Array.isArray(filtersGroup) && !!filtersGroup.length;
  const missingView = common && views.length && _.isEmpty(view);
  const filtersGroupKey = getKeyOfFiltersGroup(filtersGroup);
  const needClickToSearch = showQuickFilter && viewType !== sheet && advancedSetting?.clicksearch === '1';
  //设置了筛选列表，且不显示全部，需手动选择分组后展示数据
  const navGroupToSearch =
    hasGroupFilter && viewType !== sheet && !chartId && advancedSetting?.showallitem === '1' && !navGroup[0].viewId;
  const basePara = {
    type,
    loading: loading || missingView,
    error,
    appPkg,
    appId,
    groupId,
    worksheetId,
    views,
    view,
    activeViewStatus,
    viewId: view.viewId,
    projectId,
    isCharge,
    isDevAndOps,
    authRefreshTime,
    openNewRecord,
    viewConfigVisible,
    setViewConfigVisible,
    setViewConfigTab,
    filtersGroup,
    groupFilterWidth: hasGroupFilter ? groupFilterWidth : 0,
    chartId,
    showControlIds,
    showAsSheetView,
    controls,
    refreshSheet,
    printCharge: config.printCharge,
    allowOpenRecord: config.allowOpenRecord,
    allowAddNewRecord: config.isAddRecord,
    hideFilter: config.allowFilter !== undefined && !config.allowFilter,
    viewRowsLoading,
  };
  const loadWorksheetId = single ? worksheetId : activeWorksheetId;
  const emptyText = noRecords
    ? _l('没有符合条件的记录')
    : needClickToSearch && _.isEmpty(quickFilter)
      ? _l('执行查询后显示结果')
      : navGroupToSearch && _.isEmpty(navGroupFilters)
        ? _l('请从左侧选择一个%0查看', navData.controlName)
        : null;
  const viewComp = emptyText ? (
    <div className="sheetEmptyStatus">{emptyText}</div>
  ) : (
    <View
      {...basePara}
      noLoadAtDidMount={
        hasFiltersGroup ||
        // url 上有选中的筛选器待还原时，跳过首次默认加载，避免与还原后的筛选加载重复请求；
        // 还原由常驻的 FiltersPopup 在筛选器列表拉取完成后触发（命中带筛选、未命中空筛选），故视图不会空白。
        // 与 SheetHeader 的 persistFilterToUrl 开关保持一致：仅主视图（非单视图嵌入）、且非公开分享/公开应用时参与
        (!single &&
          !chartId &&
          !needHideViewFilters(view) &&
          !shareState?.shareId &&
          !window.isPublicApp &&
          !!getSheetFilterIdFromUrl())
      }
    />
  );
  useEffect(() => {
    if (loadWorksheetId) {
      abortPrevWorksheetInfoRequest();
      loadWorksheet(loadWorksheetId, setLoadRequest);
    }
  }, [loadWorksheetId, flag]);

  useEffect(() => {
    if (!loading && (hasFiltersGroup || (Array.isArray(filtersGroup) && !_.isEmpty(cache.prevFiltersGroup)))) {
      updateFilters({ filtersGroup }, view);
    }
  }, [filtersGroupKey, loading]);
  useEffect(() => {
    const previous = cache.embedNeedUpdate;
    if (!config.embedNeedUpdate || previous === config.embedNeedUpdate) return;
    cache.embedNeedUpdate = config.embedNeedUpdate;
    if (previous !== undefined && filtersGroupKey === getKeyOfFiltersGroup(cache.prevFiltersGroup)) {
      refreshSheet(view, { isRefreshBtn: true });
    }
  }, [config.embedNeedUpdate, filtersGroupKey, refreshSheet, view]);
  useEffect(() => {
    cache.prevFiltersGroup = filtersGroup;
  }, [filtersGroupKey]);
  useEffect(() => {
    fireWhenViewLoaded(view, controls);
  }, [view.fastFilters]);
  useEffect(() => {
    updateGroupFilter([], view);
  }, [view.viewId, worksheetId]);
  useEffect(() => {
    if (missingView && appId && groupId && worksheetId && !loading) {
      navigateTo(`/app/${appId}/${groupId}/${worksheetId}`, true);
    }
  }, [view, views, loading]);
  useEffect(() => {
    if (cache.prevFastFilters?.length && fastFilters?.length === 0) {
      updateQuickFilter([], view);
    }

    cache.prevFastFilters = quickFilterWithDefault;
  }, [quickFilterWithDefault]);
  const navWidthKey = `navGroupWidth_${view.viewId}`;
  const applyNavWidth = (open: boolean) =>
    setGroupFilterWidth(
      open ? readStorage(navWidthKey) || advancedSetting?.navwidth || defaultNavOpenW : defaultNavCloseW,
    );
  useEffect(() => {
    applyNavWidth(isOpenGroup);
  }, [advancedSetting?.navwidth]);

  useEffect(() => {
    if (single) {
      return;
    }

    globalEmitter.emit('UPDATE_GLOBAL_STORE', 'activeWorksheet', {
      ...worksheetInfo,
      isCharge,
    });
  }, [worksheetInfo, isCharge]);
  useEffect(() => {
    window.openViewConfig = () => {
      setViewConfigVisible(true);
      setViewConfigTab('DebugConfig');
    };

    return () => {
      updateGroupFilter([], view);
      delete window.openViewConfig;
      if (single) {
        return;
      }

      globalEmitter.emit('UPDATE_GLOBAL_STORE', 'activeWorksheet');
    };
  }, []);
  return (
    <SheetContext.Provider
      value={{
        isCharge,
        projectId,
        appId,
        groupId,
        worksheetId,
        config,
        isRequestingRelationControls,
        view,
        controls,
        sheetButtons,
        printList,
        sheetSwitchPermit,
        isSingleView: single,
      }}
    >
      <div ref={sheetConRef} className="worksheetSheet">
        {common && worksheetName && (
          <DocumentTitle title={`${worksheetName} - ${window['appInfo']?.showName || _l('应用')}`} />
        )}
        {loading ? (
          <div className="worksheetLoading">
            <Skeleton direction="row" widths={['140px']} active />
            <Skeleton direction="row" widths={['26px', '64px', '64px', '64px']} active />
          </div>
        ) : (
          <React.Fragment>
            {(common || single) && (
              <>
                <SheetHeader {...basePara} onlyBatchOperate={single || undefined} />
                <ViewControl
                  {...basePara}
                  viewConfigTab={viewConfigTab}
                  view={_.cloneDeep(view)}
                  {...(single && { type: 'exportSheetButton', emitter })}
                />
              </>
            )}
            <div id="worksheetRightContentBox" className={cx({ viewConfigVisible })}>
              {showQuickFilter && (
                <QuickFilterCon
                  {...basePara}
                  sheetConRef={sheetConRef}
                  pending={isRequestingRelationControls || waitingDefaults}
                  showTextAdvanced
                  filters={setSysWorkflowTimeControlFormat(pendingFastFilters, worksheetInfo.switches)}
                />
              )}
              {hasGroupFilter && !chartId ? (
                <div className="sheetGroupView">
                  {dragMaskVisible && (
                    <DragMask
                      value={groupFilterWidth}
                      min={MinNavW}
                      max={MaxNavW}
                      onChange={value => {
                        setDragMaskVisible(false);
                        setGroupFilterWidth(value);
                        safeLocalStorageSetItem(navWidthKey, value);
                      }}
                    />
                  )}
                  <GroupFilter
                    key={view.viewId}
                    isSingle={single}
                    width={groupFilterWidth}
                    isOpenGroup={isOpenGroup}
                    changeGroupStatus={isOpen => {
                      setIsOpenGroup(isOpen);
                      safeLocalStorageSetItem('navGroupIsOpen', isOpen);

                      /* 【这两个 set 必须留在同一个事件里，别用 rAF 推迟宽度】
                         看起来「让宽度晚一帧改、动画就不会和这次提交抢线程」很合理，实测是反的：
                         React 会把同一个事件里的 set 批成【一次】提交（实测 33ms），
                         推到 rAF 里就变成两次独立提交（实测 25ms + 42ms = 67ms），开头反而更顿。 */
                      applyNavWidth(isOpen);
                    }}
                  />
                  {!(shareState?.isPublicView || shareState?.isPublicPage) && isOpenGroup && (
                    <div
                      className="sheetGroupDrag"
                      style={{ left: `${groupFilterWidth}px` }}
                      onMouseDown={() => setDragMaskVisible(true)}
                    />
                  )}
                  {viewComp}
                </div>
              ) : (
                viewComp
              )}
              {/* 分页条从顶栏右端挪到这里。顶栏那份已按 viewType 0 关掉
                  （见 ViewControl.tsx），不会重复。 */}
              {common && <SheetFooter view={view} />}
            </div>
          </React.Fragment>
        )}
      </div>
    </SheetContext.Provider>
  );
}

export default connect(
  ({ sheet, appPkg }: RootState) => ({
    appPkg,
    appId: sheet.base.appId,
    groupId: sheet.base.groupId,
    worksheetId: sheet.base.worksheetId,
    viewId: sheet.base.viewId,
    chartId: sheet.base.chartId,
    ..._.pick(sheet, [
      'worksheetInfo',
      'isCharge',
      'loading',
      'error',
      'views',
      'activeViewStatus',
      'quickFilter',
      'quickFilterWithDefault',
      'navGroupFilters',
      'controls',
      'sheetSwitchPermit',
      'sheetButtons',
      'printList',
    ]),
    viewRowsLoading: _.get(sheet, 'viewRowsLoading', false),
  }),
  {
    refreshSheet,
    updateFilters,
    updateQuickFilter,
    loadWorksheet,
    updateGroupFilter,
    openNewRecord,
    fireWhenViewLoaded,
  },
)(ErrorBoundary.wrap(Sheet));
