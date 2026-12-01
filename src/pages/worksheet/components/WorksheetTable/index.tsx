import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _, { get, noop } from 'lodash';
import styled from 'styled-components';
import { FixedTable } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import type { FixedTableHandle } from 'ming-ui/components/FixedTable';
import worksheetApi from 'src/api/worksheet';
import DragMask from 'worksheet/common/DragMask';
import { SHEET_VIEW_HIDDEN_TYPES, WORKSHEETTABLE_FROM_MODULE } from 'worksheet/constants/enum';
import { useRefStore } from 'worksheet/hooks';
import useVerticalTableWidth from 'worksheet/hooks/userVerticalTableWidth';
import useStablePropsObject from 'worksheet/hooks/useStablePropsObject';
import useTableWidth from 'worksheet/hooks/useTableWidth';
import { TableDimensionAdapterContext } from 'src/common/theme/tableDensityContext';
import { emitter } from 'src/utils/common';
import { getScrollBarWidth } from 'src/utils/common';
import { getControlStyles } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { filterEmptyChildTableRows, getRecordControlStyles } from 'src/utils/record';
import { checkRulesErrorOfRowControl } from 'src/utils/rule';
import { Cell, NoRecords, NoSearch } from './components';
import useRenderSlots from './renderSlots';
import { checkCellFullVisible, getRulePermissions, getTableHeadHeight, handleLifeEffect } from './util';
import './style.less';

const StyledFixedTable = styled(FixedTable)`
  font-size: var(--font-sm);
  user-select: text !important;
  .colorTag {
    position: absolute;
    width: 4px;
    border-radius: var(--radius-sm);
    display: inline-block;
  }
  .top-right,
  .main-right,
  .bottom-right {
    .cell {
      border-left: 1px solid var(--worksheet-table-border-color) !important;
    }
  }
  .cell.cellRight2px {
    border-right-width: 2px !important;
  }
  .cell.loadMoreCell:not(.lastFixedColumn) {
    border-right: none !important;
  }
  .groupLoading {
    animation: rotate 0.6s infinite linear;
  }
  .cell {
    background-color: var(--color-background-primary);
    border: 1px solid var(--worksheet-table-border-color) !important;
    border-left: none !important;
    border-top: none !important;
    padding: 7px 6px;
    overflow: hidden;
    .ghostAngle {
      display: none;
    }
    &.lastFixedColumn {
      border-right-width: 2px !important;
    }
    &:not(.showAsTextWithBg).highlight,
    &:not(.showAsTextWithBg).highlightFromProps {
      background-color: var(--color-primary-transparent-light) !important;
      .editIcon {
        background-color: var(--color-primary-transparent-light) !important;
      }
    }
    &.grayHover:not(.cellControlErrorStatus):not(.control-operates):not(.placeholder):not(.treeNode) {
      box-shadow: inset 0 0 0 1px var(--color-background-overlay-light) !important;
    }
    &.focus:not(.control-10.isediting):not(.control-11.isediting) {
      box-shadow: inset 0 0 0 2px var(--color-primary-focus) !important;
      z-index: 2;
    }
    &.treeNode {
      border-right: none !important;
    }
    &.noRightBorder {
      border-right: none !important;
    }
    &.emptyForResize.row-id-groupTitle {
      background-color: var(--color-background-secondary) !important;
    }
  }
  .row-head {
    background-color: var(--color-background-tertiary) !important;
  }
  .cell.emptyForResize.row-foot {
    background: var(--color-background-secondary) !important;
  }
  .readOnlyTip {
    position: absolute;
    display: none;
    border: 2px solid var(--color-primary-focus);
    background: var(--color-background-primary);
    padding: var(--space-1) 5px;
    color: var(--color-text-disabled);
    z-index: 9;
    white-space: nowrap;
    overflow: hidden;
  }
  ${({ controlStyles }) => controlStyles || ''}
  ${({ recordControlStyles }) => recordControlStyles || ''}
  &.isChangeColumnWidth {
    * {
      user-select: none !important;
    }
  }
  &.hideVerticalLine {
    .cell:not(.lastFixedColumn) {
      border-right: none !important;
    }
    .cell.row-head-hover {
      .resizeDrag {
        &::after {
          background-color: rgba(155, 155, 155, 0.4);
        }
      }
    }
  }
  &.showAsZebra {
    .cell.oddRow {
      background-color: var(--color-background-tertiary);
    }
  }
  &:not(.classic) {
    .cell.hover:not(.isediting):not(.highlight):not(.highlightFromProps):not(.showAsTextWithBg):not(.rowIsEmpty) {
      background-color: var(--color-background-secondary) !important;
    }
  }
  &.classic {
    .cell.canedit:not(.isediting):not(.focus) {
      .editIcon {
        display: none !important;
      }
    }
    .cell.canedit:not(.isediting):is(.control-2, .control-3, .control-5, .control-7, .control-6, .control-8) {
      .editIcon {
        display: none !important;
      }
    }
  }
  &:not(.classic) {
    .editIcon,
    .OperateIcon,
    .addChildBtn {
      background: var(--color-background-secondary);
      &:hover {
        background: var(--color-border-secondary);
      }
    }
  }
  &:not(.xIsScroll) {
    .cell.emptyForResize {
      width: 100% !important;
    }
  }
`;

