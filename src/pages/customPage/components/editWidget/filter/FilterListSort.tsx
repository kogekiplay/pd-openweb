import styled from 'styled-components';
import { Icon, SortableList } from 'ming-ui';

const SortableBtnListWrap = styled.ul`
  padding: 10px 0;
  li {
    display: flex;
    align-items: center;
    color: var(--color-text-title);
    background-color: var(--color-background-disabled);
    border-radius: var(--radius-sm);
    padding: 10px;
    margin-bottom: 10px;
    .btnIcon {
      margin: 0 7px;
    }
    transition: padding 0.25s;
  }
`;

type FilterItem = { name?: string | undefined };
type FilterDragHandle = import('ming-ui/components/SortableList').SortableDragHandle;

const renderSortableBtn = ({ item, DragHandle }: { item: FilterItem; DragHandle: FilterDragHandle }) => (
  <li>
    <DragHandle>
      <Icon icon="drag" className="textDisabled Font18" />
    </DragHandle>
    <span className="mLeft10 ellipsis">{item.name || _l('未命名')}</span>
  </li>
);

export default function FilterListSort<Item extends FilterItem>({ filters, onSortEnd }: {
  filters: Item[];
  onSortEnd: (items: Item[]) => void;
}) {
  return (
    <SortableBtnListWrap>
      <SortableList
        useDragHandle
        items={filters}
        itemKey="filterId"
        renderItem={options => renderSortableBtn({ ...options } as Parameters<typeof renderSortableBtn>[0])}
        onSortEnd={newItems => onSortEnd(newItems)}
      />
    </SortableBtnListWrap>
  );
}
