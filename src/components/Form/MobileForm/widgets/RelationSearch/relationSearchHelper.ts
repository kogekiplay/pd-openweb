export interface RelationSearchRequestTracker {
  loadRequestId: number;
}

export function nextRelationSearchRequestId(tracker: RelationSearchRequestTracker): number {
  tracker.loadRequestId += 1;
  return tracker.loadRequestId;
}

export function invalidateRelationSearchRequests(tracker: RelationSearchRequestTracker): number {
  tracker.loadRequestId += 1;
  return tracker.loadRequestId;
}

export function isCurrentRelationSearchRequest(tracker: RelationSearchRequestTracker, requestId: number): boolean {
  return tracker.loadRequestId === requestId;
}

export const MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT = 1000;

export interface RelationSearchPagePlan {
  newRecords: Array<{ rowid?: string | undefined; [key: string]: unknown }>;
  nextLoadedCount: number;
  shouldContinueLoading: boolean;
  showLoadMore: boolean;
}

/**
 * 计算移动端查询记录分页合并结果：
 * - 新列表样式（isListStyle）受 1,000 行展示上限约束，达到上限后立即停止递归翻页并退出 loading；
 * - 常规分页模式保留原有按 responseCount 翻页行为。
 */
export function resolveRelationSearchPagePlan<T extends { rowid?: string | undefined }>({
  existingRecords,
  responseRecords,
  pageIndex,
  loadedCount,
  responseCount,
  isListStyle,
  maxListCount = MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT,
}: {
  existingRecords: T[];
  responseRecords: T[];
  pageIndex: number;
  loadedCount: number;
  responseCount: number;
  isListStyle: boolean;
  maxListCount?: number | undefined;
}): {
  newRecords: T[];
  nextLoadedCount: number;
  shouldContinueLoading: boolean;
  showLoadMore: boolean;
} {
  const merged = pageIndex === 1 ? responseRecords : [...existingRecords, ...responseRecords];
  const seen = new Set<string>();
  const uniqueRecords: T[] = [];
  for (const item of merged) {
    const key = item.rowid ?? '';
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    uniqueRecords.push(item);
  }

  const effectiveTargetCount = isListStyle ? Math.min(responseCount, maxListCount) : responseCount;
  const newRecords = isListStyle ? uniqueRecords.slice(0, maxListCount) : uniqueRecords;
  const nextLoadedCount = loadedCount + responseRecords.length;
  const reachedListCap = isListStyle && (newRecords.length >= maxListCount || nextLoadedCount >= maxListCount);
  const shouldContinueLoading =
    isListStyle && !reachedListCap && responseRecords.length > 0 && nextLoadedCount < effectiveTargetCount;
  const showLoadMore = !reachedListCap && newRecords.length < effectiveTargetCount && responseRecords.length > 0;

  return {
    newRecords,
    nextLoadedCount,
    shouldContinueLoading,
    showLoadMore,
  };
}

export interface RelationSearchErrorRecoveryState {
  loading: false;
  isLoadingMore: false;
  loadError: true;
  failedPageIndex: number;
  failedKeywords: string;
  failedLoadedCount: number;
  showLoadMore: boolean;
}

export function resolveRelationSearchErrorState({
  failedPageIndex,
  failedKeywords = '',
  loadedCount,
  existingRecordCount,
}: {
  failedPageIndex: number;
  failedKeywords?: string | undefined;
  loadedCount: number;
  existingRecordCount: number;
}): RelationSearchErrorRecoveryState {
  return {
    loading: false,
    isLoadingMore: false,
    loadError: true,
    failedPageIndex,
    failedKeywords,
    failedLoadedCount: loadedCount,
    showLoadMore: existingRecordCount > 0,
  };
}

export interface MobileRelationSearchDisplayMode {
  isConfiguredTable: boolean;
  isMultipleCard: boolean;
  isMultipleCardStyle: boolean;
  isMultipleListStyle: boolean;
  isMultipleTableStyle: boolean;
  useConfiguredRenderer: boolean;
  useConfiguredTableLoadingPosition: boolean;
}

export function resolveMobileRelationSearchDisplayMode(
  control: {
    sourceControlType?: number | undefined;
    enumDefault?: number | undefined;
    advancedSetting?: Record<string, unknown> | undefined;
  },
  isDialog: boolean,
): MobileRelationSearchDisplayMode {
  const advancedSetting = control.advancedSetting || {};
  const enumDefault = control.enumDefault;
  const relationSearchShowType = advancedSetting['showtype'];
  const h5showtype = String(advancedSetting['h5showtype'] || '2');
  const isConfiguredTable = control.sourceControlType === 2;
  const isMultipleCard = !isConfiguredTable && enumDefault === 2 && String(relationSearchShowType) === '1';
  const isMultipleCardStyle = isMultipleCard || (isConfiguredTable && enumDefault === 2 && h5showtype === '2');
  const isMultipleListStyle = isConfiguredTable && enumDefault === 2 && h5showtype === '1';
  const isMultipleTableStyle = isConfiguredTable && enumDefault === 2 && h5showtype === '3';
  const useConfiguredRenderer = isConfiguredTable || isMultipleCard;
  const useConfiguredTableLoadingPosition = !isDialog && isConfiguredTable && enumDefault === 2;

  return {
    isConfiguredTable,
    isMultipleCard,
    isMultipleCardStyle,
    isMultipleListStyle,
    isMultipleTableStyle,
    useConfiguredRenderer,
    useConfiguredTableLoadingPosition,
  };
}
