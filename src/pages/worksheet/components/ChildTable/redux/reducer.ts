import type { ChildFilterCondition } from 'src/utils/subListStoreTypes';
import { combineReducers } from 'redux';
import type { UnknownAction } from '@reduxjs/toolkit';
import _, { includes, uniq } from 'lodash';
import { handleTreeNodeRow, treeTableViewData } from 'worksheet/common/TreeTableHelper/index.js';
import { browserIsMobile } from 'src/utils/common';
import type { ChildTableState } from 'src/utils/subListStoreTypes';
import type {
  CellErrors,
  ChildPagination,
  ChildTableBase,
  ChildTableChanges,
  FieldSortConfig,
  FieldStoreRecord,
} from 'src/utils/subListStoreTypes';
import type { ChildTableAction } from './stateTypes';
import { reorderRowsById } from '../rowDrag';

function dataLoading(state = true, action: ChildTableAction) {
  switch (action.type) {
    case 'UPDATE_DATA_LOADING':
      return action.value;
    default:
      return state;
  }
}

function baseLoading(state = true, action: ChildTableAction) {
  switch (action.type) {
    case 'UPDATE_BASE_LOADING':
      return action.value;
    default:
      return state;
  }
}

function base(state: ChildTableBase = {}, action: ChildTableAction): ChildTableBase {
  // controls, searchConfig, rules, projectId, workflowChildTableSwitch, entityName, appId
  // masterData, recordId

  switch (action.type) {
    case 'UPDATE_BASE':
      return {
        loaded: false,
        reset: false,
        ...action.value,
      };
    case 'LOAD_ROWS':
      return {
        ...state,
        loaded: true,
      };
    case 'CLEAR_AND_SET_ROWS':
      return {
        ...state,
        reset: true,
      };
    case 'RESET':
      return {
        ...state,
        loaded: false,
        reset: false,
      };
    default:
      return state;
  }
}

const DIRTY_MARKING_ACTIONS = [
  'ADD_ROW',
  'ADD_ROWS',
  'UPDATE_ROW',
  'UPDATE_ROWS',
  'DELETE_ROW',
  'DELETE_ROWS',
  'MOVE_ROW',
  'CLEAR_AND_SET_ROWS',
];

function changes(state: ChildTableChanges = {}, action: ChildTableAction): ChildTableChanges {
  // 静默拖拽排序（查看态直接走接口持久化）不标脏，避免记录被误判为有未保存变更
  if (action.type === 'MOVE_ROW' && action.silent) {
    return state;
  }

  if (_.includes(DIRTY_MARKING_ACTIONS, action.type)) {
    const next: ChildTableChanges & { orderChanged?: boolean } = { ...state, isDirty: true };

    // 插入行（指定位置新增）与拖拽排序会改变记录顺序，标记后由保存流程附带完整排序 controlItems，
    // 否则差量保存只提交新增值、顺序会丢（新增行被追加到末尾）
    if ((action.type === 'ADD_ROW' && action.insertRowId) || action.type === 'MOVE_ROW') {
      next.orderChanged = true;
    }

    return next;
  }

  switch (action.type) {
    case 'DELETE_ALL':
      return { ...state, isDeleteAll: true, isDirty: true };
    case 'LOAD_ROWS':
    case 'INIT_ROWS':
    case 'FORCE_SET_OUT_ROWS':
    case 'RESET_CHANGES':
    case 'RESET':
      return {};
    default:
      return state;
  }
}

function cellErrors(state: CellErrors = {}, action: ChildTableAction): CellErrors {
  switch (action.type) {
    case 'UPDATE_CELL_ERRORS':
      return action.value;
    default:
      return state;
  }
}

// 仅记录「row 端重算发现不了」的错误（失焦时持久化的非法格式值、后端唯一校验），
// 由写入方通过 action.persisted 标记。保存时只有这类错误才与 row 端结果合并：
// 否则上一次保存写回 cellErrors 的必填/规则错误会被当成待处理错误反复保留，
// 出现「改了业务规则条件字段、该字段已不必填，保存仍报必填」。
// 未标记的 key 随 cellErrors 收敛（清空、删行、改值清错误时同步失效）。
function persistedCellErrors(state: CellErrors = {}, action: ChildTableAction): CellErrors {
  switch (action.type) {
    case 'UPDATE_CELL_ERRORS':
      return _.pickBy({ ...state, ...(action.persisted || {}) }, (_error, key) => key in (action.value || {}));
    default:
      return state;
  }
}

function lastAction(_state: UnknownAction | undefined, action: ChildTableAction): UnknownAction {
  return action;
}

function originRows(state: FieldStoreRecord[] = [], action: ChildTableAction): FieldStoreRecord[] {
  switch (action.type) {
    case 'LOAD_ROWS':
      return action.rows.map((row: FieldStoreRecord) => ({ ...row }));
    default:
      return state;
  }
}

function fillEmptyRows(rows: FieldStoreRecord[], emptyCount = 0): FieldStoreRecord[] {
  if (rows.length < emptyCount) {
    return rows.concat(
      new Array(emptyCount - rows.length).fill(undefined).map(() => ({
        rowid: 'empty-' + Math.random().toString(32),
      })),
    );
  } else {
    return rows;
  }
}

