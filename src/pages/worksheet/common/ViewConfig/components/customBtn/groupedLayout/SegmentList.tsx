import { Fragment } from 'react';
import cx from 'classnames';
import { DraggableBtnRow } from './ActionRow';
import { DropGap, EmptyGroupDropTarget } from './dropTargets';
import type { ActiveGap, DropPlacement, DropPlacementRef } from './dropPlacementTypes';

type Action = {
  btnId?: string;
  writeObject?: number;
  writeType?: number;
  clickType?: number;
};
type SegmentListProps = {
  segmentIndex: number;
  segment: { type: string; ids: string[] };
  layoutId: string;
  activeDropPlacementRef: DropPlacementRef;
  btnById: Record<string, Action | undefined>;
  editBtn: (button: Action) => void;
  deleteBtn: (button: Action) => void;
  handleCopy: (button: Action) => void;
  toggleEnable: (button: Action) => void;
  isListOption?: boolean | undefined;
  activeGap: ActiveGap | null;
  onDropOnGap: (fromSegment: number, fromIndex: number, toSegment: number, toIndex: number) => void;
  onDropButtonToBoundary: (fromSegment: number, fromIndex: number, insertBefore: number) => void;
  setActiveDropPlacement: (placement: DropPlacement | null) => void;
  setActiveGap: (gap: ActiveGap | null) => void;
  setActiveGroupInsert: (insertBefore: number | null) => void;
  setActiveButtonInsert: (insertBefore: number | null) => void;
  openMoreKey: string | null;
  setOpenMoreKey: React.Dispatch<React.SetStateAction<string | null>>;
};

export default function SegmentList({
  segmentIndex,
  segment,
  layoutId,
  activeDropPlacementRef,
  btnById,
  editBtn,
  deleteBtn,
  handleCopy,
  toggleEnable,
  isListOption,
  activeGap,
  onDropOnGap,
  onDropButtonToBoundary,
  setActiveDropPlacement,
  setActiveGap,
  setActiveGroupInsert,
  setActiveButtonInsert,
  openMoreKey,
  setOpenMoreKey,
}: SegmentListProps) {
  const { ids } = segment;
  const isEmpty = !(ids && ids.length);

  if (isEmpty) {
    return (
      <div
        className={cx('customBtnGroupedSegment', 'customBtnGroupedSegmentEmptyExpanded', {
          isGroupBody: segment.type === 'group',
        })}
      >
        <EmptyGroupDropTarget
          segmentIndex={segmentIndex}
          layoutId={layoutId}
          activeDropPlacementRef={activeDropPlacementRef}
          onDropOnGap={onDropOnGap}
          onDropButtonToBoundary={onDropButtonToBoundary}
          setActiveDropPlacement={setActiveDropPlacement}
          setActiveGap={setActiveGap}
          setActiveGroupInsert={setActiveGroupInsert}
          setActiveButtonInsert={setActiveButtonInsert}
          activeGap={activeGap}
        />
      </div>
    );
  }

  return (
    <div className={cx('customBtnGroupedSegment', { isGroupBody: segment.type === 'group' })}>
      {ids.map((id, ii) => {
        const btn = btnById[id];

        if (!btn) {
          return null;
        }

        const disable = (btn.writeObject === 2 || btn.writeType === 2) && btn.clickType === 3 && isListOption;
        return (
          <Fragment key={id}>
            <DropGap segmentIndex={segmentIndex} gapIndex={ii} activeGap={activeGap} />
            <DraggableBtnRow
              btn={btn}
              segmentIndex={segmentIndex}
              idIndex={ii}
              layoutId={layoutId}
              editBtn={editBtn}
              deleteBtn={deleteBtn}
              handleCopy={handleCopy}
              toggleEnable={toggleEnable}
              disable={disable}
              openMoreKey={openMoreKey}
              setOpenMoreKey={setOpenMoreKey}
            />
          </Fragment>
        );
      })}
      <DropGap segmentIndex={segmentIndex} gapIndex={ids.length} activeGap={activeGap} />
    </div>
  );
}
