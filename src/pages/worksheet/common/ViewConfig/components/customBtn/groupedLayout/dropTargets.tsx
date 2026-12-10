import { useCallback, useRef } from 'react';
import { useDragLayer, useDrop } from 'react-dnd';
import type { DropTargetMonitor, XYCoord } from 'react-dnd';
import type { ReactNode } from 'react';
import cx from 'classnames';
import { type CustomBtnDragItem, ITEM_TYPE, ITEM_TYPE_GROUP } from './constants';

import type { ActiveGap, DropPlacement, DropPlacementRef } from './dropPlacementTypes';

type PlacementSetters = {
  setActiveDropPlacement(placement: DropPlacement | null): void;
  setActiveGap(gap: ActiveGap | null): void;
  setActiveGroupInsert(position: number | null): void;
  setActiveButtonInsert(position: number | null): void;
};
type BoundaryCallbacks = {
  onDropGroupSegment(fromSegment: number, insertBefore: number): void;
  onDropButtonToBoundary(fromSegment: number, fromIndex: number, insertBefore: number): void;
};
type BoundaryProps = PlacementSetters & BoundaryCallbacks & {
  layoutId: string;
  insertBefore: number;
  activeGroupInsert: number | null;
  activeButtonInsert: number | null;
  isAfterGroup?: boolean | undefined;
};
type SegmentDropProps = PlacementSetters & Pick<BoundaryCallbacks, 'onDropButtonToBoundary'> & {
  layoutId: string;
  segmentIndex: number;
  activeDropPlacementRef: DropPlacementRef;
  onDropOnGap(fromSegment: number, fromIndex: number, toSegment: number, toIndex: number): void;
};
type BlockProps = SegmentDropProps & BoundaryCallbacks & {
  segment: { type: string; ids: string[] };
  isGroupCollapsed: boolean;
  children?: ReactNode;
};
type HoverSlot =
  | { kind: 'boundary'; insertBefore: number }
  | { kind: 'inside'; gapIndex: number; segmentIndex?: number };

/** 从 ref 里取出与当前拖拽项匹配的落点；形状不匹配一律返回 null（不做断言）。 */
function getActiveDropPlacement(activeDropPlacementRef: DropPlacementRef, item: CustomBtnDragItem) {
  const placement = activeDropPlacementRef.current;

  return placement && placement.layoutId === item.layoutId && placement.itemType === item.type ? placement : null;
}

function createBoundaryPlacement(
  layoutId: string,
  itemType: CustomBtnDragItem['type'],
  insertBefore: number,
): DropPlacement {
  return { kind: 'boundary', layoutId, itemType, insertBefore };
}

function createInsidePlacement(
  layoutId: string,
  itemType: CustomBtnDragItem['type'],
  segmentIndex: number,
  gapIndex: number,
): DropPlacement {
  return { kind: 'inside', layoutId, itemType, segmentIndex, gapIndex };
}

function applyActivePlacement({
  placement,
  itemType,
  setActiveDropPlacement,
  setActiveGap,
  setActiveGroupInsert,
  setActiveButtonInsert,
}: PlacementSetters & { placement: DropPlacement; itemType: CustomBtnDragItem['type'] }) {
  setActiveDropPlacement(placement);

  if (placement.kind === 'inside') {
    setActiveGroupInsert(null);
    setActiveButtonInsert(null);
    setActiveGap({ segmentIndex: placement.segmentIndex, gapIndex: placement.gapIndex });
    return;
  }

  setActiveGap(null);

  if (itemType === ITEM_TYPE_GROUP) {
    setActiveButtonInsert(null);
    setActiveGroupInsert(placement.insertBefore);
  } else {
    setActiveGroupInsert(null);
    setActiveButtonInsert(placement.insertBefore);
  }
}

export function SegmentBoundaryGap({
  insertBefore,
  layoutId,
  activeGroupInsert,
  activeButtonInsert,
  setActiveDropPlacement,
  setActiveGap,
  setActiveGroupInsert,
  setActiveButtonInsert,
  onDropGroupSegment,
  onDropButtonToBoundary,
  isAfterGroup = false,
}: BoundaryProps) {
  const active = activeGroupInsert === insertBefore || activeButtonInsert === insertBefore;
  const [, drop] = useDrop<CustomBtnDragItem, void, unknown>({
    accept: [ITEM_TYPE_GROUP, ITEM_TYPE],
    hover: (item, monitor) => {
      if (item.layoutId !== layoutId || !monitor.isOver({ shallow: true })) {
        return;
      }

      applyActivePlacement({
        placement: createBoundaryPlacement(layoutId, item.type, insertBefore),
        itemType: item.type,
        setActiveDropPlacement,
        setActiveGap,
        setActiveGroupInsert,
        setActiveButtonInsert,
      });
    },
    drop: (item, monitor) => {
      if (item.layoutId !== layoutId || !monitor.isOver({ shallow: true })) {
        return;
      }

      if (item.type === ITEM_TYPE_GROUP) {
        onDropGroupSegment(item.segmentIndex, insertBefore);
      } else {
        onDropButtonToBoundary(item.segmentIndex, item.idIndex!, insertBefore);
      }
    },
  });

  return (
    <div
      ref={el => {
        drop(el);
      }}
      className={cx('customBtnGroupedSegmentReorderGap', { isActive: active, isAfterGroup })}
    />
  );
}

