export type LogTab = 'login' | 'manage';

export const DEFAULT_LOG_FILTER = { pageIndex: 1, searchValue: '', startDate: '', endDate: '' };
export type LogFilter = typeof DEFAULT_LOG_FILTER;

export function createActionLogParams(appId: string, tab: LogTab, info: LogFilter, pageSize: number) {
  const { searchValue, startDate, endDate, pageIndex } = info;
  return {
    appId,
    ...(tab === 'manage' ? { logType: 110 } : {}),
    fullnameOrMobilePhone: searchValue.trim(),
    startDate,
    endDate,
    pageIndex,
    pageSize,
  };
}

export function normalizeLogRows<T extends { rowid?: string; date?: string | undefined }>(
  list: readonly T[],
  tab: LogTab,
  pageIndex: number,
  formatDate: (date: string) => string,
) {
  return list.map((item, index) => ({
    ...item,
    rowid: item.rowid || `${tab}-${pageIndex}-${index}`,
    date: item.date ? formatDate(item.date) : '',
  }));
}
