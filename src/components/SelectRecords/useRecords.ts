import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import _, { find, get, isEmpty, isFunction, trim, uniqBy } from 'lodash';
import publicWorksheetAjax from 'src/api/publicWorksheet';
import sheetAjax from 'src/api/worksheet';
import { getFilter } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import type { WorksheetView } from 'src/pages/worksheet/types';
import { getTranslateInfo } from 'src/utils/app';
import type { ControlAdvancedSetting, FormControl, RecordRow } from 'src/utils/controlTypes';
import { replaceAdvancedSettingTranslateInfo, replaceControlsTranslateInfo } from 'src/utils/translate';

export const ERROR_STATUS = {
  NO_PERMISSION: -1,
  INVALID_CONDITION: 1,
  OVER_LENGTH: 52,
};

export const ERROR_MESSAGE = {
  [ERROR_STATUS.NO_PERMISSION]: _l('没有权限'),
  [ERROR_STATUS.INVALID_CONDITION]: _l('没有符合条件的记录'),
  [ERROR_STATUS.OVER_LENGTH]: _l('筛选文本过长'),
};

// 公开表单标识在页面入口初始化，SelectRecords 可能先被模块加载，接口选择必须运行时判断。
function getWorksheetAjax() {
  return window.isPublicWorksheet && !_.get(window, 'shareState.isPublicWorkflowRecord')
    ? publicWorksheetAjax
    : sheetAjax;
}

type SearchControl = FormControl & { controlId: string };

function getSearchConfig(control: FormControl) {
  try {
    const { searchcontrol, searchtype, clicksearch, searchfilters = '[]' }: SearchSettings = control.advancedSetting || {};
    let searchControl: SearchControl | undefined;

    if (searchcontrol) {
      searchControl = _.find(control.relationControls, { controlId: searchcontrol }) as SearchControl | undefined;
    }

    return {
      searchControl,
      searchType: Number(searchtype),
      clickSearch: clicksearch === '1',
      searchFilters: safeParse(searchfilters, 'array'),
    };
  } catch (err) {
    console.error(err);
    return {};
  }
}

/**
 * 选择记录弹层用到的工作表信息。【只列本目录真正读到的字段】——
 * 后端返回的对象远不止这些，缺的按需往这里补，不要退回 any。
 */
export type SelectRecordsWorksheetInfo = Partial<
  Omit<HapApi.MD.Web.Ajax.ResultModel.Worksheet.WorksheetModel, 'advancedSetting' | 'views'>
> & {
  advancedSetting?: ControlAdvancedSetting | undefined;
  views?: WorksheetView[] | undefined;
};

const LIST_MODE_PAGE_SIZE = 1000;

interface SearchSettings extends ControlAdvancedSetting {
  searchcontrol?: string | undefined;
  searchtype?: string | undefined;
  clicksearch?: string | undefined;
  searchfilters?: string | undefined;
  filters?: string | undefined;
}
interface RecordsProps {
  projectId?: string | undefined;
  control?: (FormControl & { advancedSetting?: SearchSettings | undefined }) | undefined;
  worksheetId: string;
  getType?: number | undefined;
  viewId?: string | undefined;
  defaultPageSize?: number | undefined;
  recordId?: string | undefined;
  isDraft?: boolean | undefined;
  controlId?: string | undefined;
  parentWorksheetId?: string | undefined;
  appId?: string | undefined;
  formData?: FormControl[] | undefined;
  ignoreRowIds?: string[] | undefined;
  filterRowIds?: string[] | undefined;
  listMode?: boolean | undefined;
  useColumnStyle?: boolean | undefined;
}
interface SortControl {
  controlId?: string | undefined;
  isAsc?: boolean | undefined;
}

interface RowRequest extends Record<string, unknown> {
  shareId?: string | undefined;
  relationWorksheetId?: string | undefined;
  rowId?: string | undefined;
  controlId?: string | undefined;
  requestParams?: Record<string, string> | undefined;
}

