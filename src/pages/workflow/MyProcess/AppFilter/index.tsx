import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { Dropdown, Select } from 'antd';
import api from 'api/homeApp';
import cx from 'classnames';
import _ from 'lodash';
import { SvgIcon } from 'ming-ui';
import Icon from 'ming-ui/components/Icon';
import processVersionApi from '../../api/processVersion';
import { TYPES } from '../../WorkflowList/utils';
import 'rc-trigger/assets/index.css';
import './index.less';

type AppOption = { id: string; name?: string; iconColor?: string; icon?: string; iconUrl?: string; permissionType: number };
type ProjectOption = { projectId?: string; projectName?: string; projectApps: AppOption[] };
type WorkflowOption = { id: string; name: string };

export default class AppFilter extends Component<any, any> {
  private workflowRequestId = 0;
  private unmounted = false;

  constructor(props: Record<string, unknown>) {
    super(props);
    this.state = {
      apps: [],
      app: {},
      menuVisible: false,
      searchValue: '',
      processList: [],
      processType: undefined,
      processId: undefined,
    };
  }
  override componentDidMount() {
    this.unmounted = false;
    api.getAllHomeApp()
      .then(data => {
        if (this.unmounted) return;
        this.setState({ dataSource: data.validProject, apps: data.validProject });
      })
      .catch(() => {});
  }

  override componentWillUnmount() {
    this.unmounted = true;
    this.workflowRequestId++;
  }

  override componentDidUpdate(prevProps: { apkId?: string }) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props['apkId'] !== prevProps.apkId && _.isEmpty(this.props['apkId'])) {
        this.workflowRequestId++;
        this.setState({
          app: {},
          processList: [],
          processType: undefined,
          processId: undefined,
        });
      }
    }
  }
  getWorkFlowList() {
    const { app, processType } = this.state;
    if (!app.id || this.unmounted) return;
    const requestId = ++this.workflowRequestId;
    let request = null;

    if (processType) {
      request = processVersionApi.list;
    } else {
      request = processVersionApi.listAll;
    }

    request({ relationId: app.id, processListType: processType || undefined })
      .then(data => {
        if (requestId !== this.workflowRequestId) return;
        this.setState({ processList: _.flatten(data.map((n: { processList: WorkflowOption[] }) => n.processList)) });
      })
      .catch(() => {});
  }
  handleSelection = (app: AppOption) => {
    this.workflowRequestId++;
    this.setState(
      {
        app,
        menuVisible: false,
        processId: undefined,
        processList: [],
      },
      () => {
        this.props['onChange'](app.id, this.state['processId']);
      },
    );
  };
  handleSearch = () => {
    const { dataSource, searchValue } = this.state;
    const apps = _.cloneDeep(dataSource);
    apps.forEach((item: ProjectOption) => {
      item.projectApps = (item.projectApps || []).filter(app =>
        _.includes(app.name!.toLowerCase(), searchValue.toLowerCase()),
      );
    });
    this.setState({
      apps: apps.filter((item: ProjectOption) => item.projectApps.length),
    });
  };
  renderAppList(apps: AppOption[]) {
    const { app } = this.state;
    return (
      <Fragment>
        {apps
          .filter(app => app.permissionType >= 100)
          .map(item => (
            <div
              className={cx('appWrapper valignWrapper', { active: item.id === app.id })}
              key={item.id}
              onClick={() => {
                this.handleSelection(item);
              }}
            >
              <div className="valignWrapper iconWrqaper" style={{ backgroundColor: item.iconColor }}>
                <SvgIcon url={item.iconUrl} fill="var(--color-white)" size={20} />
              </div>
              <span className="flex overflow_ellipsis">{item.name}</span>
            </div>
          ))}
      </Fragment>
    );
  }
  renderProjectList() {
    const { apps, searchValue } = this.state;
    const selectAppTriggerEl = document.querySelector<HTMLElement>('.selectAppTrigger');
    const height = selectAppTriggerEl
      ? document.body.clientHeight - selectAppTriggerEl.offsetTop - selectAppTriggerEl.clientHeight - 20
      : undefined;
    return (
      <div className="appFilterWrapper" style={{ maxHeight: height }}>
        <div className="searchWrapper valignWrapper">
          <input
            name="myProcessAppFilter"
            autoComplete="off"
            autoFocus
            value={searchValue}
            className="flex"
            type="text"
            placeholder={_l('搜索应用名称')}
            onChange={event => {
              this.setState(
                {
                  searchValue: event.target.value.trim(),
                },
                _.debounce(this.handleSearch),
              );
            }}
          />
          <Icon icon="search" className="textSecondary Font20" />
        </div>
        {apps.map((item: ProjectOption) => (
          <div className={cx('appListWrapper', { hide: !item.projectApps.length })} key={item.projectId}>
            <div className="textSecondary Font13 pBottom5 projectName">{item.projectName}</div>
            {this.renderAppList(item.projectApps)}
          </div>
        ))}
        {apps.length ? null : (
          <div className="pTop100 pBottom100 TxtCenter Font17 textTertiary">{_l('暂无应用搜索结果')}</div>
        )}
      </div>
    );
  }
  renderWorkflowList() {
    const { app, processType, processId, processList } = this.state;
    return (
      <div className="mTop16">
        <Select
          value={processType}
          placeholder={_l('请选择流程类型')}
          className="w100 selectWrapper selectProcessTypeWrapper"
          suffixIcon={<Icon icon="expand_more" className="textSecondary Font20" />}
          onChange={value => {
            this.setState(
              {
                processType: value,
                processId: undefined,
              },
              () => {
                this.getWorkFlowList();
              },
            );
          }}
        >
          {TYPES.map((item, index) => (
            <Select.Option key={index} className="processOptionWrapper" value={item.value}>
              <div className="flexRow valignWrapper">
                <i className={`icon ${item.icon} textTertiary Font18 mRight5`} />
                {item.text}
              </div>
            </Select.Option>
          ))}
        </Select>
        <Select
          value={processId}
          placeholder={_l('请选择流程')}
          notFoundContent={<div className="valignWrapper textTertiary">{_l('暂无数据')}</div>}
          className="w100 selectWrapper mTop16"
          suffixIcon={<Icon icon="expand_more" className="textSecondary Font20" />}
          onChange={value => {
            this.setState({ processId: value });
            this.props['onChange'](app.id, value);
          }}
        >
          {processList.map((item: WorkflowOption, index: number) => (
            <Select.Option key={index} className="processOptionWrapper" value={item.id}>
              {item.name}
            </Select.Option>
          ))}
        </Select>
      </div>
    );
  }
  override render() {
    const { app, menuVisible } = this.state;
    const { apkId } = this.props;
    return (
      <div>
        <div className="Font13 mBottom10">{_l('应用')}</div>
        <Dropdown
          popupRender={() => this.renderProjectList()}
          trigger={['click']}
          open={menuVisible}
          onOpenChange={menuVisible => {
            this.setState({ menuVisible });
            if (menuVisible) {
              setTimeout(() => {
                const input = document.querySelector<HTMLInputElement>('.appFilterWrapper .searchWrapper input');
                input && input.focus();
              }, 200);
            }
          }}
        >
          <div className={cx('itemWrapper valignWrapper pointer selectAppTrigger', { active: menuVisible })}>
            {apkId && app.id ? (
              <div className="flex ellipsis">{app.name}</div>
            ) : (
              <div className="flex textPlaceholder">{_l('请选择')}</div>
            )}
            <Icon icon="expand_more" className="textSecondary Font20" />
          </div>
        </Dropdown>
        {app.id && this.renderWorkflowList()}
      </div>
    );
  }
}
