import { useDrop } from 'react-dnd';
import cx from 'classnames';
import { get } from 'lodash';
import { Icon } from 'ming-ui';
import { ITEM_TYPE } from '../config';
import { AddRecord } from '../styled';

interface HierarchyDragItem {
  path: string[];
  [key: string]: unknown;
}

export default function LeftBoundary(props: {
  becomeTopLevelRecord: (data: HierarchyDragItem) => void;
  showAdd?: boolean | undefined;
  onClick?: (() => void) | undefined;
}) {
  const { becomeTopLevelRecord, showAdd, onClick } = props;

  const [{ isOver, canDrop }, drop] = useDrop<HierarchyDragItem, void, { isOver: boolean; canDrop: boolean }>({
    accept: ITEM_TYPE.ITEM,
    canDrop(_, monitor) {
      const data = monitor.getItem();
      const $wrap = document.querySelector('.hierarchyViewWrap');
      return (get(data, 'path') || []).length > 1 && $wrap!.scrollLeft === 0;
    },
    drop(_item, monitor) {
      const data = monitor.getItem();
      if (!data) return;
      if (data.path.length > 1) {
        becomeTopLevelRecord(data);
      }
    },
    collect(monitor) {
      return { isOver: monitor.isOver(), canDrop: monitor.canDrop() };
    },
  });

  return (
    <div ref={el => { drop(el); }} className={cx('hierarchyViewLeftBoundary pointer', { isOver: isOver && canDrop })}>
      {showAdd && (
        <AddRecord size={30} onClick={onClick}>
          <Icon icon="add" />
        </AddRecord>
      )}
    </div>
  );
}
