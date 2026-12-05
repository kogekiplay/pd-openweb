import { combineReducers } from 'redux';
import { uniqBy } from 'lodash';
import type { ReduxAction, ValueAction } from 'src/redux/types';
import { NODE_SORT_BY, NODE_SORT_TYPE, PICK_TYPE } from '../constant/enum';

/** 列表的只读 / 回收站状态，由 updateRoot 按当前根目录写入 */
interface KcListState {
  isRecycle?: boolean;
  isReadOnly?: boolean;
}

// 节点（文件夹 / 文件）来自接口，形状未类型化，按接口原样值记
type KcListAction =
  | { type: 'KC_CLEAR_LIST' | 'KC_CLEAR_KC' }
  | { type: 'KC_REPLACE_NODES'; value: ApiPayload[]; selectedItems?: ApiPayload[] }
  | { type: 'KC_FETCH_NODES_SUCCESS'; value: ApiPayload[]; selectedItems?: ApiPayload[] }
  | { type: 'KC_ADD_NEWFOLDER_SUCCESS'; value: ApiPayload };

type KcSelectedItemsAction =
  | { type: 'KC_FETCH_NODES_SUCCESS' | 'KC_REPLACE_NODES'; selectedItems?: ApiPayload[] }
  | { type: 'KC_UPDATE_SELECTED_ITEMS'; value: ApiPayload[] }
  | { type: 'KC_SELECT_ALL_ITEMS'; value: boolean; selectedItems: ApiPayload[] };

function loading(state = true, action: ReduxAction) {
  switch (action.type) {
    default:
      return state;
  }
}

function listLoading(state = true, action: ReduxAction) {
  switch (action.type) {
    case 'KC_FETCH_NODES_START':
      return true;
    case 'KC_FETCH_NODES_SUCCESS':
    case 'KC_FETCH_NODES_ERROR':
      return false;
    default:
      return state;
  }
}

function path(state = '', action: ValueAction<string>) {
  switch (action.type) {
    case 'KC_UPDATE_PATH':
      return action.value;
    default:
      return state;
  }
}

const defaultParams = {
  keywords: '',
  skip: 0,
  limit: 20,
  sortBy: NODE_SORT_BY.UPDATE_TIME,
  sortType: NODE_SORT_TYPE.DESC,
};

export type KcParams = typeof defaultParams;

function params(state = defaultParams, action: ValueAction<Partial<KcParams>>) {
  switch (action.type) {
    case 'KC_CLEAR_KC':
      return defaultParams;
    case 'KC_UPDATE_PARAMS':
      return { ...state, ...action.value };
    default:
      return state;
  }
}

function currentFolder(state: ApiPayload = {}, action: ValueAction<ApiPayload>) {
  switch (action.type) {
    case 'KC_UPDATE_FOLDER':
      return action.value;
    default:
      return state;
  }
}

// 值是 PICK_TYPE 里的数字，或者（进到某个共享根目录时）那个根节点对象本身
function currentRoot(state: number | ApiPayload = PICK_TYPE.MY, action: ValueAction<number | ApiPayload>) {
  switch (action.type) {
    case 'KC_UPDATE_ROOT':
      return action.value;
    default:
      return state;
  }
}

function list(state: ApiPayload[] = [], action: KcListAction) {
  switch (action.type) {
    case 'KC_CLEAR_LIST':
    case 'KC_CLEAR_KC':
      return [];
    case 'KC_REPLACE_NODES':
      return action.value;
    case 'KC_FETCH_NODES_SUCCESS':
      return state.concat(action.value);
    case 'KC_ADD_NEWFOLDER_SUCCESS':
      return [action.value, ...state];
    default:
      return state;
  }
}

function totalCount(state = 0, action: ValueAction<number>) {
  switch (action.type) {
    case 'KC_UPDATE_TOTALCOUNT':
      return action.value;
    case 'KC_ADD_NEWFOLDER_SUCCESS':
      return state + 1;
    default:
      return state;
  }
}

function kcUsage(state: ApiPayload = {}, action: ValueAction<ApiPayload>) {
  switch (action.type) {
    case 'KC_FETCH_USAGE_SUCCESS':
      return action.value;
    default:
      return state;
  }
}

function isRecycle(state = false, action: ValueAction<KcListState>) {
  switch (action.type) {
    case 'KC_UPDATE_LIST_STATE':
      return action.value.isRecycle || false;
    default:
      return state;
  }
}

function isReadOnly(state = true, action: ValueAction<KcListState>) {
  switch (action.type) {
    case 'KC_UPDATE_LIST_STATE':
      return action.value.isReadOnly || false;
    default:
      return state;
  }
}

function isGlobalSearch(state = false, action: ValueAction<boolean>) {
  switch (action.type) {
    case 'KC_CLEAR_KC':
      return false;
    case 'KC_UPDATE_IS_GLOBAL_SEARCH':
      return action.value;
    default:
      return state;
  }
}

// 选择
export function selectAll(state = false, action: ValueAction<boolean>) {
  switch (action.type) {
    case 'KC_SELECT_ALL_ITEMS':
      return action.value;
    default:
      return state;
  }
}

export function selectedItems(state: ApiPayload[] = [], action: KcSelectedItemsAction) {
  switch (action.type) {
    case 'KC_UPDATE_SELECTED_ITEMS':
      return uniqBy(action.value, 'id');
    case 'KC_SELECT_ALL_ITEMS':
      return uniqBy(action.selectedItems, 'id');
    case 'KC_FETCH_NODES_SUCCESS':
    case 'KC_REPLACE_NODES':
      return action.selectedItems ? uniqBy(action.selectedItems, 'id') : state;
    default:
      return state;
  }
}

export function rightMenuOption(state = false, action: ReduxAction) {
  switch (action.type) {
    default:
      return state;
  }
}

export function baseUrl(state = '/apps/kc', action: ValueAction<string>) {
  switch (action.type) {
    case 'KC_UPDATE_KC_BASE_URL':
      return action.value;
    default:
      return state;
  }
}

export function temp(state = false, action: ReduxAction) {
  switch (action.type) {
    default:
      return state;
  }
}

export default combineReducers({
  loading,
  baseUrl,
  listLoading,
  isGlobalSearch,
  isRecycle,
  isReadOnly,
  path,
  currentRoot,
  currentFolder,
  params,
  list,
  totalCount,
  kcUsage,
  selectAll,
  selectedItems,
  rightMenuOption,
  temp,
});
