export function measureRowHeights(rowCount: number, rowHeight: number, getRowHeight?: (index: number) => number) {
  if (!getRowHeight || !rowCount) {
    const height = rowHeight || 34;
    return { totalHeight: rowCount * height, uniformHeight: rowCount ? height : undefined };
  }

  const firstHeight = getRowHeight(0) || 34;
  let totalHeight = firstHeight;
  let uniformHeight: number | undefined = firstHeight;
  for (let index = 1; index < rowCount; index++) {
    const height = getRowHeight(index) || 34;
    totalHeight += height;
    if (uniformHeight !== height) uniformHeight = undefined;
  }
  return { totalHeight, uniformHeight };
}
