import { Fragment, useEffect, useState } from 'react';
import { Popup } from 'antd-mobile';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import retryableComponent from 'src/utils/retryableComponent';

const GroupFilterList = retryableComponent(() => import('./GroupFilterList'), { placeholder: () => <LoadDiv /> });

const FilterWrap = styled.div`
  height: 40px;
  padding: 0 var(--space-3);
  background-color: var(--color-background-primary);
`;
const CloseIcon = styled.i`
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: var(--color-border-secondary);
`;

export default function SlideGroupFilter(props) {
  const { base } = props;
  const { viewId } = base;
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentGroup, setCurrentGroup] = useState({});

  useEffect(() => {
    setCurrentGroup({});
  }, [viewId]);

  return (
    <Fragment>
      <FilterWrap className="valignWrapper bold" onClick={() => setDrawerVisible(true)}>
        <i className="icon icon-table_rows Font20" />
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
        }}
        onClose={() => setDrawerVisible(false)}
        onMaskClick={() => setDrawerVisible(false)}
      >
        <div className="valignWrapper pLeft16 pRight10 pTop15 pBottom15">
          <div className="flex textTertiary Font13">{_l('筛选列表')}</div>
          <CloseIcon className="icon-close textTertiary" onClick={() => setDrawerVisible(false)} />
        </div>
        <GroupFilterList
          {...props}
          sliderCurrentGroup={currentGroup}
          className="slideGroupFilterList"
          handleClickItem={item => {
            setDrawerVisible(false);
            setCurrentGroup(item);
          }}
        />
      </Popup>
    </Fragment>
  );
}