export function DropGap({
  segmentIndex,
  gapIndex,
  activeGap,
}: {
  segmentIndex: number;
  gapIndex: number;
  activeGap: ActiveGap | null;
}) {
  const active = activeGap && activeGap.segmentIndex === segmentIndex && activeGap.gapIndex === gapIndex;
  return <div className={cx('customBtnGroupedDropGap', { isActive: active })} />;
}

/** 空分组用：不占布局高度，仅在拖入自定义动作时启用命中，避免「空白占位条」 */
function FlowlessDropGap({
  segmentIndex,
  gapIndex,
  activeGap,
}: {
  segmentIndex: number;
  gapIndex: number;
  activeGap: ActiveGap | null;
}) {
  const isDraggingLayoutItem = useDragLayer(monitor => monitor.isDragging() && monitor.getItemType() === ITEM_TYPE);
  const active = activeGap && activeGap.segmentIndex === segmentIndex && activeGap.gapIndex === gapIndex;
  const isHitVisible = isDraggingLayoutItem || active;
  return (
    <div
      className={cx('customBtnGroupedDropGap', 'customBtnGroupedDropGapFlowless', { isActive: active, isHitVisible })}
    />
  );
}

export function EmptyGroupDropTarget({
  segmentIndex,
  layoutId,
  activeDropPlacementRef,
  onDropOnGap,
  onDropButtonToBoundary,
  setActiveDropPlacement,
  setActiveGap,
  setActiveGroupInsert,
  setActiveButtonInsert,
  activeGap,
}: SegmentDropProps & { activeGap: ActiveGap | null }) {
  const ref = useRef<HTMLDivElement | null>(null);

  const getPlacement = (monitor: DropTargetMonitor<CustomBtnDragItem, void>) => {
    const node = ref.current;
    const clientOffset = monitor.getClientOffset();

    if (!node || !clientOffset) {
      return 'inside';
    }

    const rect = node.getBoundingClientRect();

    return clientOffset.y - rect.top > Math.min(6, rect.height / 3) ? 'after' : 'inside';
  };

  const [{ isOver }, drop] = useDrop<CustomBtnDragItem, void, { isOver: boolean }>({
    accept: ITEM_TYPE,
    hover: (item, monitor) => {
      if (item.layoutId !== layoutId || !monitor.isOver({ shallow: true })) {
        return;
      }

      const placement = getPlacement(monitor);
      const activePlacement =
        placement === 'after'
          ? createBoundaryPlacement(layoutId, item.type, segmentIndex + 1)
          : createInsidePlacement(layoutId, item.type, segmentIndex, 0);

      applyActivePlacement({
        placement: activePlacement,
        itemType: item.type,
        setActiveDropPlacement,
        setActiveGap,
        setActiveGroupInsert,
        setActiveButtonInsert,
      });
    },
    drop: (item, monitor) => {
      if (item.layoutId === layoutId && monitor.isOver({ shallow: true })) {
        const activePlacement = getActiveDropPlacement(activeDropPlacementRef, item);

        if (activePlacement && activePlacement.kind === 'boundary') {
          onDropButtonToBoundary(item.segmentIndex, item.idIndex!, activePlacement.insertBefore);
        } else if (activePlacement && activePlacement.kind === 'inside') {
          onDropOnGap(item.segmentIndex, item.idIndex!, activePlacement.segmentIndex, activePlacement.gapIndex);
        } else if (getPlacement(monitor) === 'after') {
          onDropButtonToBoundary(item.segmentIndex, item.idIndex!, segmentIndex + 1);
        } else {
          onDropOnGap(item.segmentIndex, item.idIndex!, segmentIndex, 0);
        }
      }
    },
    collect: monitor => ({
      isOver: monitor.isOver({ shallow: true }),
    }),
  });
  const attachRef = useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      drop(node);
    },
    [drop],
  );

  return (
    <div ref={attachRef} className="customBtnGroupedEmptyHitArea">
      <FlowlessDropGap
        segmentIndex={segmentIndex}
        gapIndex={0}
        activeGap={isOver ? { segmentIndex, gapIndex: 0 } : activeGap}
      />
    </div>
  );
}

