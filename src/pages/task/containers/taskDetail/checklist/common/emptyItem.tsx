import { Component } from 'react';
import type { ComponentType, ReactElement } from 'react';
import type { DropTargetMonitor } from 'react-dnd';
// react-dnd v14 删除了 DragSource / DropTarget 装饰器且没有官方替代，
// 这里用 v16 的 hooks 重建了一份语义一致的（含 spec 第三参 component）。
// 为什么走兼容层而不是逐个改写成 hooks，见 src/components/dnd/legacyDecorators.tsx 文件头。
import { DropTarget } from 'src/components/dnd/legacyDecorators';
import PropTypes from 'prop-types';
import config from './config';

type DropTargetRenderer = (element: ReactElement) => ReactElement;
interface EmptyItemProps {
  index: number;
  topIndex: number;
  checklistItemHover: (index: number, topIndex: number) => void;
  connectDropTarget?: DropTargetRenderer | undefined;
}

const cardTarget = {
  hover(props: EmptyItemProps, monitor: DropTargetMonitor) {
    if (
      !monitor.isOver({
        shallow: true,
      })
    ) {
      props.checklistItemHover(props.index, props.topIndex);
    }
  },
};
let EmptyItem: ComponentType<EmptyItemProps> = class EmptyItem extends Component<EmptyItemProps> {
  static override propTypes = {
    connectDropTarget: PropTypes.func.isRequired,
    index: PropTypes.number.isRequired,
    topIndex: PropTypes.number.isRequired,
    // 上一级的index
    checklistItemHover: PropTypes.func.isRequired,
  };

  constructor(props: EmptyItemProps) {
    super(props);
  }

  override render() {
    return this.props.connectDropTarget!(<div className="emptyItem" />);
  }
};
EmptyItem = DropTarget(config.CHECKLIST_ITEM, cardTarget, (connect: { dropTarget: () => DropTargetRenderer }, monitor: DropTargetMonitor) => ({
  connectDropTarget: connect.dropTarget(),
  isOver: monitor.isOver(),
  canDrop: monitor.canDrop(),
}))(EmptyItem);
export default EmptyItem;
