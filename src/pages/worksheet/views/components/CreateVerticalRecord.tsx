import type { MouseEvent } from 'react';
﻿import { useRef, useState } from 'react';
import { Input } from 'antd';
// import 'antd/es/input/style/css';

import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Button } from 'ming-ui';
import 'rc-trigger/assets/index.css';

const CreateRecordWrap = styled.div`
  width: 280px;
  margin-bottom: var(--space-2);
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

const CreateVerticalRecordWrap = styled.div`
  .sortableVerticalTreeNodeWrap {
    position: relative;
    &::before {
      top: -20px;
      left: 0;
      right: -10px;
      position: absolute;
      height: 2px;
      background: var(--color-border-primary);
      content: '';
    }
    &::after {
      top: -20px;
      left: calc(50% - 1px);
      position: absolute;
      width: 2px;
      height: 20px;
      background: var(--color-border-primary);
      content: '';
    }
  }
`;

type RecordPath = { path: string[]; pathId: string[] };
type VerticalRecordProps = {
  itemData: RecordPath & { rowId: string };
  data: { path: string[] };
  removeHierarchyTempItem: (input: { rowId: string; path: string[] }) => void;
  createTextTitleRecord: (title: string | string[], multiple?: boolean) => void;
  handleAddRecord: (path: RecordPath) => void;
};

export default function CreateVerticalRecord(props: VerticalRecordProps) {
  const { itemData, data, removeHierarchyTempItem, createTextTitleRecord, handleAddRecord } = props;
  const { rowId, pathId } = itemData;
  const [value, setValue] = useState('');
  const $itemWrap = useRef<HTMLDivElement | null>(null);
  const getLinesValue = () => value.trim().split('\n');
  const lines = getLinesValue();

  const handleClick = (type: 'multi' | MouseEvent<HTMLElement>) => {
    createTextTitleRecord(type === 'multi' ? getLinesValue() : value);
    setValue('');
    removeHierarchyTempItem({ rowId, path: data.path });
  };

  return (
    <CreateVerticalRecordWrap>
      <div className="sortableVerticalTreeNodeWrap" id={pathId.join('-')} ref={$itemWrap}>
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
                const formattedValue = value.trim();

                if (formattedValue) {
                  createTextTitleRecord(formattedValue, true);
                  setValue('');
                } else {
                  removeHierarchyTempItem({ rowId, path: data.path });
                }
              }}
              onChange={e => setValue(e.target.value)}
              value={value}
              onBlur={() => {
                const formattedValue = value.trim();

                if (formattedValue) {
                  createTextTitleRecord(formattedValue);
                  setValue('');
                  removeHierarchyTempItem({ rowId, path: data.path });
                } else {
                  removeHierarchyTempItem({ rowId, path: data.path });
                }
              }}
            ></Input.TextArea>
            <div
              className="switchToCompleteCreate pointer"
              onMouseDown={() => {
                handleAddRecord({ path: itemData.path, pathId: itemData.pathId });
                removeHierarchyTempItem({ rowId, path: data.path });
              }}
            >
              <i className="icon-worksheet_enlarge"></i>
            </div>
          </CreateRecordWrap>
        </Trigger>
      </div>
    </CreateVerticalRecordWrap>
  );
}
