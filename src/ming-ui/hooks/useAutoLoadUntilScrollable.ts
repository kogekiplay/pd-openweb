import { useEffect, useRef } from 'react';

const SCROLLABLE_ALLOWANCE = 20;
const MAX_AUTO_LOADS = 20;

type ScrollInfo = { clientHeight?: number; maxScrollTop?: number };

export function needsAnotherPage(info: ScrollInfo | undefined) {
  return Boolean(info?.clientHeight && (info.maxScrollTop ?? 0) <= SCROLLABLE_ALLOWANCE);
}

export default function useAutoLoadUntilScrollable({
  scrollViewRef,
  hasMore,
  loading,
  loadingMore,
  contentKey,
  onLoadMore,
}: {
  scrollViewRef: { readonly current: { getScrollInfo(): ScrollInfo | undefined } | null };
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  contentKey: unknown;
  onLoadMore(): void;
}) {
  const loadMore = useRef(onLoadMore);
  const autoLoads = useRef(0);

  useEffect(() => {
    loadMore.current = onLoadMore;
  });
  useEffect(() => {
    if (loading) autoLoads.current = 0;
    if (loading || loadingMore || !hasMore || autoLoads.current >= MAX_AUTO_LOADS) return undefined;

    const timer = setTimeout(() => {
      if (needsAnotherPage(scrollViewRef.current?.getScrollInfo())) {
        autoLoads.current += 1;
        loadMore.current();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [hasMore, loading, loadingMore, contentKey, scrollViewRef]);
}
