import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { Icon, Input, SortableList } from 'ming-ui';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import { PARAM_TYPES } from './config';
import './index.less';

type SettingItem = { fieldId?: string | undefined; [key: string]: any };
interface SettingListProps {
  items: SettingItem[];
  onSortEnd?: any;
  [key: string]: any;
}
interface SettingListItemProps {
  item: SettingItem;
  list: SettingItem[];
  [key: string]: any;
}

const WrapLi = styled.div`
  height: 36px;
  margin-left: -26px;
  margin-top: 10px;
`;

const Item = (data: SettingListItemProps) => {
  const { item, onEdit, openEdit, onDelete, list, DragHandle } = data;
  const { type, controlName, fieldId, num, sourceControlType } = item;

  const $ref = useRef<HTMLInputElement | null>(null);
  const [nameDraft, setNameDraft] = useState(controlName ?? '');
  const [idDraft, setIdDraft] = useState(fieldId ?? '');
  useEffect(() => {
    const timer = setTimeout(() => $ref.current?.focus(), 200);
    return () => clearTimeout(timer);
  }, []);
  const sourceItem = list[num];
  useLayoutEffect(() => {
    setNameDraft(controlName ?? '');
    setIdDraft(fieldId ?? '');
  }, [sourceItem, controlName, fieldId]);
  return (
    <WrapLi className="flexRow alignItemsCenter mBottom10 itemSortLi">
      <DragHandle className="alignItemsCenter flexRow">
        <Icon className="mRight10 Font16 Hand textTertiary" icon="drag" />
      </DragHandle>
      <div
        className="typeTxt WordBreak overflow_ellipsis"
        title={
          (
            PARAM_TYPES.find(
              o => o.type === type && (!sourceControlType || o.sourceControlType === sourceControlType),
            ) || {}
          ).paramName
        }
      >
        {
          (
            PARAM_TYPES.find(
              o => o.type === type && (!sourceControlType || o.sourceControlType === sourceControlType),
            ) || {}
          ).paramName
        }
      </div>
      <Input
        className="flex mLeft12 placeholderColor"
        value={nameDraft}
        onChange={setNameDraft}
        placeholder={_l('请输入')}
        onBlur={e => {
          const value = e.target.value.trim();
          setNameDraft(value);

          if (controlName !== value) {
            onEdit({ controlName: value }, num);
          }

          e.stopPropagation();
        }}
        manualRef={ref => {
          $ref.current = ref;
        }}
      />
      {[22, 201].includes(type) ? (
        <div className="flex mLeft12" style={{ minWidth: 130 }}></div>
      ) : (
        <Input
          className="flex mLeft12 placeholderColor"
          value={idDraft}
          onChange={setIdDraft}
          onBlur={e => {
            const newFieldId = e.target.value.trim();
            e.stopPropagation();
            if (!newFieldId) {
              setIdDraft(fieldId ?? '');
            } else if (list.some((o, n) => o.fieldId === newFieldId && n !== num)) {
              setIdDraft(fieldId ?? '');
              alert(_l('变量id重复'), 3);
            } else {
              setIdDraft(newFieldId);
              if (newFieldId !== fieldId) onEdit({ fieldId: newFieldId }, num);
            }
          }}
        />
      )}
      <div className="actionCon">
        <Icon
          className="Font16 Hand editIcon mLeft15"
          icon="edit"
          onClick={() => {
            setTimeout(() => {
              openEdit(num);
            }, 500);
          }}
        />
        <Icon
          className="Font16 Hand mLeft15 del"
          icon="trash"
          onClick={() => {
            onDelete(num);
          }}
        />
      </div>
    </WrapLi>
  );
};

function SettingList(props: SettingListProps) {
  return (
    <SortableList
      useDragHandle
      canDrag
      items={props.items.map((o, i) => {
        return { ...o, num: i };
      })}
      itemKey="num"
      onSortEnd={(newItems = []) => {
        props.onSortEnd(newItems, false);
      }}
      itemClassName="boderRadAll_4"
      renderItem={options => <Item {...props} {...options} list={props.items} />}
    />
  );
}

export default ErrorBoundary.wrap(SettingList);
