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
  addRowVisible: boolean;
  rows: Array<VisibleGunterRow<TRow>>;
}

export const EMPTY_UNGROUPED_GUNTER_GROUP: GunterGroupLike = {
  key: '-1',
  name: '',
  hide: true,
  groupingIndex: -1,
  openCount: 0,
  totalNum: 0,
  subVisible: true,
  rows: [],
};

export function createEmptyUngroupedBucket(key = '-1'): GunterGroupLike {
  return {
    key,
    name: '',
    hide: true,
    groupingIndex: -1,
    openCount: 0,
    totalNum: 0,
    subVisible: true,
    rows: [],
    startTime: '',
    endTime: '',
  };
}

/**
 * 未分组视图且当前 grouping 尚未包含目标未分组桶（如接口返回 data: [] 时 grouping 为空数组），
 * 补齐标准未分组桶，保证行内快捷新增（createRecord）与表单新增（addNewRecord）都能落入甘特图。
 */
export function ensureUngroupedBucket<TGroup extends GunterGroupLike>(
  grouping: TGroup[] = [],
  viewControl?: unknown,
  targetKey = '-1',
): TGroup[] {
  const isUngrouped = !viewControl || (Array.isArray(viewControl) && viewControl.length === 0);
  if (!isUngrouped) {
    return grouping;
  }
  if (grouping.some(group => group.key === targetKey)) {
    return grouping;
  }
  return grouping.concat(createEmptyUngroupedBucket(targetKey) as TGroup);
}

export const getGunterRowCount = (grouping: GunterGroupLike[] = [], includeAddRow = false): number => {
  const lastGroup = grouping.length ? grouping[grouping.length - 1] : undefined;
  const baseCount = lastGroup?.openCount || 0;
  return includeAddRow ? baseCount + 1 : baseCount;
};

export const getGunterScrollerHeight = (
  grouping: GunterGroupLike[] = [],
  wrapperHeight = 0,
  includeAddRow = false,
): number => {
  const contentHeight = getGunterRowCount(grouping, includeAddRow) * GUNTER_ROW_HEIGHT;

  return contentHeight >= wrapperHeight ? contentHeight + GUNTER_SCROLL_BOTTOM_MARGIN : wrapperHeight;
};

export const getGunterVisibleRange = (
  scroll?: GunterScrollLike | null,
  grouping: GunterGroupLike[] = [],
  overscan = GUNTER_OVERSCAN_ROWS,
  includeAddRow = false,
): GunterVisibleRange => {
  const totalRows = getGunterRowCount(grouping, includeAddRow);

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
  includeAddRow = false,
): Array<VisibleGunterGroup<TRow, TGroup>> => {
  const startIndex = Math.max(0, visibleRange.startIndex || 0);
  const endIndex =
    typeof visibleRange.endIndex === 'number' && Number.isFinite(visibleRange.endIndex)
      ? visibleRange.endIndex
      : getGunterRowCount(grouping, includeAddRow) - 1;

  if (endIndex < startIndex) {
    return [];
  }

  // 未分组视图且后端返回 data: [] 导致 grouping 为空数组时，构造独立承载新增动作的虚拟分组，
  // 确保「点击添加」入口不依赖 grouping.length > 0。
  if (grouping.length === 0) {
    if (includeAddRow && startIndex <= 0 && endIndex >= 0) {
      return [
        {
          group: EMPTY_UNGROUPED_GUNTER_GROUP as TGroup,
          groupVisible: false,
          addRowVisible: true,
          rows: [],
        },
      ];
    }
    return [];
  }

  return grouping.reduce<Array<VisibleGunterGroup<TRow, TGroup>>>((result, group, groupPos) => {
    const groupIndex =
      typeof group.groupingIndex === 'number' && Number.isFinite(group.groupingIndex) ? group.groupingIndex : 0;
    const firstIndex = group.hide ? groupIndex + 1 : groupIndex;
    const lastIndex = (group.openCount || 0) - 1;
    const addRowIndex = group.openCount || 0;
    const addRowVisible =
      includeAddRow && groupPos === grouping.length - 1 && addRowIndex >= startIndex && addRowIndex <= endIndex;

    if ((lastIndex < startIndex || firstIndex > endIndex) && !addRowVisible) {
      return result;
    }

    const groupVisible = !group.hide && groupIndex >= startIndex && groupIndex <= endIndex;
    const rows: Array<VisibleGunterRow<TRow>> = [];

    if (group.subVisible && lastIndex >= startIndex && firstIndex <= endIndex) {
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

    if (groupVisible || rows.length || addRowVisible) {
      result.push({
        group,
        groupVisible,
        addRowVisible,
        rows,
      });
    }

    return result;
  }, []);
};
