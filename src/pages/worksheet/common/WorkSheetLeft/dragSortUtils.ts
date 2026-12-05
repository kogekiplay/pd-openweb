export type DropPosition = 'before' | 'after' | 'into';

export interface DragNavItem {
  workSheetId: string;
  layerIndex?: number | undefined;
  isAppItem?: boolean | undefined;
  parentId?: string | undefined;
  parentGroupId?: string | undefined;
  index?: number | undefined;
  type?: number | undefined;
  first?: boolean | undefined;
  items?: DragNavItem[] | undefined;
  [key: string]: unknown;
}

export interface RectLike {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface PointLike {
  x: number;
  y: number;
}

export interface ClosestCapableNode {
  closest?: ((selector: string) => unknown) | undefined;
  parentElement?: ClosestCapableNode | null | undefined;
}

export interface ContainerCapableNode {
  contains?: ((node: unknown) => boolean) | undefined;
}

export interface ResolveDropPositionInput {
  current: DragNavItem | null | undefined;
  target: DragNavItem | null | undefined;
  rect: RectLike | null | undefined;
  point: PointLike | null | undefined;
  currentPcNaviStyle: number;
}

export const GROUP_TOGGLE_IGNORED_SELECTOR =
  '.moreWrap, .moreBtn, .rightArea, .editInput, .visibilityIcon, .worksheetItemOperate, .rc-trigger-popup';

export function shouldToggleGroupOnClick(
  target: EventTarget | ClosestCapableNode | null | undefined,
  container?: ContainerCapableNode | null,
): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }

  if (container && typeof container.contains === 'function' && !container.contains(target)) {
    return false;
  }

  let current: ClosestCapableNode | null | undefined = target as ClosestCapableNode;
  while (current && typeof current.closest !== 'function') {
    current = current.parentElement;
  }

  if (!current || typeof current.closest !== 'function') {
    return false;
  }

  return !current.closest(GROUP_TOGGLE_IGNORED_SELECTOR);
}

export function canAcceptDragItem(
  current: DragNavItem | null | undefined,
  target: DragNavItem | null | undefined,
  currentPcNaviStyle: number,
): boolean {
  if (!current || !target || !current.workSheetId || !target.workSheetId) {
    return false;
  }

  if (current.workSheetId === target.workSheetId) {
    return false;
  }

  if (currentPcNaviStyle === 2 && current.type === 2 && target.type !== 2) {
    return false;
  }

  const currentLayer = current.layerIndex ?? 0;
  const targetLayer = target.layerIndex ?? 0;

  // 一级分组只与一级分组排序
  if (currentLayer === 0) {
    return targetLayer === 0;
  }

  // 二级分组：可移入一级分组，或与一级/二级项排序
  if (!current.isAppItem) {
    return targetLayer === 0 || targetLayer === 1;
  }

  // 二级/三级应用项：可移入其他一级分组，或在二级/三级之间排序或移入二级分组
  if (targetLayer === 0) {
    return !target.isAppItem && current.parentId !== target.workSheetId;
  }

  return targetLayer > 0;
}

export function isNoOpAdjacentDrop(
  current: DragNavItem,
  target: DragNavItem,
  position: 'before' | 'after',
): boolean {
  const currentLayer = current.layerIndex ?? 0;
  const targetLayer = target.layerIndex ?? 0;

  if (currentLayer !== targetLayer) {
    return false;
  }

  if (current.parentId !== target.parentId) {
    return false;
  }

  if (typeof current.index !== 'number' || typeof target.index !== 'number') {
    return false;
  }

  if (position === 'before' && current.index === target.index - 1) {
    return true;
  }

  if (position === 'after' && current.index === target.index + 1) {
    return true;
  }

  return false;
}

function clampRatio(offset: number, size: number): number {
  if (size <= 0) {
    return 0.5;
  }
  const ratio = offset / size;
  if (ratio < 0) return 0;
  if (ratio > 1) return 1;
  return ratio;
}

export function resolveDropPosition(input: ResolveDropPositionInput): DropPosition | null {
  const { current, target, rect, point, currentPcNaviStyle } = input;
  if (!current || !target || !rect || !point) {
    return null;
  }

  if (!canAcceptDragItem(current, target, currentPcNaviStyle)) {
    return null;
  }

  const currentLayer = current.layerIndex ?? 0;
  const targetLayer = target.layerIndex ?? 0;

  // 水平卡片模式（currentPcNaviStyle === 2 且目标非分组）：左 50% / 右 50% 对称
  if (currentPcNaviStyle === 2 && target.type !== 2) {
    const ratioX = clampRatio(point.x - rect.left, rect.right - rect.left);
    const pos: 'before' | 'after' = ratioX < 0.5 ? 'before' : 'after';
    return isNoOpAdjacentDrop(current, target, pos) ? null : pos;
  }

  const ratioY = clampRatio(point.y - rect.top, rect.bottom - rect.top);

  // 1. 一级分组 -> 一级分组：上下 50% 对称排序
  if (currentLayer === 0 && targetLayer === 0) {
    const pos: 'before' | 'after' = ratioY < 0.5 ? 'before' : 'after';
    return isNoOpAdjacentDrop(current, target, pos) ? null : pos;
  }

  // 2. 二级分组（layerIndex >= 1 且非应用项）
  if (currentLayer > 0 && !current.isAppItem) {
    if (targetLayer === 0 && !target.isAppItem) {
      if (ratioY < 0.25) {
        return 'before';
      }
      if (ratioY > 0.75) {
        return 'after';
      }
      return current.parentId === target.workSheetId ? null : 'into';
    }

    if (targetLayer === 1) {
      const pos: 'before' | 'after' = ratioY < 0.5 ? 'before' : 'after';
      return isNoOpAdjacentDrop(current, target, pos) ? null : pos;
    }

    return null;
  }

  // 3. 二级/三级应用项（layerIndex >= 1 且 isAppItem）
  if (currentLayer > 0 && current.isAppItem) {
    // 拖到一级分组标题：只能移入分组
    if (targetLayer === 0 && !target.isAppItem) {
      return current.parentId === target.workSheetId ? null : 'into';
    }

    // 拖到二级分组标题：上 25% 插前、中 50% 移入、下 25% 插后
    if (!target.isAppItem && targetLayer > 0) {
      if (ratioY < 0.25) {
        return isNoOpAdjacentDrop(current, target, 'before') ? null : 'before';
      }
      if (ratioY > 0.75) {
        return isNoOpAdjacentDrop(current, target, 'after') ? null : 'after';
      }
      return current.parentId === target.workSheetId ? null : 'into';
    }

    // 拖到普通工作表项：上下 50% 对称排序
    if (targetLayer > 0) {
      const pos: 'before' | 'after' = ratioY < 0.5 ? 'before' : 'after';
      return isNoOpAdjacentDrop(current, target, pos) ? null : pos;
    }
  }

  return null;
}

