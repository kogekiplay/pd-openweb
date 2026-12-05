import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Checkbox, Icon } from 'ming-ui';
import ChangeSheetLayout from 'worksheet/components/ChangeSheetLayout';
import RecordOperate from 'worksheet/components/RecordOperate';
import type { RecordRow } from 'src/utils/controlTypes';

// 插入行加号 / 拖拽手柄都要显示在行外（表格左缘之外或骑在分割线上），
// 而行头在冻结列 grid 内、overflow:hidden 会裁掉溢出部分、相邻单元格也会盖住它们，
// 故统一做成挂在 body 上的单例悬浮元素（fixed 定位，不被裁/不被盖），整行 hover 时定位到对应行。

interface FloatDragState {
  btn: HTMLDivElement;
  rowid: string | null;
  onDragStart: ((e: MouseEvent, rowid: string) => void) | null;
}

interface FloatInsertState {
  btn: HTMLDivElement;
  line: HTMLDivElement;
  rowid: string | null;
  onInsert: ((rowid: string) => void) | null;
  tableRight: number;
}

let floatDrag: FloatDragState | null = null;
let dragHideTimer: ReturnType<typeof setTimeout> | undefined;

export function hideFloatDragNow() {
  if (!floatDrag) {
    return;
  }
  clearTimeout(dragHideTimer);
  floatDrag.btn.style.display = 'none';
}

function scheduleHideFloatDrag() {
  clearTimeout(dragHideTimer);
  dragHideTimer = setTimeout(hideFloatDragNow, 80);
}

function getFloatDrag(): FloatDragState {
  if (floatDrag) {
    return floatDrag;
  }
  const btn = document.createElement('div');
  btn.className = 'childTableDragFloat';
  btn.innerHTML = '<i class="icon icon-drag"></i>';
  document.body.appendChild(btn);
  const state: FloatDragState = { btn, rowid: null, onDragStart: null };
  floatDrag = state;

  btn.addEventListener('mouseenter', () => clearTimeout(dragHideTimer));
  btn.addEventListener('mouseleave', scheduleHideFloatDrag);
  btn.addEventListener('mousedown', e => {
    if (typeof state.onDragStart === 'function' && state.rowid) {
      state.onDragStart(e, state.rowid);
    }
  });
  return state;
}

function showFloatDrag({
  cellRect,
  tableRect,
  rowid,
  onDragStart,
}: {
  cellRect: DOMRect;
  tableRect: DOMRect;
  rowid: string;
  onDragStart?: ((e: MouseEvent, rowid: string) => void) | undefined;
}) {
  const fd = getFloatDrag();
  clearTimeout(dragHideTimer);
  fd.rowid = rowid;
  fd.onDragStart = onDragStart || null;
  fd.btn.style.left = `${Math.max(tableRect.left - 22, 2)}px`;
  fd.btn.style.top = `${cellRect.top + cellRect.height / 2 - 10}px`;
  fd.btn.style.display = 'flex';
}

let floatInsert: FloatInsertState | null = null;
let floatHideTimer: ReturnType<typeof setTimeout> | undefined;

export function hideFloatInsertNow() {
  if (!floatInsert) {
    return;
  }
  clearTimeout(floatHideTimer);
  floatInsert.btn.style.display = 'none';
  floatInsert.btn.classList.remove('active');
  floatInsert.line.style.display = 'none';
}

function scheduleHideFloatInsert() {
  clearTimeout(floatHideTimer);
  floatHideTimer = setTimeout(hideFloatInsertNow, 80);
}

function getFloatInsert(): FloatInsertState {
  if (floatInsert) {
    return floatInsert;
  }
  const line = document.createElement('div');
  line.className = 'childTableInsertFloatLine';
  const btn = document.createElement('div');
  btn.className = 'childTableInsertFloat';
  btn.innerHTML = '<i class="icon icon-add_circle_outline"></i>';
  document.body.appendChild(line);
  document.body.appendChild(btn);
  const state: FloatInsertState = { btn, line, rowid: null, onInsert: null, tableRight: 0 };
  floatInsert = state;

  btn.addEventListener('mouseenter', () => {
    clearTimeout(floatHideTimer);
    btn.classList.add('active');
    const r = btn.getBoundingClientRect();
    line.style.left = `${r.right}px`;
    line.style.width = `${Math.max(0, state.tableRight - r.right)}px`;
    line.style.top = `${r.top + r.height / 2 - 1}px`;
    line.style.display = 'block';
  });
  btn.addEventListener('mouseleave', () => {
    btn.classList.remove('active');
    line.style.display = 'none';
    scheduleHideFloatInsert();
  });
  btn.addEventListener('mousedown', e => {
    e.preventDefault();
  });
  btn.addEventListener('click', () => {
    const { onInsert, rowid } = state;
    hideFloatInsertNow();
    if (typeof onInsert === 'function' && rowid) {
      onInsert(rowid);
    }
  });
  return state;
}

