import { useEffect, useRef, useState } from 'react';
import { Input } from 'antd';
import Trigger from '@rc-component/trigger';
// import 'antd/es/input/style/css';

import _ from 'lodash';
import styled from 'styled-components';
import SVG from 'svg.js';
import { Button } from 'ming-ui';
import { getPosition } from '../HierarchyView/util';
import 'rc-trigger/assets/index.css';

const CreateRecordWrap = styled.div`
  width: 280px;
  margin-bottom: var(--space-2);
  position: relative;
  textarea {
    padding: var(--space-3) 30px var(--space-3) var(--space-3);
    resize: none;
  }

  .switchToCompleteCreate {
    position: absolute;
    top: 10px;
    right: 10px;
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

export default function CreateRecord(props: {
  index?: number | undefined;
  itemData: { pid?: string | undefined; rowId?: string | undefined; path?: unknown[] | undefined; pathId: (string | number)[] };
  scale?: number | undefined;
  data?: { pathId?: (string | number)[] | undefined; path?: unknown[] | undefined } | unknown[] | undefined;
  controls?: unknown;
  treeData?: unknown;
  broCount?: number | undefined;
  stateTree?: unknown;
  depth?: number | undefined;
  removeHierarchyTempItem?(record: { rowId?: string | undefined; path?: unknown[] | undefined }): void;
  createTextTitleRecord?(value: string | string[], keepEditing?: boolean): void;
  handleAddRecord(...args: unknown[]): void;
  isStraightLine?: boolean | undefined;
  view?: { advancedSetting?: Record<string, string | number | undefined> | undefined } | undefined;
  uniqId?: string | undefined;
}) {
  const {
    index,
    itemData,
    scale,
    data,
    removeHierarchyTempItem,
    createTextTitleRecord,
    handleAddRecord,
    isStraightLine = false,
    view = {},
    uniqId,
  } = props;
  const { pid, rowId, pathId } = itemData;
  const { advancedSetting } = view;

  // 用来防止触发失焦
  const [value, setValue] = useState('');
  const $itemWrap = useRef<HTMLDivElement>(null);
  const getLinesValue = () => value.trim().split('\n');
  const lines = getLinesValue();

  // 绘制连接线
  const drawConnector = () => {
    const { view = {} } = props;
    const { advancedSetting = {} } = view;
    // 顶级记录没有连线
    if (!pid) return;
    const $svgWrap = document.getElementById(uniqId ? `svg-${pathId.join('-')}-${uniqId}` : `svg-${pathId.join('-')}`);
    const $ele = _.get($itemWrap, ['current']);

    if ($ele) {
      const $parent = document.getElementById(
        uniqId ? `${(data as { pathId: (string | number)[] }).pathId.join('-')}-${uniqId}` : `${(data as { pathId: (string | number)[] }).pathId.join('-')}`,
      );
      if ($parent === $ele) return;
      const {
        height = 0,
        top = 0,
        start = [],
        end = [],
        straightLineInflection = [],
      } = getPosition($parent, $ele, scale!, advancedSetting!['hierarchyViewConnectLine'] === '1' || isStraightLine);
      $($svgWrap!).height(height).css({ top: -top });

      /* 为了防止连线过于重叠,处理控制点的横坐标
       靠上的记录的控制点靠右 靠下的记录控制点靠左，最右到父子记录间隔的一半即60px,最左为起点0
       */
      const controlPointX = 0;

      // 获取控制点
      const controlPoint = [controlPointX, end[1]];

      if ($svgWrap!.childElementCount > 0) {
        $svgWrap!.childNodes.forEach(child => $svgWrap!.removeChild(child));
      }

      const draw = SVG(uniqId ? `svg-${pathId.join('-')}-${uniqId}` : `svg-${pathId.join('-')}`).size('100%', '100%');

      if (advancedSetting!['hierarchyViewConnectLine'] === '1' || isStraightLine) {
        draw
          .polyline([start, straightLineInflection, end])
          .stroke({ width: 2, color: 'var(--color-border-tertiary)' })
          .fill('none');
      } else {
        const linePath = ['M', ...start, 'Q', ...controlPoint, ...end].join(' ');
        draw.path(linePath).stroke({ width: 2, color: 'var(--color-border-tertiary)' }).fill('none');
      }
    }
  };

  useEffect(() => {
    drawConnector();
  }, [index, lines.length, pid]);

  const handleClick = (type?: string | import('react').MouseEvent) => {
    createTextTitleRecord!(type === 'multi' ? getLinesValue() : value.trim());
    setValue('');
    removeHierarchyTempItem!({ rowId, path: (data as { path?: unknown[] }).path });
  };

  return (
    <div className="sortableTreeNodeWrap" id={pathId.join('-')} ref={$itemWrap}>
      <div
        id={uniqId ? `svg-${pathId.join('-')}-${uniqId}` : `svg-${pathId.join('-')}`}
        className={isStraightLine || advancedSetting!['hierarchyViewConnectLine'] === '1' ? 'svgStraightWrap' : 'svgWrap'}
      />
      <Trigger
        popupAlign={{ points: ['tl', 'bl'], offset: [0, 4] }}
        popupVisible={lines.length > 1}
        popup={
          <div className="createMultiRecord">
            <div className="hint Font15">
              {_l('检测到您输入了 %0 行内容,可以为您创建 %0 条记录。您也可以只创建一条记录', lines.length)}
            </div>
            <Button fullWidth type="link" onMouseDown={() => handleClick('multi')}>
              {_l('创建%0条记录', lines.length)}
            </Button>
            <Button fullWidth type="link" onMouseDown={handleClick}>
              {_l('只创建一条记录')}
            </Button>
          </div>
        }
      >
        <CreateRecordWrap>
          <Input.TextArea
            autoSize={{ minRows: 1, maxRows: 10 }}
            autoFocus
            onPressEnter={() => {
              const _value = value.trim();

              if (_value) {
                createTextTitleRecord!(_value, true);
                setValue('');
              } else {
                removeHierarchyTempItem!({ rowId, path: (data as { path?: unknown[] }).path });
              }
            }}
            onChange={e => setValue(e.target.value)}
            value={value}
            onBlur={() => {
              const _value = value.trim();

              if (_value) {
                createTextTitleRecord!(_value);
                setValue('');
                removeHierarchyTempItem!({ rowId, path: (data as { path?: unknown[] }).path });
              } else {
                removeHierarchyTempItem!({ rowId, path: (data as { path?: unknown[] }).path });
              }
            }}
          ></Input.TextArea>
          <div
            className="switchToCompleteCreate pointer"
            onMouseDown={() => {
              handleAddRecord({ path: itemData.path, pathId: itemData.pathId });
              removeHierarchyTempItem!({ rowId, path: (data as { path?: unknown[] }).path });
            }}
          >
            <i className="icon-worksheet_enlarge"></i>
          </div>
        </CreateRecordWrap>
      </Trigger>
    </div>
  );
}
