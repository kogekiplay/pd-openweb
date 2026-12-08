import { Fragment } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { getPathById } from '../../util/widgets';
import BottomDragPointer from '../components/BottomDragPointer';
import DisplayItem from '../displayItem';

const DisplayTabWrap = styled.div`
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  box-sizing: border-box;
  background: var(--color-background-primary);
  display: flex;
  flex-direction: column;
  margin-top: var(--space-3);
`;

type Widget = import('src/utils/controlTypes').FormControl;
type PointerProps = import('react').ComponentProps<typeof BottomDragPointer>;
const TabBottomPointer = BottomDragPointer as import('react').ComponentType<Pick<PointerProps, 'displayItemType' | 'rowIndex'> & Partial<PointerProps>>;

// The tab wrapper derives and extends this component's public prop type while forwarding
// the legacy widget configuration wholesale. Type the entries this renderer consumes.
export default function DisplayTab(props: any) {
  const { tabWidgets = [], widgets = [] }: { tabWidgets?: Widget[]; widgets?: Widget[][] } = props;

  return (
    <Fragment>
      {tabWidgets.map(data => {
        const row = _.head(getPathById(widgets, data.controlId!));
        return (
          // key 原先挂在里面的 DisplayItem 上 —— 它不在数组里，挂了没用；
          // 需要 key 的是 map 直接返回的 DisplayTabWrap。
          <DisplayTabWrap key={data.controlId} className="displayRow tabItemWrap">
            <DisplayItem {...props} data={data} displayItemType="tab" path={[row, 0]} />
          </DisplayTabWrap>
        );
      })}
      <TabBottomPointer displayItemType="tab" rowIndex={widgets.length} />
    </Fragment>
  );
}