export default function useRecords(props: RecordsProps) {
  const {
    getType,
    control,
    worksheetId,
    viewId,
    defaultPageSize,
    recordId,
    isDraft,
    controlId,
    parentWorksheetId,
    appId,
    formData,
    ignoreRowIds,
    filterRowIds = [],
    listMode = false, // chooselisttype === '2' 时为 true，一次性加载 1000 条，滚动加载更多
    useColumnStyle = get(control, 'advancedSetting.usecolumnstyle') === '1',
  } = props;
  const cache = useRef<{ request?: ApiResult | undefined }>({});
  const nextPageRef = useRef(1); // 列表模式下“下一页”页码，用于 loadMore 追加
  const loadMoreInProgressRef = useRef(false); // 同步锁，防止同一页 loadMore 触发两次
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  // 【别写成 useState({})】那样推出来是 {}，读 worksheetInfo.allowAdd 一律 TS2339。
  // 此前没报是因为它被 getSheetStylesOfRelateRecordTable 的 Record<string, any> 顺带污染成
  // any 了；那个 any 一去掉，这处缺类型就露出来。字段按 SelectRecords 下真正读到的列。
  const [worksheetInfo, setWorksheetInfo] = useState<SelectRecordsWorksheetInfo>({});
  const [manageView, setManageView] = useState<WorksheetView | undefined>();
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [keyWords, setKeyWords] = useState('');
  const [sortControl, setSortControl] = useState<SortControl>();
  const [pageIndex, setPageIndex] = useState(1);
  const effectiveDefaultPageSize = listMode ? LIST_MODE_PAGE_SIZE : defaultPageSize || 10;
  const [pageSize, setPageSize] = useState(effectiveDefaultPageSize);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<number | undefined>();
  const [quickFilters, setQuickFilters] = useState<object[]>([]);
  const [ignoreAllFilters, setIgnoreAllFilters] = useState(false); // 忽略所有过滤条件
  const [loadMoreLoading, setLoadMoreLoading] = useState(false);
  // 关联查询配置
  const searchConfig = useMemo(() => (control ? getSearchConfig(control) : {}), [control]);
  const { searchControl, clickSearch } = searchConfig;
  const filterControls = useMemo(() => {
    if (control && control.advancedSetting && control.advancedSetting.filters) {
      return getFilter({
        control: { ...control, recordId, relationControls: get(worksheetInfo, 'template.controls', []) },
        formData,
        appId,
      });
    }

    return undefined;
  }, [control, formData, worksheetInfo]);
  const load = useCallback(() => {
    if (filterControls === false && !ignoreAllFilters) {
      setError(ERROR_STATUS.INVALID_CONDITION);
      setRecordsLoading(false);
      return;
    }

    if (clickSearch && !keyWords) {
      setRecordsLoading(false);
      return;
    }

    setRecordsLoading(true);
    setRecords([]);
    const args: RowRequest = {
      appId,
      worksheetId,
      viewId,
      searchType: 1,
      pageSize,
      pageIndex,
      status: 1,
      keyWords: trim(keyWords),
      isGetWorksheet: true,
      filterControls: ignoreAllFilters ? [] : filterControls || [],
      getType: getType || (isDraft ? 27 : 7),
      sortControls: sortControl ? [sortControl] : [],
      fastFilters: quickFilters.map(f =>
        _.pick(f, [
          'advancedSetting',
          'controlId',
          'dataType',
          'spliceType',
          'filterType',
          'dateRange',
          'dateRangeType',
          'value',
          'values',
          'minValue',
          'maxValue',
        ]),
      ),
    };
    let getFilterRowsPromise;

    if (!window.isPublicWorksheet) {
      getFilterRowsPromise = sheetAjax.chooseRelationRows;
    } else {
      getFilterRowsPromise = publicWorksheetAjax.getRelationRows;
      args.shareId = window.publicWorksheetShareId;
    }

    if (parentWorksheetId && controlId && _.get(parentWorksheetId, 'length') === 24) {
      args.relationWorksheetId = parentWorksheetId;
      args.rowId = recordId;
      args.controlId = controlId;
      if (ignoreRowIds) {
        args.requestParams = {
          _system_excluderowids: JSON.stringify(ignoreRowIds),
        };
      }

      if (!isEmpty(filterRowIds)) {
        args.requestParams = {
          ...(args.requestParams || {}),
          exclude_rowids: JSON.stringify(filterRowIds),
        };
      }
    }

    if (isFunction(get(cache, 'current.request.abort'))) {
      cache.current.request!.abort!();
    }

    const request = getFilterRowsPromise(args);
    cache.current.request = request;
    request
      .then(res => {
        if (res.resultCode === 1) {
          let filteredRecords = uniqBy(res.data as RecordRow[], 'rowid');
          const needSort =
            keyWords &&
            pageIndex === 1 &&
            get(control, 'advancedSetting.searchcontrol') &&
            searchControl &&
            find(filteredRecords, c => c[searchControl!.controlId!] === keyWords);

          if (
            needSort &&
            get(control, 'advancedSetting.searchtype') !== '1' &&
            find(filteredRecords, c => c[searchControl!.controlId!] === keyWords)
          ) {
            filteredRecords = filteredRecords.sort((a, b) => {
              if (a[searchControl!.controlId!] === keyWords) {
                return -1;
              }

              if (b[searchControl!.controlId!] === keyWords) {
                return 1;
              }

              return 0;
            });
          }

          if (filteredRecords.length === 0 && pageIndex * pageSize < res.count) {
            setPageIndex(pageIndex + 1);
          }

          if (listMode && pageIndex === 1) {
            nextPageRef.current = 1;
          }

          setRecords(filteredRecords);
          setTotal(res.count);
          setRecordsLoading(false);
        } else {
          setRecordsLoading(false);
          setError(res.resultCode === ERROR_STATUS.OVER_LENGTH ? ERROR_STATUS.OVER_LENGTH : ERROR_STATUS.NO_PERMISSION);
        }
      })
      .catch(err => {
        setError(err.errorCode);
      });
  }, [pageIndex, pageSize, keyWords, filterControls, ignoreAllFilters, sortControl, quickFilters, clickSearch]);
  useEffect(() => {
    load();
  }, [pageIndex, pageSize, keyWords, filterControls, ignoreAllFilters, sortControl, quickFilters, clickSearch]);

  const loadMore = useCallback(() => {
    if (!listMode || records.length >= total) return;
    if (loadMoreInProgressRef.current) return;
    loadMoreInProgressRef.current = true;
    const nextPage = nextPageRef.current + 1;
    const args: RowRequest = {
      appId,
      worksheetId,
      viewId,
      searchType: 1,
      pageSize,
      pageIndex: nextPage,
      status: 1,
      keyWords: trim(keyWords),
      isGetWorksheet: true,
      filterControls: ignoreAllFilters ? [] : filterControls || [],
      getType: getType || (isDraft ? 27 : 7),
      sortControls: sortControl ? [sortControl] : [],
      fastFilters: quickFilters.map(f =>
        _.pick(f, [
          'advancedSetting',
          'controlId',
          'dataType',
          'spliceType',
          'filterType',
          'dateRange',
          'dateRangeType',
          'value',
          'values',
          'minValue',
          'maxValue',
        ]),
      ),
    };

    if (parentWorksheetId && controlId && _.get(parentWorksheetId, 'length') === 24) {
      args.relationWorksheetId = parentWorksheetId;
      args.rowId = recordId;
      args.controlId = controlId;
      if (ignoreRowIds) {
        args.requestParams = { _system_excluderowids: JSON.stringify(ignoreRowIds) };
      }

      if (!isEmpty(filterRowIds)) {
        args.requestParams = {
          ...(args.requestParams || {}),
          exclude_rowids: JSON.stringify(filterRowIds),
        };
      }
    }

    let getFilterRowsPromise;

    if (!window.isPublicWorksheet) {
      getFilterRowsPromise = sheetAjax.chooseRelationRows;
    } else {
      getFilterRowsPromise = publicWorksheetAjax.getRelationRows;
      args.shareId = window.publicWorksheetShareId;
    }

    setLoadMoreLoading(true);
    getFilterRowsPromise(args)
      .then(res => {
        if (res.resultCode === 1) {
          let moreRecords = uniqBy(res.data as RecordRow[], 'rowid');
          setRecords(prev => [...prev, ...moreRecords]);
          nextPageRef.current = nextPage;
        }
      })
      .finally(() => {
        setLoadMoreLoading(false);
        loadMoreInProgressRef.current = false;
      });
  }, [
    listMode,
    records.length,
    total,
    appId,
    worksheetId,
    viewId,
    pageSize,
    keyWords,
    filterControls,
    ignoreAllFilters,
    sortControl,
    quickFilters,
    getType,
    isDraft,
    parentWorksheetId,
    controlId,
    recordId,
    ignoreRowIds,
    filterRowIds,
  ]);

  useEffect(() => {
    getWorksheetInfo(worksheetId, parentWorksheetId).then(data => {
      setWorksheetInfo(data);
      setLoading(false);
    });
  }, [worksheetId, parentWorksheetId]);

  useEffect(() => {
    setManageView(undefined);
    // Public form endpoints do not expose management views.
    if (
      !useColumnStyle ||
      !worksheetId ||
      (window.isPublicWorksheet && !_.get(window, 'shareState.isPublicWorkflowRecord'))
    )
      return undefined;
    let cancelled = false;
    sheetAjax
      .getWorksheetViewById({ appId, worksheetId, viewId: worksheetId }, { silent: true })
      .then(data => {
        if (!cancelled) setManageView(data as WorksheetView);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [useColumnStyle, worksheetId, appId]);

  const hasMore = listMode && records.length < total;

  const handleUpdateKeyWords = useCallback((newKeyWords: string) => {
    setKeyWords(newKeyWords);
    setPageIndex(1);
  }, []);

  return {
    loading,
    worksheetInfo,
    manageView,
    recordsLoading,
    records,
    pageIndex,
    pageSize,
    keyWords,
    error,
    total,
    sortControl,
    searchConfig,
    quickFilters,
    changePageIndex: setPageIndex,
    changePageSize: setPageSize,
    setIgnoreAllFilters,
    setRecords,
    refresh: load,
    listMode,
    loadMore,
    loadMoreLoading,
    hasMore,
    handleUpdateKeyWords,
    handleUpdateSortControl: (newSortControl: SortControl | undefined) => {
      setSortControl(newSortControl);
      setPageIndex(1);
      setRecords([]);
    },
    handleUpdateQuickFilters: (newQuickFilters: object[]) => {
      setQuickFilters(newQuickFilters);
      setPageIndex(1);
      setRecords([]);
    },
  };
}

export function getWorksheetInfo(worksheetId: string, parentWorksheetId?: string) {
  return getWorksheetAjax()
    .getWorksheetInfo({
      worksheetId,
      getTemplate: true,
      relationWorksheetId: parentWorksheetId,
      langType: window.shareState.shareId ? getCurrentLangCode() : undefined,
    })
    .then(response => {
      const data: SelectRecordsWorksheetInfo = response;
      const worksheetControlsCache: NonNullable<Window['worksheetControlsCache']> = {};
      window.worksheetControlsCache = worksheetControlsCache;
      (data.template?.controls || []).forEach(c => {
        if (c.type === 29 && c.dataSource) {
          worksheetControlsCache[c.dataSource] = c.relationControls;
        }
      });
      const appId = _.get(window, 'appInfo.id') || data.appId || '';
      const translateInfo = getTranslateInfo(appId, null, data.worksheetId);
      data.entityName = translateInfo.recordName || data.entityName;
      if (data.advancedSetting) {
        data.advancedSetting = replaceAdvancedSettingTranslateInfo(appId, data.worksheetId || '', data.advancedSetting);
      }

      if (data.template?.controls) {
        data.template.controls = replaceControlsTranslateInfo(appId, data.worksheetId, data.template.controls);
      }

      return data;
    });
}
