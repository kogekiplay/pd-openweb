import { useEffect, useRef, useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { useInView } from 'react-intersection-observer';
import { Skeleton } from 'antd';
import cx from 'classnames';
import { noop, pick } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import { FlexCenter } from 'worksheet/styled';
import { browserIsMobile } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import { getRecordColorConfig } from 'src/utils/record';
import EditableCard from '../../components/EditableCard';
import EditingRecordItem from '../../components/EditingRecordItem';
import RecordPortal from '../../components/RecordPortal';
import AddRecord from '../../HierarchyView/components/AddRecord';
import CountTip from '../../HierarchyView/components/CountTip';
import { ITEM_TYPE } from '../../HierarchyView/config';
import { dealHierarchyData, getRelateDefaultValue } from '../../HierarchyView/util';
import { isDisabledCreate, isTextTitle } from '../../util';

/**
 * 层级视图拖拽时携带的 item —— 就是被拖那条记录本身（见下面 item() 的 return data）。
 * drop 回的 DropResult 是 { data }（落点那条记录）。
 * 字段只列拖放逻辑真正读到的：path/pathId 判父子关系，rowId 判自己拖自己。
 */
interface HierarchyDragItem {
  rowId?: string;
  path?: string[];
  pathId?: string[];
  [key: string]: unknown;
}

const OperationWrap = styled(FlexCenter)`
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translate(-50%, 6px);
  z-index: 2;
  flex-direction: column;
  .addHierarchyRecord {
    visibility: hidden;
  }
  .countTip {
    margin-right: 0;
    margin-bottom: 6px;
    .icon-navigate_next {
      transform: rotate(90deg);
    }
  }
`;

const isParent = (src: string[], tar: string[]) => {
  return JSON.stringify(tar) === JSON.stringify(src.slice(0, -1));
};

// 判断是否拖拽到父节点的兄弟节点
const isParentSibling = (src: string[], tar: string[]) => {
  if (src.length <= 1) return false;
  if (tar.length === src.length - 1 && !isParent(src, tar)) return true;
  return false;
};

export default function DraggableRecord(props: { controls?: FormControl[] | undefined; [key: string]: any }) {
  const {
    data,
    controls,
    view,
    allowAdd,
    treeData,
    hierarchyRelateSheetControls,
    toggleChildren,
    handleAddRecord,
    updateTitleData,
    onCopySuccess = noop,
    depth,
    sheetSwitchPermit,
    updateMovedRecord,
    moveMultiSheetRecord,
    worksheetInfo,
    appId,
    searchRecordId,
    isCharge,
    isNarrow,
    onClick,
    stateTree,
    width,
    hierarchyTopLevelDataCount = 0,
    buttonsCheckStatus,
  }: { controls: FormControl[]; [key: string]: any } = props as { controls: FormControl[]; [key: string]: any };
  const { rowId, visible, path = [], pathId = [], children = [] } = data;
  const recordData = dealHierarchyData(treeData[rowId], {
    worksheetControls: controls,
    currentView: view,
    stateData: data,
    hierarchyRelateSheetControls,
  });
  const hasExpanded = _.some(children, child => typeof child === 'object');
  const normalDisplayedRecord = hasExpanded ? _.filter(children, child => !!child && !!child.display) : children;
  const isMultiRelate = String(view.childType) === '2';
  const skeletonHeight = (recordData as { fields?: unknown[] }).fields?.length! * 30 || 200;

  const $ref = useRef<HTMLDivElement>(null);
  const $dragDropRef = useRef<HTMLDivElement | null>(null);

  const [{ isOver, canDrop }, drop] = useDrop<
    HierarchyDragItem,
    { data: HierarchyDragItem },
    { isOver: boolean; canDrop: boolean }
  >({
    accept: ITEM_TYPE.ITEM,
    canDrop() {
      const draggingItem = safeParse(localStorage.getItem('draggingHierarchyItem'));
      if (data.rowId === draggingItem.rowId) return false;
      if (String(view.childType) === '2') {
        return isParentSibling(draggingItem.path, data.path);
      }

      return !isParent(draggingItem.path, data.path);
    },
    drop() {
      return { data };
    },
    collect(monitor) {
      return { isOver: monitor.isOver(), canDrop: monitor.canDrop() };
    },
  });
  const [, drag, connectDragPreview] = useDrag<HierarchyDragItem, { data: HierarchyDragItem }, unknown>({
    type: ITEM_TYPE.ITEM,
    canDrag() {
      const { allowedit } = treeData[data.rowId];
      return allowedit;
    },
    // 同 HierarchyView/components/DraggableRecord.tsx：v11 的 begin 在 v16 里改成
    // 函数形式的 item。原来的 `item: { type }` 被 begin 的返回值盖掉、从来没生效，
    // 直接删掉。改动理由见那边的注释。
    item() {
      safeLocalStorageSetItem('draggingHierarchyItem', JSON.stringify(data));
      // 拖拽时折叠所有子记录
      toggleChildren({ visible: false, ..._.pick(data, ['path', 'pathId', 'rowId']) });
      return data;
    },

    end(_item, monitor) {
      const dropResult = monitor.getDropResult();
      if (!dropResult) return;
      const draggingItem = safeParse(localStorage.getItem('draggingHierarchyItem'));
      const { data } = dropResult;
      if (!data) return;
      if (String(view.childType) === '2') {
        // 关联多表
        moveMultiSheetRecord({ src: draggingItem, target: data });
      } else {
        updateMovedRecord({ src: draggingItem, target: data });
      }

      localStorage.removeItem('draggingHierarchyItem');
    },
    collect(monitor) {
      return { isDragging: monitor.isDragging() };
    },
  });

  const [isEditTitle, setEditTitle] = useState(false);
  const [realCardHeight, setRealCardHeight] = useState(skeletonHeight);
  const [skeletonRows, setSkeletonRows] = useState(Math.floor(skeletonHeight / 40));
  const shouldSkip = hierarchyTopLevelDataCount < 200;
  const { ref, inView: inViewRaw } = useInView({
    root: null,
    rootMargin: '100px',
    threshold: 0,
    skip: shouldSkip,
  });
  const inView = shouldSkip ? true : inViewRaw;

  useEffect(() => {
    if (inView && $ref.current && !shouldSkip) {
      const height = $ref.current.getBoundingClientRect().height;
      setRealCardHeight(height);
      setSkeletonRows(Math.floor(height / 50));
    }
  }, [inView]);

  useEffect(() => {
    if (connectDragPreview) {
      // Use empty image as a drag preview so browsers don't draw it
      // and we can draw whatever we want on the custom drag layer instead.
      connectDragPreview(getEmptyImage(), {
        // IE fallback: specify that we'd rather screenshot the node
        // when it already knows it's being dragged so we can hide it with CSS.
        captureDraggingState: true,
      });
    }
  }, []);

  const getStyle = () => {
    const $dom = $ref.current;
    if (!$dom) return {};
    const { top, left } = $dom.getBoundingClientRect();
    return { top, left };
  };

  const closeEdit = () => {
    setEditTitle(false);
  };

  const canAddChildren = () => {
    const { childType, viewControls } = view;
    if (isDisabledCreate(sheetSwitchPermit)) return;
    if (childType === 2) {
      let _depth = stateTree.length > 1 ? depth : depth + 1;
      return allowAdd && _depth < viewControls.length;
    }

    return allowAdd;
  };

  drag(drop($dragDropRef));

  let STYLE = {};

  if (isNarrow) {
    STYLE = {
      minWidth: 240,
      maxWidth: 240,
    };
  }

  if (width) {
    STYLE = {
      minWidth: Number(width),
      maxWidth: Number(width),
    };
  }

  return (
    <div
      ref={ref}
      className={cx('recordItemWrap', {
        normalOver: isOver && canDrop,
        directParentOver: isOver && !canDrop,
      })}
      style={{
        width: 'fit-content',
        margin: 'auto',
      }}
      onClick={onClick}
    >
      <div
        ref={$dragDropRef}
        id={rowId}
        className={cx('dragDropRecordWrap', { highLight: rowId === searchRecordId })}
        style={STYLE}
      >
        {inView ? (
          <EditableCard
            {...pick(props, ['viewParaOfRecord', 'sheetSwitchPermit', 'onUpdate', 'onDelete'])}
            data={{ ...recordData, rowId, rawRow: treeData[rowId], recordColorConfig: getRecordColorConfig(view) }}
            stateData={data}
            ref={$ref}
            currentView={{
              ...view,
              projectId: worksheetInfo.projectId,
              appId,
            }}
            isCharge={isCharge}
            {..._.pick(worksheetInfo, ['entityName', 'roleType'])}
            editTitle={() => setEditTitle(true)}
            onCopySuccess={data => {
              onCopySuccess({ path, pathId, item: data });
            }}
            updateTitleData={updateTitleData}
            showNull={true}
            buttonsCheckStatus={buttonsCheckStatus}
          />
        ) : (
          <div className="skeletonBox" style={{ height: realCardHeight }}>
            <Skeleton paragraph={{ rows: skeletonRows }} />
          </div>
        )}
      </div>
      {isEditTitle && (
        <RecordPortal closeEdit={closeEdit}>
          <EditingRecordItem
            data={{ ...recordData, rowId, rawRow: treeData[rowId], recordColorConfig: getRecordColorConfig(view) }}
            stateData={data}
            currentView={view}
            allowCopy={allowAdd}
            isCharge={isCharge}
            style={{ ...getStyle(), ...STYLE }}
            closeEdit={closeEdit}
            updateTitleData={updateTitleData}
            showNull={true}
            buttonsCheckStatus={buttonsCheckStatus}
          />
        </RecordPortal>
      )}
      <OperationWrap onClick={(e: import('react').MouseEvent) => e.stopPropagation()}>
        {normalDisplayedRecord.length > 0 && (
          <CountTip
            rowId={rowId}
            count={normalDisplayedRecord.length}
            visible={visible && hasExpanded}
            onClick={() => toggleChildren({ rowId, visible: !visible, path, pathId })}
          />
        )}
        {canAddChildren() && !browserIsMobile() && (
          <AddRecord
            onAdd={() =>
              handleAddRecord({
                value: getRelateDefaultValue(treeData[rowId], {
                  currentView: view,
                  worksheetControls: controls,
                  stateData: data,
                  hierarchyRelateSheetControls,
                } as Parameters<typeof getRelateDefaultValue>[1] & { stateData: unknown; hierarchyRelateSheetControls: unknown }),
                path,
                pathId,
                isTextTitle: isMultiRelate ? false : isTextTitle(controls),
                pid: rowId,
                visible,
              })
            }
          />
        )}
      </OperationWrap>
    </div>
  );
}
