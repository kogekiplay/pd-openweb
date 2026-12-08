import React, { useEffect, useState } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import { TinyColor } from '@ctrl/tinycolor';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import smartSearchAjax from 'src/api/smartSearch';
import AppIconTile from 'src/components/AppIconTile';
import { transferExternalLinkUrl } from 'src/pages/AppHomepage/AppCenter/utils';
import store from 'src/redux/configureStore';
import { pathCompletion } from 'src/utils/common';
import { renderText } from 'src/utils/control';
import { VersionProductType } from 'src/utils/enum';
import { addBehaviorLog, getCurrentProject, getFeatureStatus } from 'src/utils/project';
import { GLOBAL_SEARCH_LIST_SETTING, SEARCH_APP_ITEM_TYPE } from '../enum';
import { buildGlobalSearchUrl, getAppResultCodeText } from '../utils';
import TextHeightLine from './TextHeightLine';

const Box = styled.div`
  padding-bottom: var(--space-3);
  .title {
    margin-left: 14px;
    display: flex;
    align-items: center;
  }
  .noData {
    margin-left: 14px;
    font-size: var(--font-xs);
    color: var(--color-text-secondary);
    display: flex;
    align-items: center;
  }
  .noData .icon {
    color: var(--color-primary) !important;
  }
  .list .listItem {
    width: 100%;
    border-radius: var(--radius-sm);
    height: 56px;
    cursor: pointer;
    position: relative;
    .moreActionMask {
      position: absolute;
      top: 0;
      right: 0;
      width: 200px;
      height: 100%;
      background: linear-gradient(271deg, var(--color-background-card) 0%, transparent 100%);
      border-radius: var(--radius-sm);
      align-items: center;
      justify-content: end;
      display: none;
      .moreAction {
        width: 28px;
        height: 28px;
        background: var(--color-background-primary);
        box-shadow: var(--shadow-sm);
        border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
        border: 1px solid var(--color-border-secondary);
        display: flex;
        align-items: center;
        justify-content: center;
        &:hover {
          background: var(--color-background-hover);
        }
      }
    }
  }
  .list .listItem:hover,
  .list .listItem.highlight,
  .showMore.highlight {
    background: var(--color-background-hover);
    .moreActionMask {
      display: flex;
    }
  }
  .list .listItem .avatarCon {
    margin-right: var(--space-2);
    margin-left: 14px;
    width: 32px;
    height: 32px;
    border-radius: var(--radius-circle);
    background: var(--color-background-secondary);
    text-align: center;
    line-height: 32px;
    min-width: 32px;
  }
  .list .listItem .avatarCon svg {
    vertical-align: middle !important;
  }
  .list .listItem .listItemInfo {
    flex: 1;
    height: 100%;
    padding: var(--space-2) 0;
    width: calc(100% - 54px);
  }
  .list .listItem .listItemInfoColumCenter {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .list .listItem .listItemInfoDes {
    position: relative;
  }
  .list .listItem .listItemInfoDes p {
    position: absolute;
    width: 100%;
    font-size: var(--font-sm);
    color: var(--color-text-secondary);
  }
  .list .listItem .listItemInfo .listItemInfoTitle {
    height: 20px;
    line-height: 20px;
    display: flex;
  }
  .showMore {
    display: flex;
    align-items: center;
    padding: 10px 0;
  }
  .showMore:hover {
    background: var(--color-background-hover);
  }
  .splitDot {
    width: 4px;
    height: 4px;
    background: var(--color-text-placeholder);
    margin-left: 6px;
    margin-right: 6px;
    display: inline-block;
    vertical-align: middle;
    border-radius: 50%;
    margin-top: -2px;
  }
  .splitVertical {
    width: 1px;
    height: 12px;
    background: var(--color-text-placeholder);
    margin-left: 6px;
    margin-right: 6px;
    display: inline-block;
    vertical-align: middle;
  }
`;

const MoreOperateMenu = styled.ul`
  background: var(--color-background-card);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
  width: 160px;
  font-size: var(--font-sm);
  color: var(--color-text-title);
  padding: var(--space-1) 0;
  li {
    line-height: 36px;
    padding: 0 var(--space-6);
    cursor: pointer;
    &:hover {
      background-color: var(--color-primary-solid);
      color: var(--color-white);
    }
  }
`;