function getGroupGapIndexFromPoint(blockNode: HTMLElement, clientY: number, idsLength: number) {
  const rowNodes = Array.from(blockNode.querySelectorAll('.customBtnGroupedDragRow'));

  for (let i = 0; i < rowNodes.length; i++) {
    const rect = rowNodes[i]!.getBoundingClientRect();

    if (clientY < rect.top + rect.height / 2) {
      return i;
    }
  }

  return idsLength;
}

export function SegmentBlockDropTarget({
  segment,
  segmentIndex,
  layoutId,
  activeDropPlacementRef,
  isGroupCollapsed,
  setActiveDropPlacement,
  setActiveGap,
  setActiveGroupInsert,
  setActiveButtonInsert,
  onDropOnGap,
  onDropGroupSegment,
  onDropButtonToBoundary,
  children,
}: BlockProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const getHoverPlacement = useCallback(
    (itemType: CustomBtnDragItem['type'], clientOffset: XYCoord | null): HoverSlot | null => {
      if (!ref.current || !clientOffset) {
        return null;
      }

      const rect = ref.current.getBoundingClientRect();
      const hoverY = clientOffset.y - rect.top;

      if (itemType === ITEM_TYPE_GROUP || segment.type !== 'group') {
        return { kind: 'boundary', insertBefore: hoverY <= rect.height / 2 ? segmentIndex : segmentIndex + 1 };
      }

      const headerNode = ref.current.querySelector('.customBtnGroupedGroupHeader');
      const blockNode = ref.current.querySelector('.customBtnGroupedBlock');
      const blockRect = blockNode && blockNode.getBoundingClientRect();
      const headerHeight = headerNode ? headerNode.getBoundingClientRect().height : 44;

      if (blockRect && clientOffset.y > blockRect.bottom) {
        return { kind: 'boundary', insertBefore: segmentIndex + 1 };
      }

      // 空/收起分组没有可见列表体，除顶部小段外都视作拖入组内。
      if (isGroupCollapsed || !segment.ids.length) {
        return hoverY <= Math.min(10, headerHeight / 3)
          ? { kind: 'boundary', insertBefore: segmentIndex }
          : { kind: 'inside', gapIndex: segment.ids.length ? segment.ids.length : 0 };
      }

      if (hoverY <= Math.min(16, headerHeight / 2)) {
        return { kind: 'boundary', insertBefore: segmentIndex };
      }

      return hoverY <= headerHeight
        ? { kind: 'inside', gapIndex: 0 }
        : { kind: 'inside', gapIndex: getGroupGapIndexFromPoint(ref.current, clientOffset.y, segment.ids.length) };
    },
    [segment, segmentIndex, isGroupCollapsed],
  );
  const [{ isOver }, drop] = useDrop<CustomBtnDragItem, void, { isOver: boolean }>({
    accept: [ITEM_TYPE_GROUP, ITEM_TYPE],
    hover: (item, monitor) => {
      if (item.layoutId !== layoutId || !ref.current || !monitor.isOver({ shallow: true })) {
        return;
      }

      const placement = getHoverPlacement(item.type, monitor.getClientOffset());

      if (!placement) {
        return;
      }

      applyActivePlacement({
        placement:
          placement.kind === 'inside'
            ? createInsidePlacement(layoutId, item.type, segmentIndex, placement.gapIndex)
            : createBoundaryPlacement(layoutId, item.type, placement.insertBefore),
        itemType: item.type,
        setActiveDropPlacement,
        setActiveGap,
        setActiveGroupInsert,
        setActiveButtonInsert,
      });
    },
    drop: (item, monitor) => {
      if (monitor.didDrop() || item.layoutId !== layoutId || !monitor.isOver({ shallow: true })) {
        return;
      }

      const activePlacement = getActiveDropPlacement(activeDropPlacementRef, item);
      const placement = activePlacement || getHoverPlacement(item.type, monitor.getClientOffset());

      if (!placement) {
        return;
      }

      if (placement.kind === 'inside') {
        onDropOnGap(
          item.segmentIndex,
          item.idIndex!,
          placement.segmentIndex == null ? segmentIndex : placement.segmentIndex,
          placement.gapIndex,
        );
      } else if (item.type === ITEM_TYPE_GROUP) {
        onDropGroupSegment(item.segmentIndex, placement.insertBefore);
      } else {
        onDropButtonToBoundary(item.segmentIndex, item.idIndex!, placement.insertBefore);
      }
    },
    collect: monitor => ({ isOver: monitor.isOver({ shallow: true }) }),
  });
  const attachRef = useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      drop(node);
    },
    [drop],
  );

  return (
    <div ref={attachRef} className={cx({ isDragOverBlock: isOver })}>
      {children}
    </div>
  );
}
