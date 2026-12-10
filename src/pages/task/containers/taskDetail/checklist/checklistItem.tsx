import { Component } from 'react';
import { createRoot } from 'react-dom/client';
// react-dnd v14 删除了 DragSource / DropTarget 装饰器且没有官方替代，
// 这里用 v16 的 hooks 重建了一份语义一致的（含 spec 第三参 component）。
// 为什么走兼容层而不是逐个改写成 hooks，见 src/components/dnd/legacyDecorators.tsx 文件头。
import { DragSource, DropTarget } from 'src/components/dnd/legacyDecorators';
import cx from 'classnames';
import ClickAway from 'ming-ui/components/ClickAway';
import Textarea from 'ming-ui/components/Textarea';
import config from './common/config';
import DragPreview from './common/dragPreview';
import { Icon } from 'ming-ui';

const ClickAwayable = ClickAway;
let root: ReturnType<typeof createRoot> | undefined;

function getNode(component: ApiPayload) {
  return component && component.getNode ? component.getNode() : null;
}

export interface ChecklistOperatorProps {
  isShowOperator: () => void;
  createTask: () => void;
  removeItem: () => void;
}

class ChecklistOperator extends Component<ChecklistOperatorProps, any> {
  override render() {
    return (
      <ClickAwayable
        component="ul"
        className="boxShadow5 boderRadAll_3 checklistOperator"
        onClickAway={() => this.props.isShowOperator()}
      >
        <li className="bgColorPrimary" onClick={() => this.props.createTask()}>
          <Icon icon="task-card" />
          {_l('转为任务')}
        </li>
        <li className="bgColorPrimary" onClick={() => this.props.removeItem()}>
          <Icon icon="trash" />
          {_l('删除')}
        </li>
      </ClickAwayable>
    );
  }
}

const cardSource = {
  beginDrag(props: ApiPayload, _monitor: unknown, component: ApiPayload) {
    const node = getNode(component);

    if (!node) return {};

    const preview = node.outerHTML;
    const componentRect = node.getBoundingClientRect();
    const outerWidth = $(node).outerWidth();
    config.height = $(node).outerHeight()!;
    config.offset = {
      x: config.mouseOffset.left - componentRect.left,
      y: config.mouseOffset.top - componentRect.top,
    };
    root = createRoot($('.taskDetailDragPreviewBox:last')[0]!);
    root.render(<DragPreview preview={preview} width={outerWidth} />);
    props.checklistItemBeginDrag(props.data, props.index, props.topIndex);
    return {
      index: props.index,
      topIndex: props.topIndex,
    };
  },

  /**
   * react-dnd 的 DragSourceSpec.isDragging 是【谓词】：(props, monitor) => boolean，
   * 用于覆盖「这一项是否正在被拖拽」的判定。此前这里被当成 mousemove 钩子用
   * （每帧移动预览 DOM + 重设自动滚动定时器）且不返回任何值，等于把判定覆盖成 undefined。
   * 旧的 react-dnd@2 不带类型定义，所以这个误用一直没暴露；
   * 而它之所以没造成可见故障，是因为 collect 收集出的 isDragging prop 在 render 里无人消费。
   * 现保留副作用位置不变（挪到 DropTarget.hover 会让光标离开放置目标时预览冻住），
   * 补上正确的返回值。
   * checklistItem 的 index 在不同清单组间会碰撞，故 beginDrag 一并返回 topIndex、双条件比较。
   * 注：文档禁止在本方法内调用 monitor.isDragging()，这里用 getItem() 比较身份。
   */
  isDragging(props: ApiPayload, monitor: ApiPayload) {
    const preview = $('.taskDetailDragPreview:last')[0];
    const clientOffset = monitor.getClientOffset();

    if (preview && clientOffset) {
      preview.style.left = clientOffset.x - config.offset.x + 'px';
      preview.style.top = clientOffset.y - config.offset.y + 'px'; // 处理滚动条滚动

      clearInterval(config.setInterval);
      (config as Omit<typeof config, 'setInterval'> & { setInterval: string | ReturnType<typeof setInterval> }).setInterval = setInterval(() => {
        const scrollEl = $('.taskDetailScroll .scroll-viewport');
        const scroll = scrollEl.scrollTop();
        const top = clientOffset.y - config.offset.y;

        if (top <= 180) {
          scrollEl.scrollTop(scroll! - 100);
        } else if ($(window).height()! - top - config.height <= 90) {
          scrollEl.scrollTop(scroll! + 100);
        }
      }, 200);
    }

    const item = monitor.getItem();

    return props.index === item?.index && props.topIndex === item?.topIndex;
  },

  endDrag(props: ApiPayload) {
    props.checklistItemDrop();
    clearInterval(config.setInterval);
    if (root) {
      root.unmount();
      root = undefined;
    }
  },
};
const cardTarget = {
  hover(props: ApiPayload, monitor: ApiPayload, component: ApiPayload) {
    const dragIndex = monitor.getItem().index;
    const hoverBoundingRect = getNode(component).getBoundingClientRect();
    const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
    const clientOffset = monitor.getClientOffset();
    const hoverClientY = clientOffset.y - hoverBoundingRect.top;

    if (dragIndex < props.index && hoverClientY < hoverMiddleY) {
      return;
    }

    if (dragIndex > props.index && hoverClientY > hoverMiddleY) {
      return;
    }

    props.checklistItemHover(props.index, props.topIndex);
  },
};
interface ChecklistItemProps {
  noAuth?: boolean | undefined;
  updateItemStatus?: ApiPayload;
  data?: ApiPayload;
  noDragIndexUpdate?: ApiPayload;
  topIndex?: number | undefined;
  updateItemName?: ApiPayload;
  createTask?: ApiPayload;
  removeItem?: ApiPayload;
  noDragIndex?: ApiPayload;
  [key: string]: ApiPayload;
}