export function canDropOnTailZone(
  current: DragNavItem | null | undefined,
  lastItem: DragNavItem | null | undefined,
  acceptLayer: 0 | 1,
  parentId?: string,
): boolean {
  if (!current || !lastItem || !current.workSheetId || !lastItem.workSheetId) {
    return false;
  }

  if (current.workSheetId === lastItem.workSheetId) {
    return false;
  }

  const currentLayer = current.layerIndex ?? 0;

  if (acceptLayer === 0) {
    return currentLayer === 0;
  }

  if (currentLayer === 1) {
    return true;
  }

  if (currentLayer === 2 && current.isAppItem && parentId && current.parentId !== parentId) {
    return true;
  }

  return false;
}

export function removeNavItem<T extends DragNavItem>(groups: T[], workSheetId: string): T[] {
  const result: T[] = [];
  for (const item of groups) {
    if (item.workSheetId === workSheetId) {
      continue;
    }
    if (Array.isArray(item.items)) {
      result.push({
        ...item,
        items: removeNavItem(item.items, workSheetId),
      });
    } else {
      result.push({ ...item });
    }
  }
  return result;
}

export function insertNavItemRelative<T extends DragNavItem>(
  groups: T[],
  target: DragNavItem,
  dragData: DragNavItem,
  position: 'before' | 'after',
): T[] {
  const targetIndex = groups.findIndex(item => item.workSheetId === target.workSheetId);
  if (targetIndex === -1) {
    return groups.map(item => {
      if (!Array.isArray(item.items)) {
        return item;
      }
      return {
        ...item,
        items: insertNavItemRelative(item.items, target, dragData, position),
      };
    });
  }

  const nextDragData: DragNavItem = {
    ...dragData,
    parentId: target.parentId ? target.parentId : undefined,
    layerIndex: target.layerIndex,
  };
  const nextGroups = groups.slice();
  const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
  nextGroups.splice(insertIndex, 0, nextDragData as T);
  return nextGroups;
}

export function pushNavItemIntoGroup<T extends DragNavItem>(
  groups: T[],
  target: DragNavItem,
  dragData: DragNavItem,
): T[] {
  return groups.map(item => {
    const items = Array.isArray(item.items) ? item.items : [];
    if (item.workSheetId === target.workSheetId) {
      const nextDragData: DragNavItem = {
        ...dragData,
        parentId: undefined,
        parentGroupId: item.workSheetId,
      };
      return {
        ...item,
        items: items.concat(nextDragData),
      };
    }
    return {
      ...item,
      items: pushNavItemIntoGroup(items, target, dragData),
    };
  });
}

export function reorderNavTree<T extends DragNavItem>(
  groups: T[],
  dragData: DragNavItem,
  targetData: DragNavItem,
  position: DropPosition,
): T[] {
  const withoutSource = removeNavItem(groups, dragData.workSheetId);
  if (position === 'into') {
    return pushNavItemIntoGroup(withoutSource, targetData, dragData);
  }
  return insertNavItemRelative(withoutSource, targetData, dragData, position);
}

export function extractSortWorkSheetIds(
  groups: DragNavItem[],
  parentId: string | undefined,
  layerIndex: number,
  currentPcNaviStyle: number,
): string[] {
  if (layerIndex === 0) {
    return groups.map(item => item.workSheetId);
  }

  if (layerIndex === 1) {
    if (currentPcNaviStyle === 1 || currentPcNaviStyle === 3) {
      const parent = groups.find(item => item.workSheetId === parentId);
      return (parent?.items ?? []).map(item => item.workSheetId);
    }
    return groups.map(item => item.workSheetId);
  }

  if (layerIndex === 2) {
    if (currentPcNaviStyle === 1 || currentPcNaviStyle === 3) {
      for (const section of groups) {
        const subGroup = (section.items ?? []).find(item => item.workSheetId === parentId);
        if (subGroup) {
          return (subGroup.items ?? []).map(item => item.workSheetId);
        }
      }
      return [];
    }
    const subGroup = groups.find(item => item.workSheetId === parentId);
    return (subGroup?.items ?? []).map(item => item.workSheetId);
  }

  return [];
}
