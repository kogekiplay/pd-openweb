import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, MouseEvent, SetStateAction } from 'react';
import { useDrag } from 'react-dnd';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { Dropdown, Menu } from 'antd';
import cx from 'classnames';
import { Dialog, Icon } from 'ming-ui';
import { getNextOpenMoreKey, ITEM_TYPE_GROUP } from './constants';
import { renderCustomBtnStyleIcon } from './icon';

const confirm = Dialog.confirm;

interface GroupHeaderProps {
  segmentIndex: number;
  layoutId: string;
  name: string;
  icon?: string | undefined;
  iconUrl?: string | undefined;
  iconColor?: string | undefined;
  collapsed: boolean;
  listExpanded?: boolean;
  onToggleCollapsed: () => void;
  onRename: (name: string) => void;
  onRemoveGroup: () => void;
  onEditFromMenu: () => void;
  moreKey: string;
  openMoreKey: string | null;
  setOpenMoreKey: Dispatch<SetStateAction<string | null>>;
}

export default function GroupHeader({
  segmentIndex,
  layoutId,
  name,
  icon,
  iconUrl,
  iconColor,
  collapsed,
  listExpanded = false,
  onToggleCollapsed,
  onRename,
  onRemoveGroup,
  onEditFromMenu,
  moreKey,
  openMoreKey,
  setOpenMoreKey,
}: GroupHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(name);
  /** 挂载点是下面的 <div ref={attachHeaderRef} className="customBtnGroupedGroupHeader …">。 */
  const headerRef = useRef<HTMLDivElement | null>(null);
  const titleToggleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [{ isDragging }, drag, dragPreview] = useDrag({
    type: ITEM_TYPE_GROUP,
    // v11 的 begin 只有副作用、不返回值，v16 里等价物是函数形式的 item：
    // 同样在拖拽开始时调用，返回值即拖拽 item，所以把原来的对象原样 return 回去。
    item: () => {
      const el = headerRef.current;
      // 该 class 的渲染点：index.tsx:176 `<div className={cx('customBtnGroupedBlock', …)}>`
      // ⇒ 命中元素必然是 HTMLDivElement，故这里给出类型实参（closest 默认返回 Element，没有 offsetWidth）。
      const block = el?.closest<HTMLDivElement>('.customBtnGroupedBlock');
      const w = block?.offsetWidth || el?.offsetWidth || 320;
      const headerH = el?.offsetHeight || 44;
      window.MD_DRAG_ITEM = {
        width: w,
        height: headerH + 12,
      };

      return { type: ITEM_TYPE_GROUP, segmentIndex, layoutId };
    },
    collect: monitor => ({ isDragging: monitor.isDragging() }),
    end: () => {
      window.MD_DRAG_ITEM = undefined;
    },
  });
  const attachHeaderRef = useCallback(
    (node: HTMLDivElement | null) => {
      headerRef.current = node;
      drag(node);
    },
    [drag],
  );

  useEffect(() => {
    dragPreview(getEmptyImage());
  }, [dragPreview]);

  useEffect(() => {
    return () => {
      if (titleToggleTimerRef.current) {
        clearTimeout(titleToggleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setDraftName(name);
  }, [name]);

  const handleDropdownVisibleChange = (visible: boolean) => {
    setOpenMoreKey((prev: string | null) => getNextOpenMoreKey(prev, visible, moreKey));
  };

  const moreMenu = (
    <Menu className="customBtnGroupedGroupDropdownMenu" onClick={() => setOpenMoreKey(null)}>
      <Menu.Item key="edit" className="customBtnGroupedGroupMenuItem" onClick={onEditFromMenu}>
        <Icon icon="edit" className="Font16 mRight8 textSecondary" />
        {_l('编辑')}
      </Menu.Item>
      <Menu.Item
        key="del"
        danger
        className="customBtnGroupedGroupMenuItem customBtnGroupedGroupMenuItemDanger"
        onClick={() => {
          confirm({
            title: _l('确认删除分组？'),
            description: _l('此操作不会删除分组下的自定义动作，将移至列表末尾'),
            buttonType: 'danger',
            okText: _l('确认'),
            cancelText: _l('取消'),
            onOk: () => onRemoveGroup(),
          });
        }}
      >
        <Icon icon="trash" className="Font16 mRight8" />
        {_l('删除')}
      </Menu.Item>
    </Menu>
  );

  const handleHeaderClick = (e: MouseEvent<HTMLDivElement> & { target: Element }) => {
    if (
      editing ||
      e.target.closest('.customBtnGroupedGroupMore') ||
      e.target.closest('.customBtnGroupedGroupCaret') ||
      e.target.closest('.customBtnGroupedGroupTitleInput') ||
      e.target.closest('.ant-dropdown') ||
      e.target.closest('.customBtnGroupedGroupTitle')
    ) {
      return;
    }

    onToggleCollapsed();
  };

  const handleTitleClick = (e: MouseEvent<HTMLSpanElement>) => {
    e.stopPropagation();

    if (editing) {
      return;
    }

    if (titleToggleTimerRef.current) {
      clearTimeout(titleToggleTimerRef.current);
    }

    titleToggleTimerRef.current = setTimeout(() => {
      titleToggleTimerRef.current = null;
      onToggleCollapsed();
    }, 280);
  };

  const handleTitleDoubleClick = (e: MouseEvent<HTMLSpanElement>) => {
    e.stopPropagation();

    if (titleToggleTimerRef.current) {
      clearTimeout(titleToggleTimerRef.current);
      titleToggleTimerRef.current = null;
    }

    setEditing(true);
  };

  return (
    (<div
      ref={attachHeaderRef}
      className={cx('customBtnGroupedGroupHeader flexRow alignItemsCenter', {
        isDragging,
        customBtnGroupedGroupHeaderExpanded: listExpanded,
      })}
      style={{ opacity: isDragging ? 0 : 1 }}
      onClick={handleHeaderClick}
    >
      <span className="customBtnGroupedGroupIconSlot InlineFlex alignItemsCenter justifyContentCenter">
        {renderCustomBtnStyleIcon(icon || 'adds', iconUrl, iconColor)}
      </span>
      {editing ? (
        <input
          name="groupedLayoutGroupHeader"
          autoComplete="off"
          className="flex customBtnGroupedGroupTitleInput"
          value={draftName}
          autoFocus
          onChange={e => setDraftName(e.target.value)}
          onBlur={() => {
            setEditing(false);
            onRename(draftName.trim() || _l('分组'));
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
      ) : (
        <span
          className="flex Font13 textPrimary overflow_ellipsis Hand customBtnGroupedGroupTitle"
          title={name}
          onClick={handleTitleClick}
          onDoubleClick={handleTitleDoubleClick}
        >
          {name}
        </span>
      )}
      <Dropdown
        popupRender={() => moreMenu}
        trigger={['click']}
        placement="bottomRight"
        align={{ overflow: { adjustX: true, adjustY: true } }}
        getPopupContainer={() => document.body}
        open={openMoreKey === moreKey}
        onOpenChange={handleDropdownVisibleChange}
      >
        <span
          className="customBtnGroupedGroupMore Hand InlineFlex alignItemsCenter justifyContentCenter"
          onClick={e => e.stopPropagation()}
          onMouseDown={e => e.stopPropagation()}
        >
          <Icon icon="more_horiz" className="Font18 colorPrimary" />
        </span>
      </Dropdown>
      <span
        className="customBtnGroupedGroupCaret Hand InlineFlex alignItemsCenter justifyContentCenter"
        onClick={e => {
          e.stopPropagation();
          onToggleCollapsed();
        }}
        onMouseDown={e => e.stopPropagation()}
      >
        <Icon
          icon={collapsed ? 'arrow-up' : 'arrow-down'}
          className="Font14 textTertiary customBtnGroupedGroupCaretIcon"
        />
      </span>
    </div>)
  );
}
