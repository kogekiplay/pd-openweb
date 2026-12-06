import React, { useCallback, useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, FunctionWrap, Icon, LoadDiv, ScrollView, SvgIcon } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';
import {
  canSelectAppWorksheets,
  getAppSelectionState,
  toggleAppWorksheets,
  toggleWorksheet,
  type SelectableAppInfo,
  type SelectableWorksheetItem,
} from './selection';

const ContentWrapper = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  .appSearchInput {
    display: flex;
    position: relative;
    height: 36px;
    margin-top: var(--space-2);

    input {
      flex: 1;
      border: none;
      border-radius: var(--radius-pill);
      background-color: var(--color-background-secondary);
      padding: 0 18px 0 40px;
      &:hover {
        background-color: var(--color-background-hover);
      }
      &:focus {
        background-color: var(--color-background-primary);
        box-shadow: var(--shadow-sm);
      }
    }
    .searchIcon {
      position: absolute;
      top: 10px;
      left: 18px;
    }
    .searchClear {
      display: flex;
      justify-content: center;
      align-items: center;
      position: absolute;
      right: 3px;
      top: 3px;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      cursor: pointer;
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .emptyText {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    color: var(--color-text-secondary);
    font-size: 15px;
  }
  .appList {
    flex: 1;
    margin-top: var(--space-4);
    overflow: auto;
  }
`;

const Item = styled.div`
  display: flex;
  align-items: center;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  cursor: pointer;
  &.disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
  .expandIcon {
    font-size: 10px;
    margin-right: var(--space-2);
    color: var(--color-text-tertiary);
    cursor: pointer;
    &:hover {
      color: var(--color-primary);
    }
  }
  .ming.Checkbox {
    min-width: 18px;
    .Checkbox-box {
      margin: 0 !important;
    }
  }

  .appIcon {
    width: 24px;
    height: 24px;
    line-height: 16px;
    min-width: 24px;
    border-radius: 50%;
    margin: 0 10px;
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
  }
  &.isItem {
    padding-left: 48px;
    line-height: 16px;
  }
  &:hover {
    background: var(--color-background-hover);
  }
`;

interface SelectWorksheetState {
  keywords: string;
  expandIds: string[];
  items: Record<string, SelectableWorksheetItem[]>;
  selectWorksheets: SelectableWorksheetItem[];
  appPageIndex: number;
  loadingApp: boolean;
  isMoreApp: boolean;
  appList: SelectableAppInfo[];
  itemLoading: Record<string, boolean>;
}

type WorksheetChoice = Pick<SelectableWorksheetItem, 'workSheetId' | 'workSheetName' | 'iconUrl'> & {
  app?: (Pick<SelectableAppInfo, 'appName' | 'iconColor' | 'iconUrl'> & { appId?: string | undefined }) | undefined;
};

interface SelectWorksheetProps {
  projectId?: string | undefined;
  title?: React.ReactNode;
  onOk?(worksheets: WorksheetChoice[]): void;
  onClose?: (() => void) | undefined;
}

function SelectWorksheet(props: SelectWorksheetProps & { onClose: () => void }) {
  const { projectId, title, onClose, onOk = () => {} } = props;
  const searchRef = useRef<HTMLInputElement>(null);
  const appPromiseRef = useRef<ApiResult | null>(null);
  const appRequestIdRef = useRef(0);
  const onSearchRef = useRef<ReturnType<typeof _.debounce> | null>(null);
  const mountedRef = useRef(true);
  const appStateRef = useRef({
    appPageIndex: 1,
    appList: [] as SelectableAppInfo[],
    isMoreApp: false,
    loadingApp: false,
    keywords: '',
  });

  const [
    {
      keywords,
      expandIds,
      items,
      selectWorksheets,
      appPageIndex,
      loadingApp,
      isMoreApp,
      appList,
      itemLoading,
    },
    setData,
  ] = useSetState<SelectWorksheetState>({
    keywords: '',
    expandIds: [],
    items: {},
    selectWorksheets: [],
    appPageIndex: 1,
    loadingApp: true,
    isMoreApp: false,
    appList: [],
    itemLoading: {},
  });

  const getAppList = useCallback(
    (params: { appPageIndex?: number; keyword?: string } = {}) => {
      const current = appStateRef.current;
      const keyword = typeof params.keyword === 'string' ? params.keyword : current.keywords;
      const pageIndex = params.appPageIndex || current.appPageIndex;

      // 翻页加载更多时防止重复请求或无更多数据时继续拉取
      if (pageIndex > 1 && ((current.loadingApp && current.isMoreApp) || !current.isMoreApp)) {
        return;
      }

      appStateRef.current = { ...current, loadingApp: true, keywords: keyword };
      setData({ loadingApp: true });
      if (appPromiseRef.current && typeof appPromiseRef.current.abort === 'function') {
        appPromiseRef.current.abort();
      }

      const requestId = ++appRequestIdRef.current;
      const request = appManagementAjax.getAppsByProject({
        projectId,
        status: '',
        order: 3,
        pageIndex,
        pageSize: 50,
        keyword,
      });
      appPromiseRef.current = request;

      request
        .then(({ apps = [] }) => {
          if (!mountedRef.current || requestId !== appRequestIdRef.current) return;
          const fetchedApps = apps as unknown as SelectableAppInfo[];
          const nextAppList = pageIndex === 1 ? fetchedApps : appStateRef.current.appList.concat(fetchedApps);
          appStateRef.current = {
            ...appStateRef.current,
            appList: nextAppList,
            isMoreApp: fetchedApps.length >= 50,
            loadingApp: false,
            appPageIndex: pageIndex,
            keywords: keyword,
          };
          setData({
            appList: nextAppList,
            isMoreApp: fetchedApps.length >= 50,
            loadingApp: false,
            appPageIndex: pageIndex,
          });
        })
        .catch(() => {
          if (!mountedRef.current || requestId !== appRequestIdRef.current) return;
          appStateRef.current = { ...appStateRef.current, loadingApp: false };
          setData({ loadingApp: false });
        });
    },
    [projectId, setData],
  );

  const onScrollEnd = () => {
    if (isMoreApp && !loadingApp) {
      getAppList({ appPageIndex: appPageIndex + 1, keyword: keywords });
    }
  };

  useEffect(() => {
    onSearchRef.current = _.debounce((value: string) => {
      getAppList({ appPageIndex: 1, keyword: value });
    }, 500);

    return () => {
      onSearchRef.current?.cancel();
    };
  }, [getAppList]);

  useEffect(() => {
    mountedRef.current = true;
    getAppList({ appPageIndex: 1, keyword: '' });
    return () => {
      mountedRef.current = false;
      appRequestIdRef.current += 1;
      if (appPromiseRef.current && typeof appPromiseRef.current.abort === 'function') {
        appPromiseRef.current.abort();
      }
    };
  }, [getAppList]);

  const fetchItemList = (appId: string, { allSelect, app }: { allSelect?: boolean; app?: SelectableAppInfo } = {}) => {
    setData(previous => ({ itemLoading: { ...previous.itemLoading, [appId]: true } }));
    appManagementAjax
      .getAppItems({ appIds: [appId], isFilterCustomPage: true, projectId })
      .then(res => {
        if (!mountedRef.current) return;
        const sheets = ((res && res[appId]) || []) as unknown as SelectableWorksheetItem[];
        setData(previous => ({
          items: { ...previous.items, [appId]: sheets },
          selectWorksheets:
            allSelect && app
              ? toggleAppWorksheets({ worksheets: sheets, selectedWorksheets: previous.selectWorksheets, app })
              : previous.selectWorksheets,
          itemLoading: { ...previous.itemLoading, [appId]: false },
        }));
      })
      .catch(() => {
        if (!mountedRef.current) return;
        setData(previous => ({
          itemLoading: { ...previous.itemLoading, [appId]: false },
        }));
      });
  };

  const expandApp = (e: React.MouseEvent<HTMLElement, MouseEvent>, app: SelectableAppInfo) => {
    e.stopPropagation();
    setData(previous => {
      const isExpand = _.includes(previous.expandIds, app.appId);
      const newIds = isExpand
        ? previous.expandIds.filter(item => item !== app.appId)
        : previous.expandIds.concat(app.appId);
      return { expandIds: newIds };
    });
    if (!items[app.appId] && !itemLoading[app.appId]) {
      fetchItemList(app.appId);
    }
  };

  const handleSelectApps = (app: SelectableAppInfo) => {
    const loadedWorksheets = items[app.appId];
    if (!canSelectAppWorksheets(loadedWorksheets)) {
      return;
    }

    if (loadedWorksheets) {
      setData(previous => ({
        selectWorksheets: toggleAppWorksheets({
          worksheets: previous.items[app.appId] || loadedWorksheets,
          selectedWorksheets: previous.selectWorksheets,
          app,
        }),
      }));
    } else if (!itemLoading[app.appId]) {
      fetchItemList(app.appId, { allSelect: true, app });
    }
  };

  const handleSelectWorksheets = (item: SelectableWorksheetItem, app: SelectableAppInfo) => {
    setData(previous => ({
      selectWorksheets: toggleWorksheet(previous.selectWorksheets, item, app),
    }));
  };

  const renderAppList = () => {
    if (loadingApp && appPageIndex === 1 && !appList.length) {
      return <LoadDiv className="mTop20" />;
    }

    if (!appList.length) {
      return keywords ? (
        <div className="emptyText">{_l('无搜索结果')}</div>
      ) : (
        <div className="emptyText">{_l('没有可选择的应用')}</div>
      );
    }

    return (
      <ScrollView className="appList" onScrollEnd={onScrollEnd}>
        {appList.map(app => {
          const isExpand = _.includes(expandIds, app.appId);
          const worksheets = items[app.appId];
          const appSelectionState = getAppSelectionState(worksheets, selectWorksheets);
          const appSelectable = canSelectAppWorksheets(worksheets);
          return (
            <React.Fragment key={app.appId}>
              <Item
                className={appSelectable ? '' : 'disabled'}
                onClick={() => appSelectable && handleSelectApps(app)}
              >
                <Icon
                  icon={isExpand ? 'arrow-down' : 'arrow-right-tip'}
                  className="expandIcon"
                  onClick={e => expandApp(e, app)}
                />
                <Checkbox
                  checked={appSelectionState.checked}
                  disabled={!appSelectable}
                  clearselected={appSelectionState.indeterminate}
                />
                <div className="appIcon" style={{ backgroundColor: app.iconColor }}>
                  <SvgIcon url={app.iconUrl} fill="var(--color-white)" size={20} />
                </div>
                <div className="overflow_ellipsis">{app.appName}</div>
              </Item>
              {isExpand ? (
                itemLoading[app.appId] ? (
                  <LoadDiv size="small" />
                ) : worksheets && worksheets.length ? (
                  worksheets.map(item => {
                    const isItemChecked = selectWorksheets.some(v => v.workSheetId === item.workSheetId);

                    return (
                      <Item
                        key={item.workSheetId}
                        className="isItem"
                        onClick={() => handleSelectWorksheets(item, app)}
                      >
                        <Checkbox className="mRight10" checked={isItemChecked} />
                        <SvgIcon url={item.iconUrl} fill={app.iconColor} size={16} />
                        <div className="overflow_ellipsis mLeft6">{item.workSheetName}</div>
                      </Item>
                    );
                  })
                ) : (
                  <div className="textSecondary mLeft26">{_l('没有可用工作表')}</div>
                )
              ) : (
                ''
              )}
            </React.Fragment>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <Dialog
      visible={true}
      type="fixed"
      width={480}
      title={title}
      okText={_l('确认')}
      onOk={() => {
        onOk(selectWorksheets);
        onClose();
      }}
      onCancel={onClose}
    >
      <ContentWrapper>
        <div className="appSearchInput">
          <Icon icon="search" className="searchIcon Font16 textSecondary" />
          <input
            name="functionsDialogSelectWorksheet"
            autoComplete="off"
            type="text"
            autoFocus
            value={keywords}
            onChange={e => {
              const value = e.target.value.trim();
              setData({ keywords: value, appPageIndex: 1 });
              onSearchRef.current?.(value);
            }}
            ref={searchRef}
            placeholder={_l('搜索应用名称')}
          />
          {keywords && (
            <div
              className="searchClear"
              onClick={() => {
                if (searchRef.current) searchRef.current.value = '';
                setData({ keywords: '', appPageIndex: 1 });
                onSearchRef.current?.('');
              }}
            >
              <Icon type="cancel" className="textTertiary Font16" />
            </div>
          )}
        </div>

        {renderAppList()}
      </ContentWrapper>
    </Dialog>
  );
}

export default (props: SelectWorksheetProps) =>
  FunctionWrap(SelectWorksheet, { ...props } as SelectWorksheetProps & { onClose: () => void });
