import { useRef, useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { Dropdown } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import { normalizeLegacyNeutralTextColor } from 'src/utils/controlCommon';
import { DRAG_ACCEPT, DRAG_ITEMS, DRAG_MODE } from '../../config/Drag';
import { DropdownOverlay } from '../../styled';
import { fixedBottomWidgets, putControlByOrder } from '../../util';
import { createTemplateDialog, supportCreateTemplate } from '../../util/createTemplate';
import { deleteSection } from '../../util/data';
import { batchCopyWidgets } from '../../util/data';
import { batchRemoveItems, insertNewLine } from '../../util/drag';
import { getAdvanceSetting, getTitleStyle } from '../../util/setting';
import WidgetStatus from '../components/WidgetStatus';

/** 拖标签页时携带的 item；落点回的是 { rowIndex }（插到第几行） */
interface TabDragItem {
  type?: string;
  widgetType?: number | undefined;
  /** 被拖标签页的 controlId */
  id?: string | undefined;
}

const TabHeaderItemWrap = styled.div`
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  height: 44px;
  line-height: 44px;
  padding: 0 var(--space-4);
  background: var(--color-background-primary);
  .Width16 {
    width: 16px;
  }
  .tabDeleteIcon {
    width: 24px;
    height: 30px;
    line-height: 34px;
    text-align: center;
    cursor: pointer;
  }
  .tabHeaderTitle {
    ${props => props.titleStyle || ''}
    color: ${props => props.titleColor};
  }
`;

const DragItemWrap = styled.div`
  max-width: 200px;
  display: flex;
  border-bottom: 3px solid transparent;
  cursor: grab;
  align-self: stretch;
  position: relative;
  box-sizing: border-box;
  list-style: none;
  transition: all 0.25s ease-in-out;
  transform: translate3d(0, 0, 0);
  margin-left: var(--space-2);
  &:hover,
  &.isOpen {
    border-bottom-color: var(--color-text-placeholder);
  }
  &.isActive {
    border-bottom-color: var(--color-primary);
  }

  .insertPointer {
    position: absolute;
    top: 0;
    height: 100%;
    width: 4px;
    background: var(--color-primary);
    &.left {
      left: -2px;
    }
    &.right {
      right: -2px;
    }
  }
`;

type TabControl = import('src/utils/controlTypes').FormControl;
type TabRows = Parameters<typeof batchRemoveItems>[0];
type TabCopyContext = Parameters<typeof batchCopyWidgets>[0];

type TabHeaderItemProps = Partial<TabCopyContext> & {
  data?: TabControl | undefined;
  styleInfo?: object | undefined;
};

type DragHeaderItemProps = TabHeaderItemProps & {
  data: TabControl;
  widgets: TabRows;
  path: Array<number | undefined>;
  id?: string | undefined;
  isActive?: boolean | undefined;
  isOpen?: boolean | undefined;
  handleClick: (item: TabControl) => void;
};

export function TabHeaderItem(props: TabHeaderItemProps) {
  const { data, styleInfo, setWidgets } = props as TabHeaderItemProps & TabCopyContext & { data: TabControl };
  const [visible, setVisible] = useState(false);
  const isCollapse = _.get(styleInfo, 'info.sectionshow') === '2';
  const { titlestyle = '0000', titlecolor = 'var(--color-text-title)' } = getAdvanceSetting(data);
  const titleStyle = getTitleStyle(titlestyle);
  const resolvedTitleColor = normalizeLegacyNeutralTextColor(titlecolor, 'var(--color-text-title)');

  const renderIcon = () => {
    const showIcon = _.get(styleInfo, 'info.showicon') || '1';
    if (showIcon !== '1') return null;

    if (data.type === 29) {
      return <Icon icon="link_record" className="Font16 mRight8 textTertiary" />;
    }

    if (data.type === 51) {
      return <Icon icon="Worksheet_query" className="Font16 mRight8 textTertiary" />;
    }

    const { iconUrl } = getAdvanceSetting(data, 'icon') || {};
    return iconUrl ? (
      <SvgIcon url={iconUrl} fill="var(--color-text-tertiary)" size={16} className="mRight8 LineHeight16 Width16" />
    ) : (
      <Icon icon="subheader" className="Font16 mRight8 textTertiary" />
    );
  };

  return (
    <TabHeaderItemWrap titleStyle={titleStyle} titleColor={resolvedTitleColor}>
      {renderIcon()}
      <span className="Font15 Bold ellipsis tabHeaderTitle">{data.controlName}</span>
      <WidgetStatus data={data} style={{ lineHeight: '16px' }} />
      {isCollapse && (
        <Dropdown
          trigger={['click']}
          open={visible}
          onOpenChange={visible => setVisible(visible)}
          popupRender={() => (
            <DropdownOverlay>
              <div
                className="dropdownContent"
                onClick={e => {
                  e.stopPropagation();
                  if (fixedBottomWidgets(data)) {
                    batchCopyWidgets(props as TabCopyContext, [data]);
                    setVisible(false);
                  }
                }}
              >
                <div className="item">
                  <Icon icon="copy" />
                  {_l('复制')}
                </div>
              </div>
              {supportCreateTemplate(data) && (
                <div
                  className="dropdownContent"
                  onClick={e => {
                    e.stopPropagation();
                    if (fixedBottomWidgets(data)) {
                      createTemplateDialog({ ...props, templateControls: [data] } as Parameters<typeof createTemplateDialog>[0]);
                      setVisible(false);
                    }
                  }}
                >
                  <div className="item">
                    <Icon icon="borg" />
                    {_l('创建字段模板')}
                  </div>
                </div>
              )}
              <div
                className="dropdownContent"
                onClick={e => {
                  e.stopPropagation();
                  if (fixedBottomWidgets(data)) {
                    if (data.type === 52) {
                      deleteSection({ widgets: props.widgets!, data }, props as TabCopyContext);
                    } else {
                      setWidgets(batchRemoveItems(props.widgets!, [data]));
                    }

                    setVisible(false);
                  }
                }}
              >
                <div className="item delete">
                  <Icon icon="trash" />
                  {_l('删除')}
                </div>
              </div>
            </DropdownOverlay>
          )}
          placement="bottom"
        >
          <div className="tabDeleteIcon">
            <Icon icon="arrow-down" className="textTertiary" />
          </div>
        </Dropdown>
      )}
    </TabHeaderItemWrap>
  );
}

export function DragHeaderItem(props: DragHeaderItemProps) {
  const { data, path, isActive, isOpen, widgets, setWidgets, setActiveWidget, handleClick } = props;
  const [row] = path;
  const $ref = useRef<HTMLDivElement>(null);
  const [pointerDir, setPointerDir] = useState('');

  const [, drag] = useDrag<TabDragItem, { rowIndex?: number }, unknown>({
    type: data.type === 52 ? DRAG_ITEMS.DISPLAY_TAB : DRAG_ITEMS.DISPLAY_LIST_TAB,
    item: {
      type: data.type === 52 ? DRAG_ITEMS.DISPLAY_TAB : DRAG_ITEMS.DISPLAY_LIST_TAB,
      widgetType: data.type,
      id: data.controlId,
    },

    end(_obj, monitor) {
      const dropResult = monitor.getDropResult();
      if (!dropResult) return;
      const { rowIndex } = dropResult;
      if (rowIndex === undefined) return;
      setWidgets!(insertNewLine({ widgets, srcItem: data, srcPath: path as number[], targetIndex: rowIndex }));
      setActiveWidget!(data);
    },
  });

  const [{ isOver }, drop] = useDrop<TabDragItem, { rowIndex?: number }, { isOver: boolean }>({
    accept: DRAG_ACCEPT.tab,
    hover(item, monitor) {
      if (item.id === data.controlId || !$ref.current) return;
      if (monitor.isOver({ shallow: true })) {
        let dir = '';
        // 若拖拽点在左半部则指示线在左
        const { width, left } = $ref.current.getBoundingClientRect();
        const { x } = monitor.getClientOffset()!;
        const marginLeft = 8;
        if (x - left - marginLeft < width / 2) dir = 'left';
        if (x - left - marginLeft >= width / 2) dir = 'right';
        if (pointerDir !== dir) {
          setPointerDir(dir);
        }
      }
    },
    drop(_item, monitor) {
      if (monitor.isOver({ shallow: true })) {
        if (!pointerDir) return undefined;
        const childLength = data.type === 52 ? _.get(putControlByOrder(data.relationControls), 'length') || 1 : 1;
        // 左右插入标签页控件
        return { mode: DRAG_MODE.INSERT_NEW_LINE, rowIndex: pointerDir === 'left' ? row! : row! + childLength };
      }
      return undefined;
    },
    collect(monitor) {
      return { isOver: monitor.isOver({ shallow: true }) };
    },
  });

  drop(drag($ref));

  return (
    <DragItemWrap
      ref={$ref}
      className={cx({ isActive, isOpen })}
      onClick={() => handleClick(data)}
      title={data.controlName}
    >
      <TabHeaderItem {...props} />
      {isOver && pointerDir && <div className={cx('insertPointer', pointerDir)}></div>}
    </DragItemWrap>
  );
}
