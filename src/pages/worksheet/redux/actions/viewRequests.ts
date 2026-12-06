import worksheetAjax from 'src/api/worksheet';
import type { WorksheetBase } from 'src/pages/worksheet/types';
import type { AppDispatch, GetState } from 'src/redux/types';

type Cancel = () => void;
const pending = new WeakMap<AppDispatch, Map<string, Cancel>>();

export function worksheetViewKey({ worksheetId, viewId, chartId, showAsSheetView }: WorksheetBase) {
  return JSON.stringify([worksheetId, viewId, chartId, !!showAsSheetView]);
}

export function cancelViewRequests(dispatch: AppDispatch, prefix = '') {
  const requests = pending.get(dispatch);
  if (!requests) return;
  for (const [purpose, cancel] of requests) {
    if (purpose.startsWith(prefix)) cancel();
  }
}

export function beginViewRequest(dispatch: AppDispatch, getState: GetState, purpose: string) {
  const key = worksheetViewKey(getState().sheet.base);
  let requests = pending.get(dispatch);
  if (!requests) {
    requests = new Map();
    pending.set(dispatch, requests);
  }
  const activeRequests = requests;
  const cleanups: Cancel[] = [];
  const finish = () => {
    if (activeRequests.get(purpose) === cancel) activeRequests.delete(purpose);
  };
  const cancel = () => {
    finish();
    cleanups.forEach(cleanup => cleanup());
  };
  const previous = requests.get(purpose);
  requests.set(purpose, cancel);
  previous?.();

  return {
    isCurrent: () => activeRequests.get(purpose) === cancel && key === worksheetViewKey(getState().sheet.base),
    onCancel: (cleanup: Cancel) => cleanups.push(cleanup),
    finish,
  };
}

// 初始化移动端甘特图所需要的数据
export function initMobileGunter({
  appId,
  worksheetId,
  viewId,
}: {
  appId?: string;
  worksheetId?: string;
  viewId?: string;
  [key: string]: unknown;
}) {
  return function (dispatch: AppDispatch) {
    const base = {
      appId,
      worksheetId,
      viewId,
    };
    dispatch({
      type: 'WORKSHEET_UPDATE_BASE',
      base,
    });
    worksheetAjax.getWorksheetInfo({ worksheetId, getViews: true, getTemplate: true, getRules: true }).then(res => {
      dispatch({
        type: 'WORKSHEET_INIT',
        value: res,
      });
    });
  };
}