const ROWS_HANDLED_ACTIONS = [
  'INIT_ROWS',
  'FORCE_SET_OUT_ROWS',
  'CLEAR_AND_SET_ROWS',
  'ADD_ROW',
  'ADD_ROWS',
  'UPDATE_ROW',
  'UPDATE_ROWS',
  'DELETE_ROW',
  'DELETE_ROWS',
  'MOVE_ROW',
  'UPDATE_STATE',
];

function rows(state: FieldStoreRecord[] = [], action: ChildTableAction): FieldStoreRecord[] {
  const emptyCount = 'emptyCount' in action && typeof action.emptyCount === 'number' ? action.emptyCount || 0 : 0;

  // 无关 action 不重建空行，避免重新生成 empty rowid 导致在途交互（focus/paste）丢失行引用
  if (!_.includes(ROWS_HANDLED_ACTIONS, action.type)) {
    return state.length < emptyCount && !browserIsMobile() ? fillEmptyRows(state, emptyCount) : state;
  }

  let insertIndex;
  let newState = [...state];
  let lastNotEmptyIndex = _.findLastIndex(
    state,
    row => !(row.rowid && _.isFunction(row.rowid.startsWith) && row.rowid.startsWith('empty')),
  );

  if (!_.isUndefined(lastNotEmptyIndex) && newState.length <= emptyCount) {
    newState = state.slice(0, lastNotEmptyIndex + 1);
  }

  switch (action.type) {
    case 'INIT_ROWS':
    case 'FORCE_SET_OUT_ROWS':
    case 'CLEAR_AND_SET_ROWS':
      newState = action.rows.map((row: FieldStoreRecord) => ({ ...row }));
      break;
    case 'ADD_ROW':
      if (action.insertRowId === '__HEAD__') {
        newState = [action.row, ...newState];
        break;
      }

      insertIndex = action.insertRowId ? _.findIndex(newState, r => r.rowid === action.insertRowId) : -1;
      if (insertIndex >= 0) {
        newState.splice(insertIndex + 1, 0, action.row);
      } else {
        if (newState.length > 5) {
          newState = newState.concat(action.row);
        } else {
          newState = newState.concat(action.row);
        }
      }

      break;
    case 'ADD_ROWS':
      newState = newState.concat(action.rows);
      break;
    case 'UPDATE_ROW':
      newState = state.map(row => (row.rowid === action.rowid ? { ...row, ...action.value } : row));
      break;
    case 'UPDATE_ROWS':
      newState = state.map(row =>
        includes(action.rowIds, row.rowid)
          ? {
              ...row,
              ...action.value,
              updatedControlIds: uniq((row.updatedControlIds || []).concat(Object.keys(action.value))),
            }
          : row,
      );
      break;
    case 'DELETE_ROW':
      newState = newState.filter(row => row.rowid !== action.rowid).map(row => handleTreeNodeRow(row, action.rowid));
      break;
    case 'DELETE_ROWS':
      newState = newState
        .filter(row => !_.includes(action.rowIds, row.rowid))
        .map(row => handleTreeNodeRow(row, action.rowIds));
      break;
    case 'MOVE_ROW':
      newState = reorderRowsById(newState, action.fromRowId, action.toRowId, action.position || 'before');
      break;
    case 'UPDATE_STATE':
      newState = action.state;
  }

  return newState.length < emptyCount && !browserIsMobile() ? fillEmptyRows(newState, emptyCount) : newState;
}

function pagination(
  state: ChildPagination = { pageIndex: 1, pageSize: 20, count: 0 },
  action: ChildTableAction,
): ChildPagination {
  switch (action.type) {
    case 'UPDATE_PAGINATION':
      return { ...state, ...action.pagination };
    default:
      return state;
  }
}

// 子表"未筛选时的真实总行数"：筛选态下 state.rows 只是服务端筛选后的子集，
// 无法据此判空触发必填，故由 actions 在未筛选加载时落总数、筛选态下按本地增删增量维护。
// 默认 null = 未知（从未在未筛选态加载过），判空时回退旧的安全策略，避免误报必填。
function realCount(state: number | null = null, action: ChildTableAction): number | null {
  switch (action.type) {
    case 'SET_REAL_COUNT':
      return _.isNumber(action.value) ? Math.max(0, action.value) : null;
    case 'RESET':
      return null;
    default:
      return state;
  }
}

function sortConfig(state: FieldSortConfig | null = null, action: ChildTableAction): FieldSortConfig | null {
  switch (action.type) {
    case 'UPDATE_SORT_CONFIG':
      return action.sortConfig;
    case 'RESET':
    case 'LOAD_ROWS':
    case 'CLEAR_AND_SET_ROWS':
      return null;
    default:
      return state;
  }
}

function filterControls(
  state: ChildFilterCondition[] = [],
  action: ChildTableAction,
): ChildFilterCondition[] {
  switch (action.type) {
    case 'UPDATE_FILTER_CONTROLS':
      return action.filterControls || [];
    case 'RESET':
      return [];
    default:
      return state;
  }
}

const combinedReducer = combineReducers({
  cellErrors,
  persistedCellErrors,
  baseLoading,
  dataLoading,
  base,
  treeTableViewData,
  originRows,
  lastAction,
  rows,
  changes,
  pagination,
  realCount,
  sortConfig,
  filterControls,
});

export default function reducer(state: ChildTableState | undefined, action: ChildTableAction): ChildTableState {
  return combinedReducer(state, action);
}
