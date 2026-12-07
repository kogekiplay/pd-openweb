import { useEffect } from 'react';
import { useRef } from 'react';
import { useDragLayer } from 'react-dnd';
import cx from 'classnames';
import { isEmpty } from 'lodash';
import styled from 'styled-components';
import { DRAG_ITEMS } from '../config/Drag';
import { DEFAULT_CONFIG } from '../config/widget';
import { Icon } from 'ming-ui';

const ItemLayer = styled.div`
  position: fixed;
  pointer-events: none;
  z-index: 100;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  .itemLayer {
    width: 160px;
    line-height: 40px;
    padding-left: 10px;
    padding-right: var(--space-1);
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    box-shadow: var(--shadow-lg);
    opacity: 0;
    &.isDragging {
      opacity: 1;
    }
    .content {
      display: flex;
      align-items: center;
      i {
        color: var(--color-text-tertiary);
      }
      span {
        color: var(--color-text-secondary);
        font-weight: bold;
        margin-left: 6px;
      }
    }
  }
`;

export default function ListItemLayer(props: any) {
  const { listPanelVisible, setPanelVisible = () => {}, containerRef } = props;
  const $init = useRef<{ initialClientOffset: { x: number; y: number } | null; item: { enumType: keyof typeof DEFAULT_CONFIG; isTemplate?: boolean; templateIcon?: string; templateName?: string } } | null>(null);
  const $layerItem = useRef<HTMLDivElement | null>(null);
  const { isDragging, item, itemType, initialClientOffset, currentOffset } = useDragLayer(monitor => {
    const data = {
      isDragging: monitor.isDragging(),
      initialClientOffset: monitor.getInitialClientOffset(),
      currentOffset: monitor.getClientOffset(),
      itemType: monitor.getItemType() as string | null,
      item: monitor.getItem(),
    };
    return data;
  });

  useEffect(() => {
    if (listPanelVisible) {
      containerRef.current = isDragging;
    }
  }, [isDragging]);

  if ([DRAG_ITEMS.DISPLAY_ITEM, DRAG_ITEMS.DISPLAY_TAB].includes(itemType!)) return null;
  if ((itemType || '').includes('dragType')) return null;

  if (item) {
    $init.current = { initialClientOffset, item };
  }

  const renderContent = () => {
    if (!item && !$init.current) return null;
    const { enumType, isTemplate, templateIcon, templateName } = item || $init.current!.item;

    if (isTemplate) {
      return (
        <div className="content">
          {templateIcon && <Icon icon={templateIcon} className="Font18" />}
          <span>{templateName}</span>
        </div>
      );
    }

    if (isEmpty(DEFAULT_CONFIG[enumType as keyof typeof DEFAULT_CONFIG])) return undefined;
    const { icon, widgetName } = DEFAULT_CONFIG[enumType as keyof typeof DEFAULT_CONFIG];
    return (
      <div className="content">
        <Icon icon={icon} className="Font18" /> <span>{widgetName}</span>
      </div>
    );
  };

  const getItemStyle = () => {
    const currentX = (currentOffset || {}).x;
    const $dom = document.querySelector<HTMLElement & { isPanelSet?: boolean }>('.WidgetListPanelDraw');

    const resetPanelStatus = () => {
      if ($dom && $dom.isPanelSet && listPanelVisible) {
        containerRef.current = false;
        setPanelVisible({ widgetVisible: false });
        $dom.isPanelSet = false;

        setTimeout(() => {
          $dom.style.visibility = 'unset';
          $dom.style.pointerEvents = 'unset';
        }, 200);
      }
    };

    if (currentX! >= 380 && $dom && listPanelVisible && !$dom.isPanelSet) {
      $dom.style.visibility = 'hidden';
      $dom.style.pointerEvents = 'none';
      if ($layerItem.current) $layerItem.current.style.visibility = 'visible';
      $dom.isPanelSet = true;
    }

    // 放置成功 layer直接消失
    if (isDragging && !currentOffset) {
      resetPanelStatus();
      return { display: 'none' };
    }

    if (!currentOffset) {
      // 未放置成功， layer归位
      if (!$init.current) {
        resetPanelStatus();
        return { display: 'none' };
      }

      const { x = 0, y = 0 } = $init.current.initialClientOffset || {};
      resetPanelStatus();
      return {
        transform: `translate(${x}px, ${y}px)`,
        transition: 'all 0.5s',
        width: '120px',
      };
    }

    if (!item) {
      resetPanelStatus();
      return { display: 'none' };
    }

    const { x, y } = currentOffset;
    // 为了使鼠标在元素中间
    const transform = `translate(${x - 80 >= 0 ? x - 80 : x}px, ${y - 20 >= 0 ? y - 20 : y}px) `;
    return {
      transform: transform,
      WebkitTransform: transform,
    };
  };

  return (
    <ItemLayer ref={$layerItem}>
      <div className={cx('itemLayer', { isDragging })} style={getItemStyle()}>
        {renderContent()}
      </div>
    </ItemLayer>
  );
}
