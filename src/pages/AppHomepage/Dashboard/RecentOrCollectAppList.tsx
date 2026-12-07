type DashboardAppItem = {
  id: string;
  itemId: string;
  type?: number;
  item?: DashboardAppItem;
  name?: string;
  itemName?: string;
  createType?: number;
  urlTemplate?: string;
  sectionId: string;
  pcNaviStyle?: number;
  selectAppItmeType?: number;
  icon?: string;
  itemUrl?: string;
  iconUrl?: string;
  iconColor?: string;
  isMarked?: boolean;
};

import { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import collectAppEmptyPng from 'staticfiles/images/collect_app.png';
import recentEmptyPng from 'staticfiles/images/time.png';
import styled from 'styled-components';
import { Icon, MdLink, SortableList } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import autoSize from 'ming-ui/components/AutoSize';
import AppIconTile from 'src/components/AppIconTile';
import { navigateTo } from 'src/router/navigateTo';
import { addBehaviorLog } from 'src/utils/project';
import AppStatusComp from '../AppCenter/components/AppStatus';
import { getAppItemUrl, getAppNavigateUrl, transferExternalLinkUrl } from '../AppCenter/utils';
import './style.less';

const Wrapper = styled.div`
  display: flex;
  overflow: hidden;
  margin: 0;
  padding: 0 var(--space-5);

  .listWrapper {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    &.isFold {
      max-height: 116px;
    }
  }
  .appItemWrapper {
    flex: 1;
    min-width: 180px;
    height: 54px;
    border-radius: var(--radius-md);
    margin: var(--space-1) 0;
    cursor: pointer;
    &:hover,
    &:focus-within {
      background: var(--color-background-hover);
      .markStarIcon {
        display: inline-flex;
      }
    }
  }
  @media (hover: none) and (pointer: coarse) {
    .appItemWrapper .markStarIcon {
      display: inline-flex;
      opacity: 0.72;
    }
  }
`;

const AppItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-2);

  .appIcon {
    flex-shrink: 0;
  }
  .textContent {
    margin-left: 10px;
    min-width: 0;
    .titleName {
      font-size: var(--font-md);
      color: var(--color-text-primary);
    }
    .appName {
      font-size: var(--font-xs);
      color: var(--color-text-tertiary);
    }
  }
  .markStarIcon {
    display: none;
    align-items: center;
    justify-content: center;
    text-align: center;
    width: 32px;
    height: 32px;
    min-width: 32px;
    line-height: 32px;
    margin-right: -4px;
    border-radius: var(--radius-md);
    &:hover {
      background: var(--color-background-hover);
      opacity: 1;
    }
    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px var(--pd-focus-ring, var(--color-primary-focus));
    }

    .icon-task-star {
      color: var(--color-yellow-dark);
    }
    .icon-star-hollow {
      color: var(--color-text-tertiary);
      &:hover {
        color: var(--color-primary);
      }
    }
  }
`;

const ListItemSkeleton = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 48px;
  margin-bottom: var(--space-5);
  .iconSkeleton {
    width: 36px;
    height: 36px;
    min-width: 36px;
    border-radius: var(--radius-md);
    background-color: var(--color-background-secondary);
  }
  .textSkeleton {
    width: 60px;
    height: 20px;
    border-radius: var(--radius-pill);
    background-color: var(--color-background-secondary);
    margin-left: 6px;
  }
`;

const getToUrl = ({ item, projectId }: { projectId?: string; [key: string]: any }) => {
  const { id: appId, sectionId: appSectionId, itemId: worksheetId } = item;

  if (item.createType === 1) {
    return transferExternalLinkUrl(item.urlTemplate, projectId!, appId);
  }

  return item.type
    ? getAppItemUrl(appId, appSectionId, worksheetId)
    : getAppNavigateUrl(appId, item.pcNaviStyle, item.selectAppItmeType);
};

const renderListSkeleton = () => {
  return Array.from({ length: 6 }).map((_, index) => {
    return (
      <ListItemSkeleton key={index}>
        <div className="iconSkeleton pd-shimmer"></div>
        <div className="textSkeleton pd-shimmer"></div>
      </ListItemSkeleton>
    );
  });
};

