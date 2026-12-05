import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Skeleton } from 'antd';
import { Popup } from 'antd-mobile';
import cx from 'classnames';
import _, { identity } from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import { RecordInfoModal } from 'mobile/Record';
import { openAddRecord } from 'mobile/Record/addRecord';
import { WithoutRows } from 'mobile/RecordList/SheetRows';
import { getFilter } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { emitter } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { addBehaviorLog } from 'src/utils/project';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import { RECORD_INFO_FROM, RELATION_SEARCH_SHOW_TYPE } from '../../../core/enum';
import ChildTableFlatComp from '../../components/ChildTable/ChildTableFlatComp';
import MobileTable from '../../components/ChildTable/MobileTable';
import SearchInput from '../../components/ChildTable/SearchInput';
import { TableComponent } from '../../components/ChildTable/TableComponent';
import { LoadingButton } from '../../components/RelateRecordCards';
import { getViewportSize } from '../../tools/viewport';
import Cards from './Cards';
import {
  invalidateRelationSearchRequests,
  isCurrentRelationSearchRequest,
  MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT,
  nextRelationSearchRequestId,
  resolveMobileRelationSearchDisplayMode,
  resolveRelationSearchErrorState,
  resolveRelationSearchPagePlan,
} from './relationSearchHelper';
import Texts from './Text';

const PAGE_SIZE = 50;
const LIST_LOAD_PAGE_SIZE = 200;
const LIST_MAX_LOAD_COUNT = MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT;
const TABLE_PAGE_SIZE = 20;

const isMultipleListControl = (control: any) =>
  control.sourceControlType === 2 &&
  control.enumDefault === 2 &&
  String(_.get(control, 'advancedSetting.h5showtype') || '2') === '1';

const MultiRecordLoading = () => (
  <div style={{ padding: 10 }}>
    <Skeleton
      className="pAll20"
      active
      paragraph={{
        rows: 4,
        width: ['30%', '40%', '90%', '60%'],
      }}
    />
  </div>
);

const OperateWrap = styled.div<{ $separate?: boolean }>`
  justify-content: flex-end;
  align-items: center;
  height: 40px;
  ${({ $separate }) =>
    $separate
      ? 'margin: 6px 0;'
      : `
        margin-top: -6px;
        position: absolute;
        top: -34px;
      `}

  .addRecordButton {
    margin-right: auto;
  }

  .operateBtnBox {
    display: flex;
    align-items: center;

    .icon {
      font-size: var(--font-2xl);
      color: var(--color-text-tertiary);
    }
    .themeIcon {
      color: var(--color-primary);
    }
  }
`;

const ConfiguredTableRoot = styled.div`
  position: relative;
`;

const WithoutRowsWrap = styled.div`
  position: absolute;
  inset: 0;
  background-color: var(--color-background-secondary);
`;

const HorizontalConfiguredContent = styled.div<{
  $isHorizontal?: boolean;
  $isHorizontalPortrait?: boolean;
  $height?: number;
  $width?: number;
}>`
  position: relative;
  display: flex;
  flex-direction: column;
  height: ${props => (props.$height ? `${props.$height}px` : '100%')};
  width: ${props => (props.$width ? `${props.$width}px` : '100%')};
  overflow: hidden;
  box-sizing: border-box;
  background: var(--color-background-primary);
  ${props =>
    props.$isHorizontalPortrait &&
    `
      padding-top: env(safe-area-inset-right, 0px);
      padding-right: env(safe-area-inset-bottom, 0px);
      padding-bottom: env(safe-area-inset-left, 0px);
      padding-left: env(safe-area-inset-top, 0px);
      transform: rotate(90deg);
      transform-origin: top left;
      left: ${props.$height}px;
    `}
  ${props =>
    props.$isHorizontal &&
    !props.$isHorizontalPortrait &&
    `
      padding-top: env(safe-area-inset-top, 0px);
      padding-left: constant(safe-area-inset-left);
      padding-left: env(safe-area-inset-left, 0px);
      padding-right: constant(safe-area-inset-right);
      padding-right: env(safe-area-inset-right, 0px);
      padding-bottom: constant(safe-area-inset-bottom);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      max-height: 100vh;
      max-width: 100vw;
      max-height: 100dvh;
      max-width: 100dvw;
    `}

  .expandChildTableHeader {
    padding: var(--space-4) var(--space-4) 0;
    align-items: center;

    .mobileSearchInputComp.inputBlur {
      background-color: transparent !important;
    }
  }

  .horizontalScrollContent {
    flex: 1;
    min-height: 0;
    padding: 0 var(--space-4);
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: var(--color-text-disabled) transparent;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-thumb {
      background-color: var(--color-text-disabled);
      border-radius: var(--radius-sm);
    }
  }

  .horizontalTableContent {
    display: flex;
    flex-direction: column;
    overflow: hidden;

    > .mobileChildTableCon {
      flex: 1;
      min-height: 0 !important;
      margin-bottom: 0;
    }
  }

  .expandChildTableCon {
    overflow-x: hidden;
    overflow-y: auto;
  }
`;

