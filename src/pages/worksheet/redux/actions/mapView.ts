import _ from 'lodash';
import worksheetAjax from 'src/api/worksheet';
import type { AppDispatch, GetState, ReduxAction } from 'src/redux/types';
import { getFilledRequestParams } from 'src/utils/common';
import { formatQuickFilter } from 'src/utils/filter';
import { getCurrentView } from '../util';

type MapView = import('src/pages/worksheet/types').WorksheetView;

type MapRequest = {
  sequence: number;
  key: string | null | undefined;
  handle?: ReturnType<typeof worksheetAjax.getFilterRows>;
};

const mapViewRequests = new WeakMap<GetState, MapRequest>();
let requestSequence = 0;

const getMapViewPara = (sheet: Record<string, any> = {}, view: MapView | undefined) => {
  const { base, navGroupFilters = [], quickFilter = [] } = sheet;
  const { appId } = base;
  view = view || getCurrentView(sheet);
  const { worksheetId, viewId } = view;

  return getFilledRequestParams({
    appId: appId,
    viewId: viewId,
    worksheetId: worksheetId,
    navGroupFilters,
    pageIndex: 1,
    pageSize: 1000,
    ...sheet['filters'],
    fastFilters: formatQuickFilter(quickFilter),
    langType: window.shareState.shareId ? getCurrentLangCode() : undefined,
  });
};

async function getMapViewData(
  para: ReturnType<typeof getMapViewPara>,
  dispatch: AppDispatch,
  getState: GetState,
  refreshMap: boolean,
  key?: string | null,
  navGroupFilters?: unknown[],
) {
  const previous = mapViewRequests.get(getState);
  const request: MapRequest = { key, sequence: ++requestSequence };
  mapViewRequests.set(getState, request);
  const isCurrent = () => mapViewRequests.get(getState)?.sequence === request.sequence;
  const dispatchCurrent = (action: ReduxAction) => {
    if (isCurrent()) dispatch(action);
  };

  try {
    if (key && previous?.key === key) previous.handle?.abort?.();
    dispatchCurrent({ type: 'CHANGE_MAP_VIEW_LOADING', loading: true });
    if (refreshMap) dispatchCurrent({ type: 'REFRESH_MAP', refreshMap: true });
    if (navGroupFilters) dispatchCurrent({ type: 'NAV_GROUP_FILTERS', navGroupFilters });
    if (!isCurrent()) return;

    const handle = worksheetAjax.getFilterRows(para);
    request.handle = handle;
    const { data } = await handle;
    if (isCurrent()) dispatchCurrent({ type: 'CHANGE_MAP_VIEW_DATA', data: data!.reverse() });
  } catch {
    // 请求失败时保留上一份地图数据。
  } finally {
    dispatchCurrent({ type: 'CHANGE_MAP_VIEW_LOADING', loading: false });
    dispatchCurrent({ type: 'REFRESH_MAP', refreshMap: false });
    if (isCurrent()) mapViewRequests.delete(getState);
  }
}

export function initMapViewData(view: MapView | undefined, refreshMap = false, mapViewRequestKey?: string | null) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { sheet } = getState();
    const para = getMapViewPara(sheet, view);

    if (!para) return;

    void getMapViewData(para, dispatch, getState, refreshMap, mapViewRequestKey);
  };
}

export function mapNavGroupFiltersUpdate(navGroupFilters: unknown[], view: MapView | undefined) {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { sheet } = getState();
    const para = getMapViewPara(sheet, view);
    const preNavGroupFilters = _.get(sheet, 'mapView.mapViewState.navGroupFilters') || [];

    if (!para) return;
    if (navGroupFilters.length === 0 && preNavGroupFilters.length === 0) return;

    void getMapViewData({ ...para, navGroupFilters }, dispatch, getState, true, undefined, navGroupFilters);
  };
}