interface SearchListItem {
  itemType: number;
  itemId: string;
  appId: string;
  name?: string | undefined;
  value?: string | undefined;
  title?: string | undefined;
  titleControlId?: string | undefined;
  appName?: string | undefined;
  rowId?: string | undefined;
  sectionId?: string | undefined;
  iconUrl?: string | undefined;
  color?: string | undefined;
  updateTime?: string | undefined;
  createTime?: string | undefined;
  createType?: number | undefined;
  urlTemplate?: string | undefined;
}
interface AppListData {
  list?: SearchListItem[] | undefined;
  titleControls?: FormControl[] | undefined;
  total?: number | undefined;
  nextPage?: boolean | undefined;
}
interface AppListProps {
  data?: AppListData | undefined;
  needShowMore?: boolean | undefined;
  explore?: boolean | undefined;
  dataKey?: string | undefined;
  viewAll?: boolean | undefined;
  searchKeyword?: string | undefined;
  closeDialog?: (() => void) | undefined;
  needTime?: boolean | undefined;
  needTitle?: boolean | undefined;
  currentProjectName?: string | undefined;
  className?: string | undefined;
  extendButtons?: React.ReactNode[] | null | undefined;
  title?: React.ReactNode;
  resultCode?: number | null | undefined;
  start?: boolean | undefined;
  onStartBetween?: (() => void) | null | undefined;
  isApp?: boolean | undefined;
  sortTime?: string | undefined;
  appId?: string | undefined;
  viewName?: boolean | undefined;
  loadMore?: boolean | undefined;
  getNextPage?: (() => void) | undefined;
  currentProjectId?: string | undefined;
  update?: (() => void) | undefined;
  disableLegacyKeyNav?: boolean | undefined;
}

