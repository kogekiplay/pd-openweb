type GunterAction = ReduxAction<{ data: any }>;

import type { ReduxAction } from 'src/redux/types';

export function loading(state = true, action: ReduxAction<{ data: boolean }>) {
  switch (action.type) {
    case 'CHANGE_GUNTER_LOADINNG':
      return action.data;
    default:
      return state;
  }
}

export function grouping(state = [], action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_GROUPING':
      return action.data;
    default:
      return state;
  }
}

export function groupingVisible(state = true, action: ReduxAction<{ data: boolean }>) {
  switch (action.type) {
    case 'CHANGE_GUNTER_GROUPING_VISIBLE':
      return action.data;
    default:
      return state;
  }
}

export function periodType(state = null, action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_PERIOD_TYPE':
      return action.data;
    default:
      return state;
  }
}

export function periodList(state = [], action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_PERIOD_LIST':
      return action.data;
    default:
      return state;
  }
}

export function periodParentList(state = [], action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_PERIOD_PARENT_LIST':
      return action.data;
    default:
      return state;
  }
}

export function isRefresh(state = false, action: ReduxAction<{ data: boolean }>) {
  switch (action.type) {
    case 'CHANGE_GUNTER_IS_REFRESH':
      return action.data;
    default:
      return state;
  }
}

export function viewConfig(state = {}, action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_VIEW_CONFIG':
      return action.data;
    default:
      return state;
  }
}

export function editIndex(state = null, action: ReduxAction<{ data: number }>) {
  switch (action.type) {
    case 'CHANGE_GUNTER_EDIT_INDEX':
      return action.data;
    default:
      return state;
  }
}

export function withoutArrangementVisible(
  state = localStorage.getItem('gunterViewWithoutArrangementVisible') === 'true' ? true : false,
  action: ReduxAction<{ data: boolean }>,
) {
  switch (action.type) {
    case 'CHANGE_GUNTER_WITHOUT_ARRANGEMENT_VISIBLE':
      return action.data;
    default:
      return state;
  }
}

export function searchRecordId(state = null, action: GunterAction) {
  switch (action.type) {
    case 'CHANGE_GUNTER_SEARCH_RECORD_ID':
      return action.data;
    default:
      return state;
  }
}

export function zoom(state = null, action: ReduxAction<{ data: number }>) {
  switch (action.type) {
    case 'CHANGE_GUNTER_ZOOM':
      return action.data;
    default:
      return state;
  }
}
