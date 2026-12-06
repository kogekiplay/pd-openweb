import { Component } from 'react';
import type { ComponentType, ReactElement } from 'react';
import type { DropTargetMonitor } from 'react-dnd';
// react-dnd v14 删除了 DragSource / DropTarget 装饰器且没有官方替代，
// 这里用 v16 的 hooks 重建了一份语义一致的（含 spec 第三参 component）。
// 为什么走兼容层而不是逐个改写成 hooks，见 src/components/dnd/legacyDecorators.tsx 文件头。
import { DropTarget } from 'src/components/dnd/legacyDecorators';
import cx from 'classnames';
import config from '../../config/config';
import TimeBars from '../timeBars/timeBars';
import './taskTimeBar.less';

type DropTargetRenderer = (element: ReactElement) => ReactElement;
export interface TaskTimeBarAccount {
  account: { accountId: string; hidden?: boolean | undefined };
  taskTimeBars: ({ taskId: string; [key: string]: unknown }[])[];
}

interface TaskTimeBarProps {
  item: TaskTimeBarAccount;
  index: number;
  dragHoverIndex: number;
  ganttDragHover: (index: number) => void;
  updateUserStatus: (accountId: string) => void;
  connectDropTarget?: DropTargetRenderer | undefined;
  [key: string]: unknown;
}

const ganttTarget = {
  hover(props: TaskTimeBarProps, monitor: DropTargetMonitor<{ index: number }>) {
    // 触发拖拽单侧的时候也触发了拖拽整个的bug
    if (config.isSingleDrag) {
      return;
    }

    const dragIndex = monitor.getItem().index;

    if (dragIndex !== props.index && props.dragHoverIndex !== props.index) {
      props.ganttDragHover(props.index);
    } else if (dragIndex === props.index && props.dragHoverIndex !== -1) {
      props.ganttDragHover(-1);
    }
  },
};
let TaskTimeBar: ComponentType<TaskTimeBarProps> = class TaskTimeBar extends Component<TaskTimeBarProps> {
  override render() {
    const { item, connectDropTarget } = this.props;
    return connectDropTarget!(
      <div
        className={cx('taskTimeBars', {
          taskTimeBarsHover: this.props.dragHoverIndex === this.props.index,
        })}
        style={{
          height: item.taskTimeBars.length * 26,
        }}
      >
        {item.taskTimeBars.map((timeBars, row) =>
          timeBars.map((data, col) => {
            return <TimeBars data={data} row={row} col={col} key={data.taskId} {...this.props} />;
          }),
        )}

        {!config.folderId && item.account.hidden ? (
          <div className="taskTimeBarsHidden" onClick={() => this.props.updateUserStatus(item.account.accountId)} />
        ) : undefined}
      </div>,
    );
  }
};
TaskTimeBar = DropTarget(config.DRAG_GANTT, ganttTarget, (connect: { dropTarget: () => DropTargetRenderer }, monitor: DropTargetMonitor) => ({
  connectDropTarget: connect.dropTarget(),
  isOver: monitor.isOver(),
  canDrop: monitor.canDrop(),
}))(TaskTimeBar);
export default TaskTimeBar;
