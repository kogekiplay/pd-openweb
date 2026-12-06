import { useState } from 'react';
import { Popup } from 'antd-mobile';
import cx from 'classnames';
import styled from 'styled-components';

const SearchCom = styled.div`
  display: flex;
  align-items: center;
  border-radius: var(--radius-pill);
  padding: 10px 10px 10px var(--space-3);
  .searchWrap {
    height: 32px;
    background-color: var(--color-background-primary);
    border-radius: var(--radius-pill);
    padding: var(--space-2) 14px;
  }
  .filterWrap {
    position: relative;
    width: 32px;
    height: 32px;
    display: flex;
    justify-content: center;
    align-items: center;
    background: var(--color-background-primary);
    border-radius: 50%;
    margin-left: 10px;
    &::after {
      content: '';
      position: absolute;
      top: -4px;
      right: -4px;
      bottom: -4px;
      left: -4px;
    }
  }
`;

const DrawerWrap = styled(Popup)`
  &.filterStepListWrapper {
    z-index: 100;
    position: fixed;
  }
`;

const AppContent = styled.div`
  width: 335px;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--color-background-primary);
  padding: calc(18px + constant(safe-area-inset-top)) constant(safe-area-inset-right)
    calc(10px + constant(safe-area-inset-bottom)) var(--space-4);
  padding: calc(18px + env(safe-area-inset-top, 0px)) env(safe-area-inset-right, 0px)
    calc(10px + env(safe-area-inset-bottom, 0px)) var(--space-4);
  box-sizing: border-box;
  border-radius: var(--radius-lg) 0 0 var(--radius-lg);
  .closeIcon {
    position: relative;
    width: 24px;
    height: 24px;
    text-align: center;
    line-height: 24px;
    background: var(--color-border-secondary);
    border-radius: 50%;
    &::after {
      content: '';
      position: absolute;
      top: -6px;
      right: -6px;
      bottom: -6px;
      left: -6px;
    }
  }
  .appList {
    flex: 1;
    overflow-y: auto;
  }
  .appItem {
    display: flex;
    align-items: center;
    height: 40px;
  }
`;

interface SearchWrapProps {
  projectId?: string | undefined;
  selectAppId?: string | undefined;
  apps?: { appId: string; appName: string }[] | undefined;
  handleSearchList?: ((filters: { appId?: string | undefined; searchValue?: string | undefined }) => void) | undefined;
}

export default function SearchWrap(props: SearchWrapProps) {
  const { apps = [], handleSearchList = () => {} } = props;
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [searchValue, setSearchValue] = useState<string | undefined>();
  const [selectAppId, setSelectAppId] = useState('all');

  return (
    <SearchCom>
      <div className="searchWrap flexRow alignItemsCenter flex">
        <i className="icon icon-h5_search textTertiary Font16 mRight10" />
        <input
          name="recordCollectSearchWrap"
          autoComplete="off"
          type="search"
          className="pAll0 Border0 w100"
          placeholder={_l('搜索')}
          value={searchValue}
          onChange={e => {
            const { value } = e.target;
            setSearchValue(value);
            handleSearchList({ searchValue: value });
          }}
          onKeyDown={e => {
            if (e.which === 13) {
              handleSearchList({ searchValue });
            }
          }}
        />
      </div>
      <div
        className="filterWrap"
        onClick={() => {
          setDrawerVisible(true);
        }}
      >
        <i
          className={cx('icon icon-filter Font20', {
            textTertiary: selectAppId === 'all',
            colorPrimary: selectAppId !== 'all',
          })}
        />
      </div>

      {drawerVisible ? (
        <DrawerWrap
          className="filterStepListWrapper"
          position="right"
          visible={drawerVisible}
          onMaskClick={() => setDrawerVisible(!drawerVisible)}
          onClose={() => setDrawerVisible(!drawerVisible)}
        >
          <AppContent>
            <div className="header flexRow alignItemsCenter mBottom10 pRight16">
              <div className="Font17 bold flex">{_l('按应用')}</div>
              <div className="closeIcon" onClick={() => setDrawerVisible(false)}>
                <i className="icon icon-close textTertiary" />
              </div>
            </div>
            <div className="appList pRight16">
              {[{ appId: 'all', appName: _l('全部') }].concat(apps).map(item => {
                return (
                  <div
                    key={item.appId}
                    className="Font14 appItem"
                    onClick={() => {
                      setSelectAppId(item.appId);
                      handleSearchList({ appId: item.appId });
                      setDrawerVisible(false);
                    }}
                  >
                    <div className="flex ellipsis">{item.appName}</div>
                    {selectAppId === item.appId && <i className="icon icon-done colorPrimary Font18" />}
                  </div>
                );
              })}
            </div>
          </AppContent>
        </DrawerWrap>
      ) : (
        ''
      )}
    </SearchCom>
  );
}