function showFloatInsert({
  cellRect,
  tableRect,
  rowid,
  onInsert,
}: {
  cellRect: DOMRect;
  tableRect: DOMRect;
  rowid: string;
  onInsert?: ((rowid: string) => void) | undefined;
}) {
  const fi = getFloatInsert();
  clearTimeout(floatHideTimer);
  fi.rowid = rowid;
  fi.onInsert = onInsert || null;
  fi.tableRight = tableRect.right;
  fi.btn.style.left = `${tableRect.left - 10}px`;
  fi.btn.style.top = `${cellRect.top - 10}px`;
  fi.btn.style.display = 'flex';
}

export function showRowFloats({
  cell,
  rowid,
  canDrag,
  canInsert,
  onDragStart,
  onInsert,
}: {
  cell: HTMLElement;
  rowid: string;
  canDrag: boolean;
  canInsert: boolean;
  onDragStart?: ((e: MouseEvent, rowid: string) => void) | undefined;
  onInsert?: ((rowid: string) => void) | undefined;
}) {
  if (typeof document === 'undefined' || document.documentElement.classList.contains('childTableRowDragging')) {
    return;
  }
  const table = cell.closest('.sheetViewTable');
  if (!table) {
    return;
  }
  const cellRect = cell.getBoundingClientRect();
  const tableRect = table.getBoundingClientRect();
  if (canInsert) {
    showFloatInsert({ cellRect, tableRect, rowid, onInsert });
  } else {
    hideFloatInsertNow();
  }

  if (canDrag) {
    showFloatDrag({ cellRect, tableRect, rowid, onDragStart });
  } else {
    hideFloatDragNow();
  }
}

export function scheduleHideRowFloats() {
  scheduleHideFloatInsert();
  scheduleHideFloatDrag();
}

interface RowHeadProps {
  useUserPermission?: boolean | undefined;
  row?: RecordRow;
  allowOpenRecord?: boolean | undefined;
  allowCopy?: boolean | undefined;
  changeSheetLayoutVisible?: boolean | undefined;
  disabled?: boolean | undefined;
  allowAdd?: boolean | undefined;
  allowCancel?: boolean | undefined;
  className?: string | undefined;
  style: React.CSSProperties;
  isSelectAll?: boolean | undefined;
  rowIndex: number;
  recordId?: string | undefined;
  showCheckbox?: boolean | undefined;
  selectedRowIds: string[];
  showNumber?: boolean | undefined;
  lineNumberBegin?: number | undefined;
  onOpen?: (rowIndex: number) => void;
  onDelete?: () => void;
  onCopy?: () => void;
  saveSheetLayout?: () => void;
  resetSheetLayout?: () => void;
  onSelect?: (rowId: string, selected: boolean) => void;
  onSelectAll?: (selected: boolean) => void;
}

const Con = styled.span`
  padding: 0 !important;
  line-height: 34px;
  .rowIndex {
    display: inline-block;
    width: 44px;
    text-align: center;
    .num {
      font-size: var(--font-sm);
      color: var(--color-text-tertiary);
    }
    .Checkbox-box {
      margin-right: -2px !important;
    }
  }
  .moreOperate {
    margin: 5px var(--space-2) 0 var(--space-3);
  }
  .open,
  .operateBtn,
  .moreOperate {
    display: none;
  }
  .operateBtn {
    margin: 0 13px;
    min-width: 18px;
  }
  .operateBtn,
  .open .icon {
    font-size: var(--font-xl);
    color: var(--color-text-tertiary);
    cursor: pointer;
    top: 2px;
    position: relative;
    &.delete:hover {
      color: var(--color-error);
    }
  }
  .delete {
    display: none;
  }
  &.hover {
    .open {
      display: inline-block;
    }
  }
  &.isNew {
    &::before {
      content: '';
      position: absolute;
      z-index: 3;
      left: 0;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--color-primary);
    }
  }
  &:not(.disabled).hover {
    .delete,
    .open,
    .operateBtn,
    .moreOperate {
      display: inline-block;
    }
    .rowIndex {
      display: none;
    }
    &.oneColumn {
      display: flex;
      justify-content: center;
      .moreOperate {
        margin-left: 0px;
        margin-right: 0px;
      }
    }
  }
  &.showCheckbox {
    .rowIndex {
      position: absolute;
      display: inline-block !important;
      z-index: 2;
    }
  }
  /* 批量编辑态行头只展示 checkbox，hover 时不再叠加显示更多操作 icon */
  &.showCheckbox.hover {
    .delete,
    .open,
    .operateBtn,
    .moreOperate {
      display: none;
    }
  }
  &.disabled:not(.showNumber) {
    text-align: center;
    .rowIndex {
      display: none;
    }
  }
  &.rowHeight-0,
  &.row-head {
    display: flex;
    align-items: center;
    line-height: 1;
    .rowIndex {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 100%;
    }
    .moreOperate {
      margin: 0 var(--space-2) 0 var(--space-3);
    }
    .operateBtn,
    .open .icon {
      top: 0;
    }
    &.hover .open {
      display: inline-flex;
      align-items: center;
    }
    &:not(.disabled).hover {
      .delete,
      .open,
      .operateBtn,
      .moreOperate {
        display: inline-flex;
        align-items: center;
      }
    }
    &.showCheckbox {
      .rowIndex {
        display: inline-flex !important;
      }
    }
    &.disabled:not(.showNumber) {
      justify-content: center;
    }
  }
`;

