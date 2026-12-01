export interface ScrollAnchor {
  rowIndex: number;
  offsetInRow: number;
  rowHeight: number;
}

function normalizeHeight(height: number): number {
  return Math.max(1, (Number.isFinite(height) && height) || 34);
}

export function computeScrollAnchor(
  scrollTop: number,
  rowCount: number,
  getRowHeight: (index: number) => number,
  uniformRowHeight?: number,
): ScrollAnchor {
  if (rowCount <= 0 || !(scrollTop > 0)) {
    return { rowIndex: 0, offsetInRow: 0, rowHeight: normalizeHeight(uniformRowHeight ?? getRowHeight(0)) };
  }

  const lastIndex = rowCount - 1;
  if (uniformRowHeight !== undefined) {
    const rowHeight = normalizeHeight(uniformRowHeight);
    const rowIndex = Math.min(lastIndex, Math.floor(scrollTop / rowHeight));
    const offsetInRow = scrollTop - rowIndex * rowHeight;
    return { rowIndex, offsetInRow: offsetInRow < rowHeight ? offsetInRow : rowHeight - 1, rowHeight };
  }

  let offsetInRow = scrollTop;
  for (let rowIndex = 0; rowIndex < lastIndex; rowIndex++) {
    const rowHeight = normalizeHeight(getRowHeight(rowIndex));
    if (offsetInRow < rowHeight) return { rowIndex, offsetInRow, rowHeight };
    offsetInRow -= rowHeight;
  }

  const rowHeight = normalizeHeight(getRowHeight(lastIndex));
  return { rowIndex: lastIndex, offsetInRow: offsetInRow < rowHeight ? offsetInRow : rowHeight - 1, rowHeight };
}

export function computeAnchoredScrollTop(
  anchor: ScrollAnchor,
  rowCount: number,
  nextGetRowHeight: (index: number) => number,
  viewportHeight: number,
  uniformNextRowHeight?: number,
): number {
  if (rowCount <= 0) return 0;

  const rowIndex = Math.max(0, Math.min(rowCount - 1, anchor.rowIndex));
  let rowTop = 0;
  let totalHeight = 0;
  let nextRowHeight = 0;
  if (uniformNextRowHeight !== undefined) {
    nextRowHeight = normalizeHeight(uniformNextRowHeight);
    rowTop = rowIndex * nextRowHeight;
    totalHeight = rowCount * nextRowHeight;
  } else {
    for (let index = 0; index < rowCount; index++) {
      const height = normalizeHeight(nextGetRowHeight(index));
      if (index === rowIndex) {
        rowTop = totalHeight;
        nextRowHeight = height;
      }
      totalHeight += height;
    }
  }
  const offset = Math.round((anchor.offsetInRow / Math.max(1, anchor.rowHeight)) * nextRowHeight);
  return Math.max(0, Math.min(rowTop + offset, totalHeight - Math.max(0, viewportHeight)));
}

export function resolveScrollAfterResize(
  previousTop: number,
  previousMax: number,
  nextMax: number,
  getAnchoredTop: () => number,
): { top: number; atBottom: boolean } {
  const atBottom = previousMax > 0 && previousTop >= previousMax - 2;
  return { top: atBottom ? nextMax : Math.max(0, Math.min(getAnchoredTop(), nextMax)), atBottom };
}
