import { useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import RecentOrCollectAppList from './RecentOrCollectAppList';

const Wrapper = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;

  .tabList {
    display: flex;
    padding: 0 var(--space-5);
    .tabItem {
      display: flex;
      align-items: center;
      padding: var(--space-2) var(--space-4);
      position: relative;
      cursor: pointer;
      border-radius: var(--radius-sm);
      font-size: var(--font-md);
      font-weight: bold;
      &::after {
        content: '';
        position: absolute;
        height: 3px;
        left: 8px;
        right: 8px;
        bottom: 0px;
        display: inline-block;
      }
      &.isCur {
        font-weight: bold;
        color: ${({ themeColor }) => themeColor};
        &::after {
          background-color: ${({ themeColor }) => themeColor};
        }
        &:hover {
          background: var(--color-background-primary) !important;
        }
      }
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .overflowAuto {
    overflow: auto;
  }
`;

const tabs = [
  { key: 'app', text: _l('应用') },
  { key: 'item', text: _l('应用项') },
];

export default function RecentApps(props: {
  projectId?: string | undefined;
  onMarkApp?: ((...args: never[]) => unknown) | undefined;
  recentApps?: ApiPayload[] | undefined;
  appLang?: ApiPayload;
  recentAppItems?: ApiPayload[] | undefined;
  dashboardColor: { themeColor?: string | undefined };
  loading?: boolean | undefined;
  currentTheme?: ApiPayload;
}) {
  const { projectId, onMarkApp, recentApps, appLang, recentAppItems, dashboardColor, loading, currentTheme } = props;
  const [currentTab, setCurrentTab] = useState('app');

  return (
    <Wrapper themeColor={dashboardColor.themeColor}>
      <div className="cardTitle">
        <div className="titleText">
          {currentTheme.recentIcon && <img src={currentTheme.recentIcon} />}
          {_l('最近使用')}
        </div>
        <div className="tabList">
          {tabs.map(item => {
            return (
              <div
                key={item.key}
                className={cx('tabItem', { isCur: item.key === currentTab })}
                onClick={() => setCurrentTab(item.key)}
              >
                {item.text}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex overflowAuto">
        <RecentOrCollectAppList
          projectId={projectId}
          apps={currentTab === 'app' ? recentApps : recentAppItems}
          appLang={appLang}
          onMarkApp={onMarkApp}
          loading={loading}
          draggable={false}
        />
      </div>
    </Wrapper>
  );
}
