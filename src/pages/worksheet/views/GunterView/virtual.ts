export const GUNTER_ROW_HEIGHT = 32;
export const GUNTER_SCROLL_BOTTOM_MARGIN = 80;
export const GUNTER_OVERSCAN_ROWS = 3;

export interface GunterRowLike {
  diff?: number | undefined;
  rowid?: string | undefined;
  width?: number | undefined;
  [key: string]: unknown;
}

export interface GunterGroupLike<TRow extends GunterRowLike = GunterRowLike> {
  key?: string | undefined;
  openCount?: number | undefined;
  groupingIndex?: number | undefined;
  hide?: boolean | undefined;
  subVisible?: boolean | undefined;
  rows?: TRow[] | undefined;
  [key: string]: unknown;
}

export interface GunterScrollLike {
  wrapperHeight?: number | undefined;
  y?: number | undefined;
}

export interface GunterVisibleRange {
  startIndex: number;
  endIndex: number;
}

export interface VisibleGunterRow<TRow extends GunterRowLike = GunterRowLike> {
  row: TRow;
  index: number;
  rowIndex: number;
}

export interface VisibleGunterGroup<
  TRow extends GunterRowLike = GunterRowLike,
  TGroup extends GunterGroupLike<TRow> = GunterGroupLike<TRow>,
> {
  group: TGroup;
  groupVisible: boolean;
  rows: Array<VisibleGunterRow<TRow>>;
}

export const getGunterRowCount = (grouping: GunterGroupLike[] = []): number => {
  const lastGroup = grouping.length ? grouping[grouping.length - 1] : undefined;
  return lastGroup?.openCount || 0;
};

export const getGunterScrollerHeight = (grouping: GunterGroupLike[] = [], wrapperHeight = 0): number => {
  const contentHeight = getGunterRowCount(grouping) * GUNTER_ROW_HEIGHT;

  return contentHeight >= wrapperHeight ? contentHeight + GUNTER_SCROLL_BOTTOM_MARGIN : wrapperHeight;
};

export const getGunterVisibleRange = (
  scroll?: GunterScrollLike | null,
  grouping: GunterGroupLike[] = [],
  overscan = GUNTER_OVERSCAN_ROWS,
): GunterVisibleRange => {
  const totalRows = getGunterRowCount(grouping);

  if (!totalRows || !scroll || !scroll.wrapperHeight) {
    return {
      startIndex: 0,
      endIndex: -1,
    };
  }

  const wrapperHeight = scroll.wrapperHeight || 0;
  const scrollTop = Math.abs(scroll.y || 0);
  const startIndex = Math.max(0, Math.floor(scrollTop / GUNTER_ROW_HEIGHT) - overscan);
  const endIndex = Math.min(totalRows - 1, Math.floor((scrollTop + wrapperHeight - 1) / GUNTER_ROW_HEIGHT) + overscan);

  return {
    startIndex,
    endIndex,
  };
};

export const isSameGunterVisibleRange = (
  prev: Partial<GunterVisibleRange> = {},
  next: Partial<GunterVisibleRange> = {},
): boolean => {
  return prev.startIndex === next.startIndex && prev.endIndex === next.endIndex;
};

const getVisibleRows = <TRow extends GunterRowLike>(rows: TRow[] = [], withoutArrangementVisible?: boolean): TRow[] => {
  return withoutArrangementVisible ? rows : rows.filter(row => (row.diff || 0) > 0);
};

export const getVisibleGunterGroups = <
  TRow extends GunterRowLike = GunterRowLike,
  TGroup extends GunterGroupLike<TRow> = GunterGroupLike<TRow>,
>(
  grouping: TGroup[] = [],
  visibleRange: Partial<GunterVisibleRange> = {},
  withoutArrangementVisible?: boolean,
): Array<VisibleGunterGroup<TRow, TGroup>> => {
  const startIndex = Math.max(0, visibleRange.startIndex || 0);
  const endIndex =
    typeof visibleRange.endIndex === 'number' && Number.isFinite(visibleRange.endIndex)
      ? visibleRange.endIndex
      : getGunterRowCount(grouping) - 1;

  if (endIndex < startIndex) {
    return [];
  }

  return grouping.reduce<Array<VisibleGunterGroup<TRow, TGroup>>>((result, group) => {
    const groupIndex = typeof group.groupingIndex === 'number' && Number.isFinite(group.groupingIndex) ? group.groupingIndex : 0;
    const firstIndex = group.hide ? groupIndex + 1 : groupIndex;
    const lastIndex = (group.openCount || 0) - 1;

    if (lastIndex < startIndex || firstIndex > endIndex) {
      return result;
    }

    const groupVisible = !group.hide && groupIndex >= startIndex && groupIndex <= endIndex;
    const rows: Array<VisibleGunterRow<TRow>> = [];

    if (group.subVisible) {
      const groupRows = getVisibleRows(group.rows || [], withoutArrangementVisible);
      const firstRowIndex = groupIndex + 1;
      const start = Math.max(0, startIndex - firstRowIndex);
      const end = Math.min(groupRows.length - 1, endIndex - firstRowIndex);

      for (let index = start; index <= end; index++) {
        const row = groupRows[index];
        if (row) {
          rows.push({
            row,
            index,
            rowIndex: firstRowIndex + index,
          });
        }
      }
    }

    if (groupVisible || rows.length) {
      result.push({
        group,
        groupVisible,
        rows,
      });
    }

    return result;
  }, []);
};