interface ChecklistItemState {
  isShowOperator: boolean;
  isEditName: boolean;
  [key: string]: ApiPayload;
}

let ChecklistItem: any = class ChecklistItem extends Component<any, any> {
  declare props: Readonly<ChecklistItemProps>;
  declare state: Readonly<ChecklistItemState>;
  declare node: HTMLDivElement | null;

  constructor(props: ChecklistItem['props']) {
    super(props);
    this.state = {
      isEditName: false,
      isShowOperator: false,
    };
  }
  /**
   * 修改检查项状态
   */

  setNode = (node: ApiPayload) => {
    this.node = node;
  };

  getNode = () => this.node;

  updateItemStatus() {
    if (!this.props.noAuth) {
      this.props.updateItemStatus(this.props.data.itemId, !this.props.data.status);
    }
  }
  /**
   * 修改名称
   */

  editName(evt: ApiPayload) {
    evt.nativeEvent.stopImmediatePropagation();

    if (!this.props.noAuth) {
      this.setState({
        isEditName: true,
      });
      this.props.noDragIndexUpdate(this.props.topIndex);
    }
  }
  /**
   * 修改检查项名称
   * @param  {object} evt
   */

  checklistNameUpdate(evt: ApiPayload) {
    if (evt.keyCode === 13 || evt.type === 'blur') {
      if (evt.keyCode === 13) {
        evt.preventDefault();
      }

      const name = (evt.currentTarget.value || '').trim();
      this.setState({
        isEditName: false,
      });
      this.props.noDragIndexUpdate(-1);

      if (name) {
        this.props.updateItemName(this.props.data.itemId, name);
      }
    }
  }

  override render() {
    const { data, connectDragSource, connectDropTarget } = this.props;

    if (data.type === 'blank') {
      return (
        <div
          ref={this.setNode}
          style={{
            height: config.height + 'px',
            backgroundColor: 'var(--color-border-secondary)',
            marginTop: '6px',
          }}
        />
      );
    }

    const checklistItem = () => {
      return (
        <div
          className={cx(
            'taskChecklistItem flexRow pointer',
            {
              itemActive: this.state.isShowOperator,
            },
            {
              itemActiveBG: this.state.isEditName,
            },
          )}
        >
          <span
            className={cx('checklistItemStatus Font18', data.status ? 'icon-ok' : 'icon-check_box')}
            onClick={() => this.updateItemStatus()}
          />

          {this.state.isEditName ? (
            <Textarea
              className="flex Font13"
              minHeight={20}
              maxLength={512}
              isSelect
              defaultValue={data.name}
              spellCheck={false}
              onKeyDown={evt => this.checklistNameUpdate(evt)}
              onBlur={evt => this.checklistNameUpdate(evt)}
            />
          ) : (
            <span
              className={cx('flex Font13 checklistItemName', {
                checklistItemCompleted: data.status,
              })}
              onClick={evt => this.editName(evt)}
            >
              {data.name.length > 100 ? data.name.slice(0, 99) + '...' : data.name}
            </span>
          )}

          {this.props.noAuth ? undefined : (
            <Icon icon="moreop" className="colorPrimary" onClick={() => this.setState({ isShowOperator: true })} />
          )}

          {this.state.isShowOperator ? (
            <ChecklistOperator
              isShowOperator={() =>
                this.setState({
                  isShowOperator: false,
                })
              }
              createTask={() => {
                this.setState({
                  isShowOperator: false,
                });
                this.props.createTask(data.itemId, data.name);
              }}
              removeItem={() => {
                this.setState({
                  isShowOperator: false,
                });
                this.props.removeItem(data.itemId);
              }}
            />
          ) : undefined}
        </div>
      );
    };

    return (
      <div ref={this.setNode}>
        {this.props.noDragIndex === this.props.topIndex || this.props.noAuth
          ? checklistItem()
          : connectDragSource(connectDropTarget(checklistItem()))}
      </div>
    );
  }
};
ChecklistItem = DragSource(config.CHECKLIST_ITEM, cardSource, (connect, monitor) => ({
  connectDragSource: connect.dragSource(),
  isDragging: monitor.isDragging(),
}))(
  DropTarget(config.CHECKLIST_ITEM, cardTarget, (connect, monitor) => ({
    connectDropTarget: connect.dropTarget(),
    isOver: monitor.isOver(),
    canDrop: monitor.canDrop(),
  }))(ChecklistItem),
);
export default ChecklistItem;
