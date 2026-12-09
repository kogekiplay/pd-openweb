import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useKeyPressEvent } from 'react-use';
import cx from 'classnames';
import {
  debounce,
  filter,
  find,
  findIndex,
  get,
  identity,
  isEmpty,
  isEqual,
  isUndefined,
  some,
  union,
  unionBy,
  values,
} from 'lodash';
import styled from 'styled-components';
import { Button, Checkbox, Icon, Menu, MenuItem, Modal } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import addRecord from 'worksheet/common/newRecord/addRecord';
import { openRecordInfo } from 'worksheet/common/recordInfo';
import QuickFilter from 'worksheet/common/Sheet/QuickFilter/QuickFilter';
import {
  formatFilterValues,
  formatFilterValuesToServer,
  handleConditionsDefault,
  validate,
} from 'worksheet/common/Sheet/QuickFilter/utils';
import ColumnHead from 'worksheet/components/BaseColumnHead';
import Pagination from 'worksheet/components/Pagination';
import WorksheetTable from 'worksheet/components/WorksheetTable';
import { RELATE_RECORD_SHOW_TYPE } from 'worksheet/constants/enum';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import 'src/pages/worksheet/components/WorksheetTable/components/ColumnHead/ColumnHead.less';
import { checkIsTextControl, isRelateRecordTableControl } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import { addBehaviorLog } from 'src/utils/project';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import { getSheetStylesOfRelateRecordTable } from 'src/utils/worksheet';
import Header from './Header';
import RowHead from './RowHeadForSelectRecords';
import SelectDialogList from './SelectDialogList';
import SelectedInfo from './SelectedInfo';
import useRecords, { ERROR_STATUS } from './useRecords';
import {
  enrichFilters,
  formatSearchFilters,
  getEmptyText,
  getNumFromLocalStorage,
  getTableConfig,
  getTitleControl,
  shouldInheritColumnStyle,
} from './util';

const Con = styled.div`
  padding: 0 var(--space-6);
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const ListModeSelectStatus = styled.div`
  margin-right: var(--space-2);
  font-size: var(--font-sm);
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
`;

const DecodeFooterButton = styled.div`
  font-size: var(--font-sm);
  line-height: 20px;
  user-select: none;
  cursor: ${props => (props.$disabled ? 'not-allowed' : 'pointer')};
  color: ${props => (props.$disabled ? 'var(--color-text-disabled)' : 'var(--color-primary)')};
  white-space: nowrap;
`;

const Table = styled.div`
  flex: 1;
  margin: 17px 0;
  position: relative;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  overflow: hidden;
  min-height: 90px;
  .worksheetTableComp,
  .tableBorder {
    border: none !important;
  }
  .cell {
    cursor: pointer;
  }
  &.noSelect {
    * {
      user-select: none !important;
    }
  }
`;

const QuickFilterCon = styled.div`
  visibility: hidden;
  height: 0;
  overflow: hidden;
  &.filtersVisible {
    margin: var(--space-3) 0 -5px;
    visibility: visible;
    height: auto;
    overflow: auto;
  }
`;

const AbnormalTableCon = styled.div`
  flex: 1;
  margin: 17px 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Loading = styled.div`
  flex: 1;
  margin: 17px 0;
  position: relative;
`;

const Footer = styled.div`
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const SearchIcon = styled.div`
  width: 88px;
  height: 88px;
  background-color: var(--color-background-secondary);
  border: 1px solid var(--color-border-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-3);
  flex-shrink: 0;
  .emptyRecordSvg {
    width: 48px;
    height: 48px;
    display: block;
  }
`;

function EmptyRecordIllustration() {
  return (
    <svg
      className="emptyRecordSvg"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="9"
        width="26"
        height="30"
        rx="4"
        fill="var(--color-background-primary)"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.45"
      />
      <line
        x1="14"
        y1="17"
        x2="28"
        y2="17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <line
        x1="14"
        y1="23"
        x2="24"
        y2="23"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.35"
      />
      <line
        x1="14"
        y1="29"
        x2="20"
        y2="29"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.35"
      />
      <circle
        cx="31"
        cy="31"
        r="7.5"
        fill="var(--color-background-secondary)"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.72"
      />
      <line
        x1="36.5"
        y1="36.5"
        x2="41"
        y2="41"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
    </svg>
  );
}

const RefreshBtn = styled.div`
  position: absolute;
  font-size: 22px;
  color: var(--color-text-tertiary);
  width: 32px;
  height: 40px;
  right: 40px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