/* 默认值不写成 `= {}`：那样每次渲染都是一个新对象，白白让下游的比较失效。
   （曾经配合 tableData 整包稳定化用，那套因为会造成静默陈旧界面已回退，
   见 ming-ui/components/FixedTable/cellMemo.spec.ts；这几个常量本身无害，留着。） */
const EMPTY_OBJECT = Object.freeze({});

/**
 * 取消选择页面中选中的文字
 */
export function clearSelection() {
  if (window.getSelection) {
    if (window.getSelection().empty) {
      // Chrome
      window.getSelection().empty();
    } else if (window.getSelection().removeAllRanges) {
      // Firefox
      window.getSelection().removeAllRanges();
    }
  } else if (document.selection) {
    // IE
    document.selection.empty();
  }
}

function WorksheetTable(props, ref) {
  const {
    isTreeTableView,
    treeTableViewData,
    fromModule = WORKSHEETTABLE_FROM_MODULE.APP,
    showControlStyle,
    enableRules = true,
    recordColorConfig,
    showHead = true,
    direction = 'horizontal',
    // 相关 id
    isCharge,
    view,
    appId,
    worksheetId,
    viewId,
    tableType,
    triggerClickImmediate,
    showGenDataFromMingo,
    className,
    noRenderEmpty,
    masterRecord,
    loading,
    showLoadingMask,
    loadingMaskChildren,
    isSubList,
    disableValidate,
    formItemId,
    isRelateRecordList,
    readonly,
    controls,
    projectId,
    columns,
    lineEditable,
    disableQuickEdit,
    width,
    height,
    setHeightAsRowCount,
    rowCount,
    minRowCount,
    rowHeight: rawRowHeight = 34,
    rowHeightEnum,
    showRowHead = true,
    showSearchEmpty = true,
    showEmptyForResize = true,
    disablePanVertical,
    defaultScrollLeft,
    sheetViewHighlightRows = EMPTY_OBJECT,
    cellErrors = EMPTY_OBJECT,
    clearCellError = () => {},
    expandCellAppendWidth,
    treeLayerControlId,
    isGroupTableView,
    fixedColumnCount = 0,
    rightFixedCount = 0,
    renderColumnHead,
    renderFooterCell,
    cellPopupContainer,
    sheetSwitchPermit,
    from,
    isTrash,
    allowlink,
    addNewRow,
    cellUniqueValidate,
    onUpdateRules = () => {},
    tableFooter,
    actions = EMPTY_OBJECT,
    chatButton,
    onColumnHeadHeightUpdate = () => {},
    isDraft,
    getRowHeight: rawGetRowHeight,
    inView,
    onScroll = () => {},
    cellProps = EMPTY_OBJECT,
    // onHoverColumnChange = () => {},
    renderCompInMainCenter,
  }: { controls: FormControl[]; [key: string]: any } = props;
  const dimensionAdapter = useContext(TableDimensionAdapterContext);
  const baseRowHeight = rawRowHeight ?? 34;
  const effectiveRowHeight = dimensionAdapter?.resolveRowHeight(baseRowHeight, rowHeightEnum) ?? baseRowHeight;
  const { emptyIcon, emptyText, sheetIsFiltered, allowAdd, noRecordAllowAdd, showNewRecord } = props; // 空状态
  const { keyWords } = props; // 搜索
  const {
    columnStyles,
    showSummary = false,
    scrollBarHoverShow,
    showVerticalLine = true,
    showAsZebra = true,
    wrapControlName = false,
    headTitleCenter = false,
  } = props; // 显示
  const { rowHeadWidth = 70, renderRowHead, renderOperates, renderGroupTitle, renderGroupMore } = props;
  const {
    onColumnWidthChange = () => {},
    onCellClick = () => {},
    onFocusCell = () => {},
    onCellEnter = () => {},
    onCellLeave = () => {},
  } = props;
  const { masterFormData = () => [], masterData = () => {} } = props; // 获取子表所在记录表单数据
  const { updateCell } = props;
  const isRelateRecordTable = fromModule === WORKSHEETTABLE_FROM_MODULE.RELATE_RECORD;
  const [state, setState] = useSetState({
    tableId: props.tableId || Math.random().toString(32).slice(2),
    rules: (enableRules || isRelateRecordTable) && props.rules && props.rules.length ? props.rules : [],
    rulesLoading: !props.rules && (enableRules || isRelateRecordTable),
    data: props.data,
    maskVisible: false,
    isChangeColumnWidth: false,
    sheetColumnWidths: props.sheetColumnWidths || {},
  });
  const {
    tableId,
    rules,
    data,
    maskVisible,
    isChangeColumnWidth,
    sheetColumnWidths,
    maskLeft = 0,
    maskMinLeft = 0,
    maskMaxLeft = 0,
    maskOnChange,
  } = state;
  const [cache, setCache] = useRefStore({});
  const [cellRefs, setCellRefs] = useRefStore({});
  const defaultRuleState = useMemo(
    () =>
      rules.length
        ? getRulePermissions({
            isSubList,
            columns,
            controls,
            rules: rules,
            data,
          })
        : { fieldPermissions: {}, ruleControlAdvancedSettings: {}, touchedRowIds: [] },
    [],
  );
  const [rulePermissions, updateRulePermissions] = useState(() => defaultRuleState.fieldPermissions);
  const [ruleControlAdvancedSettings, updateRuleControlAdvancedSettings] = useState(
    () => defaultRuleState.ruleControlAdvancedSettings,
  );
  const [xIsScroll, setXIsScroll] = useState(false);
  const tableRef = useRef<FixedTableHandle | null>(null);
  const tableHandle = (): FixedTableHandle => {
    if (!tableRef.current) throw new TypeError('Missing fixed table handle');
    return tableRef.current;
  };
  window.tableRef = tableRef;
  const handleUpdateRuleState = useCallback(updates => {
    const { fieldPermissions = {}, ruleControlAdvancedSettings: adv = {}, touchedRowIds = [] } = updates || {};
    updateRulePermissions(old => ({ ...(old || {}), ...fieldPermissions }));
    updateRuleControlAdvancedSettings(old => {
      const next = { ...old };
      touchedRowIds.forEach(rid => {
        Object.keys(next).forEach(k => {
          if (k.startsWith(`${rid}-`)) {
            delete next[k];
          }
        });
      });
      return { ...next, ...adv };
    });
  }, []);
  const visibleColumns = useMemo(
    () =>
      (direction === 'horizontal'
        ? [{ type: 'rowHead', width: showRowHead ? rowHeadWidth : 10, empty: !showRowHead }]
        : []
      )
        .concat(columns.filter(c => c.type !== 'operates'))
        .concat(direction === 'horizontal' && showEmptyForResize ? { type: 'emptyForResize', width: 36 } : [])
        .concat(columns.filter(c => c.type === 'operates'))
        // columns 里混了 type 为 'operates' / 'emptyForResize' 的伪列，所以比较目标要放宽到 string|number
        .filter(c => !_.includes(SHEET_VIEW_HIDDEN_TYPES as (number | string)[], c.type)),
    [direction, columns, rowHeadWidth],
  );
  let tableRowCount = rowCount || data.length;

  if (minRowCount && tableRowCount < minRowCount) {
    tableRowCount = minRowCount;
  }

  let columnsCount = visibleColumns.length;

  if (direction === 'vertical') {
    columnsCount = tableRowCount + 1;
    if (!readonly && lineEditable && cellProps.renderVerticalAddLine) {
      columnsCount += 1;
    }

    tableRowCount = visibleColumns.length;
  }

  const subListDataLength = isSubList && data.filter(r => r.rowid).length;
  const subListFooterIndex = isSubList && _.last(data)?.isSubListFooter ? data.length - 1 : -1;
  const groupedRows = dimensionAdapter && isGroupTableView ? data : undefined;
  const effectiveGetRowHeight = useCallback(
    (index: number): number => {
      const raw = rawGetRowHeight ? rawGetRowHeight(index) : baseRowHeight;
      if (!dimensionAdapter || raw !== baseRowHeight) return raw;
      const rowId = groupedRows?.[index]?.rowid;
      if (rowId === 'groupTitle' || rowId === 'loadGroupMore') return raw;
      return index === subListFooterIndex ? 26 : effectiveRowHeight;
    },
    [dimensionAdapter, rawGetRowHeight, baseRowHeight, effectiveRowHeight, subListFooterIndex, groupedRows],
  );
  const cellColumnCount =
    columnsCount -
    (visibleColumns.filter(c => c.type === 'emptyForResize').length || 0) -
    (direction === 'vertical' && cellProps.renderVerticalAddLine ? 1 : 0);
  let tableHeight = height;
  const totalRowHeight = useMemo(() => {
    let total = 0;
    for (let index = 0; index < tableRowCount; index++) {
      total += effectiveGetRowHeight(index) || 34;
    }
    return total;
  }, [tableRowCount, effectiveGetRowHeight]);
  const unwrappedHeadHeight = dimensionAdapter?.resolveHeadHeight?.(34) ?? 34;
  const scrollHeadHeight =
    direction === 'vertical' || (dimensionAdapter && !showHead) ? 0 : wrapControlName ? 34 : unwrappedHeadHeight;
  const YIsScroll = totalRowHeight > height - scrollHeadHeight - (showSummary ? 28 : 0);
  // 计算 useTableWidth 的参数
  const tableWidthParams = useMemo(
    () => ({
      width: width - (YIsScroll ? getScrollBarWidth() : 0),
      visibleControls: visibleColumns,
      direction,
      columnsCount,
      sheetColumnWidths,
      xIsScroll,
    }),
    [width, YIsScroll, visibleColumns, direction, columnsCount, sheetColumnWidths, xIsScroll],
  );
  // 两个 hooks 都必须在顶层调用
  const getVerticalColumnWidth = useVerticalTableWidth({ visibleColumns, sheetColumnWidths });
  const getHorizontalColumnWidth = useTableWidth(tableWidthParams);
  // 根据 direction 选择使用哪个 hook 的结果
  const getColumnWidth = useMemo(
    () => (direction === 'vertical' ? getVerticalColumnWidth : getHorizontalColumnWidth),
    [direction, getVerticalColumnWidth, getHorizontalColumnWidth],
  );
  const columnHeadHeight = useMemo(() => {
    if (!wrapControlName) {
      return unwrappedHeadHeight;
    }

    const headHeight = getTableHeadHeight(visibleColumns.map((c, i) => ({ ...c, width: getColumnWidth(i) })));
    return headHeight + 16;
  }, [visibleColumns, wrapControlName, unwrappedHeadHeight, dimensionAdapter]);

  useEffect(() => {
    onColumnHeadHeightUpdate(columnHeadHeight);
  }, [columnHeadHeight]);

  // 按照传入记录数计算宽度
  if (setHeightAsRowCount || !_.isUndefined(rowCount)) {
    const XIsScroll =
      _.sum(
        new Array(direction === 'horizontal' ? visibleColumns.length : columnsCount)
          .fill(0)
          .map((_a, i) => getColumnWidth(i, true) || 200),
      ) > width;

    if (xIsScroll !== XIsScroll) {
      setXIsScroll(XIsScroll);
    }

    tableHeight =
      totalRowHeight +
      (showHead && direction === 'horizontal' ? columnHeadHeight : 0) +
      (XIsScroll ? getScrollBarWidth() : 0);
    if (showSummary) {
      tableHeight += 28;
    }

    if (!dimensionAdapter && subListFooterIndex >= 0) {
      tableHeight -= effectiveRowHeight - 26;
    }
  }
  /* 【masterFormData() 跟行无关，别放在 data.map 里面】它取的是「子表所在的那条主记录」的表单数据，
     每一行拿到的都是同一份。原先写在 map 内部，等于有多少行就调多少次、filter 多少次；
     主表场景它还是默认值 () => []，纯白费。 */
  const masterExtraControls = masterFormData().filter(c => c.controlId.length === 24);
  const rowControls = controls || columns;

  /* 【这份数据必须 useMemo】它是「行 × 控件」的全量展开，每次渲染重算一遍既费时间，
     更要命的是产出【新数组】—— tableData 的稳定化按标识比值，这里一变，整包就变，
     react-window 对单元格的 memo 全部落空，全表重渲。
     依赖里带上 masterExtraControls 的内容签名：子表场景主记录的值变了要跟着重算，
     主表场景它恒为空数组、签名恒为 ''，不会造成额外重算。 */
  const masterExtraKey = masterExtraControls.map(c => c.controlId + '=' + String(c.value)).join('|');
  const tableDataWithRowFormData = useMemo(
    () =>
      data.map(row => {
        const list = rowControls.map(c => {
          const k = `${row.rowid}-${c.controlId}`;
          const adv = ruleControlAdvancedSettings[k];
          return {
            ...c,
            value: row[c.controlId],
            fieldPermission: rulePermissions[k] || c.fieldPermission,
            ...(adv ? { advancedSetting: adv } : {}),
          };
        });

        return masterExtraControls.length ? list.concat(masterExtraControls) : list;
      }),
    [data, rowControls, ruleControlAdvancedSettings, rulePermissions, masterExtraKey],
  );

  function showColumnWidthChangeMask({ columnWidth, defaultLeft, maskMinLeft, callback }) {
    setState({
      maskVisible: true,
      isChangeColumnWidth: true,
      maskLeft: defaultLeft,
      maskMinLeft: maskMinLeft || defaultLeft - (columnWidth - 10),
      maskMaxLeft: window.innerWidth,
      maskOnChange: left => {
        const newWidth = columnWidth + (left - defaultLeft);
        callback(newWidth);
        setState({
          maskVisible: false,
        });
        setTimeout(() => {
          setState({
            isChangeColumnWidth: false,
          });
          clearSelection();
        }, 100);
      },
    });
  }

  function addHighlightClassOfRow(rowIndex: number | string | undefined) {
    const tableDom = tableRef.current && tableRef.current.dom && tableRef.current.dom.current;

    if (!tableDom) {
      return;
    }

    [
      ...tableDom.querySelectorAll(direction === 'horizontal' ? `.cell.row-${rowIndex}` : `.cell.col-${rowIndex}`),
    ].forEach(ele => ele.classList.add('highlight'));
    window[`activeRowIndex-${tableId}`] = rowIndex;
  }

  function removeHighlightClassOfRow() {
    const tableDom = tableRef.current && tableRef.current.dom && tableRef.current.dom.current;

    if (!tableDom) {
      return;
    }

    [...tableDom.querySelectorAll('.cell')].forEach(ele => {
      ele.classList.remove('highlight');
    });
    window[`activeRowIndex-${tableId}`] = -10000;
  }

  function focusCell(newIndex: number, { noTriggerHandFocusCell = false } = {}) {
    setCache('focusIndex', newIndex > 0 ? newIndex : undefined);
    // 记录当前是否有单元格处于聚焦选中态，供全局 paste 守卫判断（避免选中单元格时粘贴呼出 AI 创建记录）
    window.cellisfocus = newIndex > 0;
    const tableDom = tableRef.current && tableRef.current.dom && tableRef.current.dom.current;

    if (!tableDom) {
      return;
    }

    [...tableDom.querySelectorAll('.cell')].forEach(ele => {
      ele.classList.remove('focus');
      ele.classList.remove('highlight');
      ele.classList.remove('rowHadFocus');
      const input = ele.querySelector('input');

      if (input) {
        try {
          ele.removeChild(input);
        } catch (err) {
          console.log(err);
        }
      }
    });
    window[`activeRowIndex-${tableId}`] = -10000;
    if (newIndex === -10000) {
      return;
    }

    window.activeTableId = tableId;
    const focusElement = tableDom.querySelector(`.cell-${newIndex}`);

    if (isSubList && !noTriggerHandFocusCell) {
      if (focusElement && focusElement.className.includes('lastRow') && focusElement.className.includes('col-1')) {
        window.handFocusCell = true;
      } else {
        window.handFocusCell = false;
      }
    }

    const focusRowHeadElement = tableDom.querySelector(`.cell-${newIndex - (newIndex % cellColumnCount)}`);

    if (focusElement) {
      const rowIndex = _.get(focusElement.className.match(direction === 'horizontal' ? /row-(\d+)/ : /col-(\d+)/), 1);
      const checkResult = checkCellFullVisible(focusElement);

      if (!checkResult.fullvisible) {
        tableHandle().setScroll(checkResult.newLeft);
        setTimeout(() => {
          addHighlightClassOfRow(rowIndex);
        }, 10);
      } else {
        addHighlightClassOfRow(rowIndex);
      }

      focusElement.classList.add('focus');
      if (focusElement.classList.contains('focusInput')) {
        const input = document.createElement('input');
        input.className = 'body';
        input.style = 'position: absolute; left: 0px; top: -40px;';
        focusElement.appendChild(input);
        input.addEventListener('compositionend', e => {
          setTimeout(() => {
            emitter.emit('TRIGGER_TABLE_KEYDOWN_' + tableId, {
              key: e.target.value,
              isInputValue: true,
              stopPropagation: () => {},
              preventDefault: () => {},
            });
          }, 10);
        });
        input.onkeydown = e => {
          if (e.keyCode !== 229) {
            return;
          }

          e.stopPropagation();
        };

        input.focus({ preventScroll: true });
      }

      if (focusRowHeadElement) {
        focusRowHeadElement.classList.add('rowHadFocus');
      }
    }
  }

  function handleTableKeyDown(editIndex, e) {
    if (_.isUndefined(editIndex)) {
      return;
    }

    const cell = cellRefs[editIndex];

    if (
      !e.isInputValue &&
      ((e.target && e.target.classList.contains('stopPropagation')) ||
        (e.key === 'Enter' &&
          e.target &&
          e.target.tagName.toLowerCase() !== 'body' &&
          !e.target.classList.contains('body') &&
          !e.target.classList.contains('mdModalWrap') &&
          !e.target.classList.contains('scrollViewContainer') &&
          !e.target.classList.contains('scroll-viewport'))) &&
      !(_.includes([26, 27], get(cell, 'props.cell.type')) && e.key !== 'Enter')
    ) {
      return;
    }

    if (cell && _.isFunction(cell.handleTableKeyDown)) {
      cell.handleTableKeyDown(e, cache);
    }
  }

  function focusRow(rowIndex: number) {
    const mainCenterEl = document.querySelector(`.sheetViewTable.id-${tableId}-id .main-center`);
    const scrollYEl = document.querySelector(
      `.sheetViewTable.id-${tableId}-id .scroll-y${dimensionAdapter ? ' .scroll-viewport' : ''}`,
    );
    if (!mainCenterEl || !scrollYEl) return;
    const contentHeight = mainCenterEl.clientHeight;
    const contentScrollTop = scrollYEl.scrollTop;
    let rowTop = rowIndex * effectiveRowHeight;
    if (dimensionAdapter && (rawGetRowHeight || groupedRows || subListFooterIndex >= 0)) {
      rowTop = 0;
      for (let index = 0; index < rowIndex; index++) {
        rowTop += effectiveGetRowHeight(index) || 34;
      }
    }
    const rowBottom = rowTop + (dimensionAdapter ? effectiveGetRowHeight(rowIndex) || 34 : effectiveRowHeight);
    const targetRowFullVisible = rowTop >= contentScrollTop && rowBottom < contentScrollTop + contentHeight;
    const closeToBottom = rowTop - contentScrollTop > contentHeight / 2;

    if (!targetRowFullVisible) {
      tableHandle().setScroll(0, closeToBottom ? rowBottom - contentHeight : rowTop);
    }
  }

  function onHoverColumnChange(columnIndex: string | undefined) {
    if (typeof columnIndex === 'undefined') {
      emitter.emit('TRIGGER_CELL_POPUP_OPERATE_VISIBLE_' + tableId, { visible: false });
    } else {
      emitter.emit('TRIGGER_CELL_POPUP_OPERATE_VISIBLE_' + tableId, {
        newHoverColumnIndex: columnIndex,
        visible: true,
      });
    }
  }

  useImperativeHandle(ref, () => ({
    refs: tableRef.current,
    focusRow,
    focusCell,
    rules,
  }));
  function loadRules() {
    if (!worksheetId) {
      return;
    }

    worksheetApi
      .getControlRules({
        type: 1,
        worksheetId,
      })
      .then(newRules => {
        if (newRules.length) {
          onUpdateRules(newRules);
          handleUpdateRuleState(
            getRulePermissions({
              isSubList,
              columns,
              controls,
              rules: newRules,
              data,
            }),
          );
          setState({
            rules: newRules,
            rulesLoading: false,
          });
        } else {
          setState({
            rulesLoading: false,
          });
        }
      });
  }

  useEffect(() => {
    let tableRowCountForCache = tableRowCount;

    if (isSubList && _.find(data, r => r.isSubListFooter)) {
      tableRowCountForCache -= 1;
    }

    setCache('columnCount', cellColumnCount);
    setCache('rowCount', tableRowCountForCache);
    setCache('fixedColumnCount', fixedColumnCount);
    focusCell(-10000);
  }, [cellColumnCount, tableRowCount, fixedColumnCount, subListDataLength]);
  useEffect(() => {
    setState({ sheetColumnWidths: props.sheetColumnWidths || {} });
  }, [props.sheetColumnWidths]);
  /* 【按「列宽真的变了」触发重新测量，而不是按「容器宽度变了」】
     forceUpdate 会让 FixedTable 把所有可见网格整体重渲一遍（react-window 2 去掉了
     resetAfterColumnIndex，只能靠重渲让它重新测量）。原先依赖里放的是 width 和
     getColumnWidth —— 这两个只要容器一改宽就变，于是左侧分组面板折叠这种【列宽根本没动】
     的场景也会白白整渲一遍。

     实测（AGV测试问题清单，50 行 14 列）：一次改宽，FixedTable 渲染两次，两次的输入
     【完全一致】（width / tableSize / 行列数 / getColumnWidth / Cell 全都相同），
     第二次纯属浪费，却要 40~50ms —— 占这次交互总开销的三分之一。

     改成按列宽的实际取值做签名：横向有滚动条时列宽是固定的，容器变宽变窄它们纹丝不动 →
     不再触发；而列宽真的变化（拖拽调列宽、显示列增减、表格有富余空间要拉伸）时签名会变 →
     行为和原来一致。列数只有十几个，算这个签名的成本可以忽略。 */
  const columnWidthsKey = new Array(columnsCount)
    .fill(0)
    .map((_a, i) => getColumnWidth(i))
    .join(',');

  const previousDimensions = useRef({ rowHeight: effectiveRowHeight, columnHeadHeight });
  useEffect(() => {
    const previous = previousDimensions.current;
    previousDimensions.current = { rowHeight: effectiveRowHeight, columnHeadHeight };
    // FixedTable already remeasures all grids when the row or header height changes.
    if (
      tableRowCount > 0 &&
      (previous.rowHeight !== effectiveRowHeight || previous.columnHeadHeight !== columnHeadHeight)
    ) {
      return;
    }
    // 显示列变更，列宽变更
    tableHandle().forceUpdate();
  }, [
    tableType,
    effectiveRowHeight,
    columnHeadHeight,
    rowHeadWidth,
    expandCellAppendWidth,
    fixedColumnCount,
    columns.map(c => c.controlId).join(','),
    JSON.stringify(sheetColumnWidths),
    columnWidthsKey,
  ]);
  useEffect(() => {
    setCache('data', data);
    const propsData = props.data.filter(r => !r.isSubListFooter);
    const filteredData = data.filter(r => !r.isSubListFooter);
    let updatedRows = [];

    if (
      cache.prevColumns &&
      !_.isEqual(
        cache.prevColumns.map(c => c.fieldPermission),
        columns.map(c => c.fieldPermission),
      )
    ) {
      updatedRows = props.data;
    } else if (
      filterEmptyChildTableRows(propsData).length !== filterEmptyChildTableRows(filteredData).length &&
      filterEmptyChildTableRows(propsData).length > filterEmptyChildTableRows(filteredData).length
    ) {
      updatedRows = propsData.filter(row => !_.find(filteredData, r => r.rowid === row.rowid));
    } else if (
      !_.intersection(
        propsData.map(c => c.rowid),
        filteredData.map(c => c.rowid),
      ).length ||
      (cache.prevColumnsFieldPermission !== columns.map(c => c.fieldPermission).join(',') && cache.didMount)
    ) {
      updatedRows = propsData;
    } else {
      props.data.forEach(row => {
        const oldRow = _.find(data, r => r.rowid === row.rowid);

        if (oldRow && !_.isEqual(oldRow, row)) {
          updatedRows.push(row);
        }
      });
    }

    setState({ data: props.data });
    if (updatedRows.length && rules.length) {
      handleUpdateRuleState(
        getRulePermissions({
          isSubList,
          columns,
          controls,
          rules,
          data: updatedRows,
        }),
      );
    }
  }, [props.data, props.columns.map(c => c.fieldPermission).join(',')]);
  useEffect(() => {
    setCache('prevColumns', columns);
    setCache('prevColumnsFieldPermission', columns.map(c => c.fieldPermission).join(','));
  }, [columns]);
  useEffect(
    handleLifeEffect.bind(null, tableId, {
      onOuterClick: () => {
        removeHighlightClassOfRow();
      },
      cache,
      tableType,
      direction,
      isSubList,
      formItemId,
      isRelateRecordList,
      showColumnWidthChangeMask,
      focusCell,
      handleTableKeyDown,
      addNewRow,
      setScroll: (left?: number, top?: number) => tableHandle().setScroll(left, top),
      setScrollX: left => tableHandle().setScrollX(left),
      onCellEnter,
      onCellLeave,
      onTableMouseLeave:
        direction === 'horizontal'
          ? noop
          : () => {
              if (cache.hoverColumnIndex) {
                if (
                  document.querySelector('.tableColumnsPopup:hover') ||
                  document.querySelector('.relateRecordDropdownPopup')
                ) {
                  window.enterColumnPopup = true;
                  return;
                }

                setCache('hoverColumnIndex', undefined);
                onHoverColumnChange(undefined);
              }
            },
      onTableMouseMove:
        direction === 'horizontal'
          ? noop
          : e => {
              let hoverCell = e.target.closest('.cell,.cellForOperate');

              if (
                !hoverCell &&
                e.target.previousSibling &&
                e.target.previousSibling.classList &&
                e.target.previousSibling.classList.contains('cell')
              ) {
                hoverCell = e.target.previousSibling;
              }

              if (hoverCell) {
                const columnIndex = hoverCell.className.match(/col-(\d+)/)?.[1];

                if (columnIndex !== cache.hoverColumnIndex || window.enterColumnPopup) {
                  if (window.enterColumnPopup) {
                    window.enterColumnPopup = false;
                  }

                  setCache('hoverColumnIndex', columnIndex);
                  onHoverColumnChange(columnIndex);
                }
              } else {
                if (cache.hoverColumnIndex) {
                  if (document.querySelector('.tableColumnsPopup:hover')) {
                    window.enterColumnPopup = true;
                    return;
                  }

                  setCache('hoverColumnIndex', undefined);
                  onHoverColumnChange(undefined);
                }
              }
            },
    }),
    [],
  );
  useEffect(() => {
    if (state.rulesLoading) {
      loadRules();
    }

    setCache('didMount', true);
    return () => {
      window.cellisfocus = false;
    };
  }, []);
  const controlStyles = showControlStyle && getControlStyles(visibleColumns);
  const recordControlStyles = showControlStyle && getRecordControlStyles(ruleControlAdvancedSettings);

  /* 【这包东西要保持「值没变就同一个对象」】它通过 react-window 的 cellProps 发给每个单元格，
     标识一变，react-window 自带的单元格 memo 就全部落空 —— 一次折叠就是全表重渲
     （实测 210 个格子 → 198~220 次渲染）。
     useStablePropsObject 只处理【调用型回调】（包装转调最新实现，不产生过期闭包）；
     render prop 另走 renderSlots.tsx 的订阅式插槽，别混为一谈。 */
  /* 【render prop 走订阅式插槽，不能当普通函数稳定化】
     它们的输出依赖没经过 tableData 的外部状态（SheetView 的 layoutChangeVisible 就是一例）。
     直接换成标识固定的包装会让那类状态变化不再触发重渲染 —— 界面停在旧的一帧、不报错
     （实测：调完列宽点保存，服务端已存好，但保存入口不消失，得再点一次）。
     useRenderSlots 给的是标识固定、但【内部订阅最新实现】的插槽：
     tableData 因此能保持同一个标识（数据格子整批跳过），而真正用到 render prop 的
     那几十个格子会各自更新。详见 renderSlots.tsx。 */
  const renderFunctions = useRenderSlots({
    head: renderColumnHead,
    foot: renderFooterCell,
    rowHead: renderRowHead,
    operates: renderOperates,
    groupTitle: renderGroupTitle,
    groupMore: renderGroupMore,
  });

  const rawTableData = {
    isCharge,
    tableDataWithRowFormData,
    columnStyles,
    direction,
    triggerClickImmediate,
    chatButton,
    masterRecord,
    isTreeTableView,
    treeTableViewData,
    expandCellAppendWidth,
    treeLayerControlId,
    tableId,
    isTrash,
    from,
    isDraft,
    view,
    readonly,
    allowAdd,
    allowlink,
    isSubList,
    disableValidate,
    isRelateRecordList,
    fromModule,
    appId,
    worksheetId,
    viewId,
    projectId,
    tableType,
    controls,
    visibleColumns,
    columns,
    cellColumnCount,
    rowHeight: effectiveRowHeight,
    rowHeightEnum,
    fixedColumnCount,
    columnHeadHeight,
    wrapControlName,
    recordColorConfig,
    cellErrors,
    lineEditable: !readonly && lineEditable,
    disableQuickEdit,
    rulePermissions,
    showControlStyle,
    masterData,
    masterFormData,
    sheetViewHighlightRows,
    sheetSwitchPermit,
    cache,
    rows: data,
    headTitleCenter, // 列头垂直居中
    cellProps,
    // functions
    clearCellError,
    inView,
    updateSheetColumnWidths: ({ controlId, value, changes }: { controlId?: string; [key: string]: any }) => {
      onColumnWidthChange(controlId, value, changes);
      if (changes) {
        setState({
          sheetColumnWidths: Object.assign({}, sheetColumnWidths, changes),
        });
      } else {
        setState({
          sheetColumnWidths: Object.assign({}, sheetColumnWidths, { [controlId]: value }),
        });
      }
    },
    // 获取浮层插入位置
    getPopupContainer: isFixed => {
      if (cellPopupContainer) {
        return cellPopupContainer;
      }

      return (
        document.querySelector(`.sheetViewTable.id-${tableId}-id ${isFixed ? '.main-left' : '.main-center'}`) ||
        document.body
      );
    },
    enterEditing: (cellIndex, rowIndex) => {
      if (tableType === 'classic') {
        if (cache.focusIndex !== cellIndex) {
          focusCell(cellIndex);
        }
      } else {
        // simple 表格进入编辑不接管 focusIndex；但拖动 slider 等会主动 setFocus 残留 focusIndex，
        // 编辑其它单元格时需清掉这份旧焦点，否则上一个 slider 的 focus 框不消失。
        if (!_.isUndefined(cache.focusIndex) && cache.focusIndex !== cellIndex) {
          focusCell(-10000);
        }
        removeHighlightClassOfRow();
        addHighlightClassOfRow(rowIndex);
      }
    },
    onCellClick: (...args) => {
      onCellClick(...args);
      if (tableType !== 'classic') {
        const [, , rowIndex = -10000] = args;
        removeHighlightClassOfRow();
        addHighlightClassOfRow(rowIndex);
      }
    },
    onFocusCell: ({ row, cellIndex, rowIndex }) => {
      onFocusCell(row, cellIndex, rowIndex);
      focusCell(cellIndex, { noTriggerHandFocusCell: true });
    },
    // 校验
    checkRulesErrorOfControl: ({ control, row, validateRealtime } = {}) => {
      return checkRulesErrorOfRowControl({
        from: 3,
        rules: rules.filter(rule => !validateRealtime || rule.hintType !== 1),
        controls,
        control,
        row,
      });
    },
    cellUniqueValidate,
    scrollTo: ({ left, top } = {}) => {
      tableHandle().setScroll(left, top);
    },
    // 更新数据
    updateCell: ({ row, args, options } = {}) => {
      const { cell } = args;
      updateCell(args, {
        ...options,
        debounceTime: 0,
        updateSuccessCb: async newRow => {
          if (rules.length && !_.isEqual(row[cell.controlId] || '', newRow[cell.controlId] || '')) {
            handleUpdateRuleState(
              getRulePermissions({
                data: [newRow],
                controls: (isSubList ? columns : controls).map(c => ({
                  ...c,
                  fieldPermission: c.fieldPermission,
                })),
                rules,
              }),
            );
          }
        },
      });
    },
    // 挂载 ref
    registerRef: (cellRef, cellIndex) => {
      setCellRefs(cellIndex, cellRef);
    },
    renderFunctions,
    getColumnWidth,
    actions,
  };
  const tableData = useStablePropsObject(rawTableData);

  return (
    <React.Fragment>
      {maskVisible && <DragMask value={maskLeft} min={maskMinLeft} max={maskMaxLeft} onChange={maskOnChange} />}
      <StyledFixedTable
        isGroupTableView={isGroupTableView}
        isSubList={isSubList}
        controlStyles={controlStyles}
        recordControlStyles={recordControlStyles}
        disablePanVertical={disablePanVertical}
        noRenderEmpty={noRenderEmpty}
        loading={loading}
        showLoadingMask={showLoadingMask}
        loadingMaskChildren={loadingMaskChildren}
        ref={tableRef}
        className={cx(`worksheetTableComp sheetViewTable id-${tableId}-id`, className, tableType, {
          scrollBarHoverShow,
          hideVerticalLine: !showVerticalLine,
          showAsZebra,
          isChangeColumnWidth,
          xIsScroll,
          direction,
        })}
        width={width}
        height={tableHeight}
        hasSubListFooter={!dimensionAdapter && subListFooterIndex >= 0}
        columnHeadHeight={columnHeadHeight} // 列头高度
        setHeightAsRowCount={setHeightAsRowCount}
        sheetColumnWidths={sheetColumnWidths}
        rowHeight={effectiveRowHeight}
        defaultScrollLeft={defaultScrollLeft}
        onScroll={onScroll}
        getColumnWidth={getColumnWidth}
        getRowHeight={effectiveGetRowHeight}
        rowCount={tableRowCount}
        columnCount={columnsCount}
        leftFixedCount={fixedColumnCount >= cellColumnCount ? 1 : fixedColumnCount + 1}
        rightFixedCount={rightFixedCount}
        Cell={Cell}
        showHead={showHead && direction === 'horizontal'}
        showFoot={showSummary}
        tableData={tableData}
        // 空状态
        renderEmpty={({ style }) => {
          if (keyWords && showSearchEmpty) {
            return undefined;
          }

          return (
            <NoRecords
              icon={emptyIcon}
              text={emptyText}
              style={style}
              sheetIsFiltered={sheetIsFiltered}
              allowAdd={allowAdd && noRecordAllowAdd}
              showNewRecord={showNewRecord}
              showGenDataFromMingo={showGenDataFromMingo}
            />
          );
        }}
        tableFooter={tableFooter}
        renderCompInMainCenter={renderCompInMainCenter}
      />
      {!data.length && showSearchEmpty && keyWords && (
        <NoSearch keyWords={keyWords} columnHeadHeight={columnHeadHeight} />
      )}
    </React.Fragment>
  );
}

export default autoSize(forwardRef(WorksheetTable));
