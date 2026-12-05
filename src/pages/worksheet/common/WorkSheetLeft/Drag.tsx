import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useDrag, useDrop } from 'react-dnd';
import { TinyColor } from '@ctrl/tinycolor';
import cx from 'classnames';
import _ from 'lodash';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import { getAppSectionData } from 'src/pages/PageHeader/AppPkgHeader/LeftAppGroup';
import * as sheetListActions from 'src/pages/worksheet/redux/actions/sheetList';
import configureStore from 'src/redux/configureStore';
import type { RootState } from 'src/redux/types';
import {
  canAcceptDragItem,
  canDropOnTailZone,
  extractSortWorkSheetIds,
  reorderNavTree,
  resolveDropPosition,
} from './dragSortUtils';
import type { DragNavItem, DropPosition } from './dragSortUtils';

const dndAccept = 'navigationListGroup';

function resolveDropIndicatorTokens(iconColor: string | undefined, currentPcNaviStyle: number, themeType: string) {
  if ([1, 3].includes(currentPcNaviStyle) && themeType === 'theme') {
    return {
      accentColor: 'var(--color-white)',
      intoBg: 'var(--color-overlay-paper-20)',
    };
  }

  if ([1, 3].includes(currentPcNaviStyle) && themeType === 'black') {
    const isDarkColor = iconColor ? new TinyColor(iconColor).getLuminance() < 0.2 : true;
    const accentColor = !isDarkColor && iconColor ? iconColor : 'var(--color-primary)';
    const intoBg =
      !isDarkColor && iconColor
        ? new TinyColor(iconColor).setAlpha(0.18).toRgbString()
        : 'var(--color-primary-transparent)';
    return { accentColor, intoBg };
  }

  return {
    accentColor: iconColor || 'var(--color-primary)',
    intoBg: iconColor ? new TinyColor(iconColor).setAlpha(0.14).toRgbString() : 'var(--color-primary-transparent)',
  };
}

function getGroupHeaderElement(container: HTMLElement): HTMLElement | null {
  for (let i = 0; i < container.children.length; i += 1) {
    const child = container.children[i];
    if (
      child instanceof HTMLElement &&
      (child.classList.contains('appGroup') || child.classList.contains('workSheetGroup'))
    ) {
      return child;
    }
  }
  return null;
}

