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