export default function RowHead(props: RowHeadProps) {
  const {
    useUserPermission,
    row = {},
    allowOpenRecord,
    allowCopy,
    changeSheetLayoutVisible,
    disabled,
    allowAdd,
    allowCancel,
    className,
    style = { width: 0 },
    isSelectAll,
    rowIndex,
    recordId,
    showCheckbox,
    selectedRowIds,
    showNumber = true,
    lineNumberBegin = 0,
    onOpen = () => {},
    onDelete = () => {},
    onCopy = () => {},
    saveSheetLayout = () => {},
    resetSheetLayout = () => {},
    onSelect = () => {},
    onSelectAll = () => {},
  } = props;
  const rowid = row.rowid ?? '';
  const isSavedData = !/^temp/.test(rowid);
  const hideOperate = disabled || (isSavedData && (!allowAdd || !allowCancel));

  if (rowIndex === -1) {
    return showCheckbox ? (
      <Con as="div" className={cx(className, 'noRightBorder showCheckbox')} style={style}>
        <span className="rowIndex">
          <Checkbox
            size="small"
            clearselected={!isSelectAll && !!selectedRowIds.length}
            // disabled={!data.length}
            checked={isSelectAll}
            onClick={() => {
              onSelectAll(!selectedRowIds.length);
            }}
          />
        </span>
      </Con>
    ) : (
      <div className={cx(className, 'noRightBorder')} style={style}>
        {changeSheetLayoutVisible && (
          <ChangeSheetLayout
            description={_l('保存当前表格的列宽、列冻结配置，并应用给所有用户')}
            onSave={saveSheetLayout}
            onCancel={resetSheetLayout}
          />
        )}
      </div>
    );
  }

  if (!rowid || rowid.startsWith('empty')) {
    return <Con className={cx(className, 'noRightBorder placeholder')} style={style} />;
  }

  return (
    <Con
      className={cx(className, 'noRightBorder', {
        disabled: disabled || (isSavedData && (!allowAdd || !allowCopy) && !allowCancel),
        showNumber,
        showCheckbox,
        isNew: !isSavedData,
        oneColumn: Number(style.width || 0) < 50,
      })}
      style={style}
    >
      <span className="rowIndex">
        {showNumber && !showCheckbox && <span className={cx('num')}>{lineNumberBegin + rowIndex + 1}</span>}

        {showCheckbox && (
          <Checkbox
            checked={_.includes(selectedRowIds, row.rowid)}
            size="small"
            onClick={() => {
              onSelect(rowid, !_.includes(selectedRowIds, rowid));
            }}
          />
        )}
      </span>
      {!hideOperate && (
        <RecordOperate
          action={['hover']}
          popupAlign={{
            offset: [-12, 0],
            points: ['tl', 'bl'],
          }}
          isSubList
          mouseEnterDelay={0.5}
          defaultCustomButtons={[]}
          allowCopy={allowCopy}
          shows={['copy']}
          allowDelete={useUserPermission && !!recordId ? row['allowdelete'] : true}
          showTask={false}
          showHr={false}
          onDelete={onDelete}
          onCopy={onCopy}
        />
      )}
      {!disabled && isSavedData && allowAdd && !allowCancel && allowCopy && (
        <Icon icon="copy" className="operateBtn hand hoverColorPrimary" onClick={onCopy} />
      )}
      {!disabled &&
        isSavedData &&
        allowCancel &&
        !allowAdd &&
        ((useUserPermission ? row['allowdelete'] : true) ? (
          <Icon icon="trash" className="operateBtn delete hand" onClick={onDelete} />
        ) : (
          <span className="operateBtn"></span>
        ))}
      {allowOpenRecord && (
        <span className="open" onClick={() => onOpen(rowIndex)}>
          <Icon icon="worksheet_enlarge" className="hoverColorPrimary" />
        </span>
      )}
    </Con>
  );
}

//

RowHead.propTypes = {
  className: PropTypes.string,
  showCheckbox: PropTypes.bool,
  showNumber: PropTypes.bool,
  isSelectAll: PropTypes.bool,
  selectedRowIds: PropTypes.arrayOf(PropTypes.string),
  row: PropTypes.shape({}),
  allowAdd: PropTypes.bool,
  allowCancel: PropTypes.bool,
  disabled: PropTypes.bool,
  rowIndex: PropTypes.number,
  style: PropTypes.shape({}),
  onOpen: PropTypes.func,
  onDelete: PropTypes.func,
  onCopy: PropTypes.func,
  saveSheetLayout: PropTypes.func,
  resetSheetLayout: PropTypes.func,
  onSelect: PropTypes.func,
  onSelectAll: PropTypes.func,
};