`;

const PAGE_SIZE = 50;

export default function SelectDialog({ ...args }) {
  const {
    getType,
    singleConfirm,
    isCharge,
    appId,
    viewId,
    projectId,
    control = {},
    controlId,
    multiple,
    isDraft,
    recordId,
    defaultRelatedSheet,
    filterRelatesheetControlIds,
    parentWorksheetId,
    showMoreControls,
    formData,
    allowNewRecord,
    selectedCount,
    maxCount,
    filterRowIds = [],
    ignoreRowIds = [],
    needHideRowIds = [],
    onClose,
    onOk,
  } = args;
  const worksheetId = control.dataSource || args.worksheetId;
  const listMode = get(control, 'advancedSetting.chooselisttype') === '2'; // '1' 表格，'2' 列表
  const inheritColumnStyle = shouldInheritColumnStyle(control);
  const {
    loading,
    recordsLoading,
    worksheetInfo,
    manageView,
    error,
    records,
    total,
    sortControl,
    pageIndex,
    pageSize,
    keyWords,
    searchConfig,
    changePageIndex,
    changePageSize,
    setIgnoreAllFilters,
    setRecords,
    refresh,
    loadMore,
    hasMore,
    loadMoreLoading,
    handleUpdateKeyWords,
    handleUpdateSortControl,
    handleUpdateQuickFilters,
  } = useRecords({
    getType,
    appId,
    worksheetId,
    viewId,
    projectId,
    control,
    defaultPageSize: getNumFromLocalStorage('selectRecordsPageSize', PAGE_SIZE),
    recordId,
    isDraft,
    controlId,
    parentWorksheetId,
    ignoreRowIds,
    filterRowIds,
    formData,
    listMode,
    useColumnStyle: inheritColumnStyle,
  });
  const recordsCache = useRef<Record<string, RecordRow | undefined>>({});
  const tableRef = useRef<any>(undefined);
  const cache = useRef({});
  const [keyboardRow, setKeyboardRow] = useState<{ records: RecordRow[]; id: string } | null>(null);
  const visibleRecords = records.filter(record => !needHideRowIds.includes(record.rowid));
  const activeRowIndex =
    keyboardRow?.records === records ? visibleRecords.findIndex(record => record.rowid === keyboardRow.id) : -1;
  const activeRowId = visibleRecords[activeRowIndex]?.rowid;
  const searchRecords = useMemo(() => debounce(handleUpdateKeyWords, 500), [handleUpdateKeyWords]);
  useEffect(() => () => searchRecords.cancel(), [searchRecords]);
  const [selectedRowIds, setSelectedRowIds] = useState<Array<string | undefined>>([]);
  const [tempSheetColumnWidths, setTempSheetColumnWidths] = useState({});
  const [isFiltered, setIsFiltered] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState<string | boolean | null>(
    window.localStorage.getItem(`selectDialogFiltersVisible`),
  );
  const [disableMaskDataControls, setDisableMaskDataControls] = useState<Record<string, boolean>>({});
  // 弹层里新建记录时新增的选项，工作表模板里还没有，需要在本次弹层内合并使用
  const [newOptionControls, setNewOptionControls] = useState([]);
  const highlightedRows = {
    ...(control.type === 29 && Object.fromEntries(selectedRowIds.map(id => [id, true]))),
    ...(activeRowId && { [activeRowId]: true }),
  };
  const allowShowIgnoreAllFilters =
    error === ERROR_STATUS.INVALID_CONDITION && isCharge && recordId === 'FAKE_RECORD_ID_FROM_BATCH_EDIT';
  const showNewRecord =
    !loading && allowNewRecord && (get(window, 'shareState.isPublicFormPreview') ? false : worksheetInfo.allowAdd);
  const lineNumberBegin = 0;
  const controls = replaceControlsTranslateInfo(
    worksheetInfo.appId,
    worksheetInfo.worksheetId,
    get(worksheetInfo, 'template.controls', []),
  ).map(c => {
    const newOptionControl = find(newOptionControls, { controlId: c.controlId });
    return newOptionControl ? { ...c, options: newOptionControl.options } : c;
  });
  const showControls = control.showControls || args.showControls || [];
  const enableFastFilters = get(control, 'advancedSetting.openfastfilters') !== '0';
  const fastFiltersViewId =
    enableFastFilters &&
    get(control, 'advancedSetting.fastfilterstype') === '2' &&
    get(control, 'advancedSetting.fastfiltersview');
  const fastFiltersView = fastFiltersViewId && find(worksheetInfo.views, { viewId: fastFiltersViewId });
  const [fastFilters, setFastFilters] = useState((fastFiltersView && get(fastFiltersView, 'fastFilters')) || []);
  const isSingleRelateRecordDropdown =
    control.type === 29 &&
    control.enumDefault === 1 &&
    String(get(control, 'advancedSetting.showtype')) === String(RELATE_RECORD_SHOW_TYPE.DROPDOWN);
  const controlIdsForShow =
    get(control, 'advancedSetting.chooseshow') === '1' && !isSingleRelateRecordDropdown
      ? safeParse(get(control, 'advancedSetting.chooseshowids'), 'array')
      : showControls;
  let controlsForShow = controlIdsForShow.map((controlId: string) => find(controls, { controlId })).filter(identity);
  const titleControl = getTitleControl(control, controls);
  const titleControlId = get(titleControl, 'controlId');
  const titleMaskData =
    titleControlId &&
    get(titleControl, 'advancedSetting.datamask') === '1' &&
    get(titleControl, 'advancedSetting.isdecrypt') === '1';
  const showDecodeButton = !!titleMaskData && !get(window, 'shareState.shareId');
  const noMaskTitle = !!disableMaskDataControls[titleControlId];
  const decodeDisabled = showDecodeButton && noMaskTitle;
  const listModeSelectableCount = listMode ? records.filter(r => !needHideRowIds.includes(r.rowid)).length : 0;

  const handleDecode = () => {
    if (!showDecodeButton || decodeDisabled) return;
    addBehaviorLog('worksheetBatchDecode', worksheetId, { controlId: titleControlId });
    setDisableMaskDataControls(prev => ({ ...prev, [titleControlId]: true }));
  };

  const { clickSearch } = searchConfig;
  const isWaitToClickSearch = clickSearch && !keyWords;
  const showTable = !loading && !isWaitToClickSearch && !listMode;

  if (isEmpty(controlsForShow)) {
    controlsForShow = [titleControl].filter(identity);
    if (showMoreControls) {
      controlsForShow = (titleControlId ? controls.filter(c => c.controlId !== titleControlId) : controls).slice(0, 4);
    }
  }

  const coverControl = get(control, 'coverCid') && find(controls, { controlId: get(control, 'coverCid') });
  const tableConfig = getTableConfig(controlsForShow, {
    // 关联记录选择弹窗的表格仅将已显示的标题列置顶，不额外补入。
    titleControl:
      control.type === 29 && !listMode && !some(controlsForShow, c => c.controlId === titleControlId)
        ? undefined
        : titleControl,
    coverControl: !isRelateRecordTableControl(control) && coverControl,
  });
  const sheetStyles =
    !loading &&
    getSheetStylesOfRelateRecordTable({
      control: {
        ...control,
        advancedSetting: { ...control.advancedSetting, usecolumnstyle: inheritColumnStyle ? '1' : '0' },
      },
      viewId: control.viewId,
      worksheetInfo: {
        ...(worksheetInfo.advancedSetting ? { advancedSetting: worksheetInfo.advancedSetting } : {}),
        ...(worksheetInfo.views ? { views: worksheetInfo.views } : {}),
      },
      manageView,
    });
  const [fixedColumnCount, setFixedColumnCount] = useState(tableConfig.fixedColumnCount || 2);
  const summaryConfig = safeParse(get(control, 'advancedSetting.reportsetting'), 'array');
  const summaryControls = summaryConfig
    .map(({ controlId, type }: { controlId?: string; [key: string]: any }) => {
      if (type === 0) return null;
      const matchedControl = find(controlsForShow, { controlId });
      return (
        matchedControl && {
          ...matchedControl,
          summaryType: type,
        }
      );
    })
    .filter(identity);

  const handleToggleSelect = toggleRowId => {
    if (multiple) {
      setSelectedRowIds(prev => {
        const selectIndex = findIndex(
          unionBy(records.concat(values(recordsCache.current)), 'rowid'),
          r => r.rowid === toggleRowId,
        );

        if (cache.current.shiftActive && !!prev.length) {
          let startIndex = Math.min(...[selectIndex, cache.current.shiftActiveRowIndex]);
          let endIndex = Math.max(...[selectIndex, cache.current.shiftActiveRowIndex]);

          if (endIndex > records.length - 1) {
            endIndex = records.length - 1;
          }

          return union(
            unionBy(records.concat(values(recordsCache.current)), 'rowid')
              .slice(startIndex, endIndex + 1)
              .map(r => r.rowid)
              .concat(prev),
          );
        }

        cache.current.shiftActiveRowIndex = selectIndex;
        if (prev.includes(toggleRowId)) {
          return prev.filter(id => id !== toggleRowId);
        }

        return [...prev, toggleRowId];
      });
    } else {
      const toggleRow = find(records.concat(values(recordsCache.current)), record => record.rowid === toggleRowId);
      setSelectedRowIds([toggleRowId]);
      onOk([toggleRow ? toggleRow : { rowid: toggleRowId }], worksheetInfo);
      onClose();
    }
  };

  const handlePointerSelect = (rowId?: string) => {
    if (!rowId) return;
    setKeyboardRow(null);
    handleToggleSelect(rowId);
  };

  const width = window.innerWidth - 32 * 2 > 1600 ? 1600 : window.innerWidth - 32 * 2;
  const handleConfirm = () => {
    if (!selectedRowIds.length) return;
    const selectedRecords = selectedRowIds.map(id =>
      find(records.concat(values(recordsCache.current)), record => record.rowid === id),
    );

    if (!isUndefined(selectedCount) && selectedCount + selectedRecords.length > maxCount) {
      alert(_l('最多关联%0条', maxCount), 3);
      return;
    }

    onOk(selectedRecords);
    onClose();
  };
  const handleInputKeyDown = e => {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;

      if (e.ctrlKey || e.metaKey) {
        handleConfirm();
        return;
      }

      const activeRecord = visibleRecords[activeRowIndex];
      if (!recordsLoading && e.currentTarget.value === keyWords && activeRecord) {
        handleToggleSelect(activeRecord.rowid);
      }
      return;
    }

    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (recordsLoading || e.currentTarget.value !== keyWords) return;
    const nextIndex = activeRowIndex + (e.key === 'ArrowDown' ? 1 : -1);
    const nextRecord = visibleRecords[nextIndex];
    if (!nextRecord?.rowid) return;

    e.preventDefault();
    setKeyboardRow({ records, id: nextRecord.rowid });
    tableRef.current?.table?.focusRow(nextIndex);
  };
  useKeyPressEvent(
    'Shift',
    () => {
      cache.current.shiftActive = true;
      document.querySelector('#selectRecordsTableCon') &&
        document.querySelector('#selectRecordsTableCon').classList.add('noSelect');
    },
    () => {
      cache.current.shiftActive = false;
      document.querySelector('#selectRecordsTableCon') &&
        document.querySelector('#selectRecordsTableCon').classList.remove('noSelect');
    },
  );
  useKeyPressEvent('Enter', e => {
    if (!e.isComposing && e.keyCode !== 229 && !e.repeat && (e.ctrlKey || e.metaKey)) {
      handleConfirm();
    }
  });
  useEffect(() => {
    setFixedColumnCount(tableConfig.fixedColumnCount);
  }, [tableConfig.fixedColumnCount]);
  useEffect(() => {
    selectedRowIds.forEach(selectedRowId => {
      if (selectedRowId && !recordsCache.current[selectedRowId]) {
        recordsCache.current[selectedRowId] = find(records, record => record.rowid === selectedRowId);
      }
    });
  }, [selectedRowIds, records]);
  useEffect(() => {
    if (
      cache.current.prefFastFilters &&
      !isEqual(cache.current.prefFastFilters, fastFilters) &&
      isEmpty(cache.current.prefFastFilters) &&
      !cache.current.fastFiltersDidMount
    ) {
      if (isEmpty(fastFilters)) {
        return;
      }

      const newFastFilters = handleConditionsDefault(fastFilters || [], controls);
      const fastFiltersHasDefaultValue = some(newFastFilters, validate);

      if (fastFiltersHasDefaultValue) {
        setFastFilters(
          newFastFilters.map(condition => ({
            ...condition,
            values: formatFilterValues(condition.dataType, condition.values),
          })),
        );
        if (get(fastFiltersView, 'advancedSetting.enablebtn') !== '1') {
          setFiltersVisible(true);
          setIsFiltered(true);
          handleUpdateQuickFilters(
            newFastFilters.filter(validate).map(condition => ({
              ...condition,
              filterType: condition.dataType === 29 && condition.filterType === 2 ? 24 : condition.filterType || 2,
              spliceType: condition.spliceType || 1,
              values: formatFilterValuesToServer(
                condition.dataType,
                formatFilterValues(condition.dataType, condition.values),
              ),
              ...(condition.dataType === 36 ? { value: 1 } : {}),
            })),
          );
        }
      }

      cache.current.fastFiltersDidMount = true;
    }

    cache.current.prefFastFilters = fastFilters;
  }, [fastFilters, fastFilters]);
  useEffect(() => {
    setFastFilters(fastFiltersView && get(fastFiltersView, 'fastFilters'));
  }, [fastFiltersView]);
  useEffect(() => {
    return () => {
      document.querySelector('#selectRecordsTableCon') &&
        document.querySelector('#selectRecordsTableCon').classList.remove('noSelect');
    };
  }, []);

  let { searchFilters } = searchConfig;
  searchFilters = searchFilters.filter(f => find(controls, { controlId: f.controlId }));
  const showFilterControls =
    enableFastFilters && (!isEmpty(fastFilters) || (isEmpty(fastFilters) && searchFilters && !!searchFilters.length));
  const isFilter = enableFastFilters && isEmpty(fastFilters) && searchFilters && !!searchFilters.length;
  const isFastFilter = enableFastFilters && !isEmpty(fastFilters);
  let param = {};

  if (isFilter) {
    param = {
      projectId,
      appId,
      view: { advancedSetting: { enablebtn: '1' } },
      filters: formatSearchFilters(enrichFilters(searchFilters), controls),
      base: { worksheetId: control.dataSource },
    };
  } else if (isFastFilter) {
    param = {
      projectId: worksheetInfo.projectId,
      appId: worksheetInfo.appId,
      base: { worksheetId },
      view: fastFiltersView,
      filters: fastFilters,
    };
  }

  return (
    <Modal
      visible
      className="selectRecordsDialog contentScroll"
      footer={null}
      onCancel={() => {
        onClose();
      }}
      type="fixed"
      style={{ minWidth: width }}
      verticalAlign="bottom"
      bodyStyle={{
        padding: 0,
        position: 'relative',
        height: '100%',
        flex: 'none',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Con>
        <RefreshBtn onClick={refresh}>
          <Icon icon="task-later" className="hoverColorPrimary" />
        </RefreshBtn>
        <Header
          showNewRecord={showNewRecord}
          showFastFilters={showFilterControls}
          entityName={worksheetInfo.entityName}
          btnName={get(worksheetInfo, 'advancedSetting.btnname')}
          control={control}
          searchConfig={searchConfig}
          controls={controls}
          filtersVisible={filtersVisible}
          isFiltered={isFiltered}
          onExpandFastFilters={() => {
            setFiltersVisible(prev => !prev);
            safeLocalStorageSetItem('selectDialogFiltersVisible', String(!filtersVisible));
          }}
          onSearch={keyword => {
            setKeyboardRow(null);
            searchRecords(keyword);
          }}
          onSearchFocus={() => setKeyboardRow(null)}
          onNewRecord={() => {
            if (!isUndefined(selectedCount) && selectedCount + selectedRowIds.length > maxCount) {
              alert(_l('最多关联%0条', maxCount), 3);
              return;
            }

            addRecord({
              className: 'worksheetRelateNewRecord worksheetRelateNewRecordFromSelectRelateRecord',
              viewId,
              worksheetId,
              projectId: worksheetInfo.projectId,
              masterRecordRowId: recordId,
              addType: 2,
              entityName: worksheetInfo.entityName,
              filterRelateSheetIds: [worksheetId],
              filterRelatesheetControlIds,
              defaultFormDataEditable: true,
              isDraft,
              defaultFormData:
                searchConfig.searchControl && checkIsTextControl(searchConfig.searchControl.type) && keyWords
                  ? {
                      [searchConfig.searchControl.controlId]: keyWords,
                    }
                  : {},
              defaultRelatedSheet,
              // 新建时新增的选项需要同步出去，否则列表和关联记录卡片里该选项字段匹配不到选项、显示为空
              updateWorksheetControls: (newControls: FormControl[] = []) => {
                setNewOptionControls(prev =>
                  prev.filter(c => !find(newControls, { controlId: c.controlId })).concat(newControls),
                );

                if (typeof args.updateWorksheetControls === 'function') {
                  args.updateWorksheetControls(newControls);
                }
              },
              onAdd: row => {
                if (multiple || singleConfirm) {
                  setRecords(prev => [row, ...prev]);
                  handlePointerSelect(row.rowid);
                } else {
                  onOk([row]);
                  onClose();
                }
              },
            });
          }}
          onKeyDown={handleInputKeyDown}
        />
        {error === 300016 ? (
          <RestrictAccessStatus />
        ) : (
          <Fragment>
            {showFilterControls && (
              <QuickFilterCon className={cx({ filtersVisible })}>
                <QuickFilter
                  showTextAdvanced
                  {...param}
                  controls={controls}
                  updateQuickFilter={newFilters => {
                    handleUpdateQuickFilters(newFilters);
                    setIsFiltered(true);
                    if (isEmpty(newFilters)) {
                      setIsFiltered(false);
                    }
                  }}
                  resetQuickFilter={() => {
                    handleUpdateQuickFilters([]);
                    setIsFiltered(false);
                  }}
                  onFilterClick={() => {}}
                />
              </QuickFilterCon>
            )}
            {showTable && (
              <Fragment>
                {loading ? (
                  <Loading />
                ) : (
                  <Table id="selectRecordsTableCon">
                    <WorksheetTable
                      hightLightRowWhenClick={false}
                      watchHeight
                      ref={tableRef}
                      enableRules={false}
                      triggerClickImmediate
                      rowHeadWidth={66}
                      appId={appId}
                      worksheetId={worksheetId}
                      loading={recordsLoading}
                      viewId={viewId}
                      projectId={projectId}
                      showSearchEmpty={!records.length && !loading && !recordsLoading}
                      keyWords={error ? '' : keyWords}
                      lineNumberBegin={lineNumberBegin}
                      fixedColumnCount={fixedColumnCount}
                      sheetColumnWidths={Object.assign(
                        sheetStyles ? sheetStyles.sheetColumnWidths : {},
                        tempSheetColumnWidths,
                      )}
                      onColumnWidthChange={(controlId: string, value) => {
                        setTempSheetColumnWidths(prev => ({ ...prev, [controlId]: value }));
                      }}
                      columnStyles={sheetStyles ? sheetStyles.columnStyles : {}}
                      columns={tableConfig.visibleControls.map(c =>
                        c.controlId && disableMaskDataControls[c.controlId]
                          ? {
                              ...c,
                              advancedSetting: Object.assign({}, c.advancedSetting, {
                                datamask: '0',
                              }),
                            }
                          : c,
                      )}
                      rowHeight={!isRelateRecordTableControl(control) && coverControl ? 88 : 34}
                      data={visibleRecords}
                      sheetViewHighlightRows={highlightedRows}
                      onCellClick={(_clickedControl, clickedRow) => handlePointerSelect(clickedRow.rowid)}
                      renderColumnHead={({ control, ...rest }) => {
                        const { columnIndex } = rest;
                        const showFrozen = columnIndex < 11 && !control.hideFrozen && fixedColumnCount !== columnIndex;
                        const showUnFrozen = columnIndex === fixedColumnCount && !control.hideFrozen;
                        const maskData =
                          get(control, 'advancedSetting.datamask') === '1' &&
                          get(control, 'advancedSetting.isdecrypt') === '1';
                        const showRemoveMask = maskData && !get(window, 'shareState.shareId');
                        const showDropdown = showFrozen || showUnFrozen || showRemoveMask;
                        return (
                          <ColumnHead
                            {...rest}
                            control={control}
                            worksheetId={worksheetId}
                            showDropdown={showDropdown}
                            renderPopup={({ closeMenu }) => (
                              <Menu className="worksheetColumnHeadMenu" style={{ width: 180 }} onClickAway={closeMenu}>
                                {showFrozen && (
                                  <MenuItem
                                    onClick={() => {
                                      if (window.isPublicApp) {
                                        alert(_l('预览模式下，不能操作'), 3);
                                        return;
                                      }

                                      setFixedColumnCount(columnIndex);
                                      closeMenu();
                                    }}
                                  >
                                    <Icon icon="lock" className="Static" />
                                    {_l('冻结')}
                                  </MenuItem>
                                )}
                                {showUnFrozen && (
                                  <MenuItem
                                    onClick={() => {
                                      setFixedColumnCount(0);
                                      closeMenu();
                                    }}
                                  >
                                    <Icon icon="task-new-no-locked" className="Static" />
                                    {_l('解冻')}
                                  </MenuItem>
                                )}
                                {showRemoveMask && (
                                  <MenuItem
                                    onClick={() => {
                                      addBehaviorLog('worksheetBatchDecode', worksheetId, {
                                        controlId: control.controlId,
                                      });
                                      setDisableMaskDataControls(prev => ({ ...prev, [control.controlId]: true }));
                                      closeMenu();
                                    }}
                                  >
                                    <Icon icon="eye_off" className="Static" />
                                    {_l('解码')}
                                  </MenuItem>
                                )}
                              </Menu>
                            )}
                            selected={!!selectedRowIds.length}
                            isAsc={
                              control.controlId === (sortControl || {}).controlId
                                ? (sortControl || {}).isAsc
                                : undefined
                            }
                            changeSort={newIsAsc => {
                              const newSortControl = isUndefined(newIsAsc)
                                ? {}
                                : {
                                    controlId: control.controlId,
                                    isAsc: newIsAsc,
                                  };
                              setKeyboardRow(null);
                              handleUpdateSortControl(newSortControl);
                            }}
                          />
                        );
                      }}
                      renderRowHead={({ className, style, rowIndex }: { className?: string; [key: string]: any }) => (
                        <RowHead
                          className={className}
                          style={style}
                          rowIndex={rowIndex}
                          data={visibleRecords}
                          type={multiple ? 0 : 1}
                          selectedRowIds={selectedRowIds}
                          onToggleSelect={handlePointerSelect}
                          onUpdateSelectedRowIds={setSelectedRowIds}
                        />
                      )}
                      emptyIcon={
                        <SearchIcon>
                          <EmptyRecordIllustration />
                        </SearchIcon>
                      }
                      emptyText={
                        <div>
                          {getEmptyText({ keyWords, error })}
                          {allowShowIgnoreAllFilters && (
                            <div
                              className="ignoreAllFilters colorPrimary Font14 mTop10 Hand"
                              onClick={() => setIgnoreAllFilters(true)}
                            >
                              {_l('查看全部记录')}
                            </div>
                          )}
                        </div>
                      }
                    />
                  </Table>
                )}
              </Fragment>
            )}
            {listMode && !isWaitToClickSearch && (
              <SelectDialogList
                loading={loading}
                records={records}
                controls={controls}
                control={control}
                multiple={multiple}
                selectedRowIds={selectedRowIds}
                activeRowId={activeRowId}
                needHideRowIds={needHideRowIds}
                noMaskTitle={noMaskTitle}
                onToggleSelect={handlePointerSelect}
                onOpenRecord={record =>
                  openRecordInfo({
                    appId,
                    worksheetId,
                    viewId,
                    projectId,
                    recordId: record.rowid,
                  })
                }
                loadMore={loadMore}
                hasMore={hasMore}
                loadMoreLoading={loadMoreLoading}
                recordsLoading={recordsLoading}
                emptyIcon={
                  <SearchIcon>
                    <EmptyRecordIllustration />
                  </SearchIcon>
                }
                emptyText={
                  <Fragment>
                    {getEmptyText({ keyWords, error })}
                    {allowShowIgnoreAllFilters && (
                      <div
                        className="ignoreAllFilters colorPrimary Font14 mTop10 Hand"
                        onClick={() => setIgnoreAllFilters(true)}
                      >
                        {_l('查看全部记录')}
                      </div>
                    )}
                  </Fragment>
                }
              />
            )}
            {isWaitToClickSearch && (
              <AbnormalTableCon>
                <div className="abnormalTableConTitle Font16 textTertiary">
                  {_l('输入%0进行查询', get(searchConfig, 'searchControl.controlName', _l('关键字')))}
                </div>
              </AbnormalTableCon>
            )}
            {(!listMode || multiple || (listMode && !multiple && showDecodeButton && listModeSelectableCount > 0)) && (
              <Footer>
                <div className="flex" style={{ alignItems: 'center' }}>
                  {listMode && !multiple && showDecodeButton && listModeSelectableCount > 0 && (
                    <div
                      className="flex"
                      style={{
                        width: 'auto',
                        display: 'flex',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        flexWrap: 'nowrap',
                        minWidth: 0,
                      }}
                    >
                      <DecodeFooterButton
                        $disabled={decodeDisabled}
                        onClick={() => {
                          if (decodeDisabled) return;
                          handleDecode();
                        }}
                      >
                        {_l('解码')}
                      </DecodeFooterButton>
                    </div>
                  )}
                  {multiple &&
                    listMode &&
                    (() => {
                      const displayRecords = records.filter(r => !needHideRowIds.includes(r.rowid));
                      const displayCount = displayRecords.length;
                      const isAllSelected =
                        displayCount > 0 && displayRecords.every(r => selectedRowIds.includes(r.rowid));

                      const handleToggleSelectAll = () => {
                        if (isAllSelected) {
                          setSelectedRowIds([]);
                        } else {
                          setSelectedRowIds(displayRecords.map(r => r.rowid));
                        }
                      };

                      // 没有可选数据时，不展示“全选/解码”按钮
                      if (!displayCount) return null;

                      return (
                        <div
                          className="flex"
                          style={{
                            width: 'auto',
                            display: 'flex',
                            justifyContent: 'flex-start',
                            alignItems: 'center',
                            flexWrap: 'nowrap',
                            minWidth: 0,
                          }}
                        >
                          <ListModeSelectStatus className="Hand">
                            <Checkbox
                              noMargin
                              checked={isAllSelected}
                              clearselected={!isAllSelected && displayCount > 0 && selectedRowIds.length > 0}
                              className="mRight6"
                              onClick={() => {
                                if (!isAllSelected && displayCount > 0 && selectedRowIds.length > 0) {
                                  setSelectedRowIds([]);
                                } else {
                                  handleToggleSelectAll();
                                }
                              }}
                            />
                            <span className="mRight6">{_l('全选')}</span>
                            {!!displayCount && selectedRowIds.length > 0 && (
                              <span>{_l('（已选择%0/%1条）', selectedRowIds.length, displayCount)}</span>
                            )}
                          </ListModeSelectStatus>
                          {showDecodeButton && displayCount > 0 && (
                            <DecodeFooterButton
                              $disabled={decodeDisabled}
                              onClick={() => {
                                if (decodeDisabled) return;
                                handleDecode();
                              }}
                            >
                              {_l('解码')}
                            </DecodeFooterButton>
                          )}
                        </div>
                      );
                    })()}
                  {multiple && selectedRowIds.length > 0 && !listMode && (
                    <SelectedInfo
                      selectedRowIds={selectedRowIds}
                      records={unionBy(records.concat(values(recordsCache.current)), 'rowid')}
                      summaryControls={summaryControls}
                    />
                  )}
                </div>
                {!!total && !listMode && (
                  <Pagination
                    layout="bar"
                    disabled={loading || recordsLoading}
                    appendToBody
                    pageIndex={pageIndex}
                    pageSize={pageSize}
                    allCount={total - filter(records, record => needHideRowIds.includes(record.rowid)).length}
                    changePageSize={newPageSize => {
                      localStorage.setItem('selectRecordsPageSize', newPageSize);
                      changePageSize(newPageSize);
                      changePageIndex(1);
                    }}
                    changePageIndex={changePageIndex}
                    onPrev={() => {
                      changePageIndex(pageIndex - 1);
                    }}
                    onNext={() => {
                      changePageIndex(pageIndex + 1);
                    }}
                  />
                )}
                {multiple && (
                  <Fragment>
                    <Button
                      type="link"
                      onClick={() => {
                        setSelectedRowIds([]);
                        onClose();
                      }}
                    >
                      {_l('取消')}
                    </Button>
                    <Tooltip title={_l('确定')} shortcut={window.isMacOs ? '⌘↵' : 'Ctrl + ↵'}>
                      <div>
                        <Button type="primary" disabled={!selectedRowIds.length} onClick={handleConfirm}>
                          {_l('确定')}
                        </Button>
                      </div>
                    </Tooltip>
                  </Fragment>
                )}
              </Footer>
            )}
          </Fragment>
        )}
      </Con>
    </Modal>
  );
}