// 【原先包了 forwardRef 但渲染函数只有一个形参】React 会报
//   forwardRef render functions accept exactly two parameters: props and ref.
// 两个调用点（RecentApps / CollectionApps）都没有传 ref，这层包装没有作用，去掉。
const RecentOrCollectAppList = (props: any) => {
  const {
    apps = [],
    loading,
    isCollect,
    onAppSorted,
    projectId,
    appLang,
    isFold,
    setIsOverflow,
    width,
    draggable,
    onMarkApp,
  } = props;
  const [sortIds, setSortIds] = useState<string[]>([]);
  const [blankBlockCount, setBlankBlockCount] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const minWidth = 180;

  useEffect(() => {
    setSortIds(apps.map((item: DashboardAppItem) => (item.type ? item.itemId : item.id)));
  }, [apps]);

  useEffect(() => {
    const columnSize = Math.floor((width - 40) / minWidth);
    const number = apps.length % columnSize;
    setBlankBlockCount(!number ? 0 : columnSize - number);

    setTimeout(() => {
      setIsOverflow && setIsOverflow(listRef.current && listRef.current.scrollHeight > 116);
    }, 100);
  }, [apps, listRef.current, width]);

  const renderEmpty = () => {
    return (
      <div className="emptyWrapper">
        <img src={isCollect ? collectAppEmptyPng : recentEmptyPng} />
        {isCollect ? <span>{_l('没有收藏')}</span> : <span>{_l('没有最近使用')}</span>}
      </div>
    );
  };

  const renderItem = (data: DashboardAppItem | { item: DashboardAppItem }) => {
    const item = (data.item || data) as DashboardAppItem;

    if (!item.id) return null;

    const appName = _.get(_.find(appLang, { key: item.id }), 'value') || item.name;
    const itemName = _.get(_.find(appLang, { key: item.itemId }), 'value') || item.itemName;

    const onAddBehaviorLog = (item: DashboardAppItem) => {
      switch (item.type) {
        case 0:
          addBehaviorLog('app', item.id);
          break;
        case 1:
          addBehaviorLog('customPage', item.itemId);
          break;
        case 2:
          addBehaviorLog('worksheet', item.itemId);
          break;
        default:
          addBehaviorLog('app', item.id);
          break;
      }
    };

    const onAppItemClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();

      onAddBehaviorLog(item); // 浏览应用/应用项埋点
      if (item.createType === 1) {
        //是外部链接应用
        window.open(transferExternalLinkUrl(item.urlTemplate, projectId, item.id));
      } else {
        item.type
          ? navigateTo(getAppItemUrl(item.id, item.sectionId, item.itemId))
          : navigateTo(getAppNavigateUrl(item.id, item.pcNaviStyle, item.selectAppItmeType));
      }
    };

    return (
      <MdLink className="stopPropagation" to={getToUrl({ item, projectId })} onClick={onAppItemClick}>
        <AppItem>
          <div className="flexRow alignItemsCenter">
            <AppIconTile
              className="appIcon"
              icon={item.type ? undefined : item.icon}
              iconUrl={item.type ? item.itemUrl : item.iconUrl}
              iconColor={item.iconColor}
              size={36}
              iconSize={20}
              radiusToken="md"
              variant={item.type ? 'item' : 'app'}
            >
              <AppStatusComp {..._.pick(item, ['isGoodsStatus', 'isNew', 'fixed', 'appStatus'])} isRecent={true} />
            </AppIconTile>
            <div className="textContent">
              <div className="titleName overflow_ellipsis" title={item.type ? itemName : appName}>
                {item.type ? itemName : appName}
              </div>
              {!!item.type && (
                <div className="appName overflow_ellipsis" title={appName}>
                  {appName}
                </div>
              )}
            </div>
          </div>
          <Tooltip title={item.isMarked ? _l('取消收藏') : _l('收藏')} placement="bottom">
            <div
              className="markStarIcon stopPropagation"
              role="button"
              tabIndex={0}
              aria-label={item.isMarked ? _l('取消收藏') : _l('收藏')}
              aria-pressed={!!item.isMarked}
              onClick={e => {
                e.stopPropagation();
                e.preventDefault();
                onMarkApp({
                  projectId,
                  isMark: !item.isMarked,
                  appId: item.id,
                  ..._.pick(item, ['type', 'itemId', 'itemName', 'itemUrl']),
                });
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  e.preventDefault();
                  onMarkApp({
                    projectId,
                    isMark: !item.isMarked,
                    appId: item.id,
                    ..._.pick(item, ['type', 'itemId', 'itemName', 'itemUrl']),
                  });
                }
              }}
            >
              <Icon className="Font16" icon={item.isMarked ? 'task-star' : 'star-hollow'} />
            </div>
          </Tooltip>
        </AppItem>
      </MdLink>
    );
  };

  return (
    <Wrapper>
      {loading && renderListSkeleton()}
      {!loading &&
        (!apps.length ? (
          renderEmpty()
        ) : (
          <div ref={listRef} className={cx('listWrapper', { isFold })}>
            <SortableList
              canDrag={draggable}
              items={sortIds
                .map(id => {
                  const it = _.find(apps, app => (app.type ? app.itemId === id : app.id === id));

                  return it ? { ...it, uniqueId: `${it.id}-${it.itemId}` } : undefined;
                })
                .filter(item => !_.isUndefined(item))}
              renderItem={renderItem}
              itemKey="uniqueId"
              itemClassName="appItemWrapper"
              helperClass="collectAppDragItem"
              onSortEnd={newItems => {
                const newSortIds = newItems.map(app => (app.type ? app.itemId : app.id));
                setSortIds(newSortIds);
                onAppSorted({ appIds: newSortIds, projectId, sortType: 1 });
              }}
            />

            {!!blankBlockCount &&
              Array.from({ length: blankBlockCount }).map((_, index) => (
                <div key={index} className="Visibility appItemWrapper" />
              ))}
          </div>
        ))}
    </Wrapper>
  );
};

export default autoSize(RecentOrCollectAppList);
