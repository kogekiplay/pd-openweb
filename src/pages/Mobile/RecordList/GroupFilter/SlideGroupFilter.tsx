import { Fragment, useEffect, useState } from 'react';
import { Popup } from 'antd-mobile';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import retryableComponent from 'src/utils/retryableComponent';

interface SlideGroupFilterProps {
  base?: { viewId?: string | undefined } | undefined;
  view?: object | undefined;
  [prop: string]: unknown;
}
interface GroupSelection {
  txt?: import('react').ReactNode;
  count?: number | string | undefined;
}

const GroupFilterList = retryableComponent(() => import('./GroupFilterList'), { placeholder: () => <LoadDiv /> });

const FilterWrap = styled.div`
  height: 40px;
  padding: 0 max(var(--space-3), env(safe-area-inset-right, 0px)) 0 max(var(--space-3), env(safe-area-inset-left, 0px));
  background-color: var(--color-background-primary);
`;
const CloseIcon = styled(Icon)`
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: var(--color-border-secondary);
`;

export default function SlideGroupFilter(props: SlideGroupFilterProps) {
  const { base } = props;
  const { viewId } = base!;
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentGroup, setCurrentGroup] = useState<GroupSelection>({});

  useEffect(() => {
    setCurrentGroup({});
  }, [viewId]);

  return (
    <Fragment>
      <FilterWrap className="valignWrapper bold" onClick={() => setDrawerVisible(true)}>
        <Icon icon="table_rows" className="Font20" />
        <div className="flex Font17 mLeft10 ellipsis">{currentGroup.txt}</div>
        {currentGroup.count ? <div className="Font17">{currentGroup.count}</div> : ''}
      </FilterWrap>

      <Popup
        className="slideGroupFilterDrawer"
        position="left"
        visible={drawerVisible}
        forceRender={true}
        bodyStyle={{
          borderRadius: '0 var(--radius-md) var(--radius-md) 0',
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-card)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
        }}
        onClose={() => setDrawerVisible(false)}
        onMaskClick={() => setDrawerVisible(false)}
      >
        <div className="valignWrapper pLeft16 pRight10 pTop15 pBottom15">
          <div className="flex textTertiary Font13">{_l('筛选列表')}</div>
          <CloseIcon icon="close" className="textTertiary" onClick={() => setDrawerVisible(false)} />
        </div>
        <GroupFilterList
          {...props}
          sliderCurrentGroup={currentGroup}
          className="slideGroupFilterList"
          handleClickItem={(item: GroupSelection) => {
            setDrawerVisible(false);
            setCurrentGroup(item);
          }}
        />
      </Popup>
    </Fragment>
  );
}
