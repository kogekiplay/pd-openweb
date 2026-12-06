import type { MobileFilterComponent } from './reducers';
import type { AppDispatch } from 'src/redux/types';

export const updateFiltersGroup =
  (id: string, filters: object = {}) =>
  (dispatch: AppDispatch) => {
    dispatch({
      type: 'MOBILE_UPDATE_ALL_FILTERS_GROUP',
      id,
      filters,
    });
  };

export const updateLinkageFiltersGroup =
  (id: string, filters: object = {}) =>
  (dispatch: AppDispatch) => {
    dispatch({
      type: 'MOBILE_UPDATE_LINKAGE_FILTERS_GROUP',
      id,
      filters,
    });
  };

export const deleteLinkageFiltersGroup = (id: string) => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_DELETE_LINKAGE_FILTERS_GROUP',
    id,
  });
};

export const deleteAllLinkageFiltersGroup = (id: string) => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_DELETE_ALL_LINKAGE_FILTERS_GROUP',
    id,
  });
};

export const updateFilterComponents = (value: MobileFilterComponent[]) => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_UPDATE_FILTER_COMPONENTS',
    value,
  });
};

export const updateLoadFilterComponentCount = (value: number) => (dispatch: AppDispatch) => {
  dispatch({
    type: 'MOBILE_UPDATE_LOAD_FILTER_COMPONENT_COUNT',
    value,
  });
};
