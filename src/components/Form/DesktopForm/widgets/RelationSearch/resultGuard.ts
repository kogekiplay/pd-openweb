export interface RelationSearchState {
  controls?: unknown[] | undefined;
  records?: unknown[] | undefined;
  loading?: boolean | undefined;
  isLoadingMore?: boolean | undefined;
  showLoadMore?: boolean | undefined;
  [key: string]: unknown;
}

export function isUnauthorizedRelationSearchResponse(res: unknown): boolean {
  return Boolean(res && typeof res === 'object' && (res as { resultCode?: unknown }).resultCode === 7);
}

export function getUnauthorizedRelationSearchState<T extends RelationSearchState>(oldState: T): T {
  return {
    ...oldState,
    records: [],
    loading: false,
    isLoadingMore: false,
    showLoadMore: false,
  };
}