function renderDropIndicator(position: 'before' | 'after', isHorizontal: boolean, accentColor: string) {
  if (isHorizontal) {
    return (
      <div
        className={cx('pd-drag-indicator pd-drag-indicator--horizontal', `pd-drag-indicator--${position}`)}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 8,
          bottom: 8,
          left: position === 'before' ? -2 : undefined,
          right: position === 'after' ? -2 : undefined,
          width: 2.5,
          borderRadius: '999px',
          backgroundColor: accentColor,
          pointerEvents: 'none',
          zIndex: 20,
        }}
      >
        <span
          className="pd-drag-indicator-dot"
          style={{
            position: 'absolute',
            top: -3,
            left: '50%',
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: accentColor,
            transform: 'translateX(-50%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={cx('pd-drag-indicator', `pd-drag-indicator--${position}`)}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        top: position === 'before' ? -1 : undefined,
        bottom: position === 'after' ? -1 : undefined,
        height: 2.5,
        borderRadius: '999px',
        backgroundColor: accentColor,
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      <span
        className="pd-drag-indicator-dot"
        style={{
          position: 'absolute',
          left: -3,
          top: '50%',
          width: 7,
          height: 7,
          borderRadius: '50%',
          backgroundColor: accentColor,
          transform: 'translateY(-50%)',
        }}
      />
    </div>
  );
}

function executeNavMove({
  appPkg,
  sheetListProp,
  appSectionDetailProp,
  updateSheetList,
  dragData,
  targetData,
  position,
}: {
  appPkg: any;
  sheetListProp: DragNavItem[];
  appSectionDetailProp: DragNavItem[];
  updateSheetList: (list: DragNavItem[]) => void;
  dragData: DragNavItem;
  targetData: DragNavItem;
  position: DropPosition;
}) {
  const { currentPcNaviStyle } = appPkg;
  const isLeftGroupedNavi = [1, 3].includes(currentPcNaviStyle);
  const liveSections = isLeftGroupedNavi
    ? configureStore.getState().sheetList.appSectionDetail || appSectionDetailProp || []
    : [];

  const sheetList: DragNavItem[] = isLeftGroupedNavi
    ? liveSections.map(data => ({
        ...data,
        items: getAppSectionData(data.workSheetId),
      }))
    : sheetListProp || [];

  const res = reorderNavTree(_.cloneDeep(sheetList), dragData, targetData, position);

  if (isLeftGroupedNavi) {
    configureStore.dispatch(sheetListActions.updateALLSheetList(res));
  } else {
    updateSheetList(res);
  }

  const workSheetInfo = {
    workSheetId: dragData.workSheetId,
    type: dragData.type,
    icon: dragData.icon,
    iconColor: appPkg.iconColor,
    iconUrl: dragData.iconUrl,
    workSheetName: dragData.workSheetName,
    createType: dragData.createType,
  };

  if (position === 'into') {
    appManagementApi
      .removeWorkSheetAscription({
        sourceAppId: appPkg.id,
        resultAppId: appPkg.id,
        sourceAppSectionId: dragData.parentId,
        ResultAppSectionId: targetData.workSheetId,
        workSheetsInfo: [workSheetInfo],
      })
      .then(result => {
        if (!result) {
          alert(_l('移动失败'), 2);
        }
      });
    return;
  }

  const dragDataParentId = dragData.parentId;
  const targetDataParentId = targetData.parentId;

  // 跨分组移动并排序
  if (dragDataParentId !== targetDataParentId) {
    appManagementApi
      .removeWorkSheetAscription({
        sourceAppId: appPkg.id,
        resultAppId: appPkg.id,
        sourceAppSectionId: dragDataParentId,
        ResultAppSectionId: targetDataParentId,
        workSheetsInfo: [workSheetInfo],
      })
      .then(result => {
        if (!result) {
          alert(_l('移动失败'), 2);
          return;
        }

        const targetLayer = targetData.layerIndex ?? 0;
        if (targetLayer === 0) {
          homeAppApi.updateAppSectionSort({
            appId: appPkg.id,
            appSectionIds: res.map(data => data.workSheetId),
          });
          return;
        }

        if (targetLayer === 1 || targetLayer === 2) {
          const workSheetIds = extractSortWorkSheetIds(res, targetDataParentId, targetLayer, currentPcNaviStyle);
          homeAppApi.updateSectionChildSort({
            appId: appPkg.id,
            appSectionId: targetDataParentId,
            workSheetIds,
          });
        }
      });
    return;
  }

  const dragLayer = dragData.layerIndex ?? 0;

  // 一级分组排序
  if (dragLayer === 0) {
    homeAppApi
      .updateAppSectionSort({
        appId: appPkg.id,
        appSectionIds: res.map(data => data.workSheetId),
      })
      .then(data => {
        if (data.code !== 1) {
          alert(_l('排序失败'), 2);
        }
      });
    return;
  }

  // 二级 / 三级同级排序
  if (dragLayer === 1 || dragLayer === 2) {
    const workSheetIds = extractSortWorkSheetIds(res, dragDataParentId, dragLayer, currentPcNaviStyle);
    homeAppApi
      .updateSectionChildSort({
        appId: appPkg.id,
        appSectionId: dragDataParentId,
        workSheetIds,
      })
      .then(data => {
        if (data.code !== 1) {
          alert(_l('排序失败'), 2);
        }
      });
  }
}

const Drag = props => {
  const {
    appPkg,
    isCharge,
    appItem,
    className,
    children,
    onHover = _.noop,
    onDragStart = _.noop,
    onDragEnd = _.noop,
  } = props;
  const { iconColor, currentPcNaviStyle, themeType } = appPkg;
  const ref = useRef<HTMLDivElement | null>(null);
  const dropPositionRef = useRef<DropPosition | null>(null);
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);
  const onHoverRef = useRef(onHover);
  const onDragStartRef = useRef(onDragStart);
  const onDragEndRef = useRef(onDragEnd);
  onHoverRef.current = onHover;
  onDragStartRef.current = onDragStart;
  onDragEndRef.current = onDragEnd;

  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;

  const updateDropPosition = (next: DropPosition | null) => {
    if (dropPositionRef.current !== next) {
      dropPositionRef.current = next;
      setDropPosition(next);
    }
  };

  const { accentColor, intoBg } = resolveDropIndicatorTokens(iconColor, currentPcNaviStyle, themeType);

  const computeDropPosition = (current: DragNavItem | undefined, point: { x: number; y: number } | null) => {
    if (!ref.current || !current || !point) {
      return null;
    }

    const measureHeaderOnly = !appItem.isAppItem && (current.layerIndex ?? 0) !== 0 && currentPcNaviStyle !== 2;
    const targetEl = (measureHeaderOnly ? getGroupHeaderElement(ref.current) : null) || ref.current;
    const rect = targetEl.getBoundingClientRect();

    return resolveDropPosition({
      current,
      target: appItem,
      rect,
      point,
      currentPcNaviStyle,
    });
  };

  const [collectProps, drop] = useDrop(
    () => ({
      accept: dndAccept,
      canDrop(item: { appItem?: DragNavItem }) {
        return canAcceptDragItem(item?.appItem, appItem, currentPcNaviStyle);
      },
      drop(item: { appItem?: DragNavItem }, monitor) {
        if (monitor.didDrop()) {
          return undefined;
        }

        const current = item?.appItem;
        if (!current || current.workSheetId === appItem.workSheetId) {
          updateDropPosition(null);
          return undefined;
        }

        const position = dropPositionRef.current ?? computeDropPosition(current, monitor.getClientOffset());
        updateDropPosition(null);

        if (!position) {
          return undefined;
        }

        const latest = latestPropsRef.current;
        executeNavMove({
          appPkg: latest.appPkg,
          sheetListProp: latest.sheetList,
          appSectionDetailProp: latest.appSectionDetail,
          updateSheetList: latest.updateSheetList,
          dragData: current,
          targetData: appItem,
          position,
        });

        return { handled: true };
      },
      hover(item: { appItem?: DragNavItem }, monitor) {
        if (!ref.current) {
          return;
        }

        const current = item?.appItem;
        onHoverRef.current();

        const isLevel0OverLevel0 = (current?.layerIndex ?? 0) === 0 && (appItem.layerIndex ?? 0) === 0;
        const isHovered = isLevel0OverLevel0 ? monitor.isOver() : monitor.isOver({ shallow: true });

        if (!isHovered || !canAcceptDragItem(current, appItem, currentPcNaviStyle)) {
          updateDropPosition(null);
          return;
        }

        const nextPosition = computeDropPosition(current, monitor.getClientOffset());
        updateDropPosition(nextPosition);
      },
      collect(monitor) {
        const draggedItem = monitor.getItem() as { appItem?: DragNavItem } | null;
        const isLevel0OverLevel0 = (draggedItem?.appItem?.layerIndex ?? -1) === 0 && (appItem.layerIndex ?? -1) === 0;
        return {
          handlerId: monitor.getHandlerId(),
          isOver: isLevel0OverLevel0 ? monitor.isOver() : monitor.isOver({ shallow: true }),
        };
      },
    }),
    [appItem, currentPcNaviStyle],
  );

  const wasDraggingRef = useRef(false);

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: dndAccept,
      item: () => ({ type: dndAccept, appItem }),
      canDrag: isCharge,
      end: () => {
        if (wasDraggingRef.current) {
          wasDraggingRef.current = false;
        }
        onDragEndRef.current();
      },
      collect: monitor => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [appItem, isCharge],
  );

  useEffect(() => {
    if (isDragging && !wasDraggingRef.current) {
      wasDraggingRef.current = true;
      onDragStartRef.current();
    } else if (!isDragging && wasDraggingRef.current) {
      wasDraggingRef.current = false;
      onDragEndRef.current();
    }
  }, [isDragging]);

  useEffect(() => {
    return () => {
      if (wasDraggingRef.current) {
        wasDraggingRef.current = false;
        onDragEndRef.current();
      }
    };
  }, []);

  useEffect(() => {
    if (!collectProps.isOver) {
      updateDropPosition(null);
    }
  }, [collectProps.isOver]);

  drag(drop(ref));

  const activeDropPosition = collectProps.isOver ? dropPosition : null;
  const isHorizontal = currentPcNaviStyle === 2 && appItem.type !== 2;
  const isDropInto = activeDropPosition === 'into';

  const containerStyle: CSSProperties & {
    '--pd-drag-color'?: string;
    '--pd-drag-into-bg'?: string;
  } = {
    position: 'relative',
    opacity: isDragging ? 0.36 : 1,
    transform: 'translate(0px, 0px)',
    '--pd-drag-color': accentColor,
    '--pd-drag-into-bg': intoBg,
    ...(isDragging
      ? {
          outline: `1px dashed ${accentColor}`,
          outlineOffset: -1,
          borderRadius: 'var(--radius-sm)',
        }
      : undefined),
    ...(isDropInto && currentPcNaviStyle === 2
      ? {
          backgroundColor: intoBg,
          boxShadow: `inset 0 0 0 1.5px ${accentColor}`,
          borderRadius: 'var(--radius-sm)',
        }
      : undefined),
  };

  return (
    <div
      ref={ref}
      data-handler-id={collectProps.handlerId}
      className={cx(className, 'pd-drag-node', {
        'pd-drag-source': isDragging,
        'pd-drag-drop-into': isDropInto,
      })}
      onMouseDown={e => {
        if (!props.onlyIconDrag || !(e.target instanceof Element)) {
          return;
        }
        const targetEl = e.target;
        const parentElement = targetEl.parentElement;

        if (
          (parentElement?.classList.contains('groupHeader') ||
            targetEl.classList.contains('groupHeader') ||
            targetEl.classList.contains('groupContent') ||
            Boolean((targetEl as HTMLElement).dataset?.handlerId)) &&
          !targetEl.closest('.dragIcon')
        ) {
          e.preventDefault();
        }
      }}
      style={containerStyle}
    >
      {children}
      {(activeDropPosition === 'before' || activeDropPosition === 'after') &&
        renderDropIndicator(activeDropPosition, isHorizontal, accentColor)}
    </div>
  );
};

