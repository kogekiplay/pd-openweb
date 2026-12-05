import { uniqBy } from 'lodash';
import type { AppDispatch, GetState } from 'src/redux/types';

function coversList(items: ApiPayload[], list: ApiPayload[]) {
  const ids = new Set(items.map(item => item.id));
  return list.every(item => !item || ids.has(item.id));
}

export function selectAllItems(forceSelectAll?: boolean, cb?: () => void) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { list, selectedItems, selectAll } = getState().kc;
    const nextSelectAll = !!forceSelectAll || !(selectAll && coversList(selectedItems, list));
    dispatch({
      type: 'KC_SELECT_ALL_ITEMS',
      value: nextSelectAll,
      selectedItems: nextSelectAll ? uniqBy(list.filter(Boolean), 'id') : [],
    });
    if (typeof cb === 'function') cb();
  };
}

export function clearSelect() {
  return (dispatch: AppDispatch) => {
    dispatch({ type: 'KC_SELECT_ALL_ITEMS', value: false, selectedItems: [] });
  };
}

export function selectItem(item: ApiPayload) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { selectedItems } = getState().kc;
    const matches = (node: ApiPayload) => node.id === item.id;
    dispatch({
      type: 'KC_UPDATE_SELECTED_ITEMS',
      value: selectedItems.some(matches) ? selectedItems.filter(node => !matches(node)) : [...selectedItems, item],
    });
  };
}

export function selectItems(items: ApiPayload[]) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { list } = getState().kc;
    const selection = uniqBy(items.filter(Boolean), 'id');
    dispatch({ type: 'KC_SELECT_ALL_ITEMS', value: coversList(selection, list), selectedItems: selection });
  };
}

export function selectSingleItem(item?: ApiPayload) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { list, params } = getState().kc;
    const selection = item ? [item] : [];
    dispatch({ type: 'KC_SELECT_ALL_ITEMS', value: coversList(selection, list) && !params.keywords, selectedItems: selection });
  };
}
