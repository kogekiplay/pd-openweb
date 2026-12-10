import { Component, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
// react-dnd v14 删除了 DragSource / DropTarget 装饰器且没有官方替代，
// 这里用 v16 的 hooks 重建了一份语义一致的（含 spec 第三参 component）。
// 为什么走兼容层而不是逐个改写成 hooks，见 src/components/dnd/legacyDecorators.tsx 文件头。
import { DragSource, DropTarget } from 'src/components/dnd/legacyDecorators';
import cx from 'classnames';
import copy from 'src/utils/copyToClipboard';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ClickAway from 'ming-ui/components/ClickAway';
import Textarea from 'ming-ui/components/Textarea';
import ChecklistItem from './checklistItem';
import config from './common/config';
import DragPreview from './common/dragPreview';
import EmptyItem from './common/emptyItem';

const ClickAwayable = ClickAway;
let root: ReturnType<typeof createRoot> | null | undefined;

function getNode(component: ApiPayload) {
  return component && component.getNode ? component.getNode() : null;
}

interface ChecklistOperatorProps {
  data?: ApiPayload;
  isShowOperator?: ApiPayload;
  updateChecklistName?: ApiPayload;
  removeCheckList?: ApiPayload;
  [key: string]: ApiPayload;
}

class ChecklistOperator extends Component<any, any> {
  declare props: Readonly<ChecklistOperatorProps>;

  override componentDidMount() {
    const { isShowOperator } = this.props;
    const clipboardText = this.props.data.name;

    const items = _.map(this.props.data.items, item => {
      return `\n${item.name}`;
    });

    $('.checklistOperator .clipboard')
      .off()
      .on('click', function () {
        copy(clipboardText + items.join(''));
        alert(_l('已复制到剪切板'));
        isShowOperator();
      });
  }

  override render() {
    return (
      <ClickAwayable
        component="ul"
        className="boxShadow5 boderRadAll_3 checklistOperator"
        onClickAway={() => this.props.isShowOperator()}
      >
        <li className="bgColorPrimary" onClick={() => this.props.updateChecklistName()}>
          <Icon icon="edit" />
          {_l('重命名')}
        </li>
        <li className="bgColorPrimary clipboard">
          <Icon icon="task-new-copy" className="Font14" />
          {_l('复制清单')}
          <Tooltip
            title={_l('复制后，在要使用的清单中点击“添加检查项”并粘贴文本，将会自动创建复制的检查项。')}
            placement="bottomLeft"
          >
            <span className="mLeft25">
              <Icon icon="help" />
            </span>
          </Tooltip>
        </li>
        <li className="bgColorPrimary" onClick={() => this.props.removeCheckList()}>
          <Icon icon="trash" />
          {_l('删除清单')}
        </li>
      </ClickAwayable>
    );
  }
}

const checklistSource = {
  beginDrag(props: ApiPayload, _monitor: unknown, component: ApiPayload) {
    const node = getNode(component);
    if (!node) return { index: props.index };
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
    props.checklistBeginDrag(props.data, props.index);
    return {
      index: props.index,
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

    return props.index === monitor.getItem()?.index;
  },

  endDrag(props: ApiPayload) {
    props.checklistDrop();
    clearInterval(config.setInterval);
    if (root) {
      root.unmount();
      root = null;
    }
  },
};
const checklistTarget = {
  hover(props: ApiPayload, monitor: ApiPayload, component: ApiPayload) {
    const dragIndex = monitor.getItem().index;
    const node = getNode(component);
    if (!node) return;
    const hoverBoundingRect = node.getBoundingClientRect();
    const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
    const clientOffset = monitor.getClientOffset();
    const hoverClientY = clientOffset.y - hoverBoundingRect.top;

    if (dragIndex < props.index && hoverClientY < hoverMiddleY) {
      return;
    }

    if (dragIndex > props.index && hoverClientY > hoverMiddleY) {
      return;
    }

    props.checklistHover(props.index);
  },
};
interface ChecklistProps {
  showAddItem: boolean;
  noAuth?: boolean | undefined;
  noDragIndexUpdate?: ApiPayload;
  index: number;
  updateCheckListName?: ApiPayload;
  data?: ApiPayload;
  addItems?: ApiPayload;
  taskFoldStatus?: ApiPayload;
  removeCheckList?: ApiPayload;
  updateTaskFoldStatus?: ApiPayload;
  noDragIndex?: ApiPayload;
  updateItemName?: ApiPayload;
  removeItem?: ApiPayload;
  updateItemStatus?: ApiPayload;
  createTask?: ApiPayload;
  checklistItemBeginDrag?: ApiPayload;
  checklistItemHover?: ApiPayload;
  checklistItemDrop?: ApiPayload;
  [key: string]: ApiPayload;
}

interface ChecklistState {
  isEditName: boolean;
  isShowOperator: boolean;
  checklistAdd: boolean;
  [key: string]: ApiPayload;
}

let Checklist: any = class Checklist extends Component<any, any> {
  declare props: Readonly<ChecklistProps>;
  declare state: Readonly<ChecklistState>;
  declare node: HTMLDivElement | null;

  constructor(props: Checklist['props']) {
    super(props);
    this.state = {
      isEditName: false,
      isShowOperator: false,
      checklistAdd: props.showAddItem,
    };
  }
  /**
   * 修改名称
   */

  setNode = (node: ApiPayload) => {
    this.node = node;
  };

  getNode = () => this.node;

  editName() {
    if (!this.props.noAuth) {
      this.setState({
        isEditName: true,
      });
      this.props.noDragIndexUpdate(this.props.index);
    }
  }
  /**
   * 修改清单名称
   * @param  {object} evt
   */

  checklistNameUpdate(evt: ApiPayload) {
    if (evt.keyCode === 13 || evt.type === 'blur') {
      if (evt.keyCode === 13) {
        evt.preventDefault();
      }

      const name = evt.currentTarget.value.trim();
      this.setState({
        isEditName: false,
      });
      this.props.noDragIndexUpdate(-1);

      if (name) {
        this.props.updateCheckListName(this.props.data.checkListId, name);
      }
    }
  }
  /**
   * 添加检查项
   * @param  {object} evt
   */

  checklistAdd(evt: ApiPayload) {
    if (evt.keyCode === 13 || evt.type === 'blur') {
      if (evt.keyCode === 13) {
        evt.preventDefault();
      }

      const name = evt.currentTarget.value.trim();

      if (name) {
        this.props.noDragIndexUpdate(-1);
        this.props.addItems(this.props.data.checkListId, name);

        if (evt.keyCode === 13) {
          $(evt.currentTarget).val('').focus();
        } else {
          this.setState({
            checklistAdd: false,
          });
        }
      } else {
        this.props.noDragIndexUpdate(-1);
        this.setState({
          checklistAdd: false,
        });
      }
    }
  }

  override render() {
    const { data, connectDragSource, connectDropTarget } = this.props;
    const items = data.items || [];
    const sum = items.length;

    const completedSum = _.filter(items, item => item.status).length;

    const percent = (Math.floor((completedSum / sum) * 100) || 0) + '%';

    const isHidden = _.includes(this.props.taskFoldStatus, data.checkListId);

    if (data === 'blank') {
      return (
        <div
          ref={this.setNode}
          style={{
            height: config.height + 'px',
            backgroundColor: 'var(--color-border-secondary)',
            marginTop: '10px',
            borderRadius: '5px',
          }}
        />
      );
    }

    const checklist = () => {
      return (
        <div className="taskChecklist">
          <div className="taskChecklistHead">
            <Icon icon="list" />
            <div
              className={cx('taskChecklistName Font14', {
                Hidden: this.state.isEditName,
              })}
            >
              <span onClick={() => this.editName()}>{data.name}</span>
              <span className="taskChecklistCount Font14">
                {completedSum}/{sum}
              </span>
            </div>
            {this.state.isEditName ? (
              <Textarea
                minHeight={20}
                maxLength={100}
                defaultValue={data.name}
                isSelect
                spellCheck={false}
                onKeyDown={evt => this.checklistNameUpdate(evt)}
                onBlur={evt => this.checklistNameUpdate(evt)}
              />
            ) : undefined}
            {this.props.noAuth ? undefined : (
              <Icon
                icon="moreop"
                className={cx('pointer colorPrimary', {
                  Hidden: this.state.isEditName,
                })}
                onClick={() => this.setState({ isShowOperator: true })}
              />
            )}
            {this.state.isShowOperator ? (
              <ChecklistOperator
                updateChecklistName={() => {
                  this.setState({
                    isEditName: true,
                    isShowOperator: false,
                  });
                  this.props.noDragIndexUpdate(this.props.index);
                }}
                isShowOperator={() =>
                  this.setState({
                    isShowOperator: false,
                  })
                }
                data={data}
                removeCheckList={() => {
                  this.setState({
                    isShowOperator: false,
                  });
                  this.props.removeCheckList(data.checkListId);
                }}
              />
            ) : undefined}
            <Tooltip title={isHidden ? _l('展开') : _l('收起')}>
              <span className="taskDetailFold">
                <Icon
                  icon={isHidden ? 'arrow-down-border' : 'arrow-up-border'}
                  className="pointer colorPrimary"
                  onClick={() => this.props.updateTaskFoldStatus(data.checkListId)}
                />
              </span>
            </Tooltip>
          </div>

          {!isHidden ? (
            <Fragment>
              <div className="taskChecklistPercent mTop15">
                <span className="taskChecklistPercentNum">{percent}</span>
                <div className="percentBox">
                  <div
                    className="percentSize"
                    style={{
                      width: percent,
                    }}
                  />
                </div>
              </div>

              <div className="taskChecklistItems">
                {items.length ? (
                  items.map((item: ApiPayload, i: number) => (
                    <ChecklistItem
                      key={i}
                      index={i}
                      data={item}
                      topIndex={this.props.index}
                      noDragIndex={this.props.noDragIndex}
                      noAuth={this.props.noAuth}
                      updateItemName={this.props.updateItemName}
                      removeItem={this.props.removeItem}
                      updateItemStatus={this.props.updateItemStatus}
                      createTask={this.props.createTask}
                      noDragIndexUpdate={this.props.noDragIndexUpdate}
                      checklistItemBeginDrag={this.props.checklistItemBeginDrag}
                      checklistItemHover={this.props.checklistItemHover}
                      checklistItemDrop={this.props.checklistItemDrop}
                    />
                  ))
                ) : (
                  <EmptyItem index={0} topIndex={this.props.index} checklistItemHover={this.props.checklistItemHover} />
                )}
              </div>

              {this.state.checklistAdd && (
                <div className="taskChecklistAdd flexRow bgColorPrimaryTransparent">
                  <span className="icon-task-status-no checklistItemStatus Font15" />
                  <Textarea
                    className="bgColorPrimaryTransparent flex"
                    minHeight={20}
                    isFocus
                    onKeyDown={evt => this.checklistAdd(evt)}
                    onBlur={evt => this.checklistAdd(evt)}
                  />
                </div>
              )}

              {!this.props.noAuth && items.length < 100 && (
                <span
                  className={cx('taskChecklistItemAdd colorPrimary pointer', {
                    Hidden: this.state.checklistAdd,
                  })}
                  onClick={() => {
                    this.setState({
                      checklistAdd: true,
                    });
                    this.props.noDragIndexUpdate(this.props.index);
                  }}
                >
                  <Icon icon="plus" />
                  {_l('一个检查项')}
                </span>
              )}
            </Fragment>
          ) : null}
        </div>
      );
    };

    return (
      <div ref={this.setNode}>
        {this.props.noDragIndex === this.props.index || this.props.noAuth
          ? checklist()
          : connectDragSource(connectDropTarget(checklist()))}
      </div>
    );
  }
};
Checklist = DragSource(config.CHECKLIST, checklistSource, (connect, monitor) => ({
  connectDragSource: connect.dragSource(),
  isDragging: monitor.isDragging(),
}))(
  DropTarget(config.CHECKLIST, checklistTarget, (connect, monitor) => ({
    connectDropTarget: connect.dropTarget(),
    isOver: monitor.isOver(),
    canDrop: monitor.canDrop(),
  }))(Checklist),
);
export default Checklist;