const NavTailDropZoneInner = props => {
  const { appPkg, isCharge, lastItem, acceptLayer, parentId, className } = props;
  const { iconColor, currentPcNaviStyle, themeType } = appPkg;
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;

  const { accentColor } = resolveDropIndicatorTokens(iconColor, currentPcNaviStyle, themeType);

  const [{ isOver, canDrop }, drop] = useDrop(
    () => ({
      accept: dndAccept,
      canDrop(item: { appItem?: DragNavItem }) {
        return Boolean(isCharge && canDropOnTailZone(item?.appItem, lastItem, acceptLayer, parentId));
      },
      drop(item: { appItem?: DragNavItem }, monitor) {
        if (monitor.didDrop() || !isCharge) {
          return undefined;
        }

        const current = item?.appItem;
        if (!current || !lastItem || !canDropOnTailZone(current, lastItem, acceptLayer, parentId)) {
          return undefined;
        }

        const latest = latestPropsRef.current;
        executeNavMove({
          appPkg: latest.appPkg,
          sheetListProp: latest.sheetList,
          appSectionDetailProp: latest.appSectionDetail,
          updateSheetList: latest.updateSheetList,
          dragData: current,
          targetData: lastItem,
          position: 'after',
        });

        return { handled: true };
      },
      collect(monitor) {
        return {
          isOver: monitor.isOver({ shallow: true }),
          canDrop: monitor.canDrop(),
        };
      },
    }),
    [isCharge, lastItem, acceptLayer, parentId],
  );

  const isActive = isOver && canDrop;

  return (
    <div
      ref={drop}
      className={cx('pd-nav-tail-dropzone', className, {
        'pd-nav-tail-dropzone--active': isActive,
      })}
      style={{
        position: 'relative',
        flex: '1 0 auto',
        minHeight: 120,
        width: '100%',
      }}
    >
      {isActive && renderDropIndicator('before', false, accentColor)}
    </div>
  );
};

const mapDispatchToProps = dispatch => ({
  updateSheetList: bindActionCreators(sheetListActions.updateSheetList, dispatch),
  dispatch,
});
const mapStateToProps = (state: RootState) => ({
  sheetList: state.sheetList.data,
  appSectionDetail: configureStore.getState().sheetList.appSectionDetail,
});

export const NavTailDropZone = connect(mapStateToProps, mapDispatchToProps)(NavTailDropZoneInner);

export default connect(mapStateToProps, mapDispatchToProps)(Drag);