export default function AppList(props: AppListProps) {
  const {
    data = {},
    needShowMore = false,
    dataKey = '',
    viewAll = false,
    searchKeyword = '',
    closeDialog = undefined,
    needTime = false,
    needTitle = false,
    currentProjectName = '',
    className = '',
    extendButtons = null,
    title = undefined,
    resultCode = null,
    start = false,
    onStartBetween = null,
    isApp = false,
    sortTime = 'updateTime',
    appId,
    viewName = true,
    loadMore = false,
    getNextPage = () => {},
    currentProjectId,
    update = () => {},
    disableLegacyKeyNav = false,
  } = props;

  const settingInfo = GLOBAL_SEARCH_LIST_SETTING[dataKey as keyof typeof GLOBAL_SEARCH_LIST_SETTING];

  const [list, setList] = useState(data.list || []);
  const [expand, setExpand] = useState(false);
  const [keyCodeStart, setKeyCodeStart] = useState(start);
  const [current, setCurrent] = useState(-1);
  const [countFlag, setCountFlag] = useState(0);
  const [keyCode, setKeyCode] = useState<number | null>(null);
  const [buttons, setButtons] = useState<AppListProps['extendButtons']>(undefined);
  const [timeKey, setTimeKey] = useState(sortTime);
  const [id, setId] = useState<string>();
  const [nextPage, setNextPage] = useState<boolean | undefined>(false);
  const [optionVisibleId, setOptionVisibleId] = useState<string | number | undefined>(-1);
  let count = 0;

  useEffect(() => {
    if (disableLegacyKeyNav) return undefined;
    document.addEventListener('keydown', switchHandle);
    return () => document.removeEventListener('keydown', switchHandle);
  }, [disableLegacyKeyNav]);

  useEffect(() => {
    if (sortTime === timeKey) return;
    setTimeKey(sortTime);
  }, [sortTime]);

  useEffect(() => {
    setId(appId);
  }, [appId]);

  useEffect(() => {
    if (!data.list) return;
    data.list = data.list.map(l => {
      return {
        ...l,
        value: l.value
          ? l.value
              .split('|')
              .filter(text => text.includes(searchKeyword))
              .join(' ')
          : '',
      };
    });
    if (viewAll || needShowMore) {
      setList(_.slice(data.list, 0, 5));
    } else {
      setList(data.list);
    }

    if (dataKey === 'record') {
      setNextPage(data.nextPage);
    }
  }, [data]);

  useEffect(() => {
    setButtons(extendButtons);
  }, [extendButtons]);

  useEffect(() => {
    setKeyCodeStart(start);
  }, [start]);

  useEffect(() => {
    if (!keyCode) return;
    switchFun();
  }, [countFlag]);

  const switchFun = () => {
    if (!keyCodeStart) return;

    if (keyCode === 13 && current > -1) {
      skipHandle(list[current]!);
    }

    if (keyCode === 13 && current === -2) {
      needShowMore ? expandHandle() : clickShowHandle();
    }

    if ([38, 40].indexOf(keyCode!) < 0) return;

    let _index = -1;

    if (current === -2) {
      keyCode === 40 && (_index = -1);
      keyCode === 38 && (_index = list.length - 1);
      if (keyCode === 40 && onStartBetween) {
        onStartBetween();
        count = 0;
        setCountFlag(0);
      }
    } else if (keyCode === 40 && current + 1 < list.length) {
      _index = current + 1;
    } else if (keyCode === 38 && current - 1 > -1) {
      _index = current - 1;
    } else if ((viewAll && data.total! > 5) || needShowMore) {
      _index = -2;
    } else {
      _index = -1;
      if (onStartBetween) {
        onStartBetween();
        count = 0;
        setCountFlag(0);
      }
    }

    setCurrent(_index);
  };

  const switchHandle = (e: KeyboardEvent) => {
    e.stopPropagation();
    if ([38, 40, 13].indexOf(e.keyCode) > -1) {
      setKeyCode(e.keyCode);
      count = count + 1;
      setCountFlag(count);
    }
  };

  const clickShowHandle = () => {
    const { viewAll } = props;

    if (viewAll) {
      closeDialog && closeDialog();
      return;
    }
  };

  const expandHandle = () => {
    let sign = expand;
    setList(sign ? _.slice(data.list, 0, 5) : data.list!);
    setExpand(!sign);
  };

  const getTitle = (item: SearchListItem) => {
    if (dataKey === 'record') {
      const { titleControls = [] } = data;
      const control = titleControls.find(l => l.controlId === item.titleControlId);
      return control ? renderText({ ...control, value: item.title || '' }) || item.title : item.title || '';
    }

    return item.itemType === 3 ? item.appName || '' : item.name || '';
  };

  const skipHandle = (item: SearchListItem) => {
    let url = '';

    if (_.get(store.getState().chat, 'currentSession.id')) {
      return;
    }

    if (dataKey === 'app') {
      //埋点
      const typeObj: Record<number, string> = { 0: 'worksheet', 1: 'customPage', 2: 'app', 3: 'app' };
      addBehaviorLog(typeObj[item.itemType]!, item.itemType === 3 || item.itemType === 2 ? item.appId : item.itemId);

      const parameter = [
        item.appId,
        item.sectionId,
        !_.includes([item.appId, item.sectionId], item.itemId) && item.itemType !== 2 ? item.itemId : '',
      ];
      url =
        item.createType === 1
          ? transferExternalLinkUrl(item.urlTemplate!, currentProjectId!, item.appId)
          : encodeURI(pathCompletion(`/app/${parameter.filter(o => o).join('/')}`));
    } else {
      url = encodeURI(pathCompletion(`/app/${item.appId}/${item.itemId}/row/${item.rowId}`));
    }

    window.open(url);
  };

  const setFilter = (item: SearchListItem, isApp?: boolean | undefined) => {
    const { itemType, itemId, appId } = item;

    smartSearchAjax
      .setFilter({
        projectId: currentProjectId,
        itemType: isApp ? 3 : itemType,
        appId,
        itemId: isApp ? appId : itemId,
      })
      .then(res => {
        if (res) {
          alert(_l('成功'));
          update();
        } else alert(_l('失败'), 2);
      });
    setOptionVisibleId(-1);
  };

  const renderEmpty = () => {
    if (list && list.length > 0) return null;

    const needUpdate =
      dataKey === 'record' && getFeatureStatus(currentProjectId, VersionProductType.globalSearch) !== '1';

    const { allowSuperSearch } = getCurrentProject(currentProjectId);

    if (dataKey === 'record' && !allowSuperSearch) {
      return <div className="noData">{_l('“%0”功能不可用', currentProjectName)}</div>;
    }

    if ((resultCode && [3, 2].indexOf(resultCode) > -1) || needUpdate) {
      return <div className="noData">{getAppResultCodeText(needUpdate ? 3 : resultCode, currentProjectName)}</div>;
    }

    return (
      <div className="noData">{`${
        dataKey === 'app' ? _l('没有搜索到相关应用和应用项') : _l('没有搜索到相关记录')
      }，${_l('可尝试更换关键字搜索')}`}</div>
    );
  };

  return (
    <Box className={`globalSearchAllList ${className}`}>
      {needTitle && (
        <div className="title Font14 Bold mBottom12 mTop20">
          {title || settingInfo.label}
          {buttons && buttons.map(item => item)}
        </div>
      )}
      {renderEmpty()}
      <ul className="list">
        {list &&
          list.map((item, index: number) => {
            const safeColor = typeof item.color === 'string' && item.color.length >= 7 ? item.color : '';
            return (
              <li
                className={cx('listItem valignWrapper', {
                  highlight: (!disableLegacyKeyNav && start && current === index) || optionVisibleId === item.rowId,
                })}
                data-palette-result-item="true"
                key={`globalSearchAllList-${item.rowId || item.appId}-${dataKey}${index}`}
                onClick={() => skipHandle(item)}
              >
                {dataKey === 'app' && item.itemType === 3 ? (
                  <AppIconTile
                    className="mLeft14 mRight8 flexShrink0"
                    iconUrl={item.iconUrl}
                    iconColor={item.color}
                    size={32}
                    iconSize={18}
                    radiusToken="sm"
                    variant="app"
                  />
                ) : (
                  <div
                    className="avatarCon"
                    style={{
                      background:
                        dataKey === 'record' && safeColor
                          ? new TinyColor(safeColor).setAlpha(0.06).toRgbString()
                          : 'var(--color-background-secondary)',
                    }}
                  >
                    <SvgIcon
                      url={item.iconUrl}
                      fill={dataKey === 'record' ? item.color : 'var(--color-text-secondary)'}
                      size={18}
                    />
                  </div>
                )}
                <div className={cx('listItemInfo', { listItemInfoColumCenter: item.itemType === 3 })}>
                  <p className="listItemInfoTitle Font14 Bold mBottom0">
                    <TextHeightLine
                      className="Font14 mLeft8 ellipsis flex"
                      heightLineText={searchKeyword}
                      text={getTitle(item)}
                    />
                    {dataKey === 'record' && needTime && (
                      <span className="mRight20 textSecondary Font12 Normal">
                        {timeKey === 'updateTime' ? _l('更新时间：') : _l('创建时间')} {createTimeSpan(item[timeKey as 'updateTime' | 'createTime']!)}
                      </span>
                    )}
                  </p>
                  {item.itemType !== 3 && (
                    <div className="listItemInfoDes mLeft8 mTop4">
                      <p className="ellipsis">
                        {dataKey === 'record' ? item.name : SEARCH_APP_ITEM_TYPE[item.itemType]}
                        {!isApp && viewName && (
                          <React.Fragment>
                            <span className="splitDot" />
                            {item.appName}
                          </React.Fragment>
                        )}

                        {dataKey === 'record' ? (
                          item.value ? (
                            <React.Fragment>
                              <span className="splitVertical" />
                              <TextHeightLine className="" heightLineText={searchKeyword} text={item.value || ''} />
                            </React.Fragment>
                          ) : null
                        ) : null}
                      </p>
                    </div>
                  )}
                </div>
                {dataKey === 'record' && (
                  <div className="moreActionMask" onClick={e => e.stopPropagation()}>
                    <Trigger
                      popupVisible={optionVisibleId === item.rowId}
                      action={['click']}
                      popupAlign={{ points: ['tr', 'br'] }}
                      onPopupVisibleChange={visible => setOptionVisibleId(visible ? item.rowId : -1)}
                      mask={true}
                      popup={
                        <MoreOperateMenu>
                          {viewName && (
                            <li key="MoreOperateMenu-list-0" onClick={() => setFilter(item, true)}>
                              {_l('不再搜索此应用')}
                            </li>
                          )}
                          <li key="MoreOperateMenu-list-1" onClick={() => setFilter(item)}>
                            {_l('不再搜索此表')}
                          </li>
                        </MoreOperateMenu>
                      }
                    >
                      <div className="moreAction">
                        <Icon icon="moreop" className="Font18 textTertiary" />
                      </div>
                    </Trigger>
                  </div>
                )}
              </li>
            );
          })}
      </ul>
      {needShowMore && data.total! > 5 && (
        <div
          className={cx('pLeft20 showMore', { highlight: !disableLegacyKeyNav && start && current === -2 })}
          data-palette-result-item="true"
          onClick={expandHandle}
        >
          <Icon icon={expand ? 'expand_less' : 'more_horiz'} className="textTertiary Font18" />
          <a
            className="text mLeft24 textTertiary"
            onClick={event => {
              event.stopPropagation();
              expandHandle();
            }}
          >
            {expand ? _l('收起') : _l('显示更多')}
          </a>
        </div>
      )}
      {viewAll && data.total! > 5 && (
        <div
          className={cx('pLeft20 showMore', { highlight: !disableLegacyKeyNav && start && current === -2 })}
          data-palette-result-item="true"
        >
          <Icon icon="more_horiz" className="textTertiary Font18" />
          <a
            href={pathCompletion(
              buildGlobalSearchUrl({ searchKey: searchKeyword, searchType: settingInfo.key, appId: id }),
            )}
            className="text mLeft24 textTertiary"
            onClick={clickShowHandle}
          >
            {_l('查看全部')}
          </a>
        </div>
      )}
      {loadMore && nextPage && list.length < 10 && (
        <div className={cx('pLeft20 showMore', { highlight: start && current === -2 })}>
          <Icon icon="more_horiz" className="textTertiary Font18" />
          <a className="text mLeft24 textTertiary" onClick={getNextPage}>
            {_l('加载更多')}
          </a>
        </div>
      )}
    </Box>
  );
}
