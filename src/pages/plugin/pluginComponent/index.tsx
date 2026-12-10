import { useCallback, useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import { Switch } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import bg from 'staticfiles/images/plugin_bg.png';
import styled from 'styled-components';
import { Dropdown, Icon, LoadDiv, ScrollView, Support, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { hasPermission } from 'src/components/checkPermission';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import { getRequest, pathCompletion } from 'src/utils/common';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import {
  API_EXTENDS,
  enableOptionList,
  PLUGIN_TYPE,
  pluginApiConfig,
  pluginConfigType,
  pluginConstants,
  tabList,
} from '../config';
import { getPluginOperateText } from '../util';
import ImportPlugin from './ImportPlugin';
import { runPluginRequest } from './requestKey';
import OperateColumn from './OperateColumn';
import PluginConfig from './PluginConfig';

interface RequestQuery {
  tab?: string | undefined;
}

const Wrapper = styled.div`
  background: var(--color-background-primary);
  min-height: 100%;
  .headerWrapper {
    height: 260px;
    background: linear-gradient(180deg, var(--color-background-primary) 0%, var(--color-background-secondary) 100%);
    box-sizing: border-box;

    .headerContent {
      padding: 80px 0 0 50px;
      background: url(${bg}) no-repeat right;
      background-size: auto 100%;
      width: 100%;
      height: 100%;
    }
  }
  .navTab {
    margin-top: -48px;
    ul {
      text-align: center;
      li {
        display: inline-block;
        margin: 0 30px;
        box-sizing: border-box;
        border-bottom: 4px solid transparent;
        a {
          height: 44px;
          color: var(--color-text-title);
          padding: 10px;
          font-weight: 600;
          display: inline-block;
          font-size: var(--font-lg);
        }
        &.isCur {
          border-bottom: 4px solid var(--color-primary);
          a {
            color: var(--color-primary-text);
          }
        }
      }
    }
  }
  .contentWrapper {
    display: flex;
    flex-direction: column;
    padding: var(--space-8);
    .contentHeader {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-3);
      .searchInput {
        width: 220px;
        min-width: 220px;
        height: 36px;
        margin-right: var(--space-6);
      }
      .filterDropdown {
        width: 120px;
        .Dropdown--input {
          padding: var(--space-1) var(--space-2) var(--space-1) var(--space-3);
        }
      }
      .headerBtn {
        padding: var(--space-2) var(--space-6);
        background: var(--color-primary-solid);
        border-radius: var(--radius-pill);
        color: var(--color-white);
        display: inline-block;
        cursor: pointer;

        &:hover {
          background: var(--color-primary-dark);
        }
      }
    }
  }
`;

const PluginListBox = styled.div`
  .headTr {
    display: flex;
    align-items: center;
    margin: 0;
    padding: 14px var(--space-2);
    border-bottom: 1px solid var(--color-border-secondary);
  }

  .dataItem {
    display: flex;
    align-items: center;
    margin: 0;
    padding: var(--space-2);
    border-bottom: 1px solid var(--color-border-secondary);
    cursor: pointer;
    &.isActive {
      background: var(--color-background-card);
    }
    &:hover {
      background: var(--color-background-card);
      .name {
        color: var(--color-primary-text);
      }
    }

    .ant-switch-checked {
      background-color: var(--color-task);
    }
  }

  .name {
    padding-right: var(--space-2);
    width: 0;
    flex: 9;
  }
  .developers,
  .operateTime {
    flex: 5;
  }
  .state,
  .currentVersion,
  .createTime {
    flex: 3;
  }
  .operate {
    flex: 1;
    text-align: right;
    .operateIcon {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: var(--color-text-tertiary);
      background: var(--color-background-primary);

      &:hover {
        color: var(--color-primary);
        background: var(--color-background-primary) !important;
      }
    }
  }
`;

const NoDataWrapper = styled.div`
  text-align: center !important;
  .iconCon {
    width: 130px;
    height: 130px;
    line-height: 130px;
    background: var(--color-background-secondary);
    border-radius: 50%;
    margin: 64px auto 0;
    color: var(--color-text-tertiary);
  }
`;

let getListRequest: ApiResult | null = null;

interface PluginListItem {
  id: string;
  state?: number;
  name?: string;
  description?: string;
  icon?: string;
}

export default function PluginComponent(props: { currentProjectId: string; myPermissions: ApiPayload; pluginType?: ApiPayload; match?: { params?: { type?: string } }; currentProjectName?: string | undefined }) {
  const { currentProjectId, myPermissions = [], pluginType = PLUGIN_TYPE.VIEW } = props;
  const hasManagePluginAuth = hasPermission(myPermissions, PERMISSION_ENUM.MANAGE_PLUGINS);
  const hasDevelopPluginAuth =
    _.get(
      _.find(md.global.Account.projects, item => item.projectId === currentProjectId),
      'allowPlugin',
    ) || hasPermission(myPermissions, PERMISSION_ENUM.DEVELOP_PLUGIN);
  const request = getRequest() as ReturnType<typeof getRequest> & RequestQuery;

  const [fetchState, setFetchState] = useSetState<{ loading: boolean; pageIndex: number; noMore: boolean; keyWords: string; state: string | number | undefined }>({
    pageIndex: 1,
    loading: true,
    noMore: false,
    state: 2,
    keyWords: '',
  });
  const [pluginList, setPluginList] = useState<PluginListItem[]>([]);
  const [currentTab, setCurrentTab] = useState(
    hasDevelopPluginAuth ? request.tab || localStorage.getItem('viewPluginTab') || 'myPlugin' : 'project',
  );
  const [pluginConfig, setPluginConfig] = useState<{ visible: boolean; pluginId?: string; configType?: (typeof pluginConfigType)[keyof typeof pluginConfigType] }>({ visible: false });
  const createPending = useRef(new Set<string>());

  const pluginApi = pluginApiConfig[pluginType as keyof typeof pluginApiConfig];

  const onFetch = () => {
    if (!fetchState.loading) return;
    if (getListRequest) getListRequest.abort();

    getListRequest = pluginApi.getList(
      {
        projectId: currentProjectId,
        pluginType: 1,
        pageSize: 50,
        pageIndex: fetchState.pageIndex,
        keyWords: fetchState.keyWords,
        state: fetchState.state !== 2 ? fetchState.state : undefined,
        type: currentTab === 'myPlugin' ? 0 : 1,
      },
      API_EXTENDS,
    );
    getListRequest
      .then((res: ApiPayload) => {
        if (res) {
          setPluginList(fetchState.pageIndex > 1 ? pluginList.concat(res.plugins) : res.plugins);
          setFetchState({ loading: false, noMore: res.plugins.length < 50 });
        }
      })
      .catch(() => {
        setFetchState({ loading: false });
        setPluginList([]);
      });
  };

  const onScrollEnd = () => {
    if (!fetchState.noMore && !fetchState.loading) {
      setFetchState({ loading: true, pageIndex: fetchState.pageIndex + 1 });
    }
  };

  const onSearch = useCallback(
    _.debounce(value => {
      setFetchState({ loading: true, pageIndex: 1, keyWords: value });
    }, 500),
    [],
  );

  useEffect(onFetch, [currentTab, fetchState.loading, fetchState.pageIndex, fetchState.keyWords, fetchState.state]);

  const onCreateOrImport = () => {
    if (currentTab === 'project') {
      ImportPlugin({
        projectId: currentProjectId,
        pluginType,
        onImportCreateSuccess: () => setFetchState({ loading: true, pageIndex: 1 }),
      });
    } else if (pluginType === PLUGIN_TYPE.VIEW) {
      setPluginConfig({ visible: true, configType: pluginConfigType.create });
    } else {
      const featureType = getFeatureStatus(currentProjectId, VersionProductType.flowPlugin);

      if (featureType === '2') {
        buriedUpgradeVersionDialog(currentProjectId, VersionProductType.flowPlugin);
        return;
      }

      void runPluginRequest(createPending.current, `create:${currentProjectId}`, () =>
        pluginApi.create({ projectId: currentProjectId, pluginType: 1, name: _l('未命名') }, API_EXTENDS).then((res: { id: string }) => {
          if (res) window.open(pathCompletion(`/workflowplugin/${res.id}`));
        }),
      ).catch(() => {});
    }
  };

  const getColumns = () => {
    const columns = [
      {
        dataIndex: 'name',
        title: _l('名称'),
        render: (item: { iconUrl: string; iconColor: string; name: string; source: number }) => {
          return (
            <div className="flexRow alignItemsCenter">
              {item.iconUrl ? (
                <SvgIcon url={item.iconUrl} fill={item.iconColor} size={16} className="InlineFlex alignItemsCenter" />
              ) : (
                <Icon icon="extension" className="Font16 textDisabled" />
              )}
              <span title={item.name} className="mLeft8 bold overflow_ellipsis">
                {item.name}
              </span>
              <div className="flex" />
              {item.source === 3 && <Icon icon="merchant" className="Font16 textDisabled" />}
            </div>
          );
        },
      },
      {
        dataIndex: 'state',
        renderTitle: () => (
          <div className="flexRow alignItemsCenter">
            <span>{_l('状态')}</span>
            <Tooltip
              title={
                pluginType === PLUGIN_TYPE.WORKFLOW
                  ? _l('启用时全组织可用，关闭后不影响已创建工作流')
                  : _l('启用时全组织可用，关闭后不影响已创建视图')
              }
            >
              <Icon icon="info_outline" className="textDisabled mLeft4 pointer" />
            </Tooltip>
          </div>
        ),
        render: (item: { state: ApiPayload; id: string }) => (
          <Switch
            checkedChildren={_l('开启')}
            unCheckedChildren={_l('关闭')}
            disabled={!hasManagePluginAuth}
            checked={!!item.state}
            onChange={(checked, e) => {
              e.stopPropagation();
              const newPluginList = pluginList.map(p => {
                return p.id === item.id ? { ...p, state: checked ? 1 : 0 } : p;
              });
              setPluginList(newPluginList);
              pluginApi
                .edit(
                  {
                    projectId: currentProjectId,
                    id: item.id,
                    source: currentTab === 'myPlugin' ? 0 : 1,
                    state: checked ? 1 : 0,
                  },
                  API_EXTENDS,
                )
                .then((res: ApiPayload) => {
                  if (res) {
                    const newPluginList = pluginList.map(p => {
                      return p.id === item.id ? { ...p, state: checked ? 1 : 0 } : p;
                    });
                    setPluginList(newPluginList);
                  }
                });
            }}
          />
        ),
      },
      { dataIndex: 'developers', title: _l('开发者'), render: (item: ApiPayload) => <div>{(item.developers || []).join(',')}</div> },
      {
        dataIndex: 'currentVersion',
        title: _l('当前版本'),
        render: (item: ApiPayload) => (
          <span className={!item.currentVersion.versionCode ? 'textTertiary bold' : 'bold'}>
            {!item.currentVersion.versionCode ? _l('未发布') : item.currentVersion.versionCode}
          </span>
        ),
      },
      {
        dataIndex: currentTab === 'myPlugin' ? 'createTime' : 'operateTime',
        title: currentTab === 'myPlugin' ? _l('创建时间') : _l('最近操作'),
        render: (item: ApiPayload) => {
          return currentTab === 'myPlugin' ? (
            <div>{item.createTime ? createTimeSpan(item.createTime) : ''}</div>
          ) : (
            <div>{getPluginOperateText(item.recentOperation)}</div>
          );
        },
      },
      {
        dataIndex: 'operate',
        renderTitle: () => (
          <div className="operateIcon" onClick={() => setFetchState({ loading: true, pageIndex: 1 })}>
            <Icon icon="refresh1" className="Font18 pointer" />
          </div>
        ),
        render: (item: { id: string; license: ApiPayload }) =>
          hasManagePluginAuth || currentTab === 'myPlugin' ? (
            <OperateColumn
              pluginType={pluginType}
              projectId={currentProjectId}
              pluginId={item.id}
              license={item.license}
              source={currentTab === 'myPlugin' ? 0 : 1}
              onDeleteSuccess={() => {
                const newPluginList = pluginList.filter(p => p.id !== item.id);
                setPluginList(newPluginList);
              }}
            />
          ) : null,
      },
    ];
    return columns.filter(item => currentTab === 'project' || !_.includes(['state', 'developers'], item.dataIndex));
  };

  return (
    <ScrollView onScrollEnd={onScrollEnd}>
      <Wrapper>
        <div className="headerWrapper">
          <div className="headerContent">
            <h3 className="Bold Font24">{pluginConstants[pluginType]!.headerTitle}</h3>
            <p className="Font15 flexRow alignItemsCenter">
              {pluginConstants[pluginType]!.headerDescription}
              {pluginType === PLUGIN_TYPE.VIEW && (
                <Support
                  type={3}
                  href={pluginConstants[pluginType]!.supportLink}
                  text={_l('开发文档')}
                  className="mLeft4 Font15"
                />
              )}
            </p>
          </div>
        </div>

        {hasDevelopPluginAuth && (
          <div className="navTab">
            <ul>
              {tabList.map((item, index) => {
                return (
                  <li
                    key={index}
                    className={cx({ isCur: item.value === currentTab })}
                    onClick={() => {
                      if (currentTab === item.value) {
                        return;
                      }

                      safeLocalStorageSetItem(`viewPluginTab`, item.value);
                      setCurrentTab(item.value);
                      setFetchState({ loading: true, pageIndex: 1, keyWords: '', state: 2 });
                    }}
                  >
                    <a>{item.value === 'myPlugin' ? pluginConstants[pluginType]!.myTabText : item.text}</a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="contentWrapper">
          <div className="contentHeader">
            <div className="flexRow ">
              <SearchInput
                className="searchInput"
                placeholder={currentTab === 'myPlugin' ? _l('搜索插件') : _l('搜索插件 / 开发者')}
                value={fetchState.keyWords}
                onChange={onSearch}
              />
              {currentTab === 'project' && (
                <Dropdown
                  className="filterDropdown"
                  border={true}
                  isAppendToBody={true}
                  placeholder={_l('启用状态')}
                  value={fetchState.state}
                  data={enableOptionList}
                  onChange={state => setFetchState({ state, loading: true, pageIndex: 1 })}
                />
              )}
            </div>

            {(currentTab !== 'project' || hasManagePluginAuth) && (
              <div className="headerBtn" onClick={onCreateOrImport}>
                <span className="bold">{currentTab === 'myPlugin' ? _l('制作插件') : _l('+ 导入')}</span>
              </div>
            )}
          </div>

          <PluginListBox>
            <div className="headTr">
              {getColumns().map((item, index) => {
                return (
                  <div key={index} className={`${item.dataIndex}`}>
                    {item.renderTitle ? item.renderTitle() : item.title}
                  </div>
                );
              })}
            </div>
          </PluginListBox>

          {fetchState.pageIndex === 1 && fetchState.loading ? (
            <LoadDiv className="mTop10" />
          ) : (
            <PluginListBox>
              {pluginList && pluginList.length > 0 ? (
                pluginList.map((pluginItem, i) => {
                  return (
                    <div
                      key={i}
                      className={cx('dataItem', { isActive: pluginConfig.pluginId === pluginItem.id })}
                      onClick={() => {
                        setPluginConfig({
                          visible: true,
                          configType:
                            currentTab === 'myPlugin' && pluginType === PLUGIN_TYPE.VIEW
                              ? pluginConfigType.debugEnv
                              : pluginConfigType.publishHistory,
                          pluginId: pluginItem.id,
                        });
                      }}
                    >
                      {getColumns().map((item, j) => {
                        return (
                          <div key={`${i}-${j}`} className={`${item.dataIndex}`}>
                            {item.render ? (item.render as (row: PluginListItem) => React.ReactNode)(pluginItem) : pluginItem[item.dataIndex as keyof PluginListItem]}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                <NoDataWrapper>
                  <span className="iconCon InlineBlock TxtCenter ">
                    <Icon icon="extension" className="Font64 TxtMiddle" />
                  </span>
                  <p className="textTertiary mTop20 mBottom0">
                    {fetchState.keyWords ? _l('暂无搜索结果') : _l('暂无数据')}
                  </p>
                </NoDataWrapper>
              )}
            </PluginListBox>
          )}

          {pluginConfig.visible && (
            <PluginConfig
              {...props}
              pluginType={pluginType}
              hasManagePluginAuth={hasManagePluginAuth}
              projectId={currentProjectId}
              belongType={currentTab}
              pluginId={pluginConfig.pluginId}
              configType={pluginConfig.configType}
              onClose={() => setPluginConfig({ visible: false })}
              onUpdateSuccess={(id: string, updateObj: ApiPayload) => {
                const newPluginList = pluginList.map(item => {
                  return item.id === id ? { ...item, ...updateObj } : item;
                });
                setPluginList(newPluginList);
              }}
              onClickAway={() => setPluginConfig({ visible: false })}
              onClickAwayExceptions={[
                '.mui-dialog-container',
                '.dropdownTrigger',
                '.ant-select-dropdown',
                '.selectIconWrap',
                '.ant-picker-dropdown',
              ]}
            />
          )}
        </div>
      </Wrapper>
    </ScrollView>
  );
}