const RowHeightPopupContent = styled.div`
  padding: 0 var(--space-4) var(--space-3);

  .header {
    width: 100%;
    line-height: 24px;
    padding: var(--space-4) 0 10px;
    justify-content: space-between;
  }

  .closeIcon {
    position: relative;
    width: 24px;
    height: 24px;
    line-height: 24px;
    text-align: center;
    border-radius: 50%;
    background: var(--color-border-secondary);
    &::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }

  .rowHeightItem {
    min-height: 44px;
  }
`;

export default function RelationSearch(props: any) {
  const {
    isDialog,
    from,
    disabled,
    projectId,
    recordId,
    worksheetId,
    viewId,
    isCharge,
    advancedSetting = {},
    enumDefault,
    enumDefault2,
    formDisabled,
    showRelateRecordEmpty,
  } = props;

  const control = { ...props };
  const controlPermission = controlState(control, from);
  const cache = useRef<{ filter?: any; loadRequestId: number }>({ loadRequestId: 0 });
  const [state, setState] = useState<any>({
    showAll: isDialog,
    showExpand: false,
    expandShowType: 'current',
    showRowHeightModal: false,
    h5height: advancedSetting.h5height || '0',
    keywords: '',
    isMobileSearchFocus: false,
    viewportSize: { width: 0, height: 0 },
    tablePageIndex: 1,
  });
  const [recordInfoVisible, setRecordInfoVisible] = useState(false);
  const [worksheetAllowAdd, setWorksheetAllowAdd] = useState<boolean | undefined>(true);
  const [openRecordId, setOpenRecordId] = useState('');
  const {
    loading = true,
    entityName,
    showAll,
    records = [],
    controls = [],
    showLoadMore,
    pageIndex = 1,
    isLoadingMore,
    count = 0,
    showExpand,
    expandShowType,
    showRowHeightModal,
    h5height,
    keywords,
    isMobileSearchFocus,
    viewportSize,
    tablePageIndex,
    loadError,
    failedPageIndex = 1,
    failedKeywords = '',
    failedLoadedCount = 0,
  } = state;
  const allowOpenRecord = _.get(advancedSetting, 'allowlink') === '1' && !_.get(window, 'shareState.shareId');
  const allowNewRecord =
    worksheetAllowAdd &&
    !disabled &&
    recordId &&
    controlPermission.editable &&
    enumDefault2 !== 1 &&
    enumDefault2 !== 11 &&
    !window.isPublicWorksheet;

  useEffect(() => {
    if (!loading) {
      emitter.emit(`relationSearchCount:${control.controlId}`, count);
    }
  }, [control.controlId, count, loading]);

  const loadRecords = async (
    nextPageIndex = 1,
    nextKeywords = '',
    loadedRelationControls?: FormControl[],
    loadedCount = 0,
    batchRequestId?: number,
  ): Promise<void> => {
    const isListStyle = isMultipleListControl(control);
    const pageSize = isListStyle ? LIST_LOAD_PAGE_SIZE : PAGE_SIZE;
    const requestId = batchRequestId || nextRelationSearchRequestId(cache.current);
    let relationControls: FormControl[] = loadedRelationControls || [...controls];

    setState((oldState: any) => ({
      ...oldState,
      keywords: nextKeywords,
      isLoadingMore: true,
      loading: isListStyle || nextPageIndex === 1,
      loadError: false,
    }));

    try {
      if (_.isEmpty(relationControls)) {
        relationControls = await sheetAjax
          .getWorksheetInfo({
            worksheetId: control.dataSource,
            getTemplate: true,
            relationWorksheetId: worksheetId,
          })
          .then(res => {
            if (!isCurrentRelationSearchRequest(cache.current, requestId)) return [];
            setWorksheetAllowAdd(res.allowAdd);
            return _.get(res, 'template.controls') || [];
          });
        if (!isCurrentRelationSearchRequest(cache.current, requestId)) return;
        setState((oldState: any) => ({ ...oldState, controls: relationControls }));
      }

      if (!isCurrentRelationSearchRequest(cache.current, requestId)) return;

      const filterControls = getFilter({
        control: { ...control, relationControls, recordId },
        formData: control.formData,
        filterKey: 'resultfilters',
        appId: control.appId,
      });
      cache.current.filter = filterControls;
      if (filterControls === false) {
        setState((oldState: any) => ({
          ...oldState,
          isLoadingMore: false,
          loading: false,
          loadError: false,
          records: [],
          count: 0,
        }));
        return;
      }

      const args = {
        worksheetId,
        viewId,
        searchType: 1,
        status: 1,
        isGetWorksheet: true,
        getType: control.from === RECORD_INFO_FROM.DRAFT ? 21 : 7,
        filterControls: filterControls || [],
        rowId: recordId,
        controlId: control.controlId,
        pageIndex: nextPageIndex,
        pageSize: control.enumDefault === 1 ? 1 : pageSize,
        getWorksheet: nextPageIndex === 1,
        getRules: nextPageIndex === 1,
        keywords: nextKeywords,
      };

      const res = await sheetAjax.getRowRelationRows(args);
      if (!isCurrentRelationSearchRequest(cache.current, requestId)) return;

      if (res.resultCode === 7) {
        // 无权限响应不含工作表结构，保留已加载的 controls，避免动态筛选变化触发循环查询。
        setWorksheetAllowAdd(false);
        setState((oldState: any) => ({
          ...oldState,
          loading: false,
          isLoadingMore: false,
          loadError: false,
          records: [],
          count: 0,
          showLoadMore: false,
        }));
        return;
      }

      const responseRecords: RecordRow[] = _.isArray(_.get(res, 'data')) ? res.data : [];
      const responseCount = Number.isFinite(_.get(res, 'count')) ? res.count : responseRecords.length;

      setWorksheetAllowAdd(_.get(res, 'worksheet.allowAdd'));
      if (_.get(res, 'worksheet.template.controls')) {
        res.worksheet.template.controls = replaceControlsTranslateInfo(
          res.worksheet.appId,
          res.worksheet.worksheetId,
          _.get(res, 'worksheet.template.controls'),
        );
      }

      let shouldContinue = false;
      let nextLoadedCount = loadedCount + responseRecords.length;

      setState((oldState: any) => {
        const plan = resolveRelationSearchPagePlan<RecordRow>({
          existingRecords: oldState.records || [],
          responseRecords,
          pageIndex: nextPageIndex,
          loadedCount,
          responseCount,
          isListStyle,
          maxListCount: LIST_MAX_LOAD_COUNT,
        });
        shouldContinue = plan.shouldContinueLoading;
        nextLoadedCount = plan.nextLoadedCount;

        return {
          ...oldState,
          loading: plan.shouldContinueLoading,
          loadError: false,
          records: plan.newRecords,
          pageIndex: nextPageIndex,
          isLoadingMore: plan.shouldContinueLoading,
          controls: nextPageIndex === 1 ? _.get(res, 'worksheet.template.controls') : oldState.controls,
          count: responseCount,
          entityName: _.get(res, 'worksheet.entityName'),
          showAll,
          showLoadMore: plan.showLoadMore,
          ...(nextPageIndex === 1 ? { tablePageIndex: 1 } : {}),
        };
      });

      const effectiveTargetCount = isListStyle ? Math.min(responseCount, LIST_MAX_LOAD_COUNT) : responseCount;
      const reachedCap = isListStyle && nextLoadedCount >= LIST_MAX_LOAD_COUNT;
      if ((shouldContinue || (isListStyle && !reachedCap && responseRecords.length > 0 && nextLoadedCount < effectiveTargetCount)) && !reachedCap) {
        return loadRecords(nextPageIndex + 1, nextKeywords, relationControls, nextLoadedCount, requestId);
      }
    } catch (error) {
      console.error(error);
      if (!isCurrentRelationSearchRequest(cache.current, requestId)) return;
      setState((oldState: any) => ({
        ...oldState,
        ...resolveRelationSearchErrorState({
          failedPageIndex: nextPageIndex,
          failedKeywords: nextKeywords,
          loadedCount,
          existingRecordCount: (oldState.records || []).length,
        }),
      }));
    }
  };

  const loadAllRecords = async () => {
    if (isMultipleListControl(control) || isLoadingMore || records.length >= count) return;

    const totalPage = Math.ceil(count / PAGE_SIZE);

    for (let nextPageIndex = pageIndex + 1; nextPageIndex <= totalPage; nextPageIndex++) {
      await loadRecords(nextPageIndex, keywords);
    }
  };

  const debounceClearAndLoad = useCallback(
    _.debounce(() => {
      setState((oldState: any) => ({ ...oldState, records: [] }));
      loadRecords();
    }, 400),
    [control.formData, state],
  );
  const handleAddRecord = useCallback(() => {
    openAddRecord({
      className: 'full',
      isDraft: control.from === RECORD_INFO_FROM.DRAFT,
      worksheetId: control.dataSource,
      showDraftsEntry: true,
      entityName,
      onAdd: record => {
        if (record) {
          setState((oldState: any) => ({
            ...oldState,
            records: [record, ...(oldState.records || [])],
            count: (oldState.count || (oldState.records || []).length) + 1,
          }));
        }
      },
    });
  }, [control.from, control.dataSource, entityName]);
  const handleOpenRecord = useCallback(
    (needOpenRecordId: string) => {
      addBehaviorLog('worksheetRecord', control.dataSource, { rowId: needOpenRecordId }); // 埋点
      setRecordInfoVisible(true);
      setOpenRecordId(needOpenRecordId);
    },
    [control.dataSource],
  );

  useEffect(() => {
    loadRecords();
    if (_.isFunction(control.addRefreshEvents)) {
      control.addRefreshEvents(`relation_search_${control.controlId}`, () => {
        invalidateRelationSearchRequests(cache.current);
        setState((oldState: any) => ({ ...oldState, records: [] }));
        loadRecords();
      });
    }
    return () => {
      invalidateRelationSearchRequests(cache.current);
      debounceClearAndLoad.cancel();
    };
  }, []);
  useEffect(() => {
    const newFilter = getFilter({
      control: { ...control, relationControls: controls, recordId },
      formData: control.formData,
      filterKey: 'resultfilters',
      appId: control.appId,
    });

    if (!_.isUndefined(cache.current.filter) && newFilter && !_.isEqual(cache.current.filter, newFilter)) {
      cache.current.filter = newFilter;
      invalidateRelationSearchRequests(cache.current);
      debounceClearAndLoad();
    } else if (!_.isEqual(cache.current.filter, newFilter) && newFilter === false) {
      cache.current.filter = newFilter;
      invalidateRelationSearchRequests(cache.current);
      debounceClearAndLoad.cancel();
      setState((oldState: any) => ({ ...oldState, loading: false, isLoadingMore: false, records: [], count: 0 }));
    }
  });
  useEffect(() => {
    if (!showExpand) return undefined;

    let viewportResizeTimer: ReturnType<typeof setTimeout> | undefined;

    const updateViewportSize = () => {
      if (viewportResizeTimer) clearTimeout(viewportResizeTimer);
      viewportResizeTimer = setTimeout(() => {
        setState((oldState: any) => ({ ...oldState, viewportSize: getViewportSize() }));
      }, 100);
    };

    window.addEventListener('resize', updateViewportSize);
    window.addEventListener('orientationchange', updateViewportSize);
    window.visualViewport && window.visualViewport.addEventListener('resize', updateViewportSize);

    return () => {
      if (viewportResizeTimer) clearTimeout(viewportResizeTimer);
      window.removeEventListener('resize', updateViewportSize);
      window.removeEventListener('orientationchange', updateViewportSize);
      window.visualViewport && window.visualViewport.removeEventListener('resize', updateViewportSize);
    };
  }, [showExpand]);

  const {
    isConfiguredTable,
    isMultipleCard,
    isMultipleCardStyle,
    isMultipleListStyle,
    isMultipleTableStyle,
    useConfiguredRenderer,
    useConfiguredTableLoadingPosition,
  } = resolveMobileRelationSearchDisplayMode(control, Boolean(isDialog));

  const showControlIds = control.showControls || [];
  const titleControl =
    _.find(controls, { controlId: advancedSetting.showtitleid }) || _.find(controls, { attribute: 1 });
  const displayControls = _.uniqBy(
    showControlIds
      .map((controlId: string) => _.find(controls, { controlId }))
      .concat(titleControl)
      .filter(identity),
    'controlId',
  );
  const h5abstractids = safeParse(advancedSetting.h5abstractids, 'array');
  const mobileIsEdit = !disabled && !formDisabled;
  const showConfiguredSearch = enumDefault === 2;

  const getConfiguredH5ShowType = ({ expanded = false, displayType = 'current' } = {}) => {
    if (expanded && displayType === 'table') return '3';
    if (isMultipleCard) return '2';

    return String(advancedSetting.h5showtype || '2');
  };

  const expandH5ShowType = getConfiguredH5ShowType({ expanded: true, displayType: expandShowType });
  const isExpandTable = showExpand && expandH5ShowType === '3';
  const isHorizontalPortrait = isExpandTable && viewportSize.width <= viewportSize.height;
  const isInitialEmptyTableControl = !keywords && _.isEmpty(records) && isConfiguredTable && enumDefault === 2;

  const renderConfiguredContent = ({ expanded = false, displayType = 'current' } = {}) => {
    const h5showtype = getConfiguredH5ShowType({ expanded, displayType });
    const useMultipleCardStyle = !expanded && h5showtype === '2' && enumDefault === 2;
    const useMultipleListStyle = !expanded && h5showtype === '1' && enumDefault === 2;
    const useTablePagination = h5showtype === '3' && enumDefault === 2;
    const showRecords =
      useMultipleCardStyle || useMultipleListStyle || useTablePagination || expanded || showAll || records.length <= 3
        ? records
        : records.slice(0, 3);
    const commonProps = {
      appId: control.appId,
      cellErrors: {},
      control: {
        ...control,
        relationControls: controls,
        advancedSetting: {
          ...advancedSetting,
          showtitleid: advancedSetting.showtitleid || _.get(titleControl, 'controlId'),
        },
      },
      controlPermission: { ...controlPermission, editable: false },
      controls: displayControls,
      disabled: true,
      h5abstractids,
      isEdit: false,
      onOpen: (index: number) => {
        const record = showRecords[index];

        if (record && allowOpenRecord) {
          handleOpenRecord(record.rowid);
        }
      },
      projectId,
      rows: showRecords,
      showControls: showControlIds,
      showExpand: expanded,
      showNumber: false,
      worksheetId: control.dataSource,
    };

    if (h5showtype === '3') {
      const isExpandedFromList = expanded && displayType === 'table';

      return (
        <TableComponent
          {...commonProps}
          h5height={h5height}
          showHeader={!!keywords || !_.isEmpty(showRecords)}
          pagination={
            isExpandedFromList
              ? { pageIndex: 1, count: showRecords.length, pageSize: Math.max(showRecords.length, 1) }
              : { pageIndex: tablePageIndex, count, pageSize: TABLE_PAGE_SIZE }
          }
          updatePagination={
            isExpandedFromList
              ? undefined
              : ({ pageIndex: nextPageIndex }: { pageIndex: number }) => {
                  setState((oldState: any) => ({ ...oldState, tablePageIndex: nextPageIndex }));

                  if (nextPageIndex * TABLE_PAGE_SIZE > records.length && records.length < count && !isLoadingMore) {
                    loadRecords(pageIndex + 1, keywords);
                  }
                }
          }
        />
      );
    }

    if (h5showtype === '2') {
      return (
        <ChildTableFlatComp
          {...commonProps}
          filterControlsByPermission={false}
          from={from}
          hideExpandAll={enumDefault === 1 || (useMultipleCardStyle && mobileIsEdit)}
          openRecordOnClick={(enumDefault === 1 || useMultipleCardStyle) && allowOpenRecord}
        />
      );
    }

    return <MobileTable {...commonProps} />;
  };

  const renderConfiguredOperations = (expanded: boolean) => {
    const currentH5ShowType = getConfiguredH5ShowType({ expanded, displayType: expandShowType });

    return (
      <OperateWrap className="w100 flexRow" $separate>
        {!expanded && !isMobileSearchFocus && allowNewRecord && (
          <div className="addRecordButton customFormControlBox customFormButton" onClick={handleAddRecord}>
            <i className="icon icon-plus Font16 mRight6" />
            <span>{entityName || _l('记录')}</span>
          </div>
        )}
        {showConfiguredSearch && (
          <SearchInput
            inputWidth={100}
            searchIcon={
              <div className="operateBtnBox">
                <i className="icon icon-search" />
              </div>
            }
            keywords={keywords}
            focusedClass={cx({ mRight10: !isMobileSearchFocus })}
            onOk={(value: string) => {
              setState((oldState: any) => ({ ...oldState, keywords: value }));
              loadRecords(1, value);
            }}
            onClear={() => {
              setState((oldState: any) => ({ ...oldState, keywords: '', isMobileSearchFocus: false }));
              loadRecords(1, '');
            }}
            onFocus={() => setState((oldState: any) => ({ ...oldState, isMobileSearchFocus: true }))}
            onBlur={() => setState((oldState: any) => ({ ...oldState, isMobileSearchFocus: false }))}
          />
        )}
        {!isMobileSearchFocus && recordId && (
          <span className="mLeft12 Hand" onClick={() => loadRecords(1, keywords)}>
            <div className="operateBtnBox">
              <i className="icon icon-task-later" />
            </div>
          </span>
        )}
        {!isMobileSearchFocus && !mobileIsEdit && currentH5ShowType === '3' && (
          <span
            className="mLeft12 Hand"
            onClick={() => setState((oldState: any) => ({ ...oldState, showRowHeightModal: true }))}
          >
            <div className="operateBtnBox">
              <i
                className={cx('icon icon-row_height', {
                  colorPrimary: h5height !== (advancedSetting.h5height || '0'),
                })}
              />
            </div>
          </span>
        )}
        {!isMobileSearchFocus && !mobileIsEdit && !keywords && (
          <Fragment>
            {!expanded && currentH5ShowType !== '3' && (
              <span
                className="mLeft12 Hand"
                onClick={() => {
                  setState((oldState: any) => ({
                    ...oldState,
                    showExpand: true,
                    expandShowType: 'table',
                    viewportSize: getViewportSize(),
                  }));
                  if (currentH5ShowType === '1') {
                    loadAllRecords();
                  }
                }}
              >
                <div className="operateBtnBox">
                  <i className="icon icon-table" />
                </div>
              </span>
            )}
            <span
              className="mLeft12 Hand"
              onClick={() =>
                setState((oldState: any) => ({
                  ...oldState,
                  showExpand: !expanded,
                  expandShowType: 'current',
                  viewportSize: getViewportSize(),
                }))
              }
            >
              <div className="operateBtnBox">
                <i className={cx('icon', expanded ? 'themeIcon icon-zoom_out2' : 'icon-enlarge1')} />
              </div>
            </span>
          </Fragment>
        )}
      </OperateWrap>
    );
  };

  const handleRetryLoad = () => loadRecords(failedPageIndex, failedKeywords, controls, failedLoadedCount);

  const isInitialEmpty = !loading && !loadError && !keywords && _.isEmpty(records);

  if (loadError && !loading && _.isEmpty(records) && !showExpand) {
    return (
      <div className="mBottom10">
        <LoadingButton onClick={handleRetryLoad}>{_l('加载失败，点击重试')}</LoadingButton>
      </div>
    );
  }

  if (loading && !keywords && enumDefault === 2 && showRelateRecordEmpty && _.isEmpty(records)) {
    return <MultiRecordLoading />;
  }

  if (isInitialEmpty && (!isConfiguredTable || !showRelateRecordEmpty)) {
    return <div className="customFormNull" />;
  }

  if (isInitialEmpty && enumDefault === 2 && isConfiguredTable && showRelateRecordEmpty) {
    return (
      <WithoutRowsWrap className="withoutRowsWrapper flexColumn valignWrapper h100">
        <WithoutRows text={_l('暂无记录')} />
      </WithoutRowsWrap>
    );
  }

  if (!loading && control.type === 51 && control.enumDefault === 1 && showControlIds.length === 0) {
    return <div className="customFormNull" />;
  }

  return (
    <Fragment>
      {loading &&
        !useConfiguredTableLoadingPosition &&
        (enumDefault === 2 && useConfiguredRenderer ? (
          <MultiRecordLoading />
        ) : (
          <div
            style={
              isDialog
                ? {
                    paddingTop: 'calc(50% - 50px)',
                  }
                : {
                    display: 'inline-block',
                    marginBottom: 6,
                  }
            }
          >
            <LoadDiv size={isDialog ? 'big' : 'small'} />
          </div>
        ))}

      {useConfiguredRenderer ? (
        <ConfiguredTableRoot>
          {!isInitialEmptyTableControl && renderConfiguredOperations(false)}
          {loading && useConfiguredTableLoadingPosition && <MultiRecordLoading />}
          {!loading && renderConfiguredContent()}
          {loadError && !loading && !_.isEmpty(records) && (
            <div className="mBottom10">
              <LoadingButton onClick={handleRetryLoad}>{_l('加载失败，点击重试')}</LoadingButton>
            </div>
          )}
          {!isMultipleCardStyle && !isMultipleListStyle && !isMultipleTableStyle && records.length > 3 && (
            <div className="mBottom10">
              {showLoadMore && showAll && (
                <LoadingButton
                  onClick={() => {
                    if (!isLoadingMore) {
                      loadRecords(pageIndex + 1, keywords);
                    }
                  }}
                >
                  {isLoadingMore && (
                    <span className="loading">
                      <i className="icon icon-loading_button" />
                    </span>
                  )}
                  {_l('加载更多')}
                </LoadingButton>
              )}
              <LoadingButton onClick={() => setState((oldState: any) => ({ ...oldState, showAll: !showAll }))}>
                {showAll ? _l('收起') : _l('展开更多')}
              </LoadingButton>
            </div>
          )}
          {showExpand && (
            <Popup
              className="mobileModal full expandChildTable"
              position="left"
              visible
              bodyStyle={{ width: '100%', height: '100%' }}
              onMaskClick={() => setState((oldState: any) => ({ ...oldState, showExpand: false, expandShowType: 'current' }))}
            >
              <HorizontalConfiguredContent
                $isHorizontal={isExpandTable}
                $isHorizontalPortrait={isHorizontalPortrait}
                $height={isExpandTable ? (isHorizontalPortrait ? viewportSize.width : viewportSize.height) : undefined}
                $width={isExpandTable ? (isHorizontalPortrait ? viewportSize.height : viewportSize.width) : undefined}
              >
                <div
                  className={cx('Relative w100 h100 flexColumn', {
                    expandChildTableCon: expandH5ShowType !== '3',
                  })}
                >
                  <div className="expandChildTableHeader">
                    <div className="controlLabelName flex ellipsis">
                      {control.controlName}
                      {`(${count || records.length})`}
                    </div>
                    {renderConfiguredOperations(true)}
                  </div>
                  <div
                    className={cx('horizontalScrollContent', {
                      horizontalTableContent: expandH5ShowType === '3',
                    })}
                  >
                    <div
                      className={cx('mobileChildTableCon', {
                        'flex flexColumn': expandH5ShowType === '3',
                      })}
                    >
                      {renderConfiguredContent({ expanded: true, displayType: expandShowType })}
                      {loadError && !loading && (
                        <div className="mBottom10">
                          <LoadingButton onClick={handleRetryLoad}>{_l('加载失败，点击重试')}</LoadingButton>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </HorizontalConfiguredContent>
            </Popup>
          )}
          {showRowHeightModal && (
            <Popup
              className="mobileModal"
              visible
              bodyStyle={{ borderRadius: 8 }}
              onMaskClick={() => setState((oldState: any) => ({ ...oldState, showRowHeightModal: false }))}
            >
              <RowHeightPopupContent>
                <div className="flexRow header">
                  <div className="Font13 textTertiary flex">{_l('表格行高')}</div>
                  <div
                    className="closeIcon Hand"
                    onClick={() => setState((oldState: any) => ({ ...oldState, showRowHeightModal: false }))}
                  >
                    <i className="icon icon-close Font17 textTertiary bold" />
                  </div>
                </div>
                {[
                  { value: '0', text: _l('紧凑') },
                  { value: '1', text: _l('中等') },
                  { value: '2', text: _l('高') },
                  { value: '3', text: _l('自适应') },
                ].map(item => (
                  <div
                    key={item.value}
                    className="rowHeightItem flexRow alignItemsCenter Hand"
                    onClick={() =>
                      setState((oldState: any) => ({
                        ...oldState,
                        h5height: item.value,
                        showRowHeightModal: false,
                      }))
                    }
                  >
                    <div className="flex">{item.text}</div>
                    {h5height === item.value && <i className="icon icon-done colorPrimary Font20" />}
                  </div>
                ))}
              </RowHeightPopupContent>
            </Popup>
          )}
        </ConfiguredTableRoot>
      ) : _.get(advancedSetting, 'showtype') === String(RELATION_SEARCH_SHOW_TYPE.CARD) ||
        _.get(advancedSetting, 'showtype') === String(RELATION_SEARCH_SHOW_TYPE.LIST) ? (
        <Fragment>
          {disabled && formDisabled && enumDefault === 2 && (
            <OperateWrap className="w100 flexRow">
              <SearchInput
                inputWidth={100}
                searchIcon={<i className="icon icon-search" />}
                onOk={(value: string) => loadRecords(1, value)}
                onClear={() => {
                  loadRecords(1, '');
                }}
              />
            </OperateWrap>
          )}
          <Cards
            {...{
              loading,
              entityName,
              allowOpenRecord,
              allowNewRecord,
              records,
              showAll,
              projectId,
              viewId,
              isCharge,
              controls,
              advancedSetting,
              control,
              showLoadMore,
              isLoadingMore,
              setState,
              loadRecords,
              pageIndex,
              onAdd: handleAddRecord,
              onOpen: handleOpenRecord,
              disabled,
              mobileIsEdit,
            }}
          />
          {loadError && !loading && !_.isEmpty(records) && (
            <div className="mBottom10">
              <LoadingButton onClick={handleRetryLoad}>{_l('加载失败，点击重试')}</LoadingButton>
            </div>
          )}
        </Fragment>
      ) : (
        <Texts
          allowOpenRecord={allowOpenRecord}
          allowNewRecord={allowNewRecord}
          entityName={entityName}
          records={records}
          control={{ ...control, relationControls: controls }}
          onAdd={handleAddRecord}
          onOpen={handleOpenRecord}
          disabled={disabled}
        />
      )}

      {recordInfoVisible && (
        <RecordInfoModal
          className="full"
          visible
          appId={control.appId}
          worksheetId={control.dataSource}
          viewId={_.get(control, 'advancedSetting.openview') || control.viewId}
          rowId={openRecordId}
          onClose={() => {
            setRecordInfoVisible(false);
          }}
        />
      )}
    </Fragment>
  );
}
