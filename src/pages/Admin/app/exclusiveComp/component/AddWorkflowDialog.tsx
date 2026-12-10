import { Fragment, useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import { Input, Select } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, Icon, LoadDiv, ScrollView, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import appManagement from 'src/api/appManagement';
import projectAjax from 'src/api/project';
import processVersion from 'src/pages/workflow/api/processVersion';
import resourceApi from 'src/pages/workflow/api/resource';
import Search from 'src/pages/workflow/components/Search';
import { START_APP_TYPE } from 'src/pages/workflow/WorkflowList/utils';
import { pathCompletion } from 'src/utils/common';
import IsAppAdmin from '../../../components/IsAppAdmin';
import WorkflowConflictDialog from './WorkflowConflictDialog';

const TYPE_LIST = [
  { label: _l('工作表事件'), value: 1 },
  { label: _l('时间'), value: 2 },
  { label: _l('人员事件'), value: 9 },
  { label: _l('Webhook'), value: 6 },
  { label: _l('子流程'), value: 8 },
  { label: _l('自定义动作'), value: 7 },
  { label: _l('审批流程'), value: 11 },
  { label: _l('封装业务流程'), value: 10 },
];

const AddWorkflowDialogContentWrap = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;

  .selectItem {
    width: 100%;
    height: 48px;
    font-size: var(--font-sm) !important;
    .ant-select-suffix {
      right: 16px !important;
    }
    &.ant-select,
    & .ant-select {
      --ant-select-border-radius: var(--radius-pill) !important;
      box-shadow: none !important;
    }
    .ant-select-content {
      height: 48px !important;
      .ant-select-selection-item,
      .ant-select-content-value {
        line-height: 48px !important;
        padding-left: 13px !important;
      }
      .ant-select-placeholder {
        line-height: 48px !important;
        padding-left: 13px !important;
      }
    }
  }
  .filterWrap {
    .label {
      margin-right: var(--space-1);
    }
    .filterItem {
      width: 160px;
      margin-right: var(--space-5);
      .ant-select-content {
        height: 36px;
        line-height: 36px;
      }
      .ant-select-selection-item,
      .ant-select-content-value {
        line-height: 36px;
      }
      input {
        height: 36px !important;
      }
    }
  }
  .headerCon {
    border-color: var(--color-border-primary);
    color: var(--color-text-secondary);
  }
  .workflowListWrap .listItem,
  .headerCon.listItem {
    padding: var(--space-3) var(--space-6);
    border-bottom: 1px solid var(--color-border-secondary);
    display: flex;
    align-items: center;
    color: var(--color-text-tertiary);
    .Checkbox-box {
      margin-right: var(--space-3);
    }
    .columnType,
    .columnStatus {
      width: 150px;
    }
  }
  .workflowListWrap .listItem .columnName {
    display: flex;
    align-items: center;
    .workflowInfoWrap {
      align-items: center;
      width: 100%;
      .iconWrap {
        width: 36px;
        height: 36px;
        display: flex;
        justify-content: center;
        align-items: center;
        .icon {
          font-size: var(--font-3xl);
        }
      }
    }
  }
`;

const SelectAppOption = styled.div`
  display: flex;
  align-items: center;
  .imgCon {
    width: 20px;
    height: 20px;
    display: inline-block;
    border-radius: var(--radius-sm);
    margin-right: var(--space-2);
    text-align: center;
    svg {
      margin-top: 2px;
    }
  }
`;

const DropDownInputWrap = styled.div`
  margin-left: 10px;
  margin-right: 10px;
  .searchApp {
    border: none;
    border-bottom: 1px solid var(--color-background-disabled) !important;
    box-shadow: none;
    padding-left: 3px;
    padding-right: 3px;
  }
`;

const EmptyWrap = styled.div`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  text-align: center;
  width: 100%;
  .iconCon {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    display: inline-block;
    line-height: 100px;
    color: var(--color-text-placeholder);
  }
`;

const enabledList = [
  { label: _l('全部状态'), value: 0 },
  { label: _l('开启'), value: true },
  { label: _l('关闭'), value: false },
];

type ProjectAppsResult = Awaited<ReturnType<typeof appManagement.getAppsForProject>>;
type ProjectApps = NonNullable<ProjectAppsResult['apps']>;
type ProjectAppsState = {
  appList: ProjectApps;
  appLoading: boolean;
  appIndex: number;
  total: ProjectAppsResult['total'];
};

const renderEmpty = (appId: ProjectApps[number]['appId']) => {
  return (
    <EmptyWrap>
      <span className="iconCon icon-department Font48"></span>
      <div className="mTop12 textTertiary">{appId ? _l('暂无工作流') : _l('请选择应用')}</div>
    </EmptyWrap>
  );
};

interface WorkflowSelection {
  id: string;
  resourceId: string;
  name: string;
  enabled: number;
  child?: boolean;
  startAppType: keyof typeof START_APP_TYPE;
}

function AddWorkflowDialog(props: { visible: boolean; onOk: ApiPayload; onCancel: ApiPayload; projectId: string; resourceId?: string | undefined }) {
  const { visible = false, onOk, onCancel, projectId, resourceId } = props;

  const [value, setValue] = useState<string[]>([]);
  const [searchApp, setSearchApp] = useState('');
  const [appId, setAppId] = useState<ProjectApps[number]['appId']>(undefined);
  const [workflowList, setWorkflowList] = useState<WorkflowSelection[]>([]);
  const [filters, setFilters] = useState<{ workflowType: number; enabled: number; search: string; servies?: string }>({
    workflowType: 1, // 类型
    enabled: 0, //状态
    search: '',
  });
  const [loading, setLoading] = useState(false);
  const [checkedDialog, setCheckedDialog] = useState<{ visible: boolean; list: (WorkflowSelection & React.ComponentProps<typeof WorkflowConflictDialog>["list"][number])[]; checked: string[] }>({
    visible: false,
    list: [],
    checked: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const requestPending = useRef(false);

  const [{ appList, appLoading, appIndex, total }, setApp] = useSetState<ProjectAppsState>({
    appList: [],
    appLoading: false,
    appIndex: 1,
    total: 0,
  });

  const searchRef = useRef<any>(undefined);

  useEffect(() => {
    visible && getAppList();
  }, [visible]);

  useEffect(() => {
    visible && getWorkflow();
  }, [appId, filters.workflowType]);

  useEffect(() => {
    if (checkedDialog.list.length === 0) return;
  }, [checkedDialog.list]);

  const getAppList = (pageIndex?: number | undefined, keywords?: string) => {
    const _pageIndex = pageIndex || appIndex;

    if ((_pageIndex > 1 && appList.length >= total) || appLoading) return;

    setApp({ appLoading: true });
    const searchText = keywords !== undefined ? keywords : searchApp;

    appManagement
      .getAppsForProject({
        projectId,
        status: '',
        order: 3,
        pageIndex: _pageIndex,
        pageSize: 100,
        keyword: searchText,
      })
      .then(({ apps, total }) => {
        const nextApps = apps ?? [];
        setApp({
          appList: _pageIndex > 1 ? appList.concat(nextApps) : nextApps,
          appLoading: false,
          appIndex: _pageIndex + 1,
          total,
        });
      });
  };

  const getWorkflow = () => {
    if (!appId) return;
    setLoading(true);

    processVersion
      .list({
        relationId: appId,
        processListType: filters.workflowType,
      })
      .then(res => {
        setLoading(false);
        let data: ApiPayload[] = [];
        res.map((item: ApiPayload) => {
          data = data.concat(item.processList);
        });
        setWorkflowList(data);
      });
  };

  const init = () => {
    setAppId(undefined);
    setValue([]);
    setSearchApp('');
    setWorkflowList([]);
    setFilters({
      workflowType: 1,
      enabled: 0,
      servies: '',
      search: '',
    });
    setCheckedDialog({
      visible: false,
      list: [],
      checked: [],
    });
  };

  const addWorkflow = (ids: ApiPayload) => {
    if (requestPending.current) return undefined;

    requestPending.current = true;
    setSubmitting(true);
    return resourceApi
      .addProcess({
        apkId: appId,
        companyId: projectId,
        processIds: ids,
        resourceId: resourceId,
      })
      .then(res => {
        if (res.length === 0) {
          alert(_l('添加成功'));
          onOk();
          init();
          return undefined;
        } else {
          return projectAjax
            .getComputingInstances({ projectId, resourceIds: res.map((l: { resourceId: string }) => l.resourceId) })
            .then(resourceRes => {
              setCheckedDialog({
                visible: true,
                list: res.map((item: { resourceId: string }) => {
                  let _name = (resourceRes.find((l: { resourceId: string }) => l.resourceId === item.resourceId) || {}).name;
                  return {
                    ...item,
                    name: _name,
                  };
                }),
                checked: res.map((l: { id: string }) => l.id),
              });
            });
        }
      })
      .finally(() => {
        requestPending.current = false;
        setSubmitting(false);
      });
  };

  const moveWorkflow = () => {
    if (checkedDialog.checked.length === 0 || requestPending.current) return undefined;

    requestPending.current = true;
    setSubmitting(true);

    let list = checkedDialog.list.filter(l => checkedDialog.checked.includes(l.id));
    let listResourceIds = _.uniq(list.map(l => l.resourceId));

    let promiseList = Promise.all(
      listResourceIds.map(item => {
        return resourceApi.moveProcess({
          moveToResourceId: resourceId,
          processIds: list.filter(l => l.resourceId === item).map(l => l.id),
          resourceId: item,
          companyId: projectId,
        });
      }),
    );
    return promiseList
      .then(() => {
        alert(_l('移动成功'));
        init();
        onOk();
      })
      .finally(() => {
        requestPending.current = false;
        setSubmitting(false);
      });
  };

  const renderList = (list: ApiPayload[]) => {
    if (!list || list.length === 0) return null;

    return (
      <ScrollView className="flex">
        {list.map((item: { id: string; relationId: string; name: string; child: ApiPayload; startAppType: ApiPayload; enabled: ApiPayload }) => {
          return (
            <div className="listItem" key={`addWorkflowList-${item.id}`}>
              <div className="columnCheckbox">
                <Checkbox
                  value={item.id}
                  text={null}
                  checked={value.includes(item.id)}
                  onClick={(checkd, id) => {
                    let _value = checkd ? value.filter(l => l !== id) : value.concat(id!);
                    setValue(_value);
                  }}
                />
              </div>
              <div className="columnName flex">
                <IsAppAdmin
                  className="alignItemsCenter workflowInfoWrap"
                  appId={item.relationId}
                  appName={item.name}
                  defaultIcon={(START_APP_TYPE[(item.child ? 'subprocess' : item.startAppType as keyof typeof START_APP_TYPE)] || {}).iconName}
                  iconColor={(START_APP_TYPE[(item.child ? 'subprocess' : item.startAppType as keyof typeof START_APP_TYPE)] || {}).iconColor}
                  createType={2}
                  ckeckSuccessCb={() => {
                    window.open(pathCompletion(`/workflowedit/${item.id}`), '_blank');
                  }}
                />
              </div>
              <div className="columnType">
                {(START_APP_TYPE[(item.child ? 'subprocess' : item.startAppType as keyof typeof START_APP_TYPE)] || {}).text}
              </div>
              <div
                className="columnStatus"
                style={{
                  color: item.enabled ? 'var(--color-task)' : 'var(--color-text-tertiary)',
                }}
              >
                {item.enabled ? _l('开启') : _l('关闭')}
              </div>
            </div>
          );
        })}
        {loading && <LoadDiv className="mTop15" size="small" />}
      </ScrollView>
    );
  };

  const onSearch = _.debounce(() => {
    const keywords = searchRef.current.input.value || '';
    setSearchApp(keywords);
    getAppList(1, keywords);
  }, 500);

  return (
    <Fragment>
      <Dialog
        type="fixed"
        className="addWorkflowDialog"
        dialogClasses="addWorkflowDialogContainer"
        visible={visible}
        width={1000}
        title={
          <span className="Font17 bold">
            {_l('添加工作流')}
            <Tooltip title={_l('工作流中引用的子流程、封装业务流程，会在工作流所在的专属算力资源上运行。')}>
              <span className="mLeft8 Font17 textDisabled icon-info_outline"></span>
            </Tooltip>
          </span>
        }
        okText={value.length === 0 ? _l('添加') : _l('添加(%0)', value.length)}
        onOk={() => {
          let _value = value;

          if (_value.length === 0) {
            alert(_l('未选择工作流'), 3);
            return;
          }

          addWorkflow(_value);
        }}
        onCancel={() => {
          init();
          onCancel();
        }}
      >
        <AddWorkflowDialogContentWrap>
          <div className="mTop8 bold">{_l('选择应用')}</div>
          <Select
            className="selectItem mTop16 mBottom32"
            size="large"
            placeholder={_l('选择应用')}
            notFoundContent={appLoading ? null : <span className="textTertiary">{_l('无搜索结果')}</span>}
            loading={appLoading}
            onChange={value => {
              setAppId(value);
            }}
            onFocus={() => {
              if (searchRef && searchRef.current) {
                searchRef.current.focus();
              }
            }}
            popupRender={menu => (
              <Fragment>
                <DropDownInputWrap>
                  <Input
                    id="selectSearchApp"
                    className="searchApp"
                    size="large"
                    prefix={<Icon icon="search" className="textDisabled" />}
                    placeholder={_l('搜索应用名称')}
                    ref={searchRef}
                    onChange={onSearch}
                  />
                </DropDownInputWrap>
                {menu}
                {appLoading && <LoadDiv />}
              </Fragment>
            )}
            onPopupScroll={e => {
              const { scrollTop, offsetHeight, scrollHeight } = (e.target as HTMLElement);

              if (scrollTop + offsetHeight === scrollHeight) {
                getAppList();
              }
            }}
          >
            {appList
              .filter(l => (l.appName ?? '').toLowerCase().indexOf(searchApp ? searchApp.toLowerCase() : '') > -1)
              .map((item, index) => {
                return (
                  <Select.Option key={index} value={item.appId}>
                    <SelectAppOption>
                      <span className="imgCon" style={{ background: item.iconColor }}>
                        <SvgIcon url={item.iconUrl} fill="var(--color-white)" size={16} />
                      </span>
                      {item.appName}
                    </SelectAppOption>
                  </Select.Option>
                );
              })}
          </Select>
          {appId && (
            <Fragment>
              <div className="valignWrapper filterWrap">
                <span className="label">{_l('类型')}</span>
                <Select
                  className="filterItem"
                  defaultValue={filters.workflowType}
                  options={TYPE_LIST}
                  suffixIcon={<Icon icon="arrow-down-border Font14" />}
                  onChange={value =>
                    setFilters({
                      ...filters,
                      workflowType: value,
                    })
                  }
                />
                <span className="label">{_l('状态')}</span>
                <Select
                  className="filterItem"
                  defaultValue={filters.enabled}
                  options={enabledList}
                  suffixIcon={<Icon icon="arrow-down-border Font14" />}
                  onChange={value =>
                    setFilters({
                      ...filters,
                      enabled: value,
                    })
                  }
                />
                <div className="flex" />
                <Search
                  placeholder={_l('工作流名称')}
                  handleChange={keyWords => setFilters({ ...filters, search: keyWords })}
                />
              </div>
            </Fragment>
          )}
          {appId && (
            <div className="headerCon listItem mTop8">
              <div className="columnCheckbox">
                <Checkbox
                  value={undefined}
                  text={null}
                  onClick={checkd => {
                    let ids: string[] = [];

                    if (checkd) {
                      ids = workflowList
                        .filter(
                          l =>
                            (filters.enabled === 0 || l.enabled === filters.enabled) && l.name.includes(filters.search),
                        )
                        .map(l => l.id);
                    }

                    setValue(ids);
                  }}
                />
              </div>
              <div className="columnName flex">{_l('工流程名称')}</div>
              <div className="columnType">{_l('类型')}</div>
              <div className="columnStatus">{_l('状态')}</div>
            </div>
          )}
          <div className="flex relative workflowListWrap minHeight0">
            {workflowList.length === 0
              ? renderEmpty(appId)
              : renderList(
                  workflowList.filter(
                    l => (filters.enabled === 0 || l.enabled === filters.enabled) && l.name.includes(filters.search),
                  ),
                )}
          </div>
        </AddWorkflowDialogContentWrap>
      </Dialog>
      <WorkflowConflictDialog
        visible={checkedDialog.visible}
        list={checkedDialog.list}
        totalCount={value.length}
        checked={checkedDialog.checked}
        submitting={submitting}
        onCheckedChange={(checked: string[]) => setCheckedDialog({ ...checkedDialog, checked })}
        onMove={moveWorkflow}
        onNotMove={() => {
          init();
          onOk();
        }}
      />
    </Fragment>
  );
}

export default AddWorkflowDialog;
