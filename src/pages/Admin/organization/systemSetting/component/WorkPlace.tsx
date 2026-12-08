import { Component } from 'react';
import type { ChangeEvent, KeyboardEvent, Key } from 'react';
import type { TableColumnsType, TablePaginationConfig } from 'antd';
import { ConfigProvider, Spin, Table } from 'antd';
import _ from 'lodash';
import { Dialog, Icon, LoadDiv } from 'ming-ui';
import workSiteController from 'src/api/workSite';
import Empty from 'src/pages/Admin/common/TableEmpty';
import Config from '../../../config';
import CreateOrEditDialog from '../modules/CreateOrEditDialog';
import EditMemberDialog from '../modules/EditMemberDialog';
import MergeDialog from '../modules/MergeDialog';
import './index.less';

export interface WorkPlaceProps {
  setLevel: (value: number) => void;
}

type WorkSiteRow = { workSiteId: string; workSiteName: string; userCount: number };

export default class WorkPlace extends (Component as new (props?: WorkPlaceProps) => Component<WorkPlaceProps, any>) {
  declare columns: TableColumnsType<WorkSiteRow>;
  declare box: HTMLDivElement | null | undefined;

  constructor() {
    super();
    this.state = {
      keywords: '',
      data: [],
      selectedRowKeys: [],
      siteVisible: false,
      mergeVisible: false,
      memberVisible: false,
      workSiteName: '',
      workSiteId: '',
      pageIndex: 1,
      pageSize: 50,
    };
    this.columns = [
      {
        title: _l('名称'),
        dataIndex: 'workSiteName',
      },
      {
        title: _l('成员数'),
        dataIndex: 'userCount',
      },
      {
        title: _l('操作'),
        dataIndex: 'workSiteId',
        key: 'workSiteId',
        render: (_text, record) => {
          return (
            <div className="colorPrimary">
              <button
                type="button"
                className="ming Button Button--link colorPrimary adminHoverColor"
                onClick={this.showSiteDialog.bind(this, record)}
              >
                {_l('编辑')}
              </button>
              <button
                type="button"
                className="ming Button Button--link colorPrimary mLeft24 mRight24 adminHoverColor"
                onClick={this.showMemberDialog.bind(this, record)}
              >
                {_l('添加成员')}
              </button>
              <button
                type="button"
                className="ming Button Button--link colorPrimary adminHoverColor"
                onClick={this.deleteSite.bind(this, record.workSiteId)}
              >
                {_l('删除')}
              </button>
            </div>
          );
        },
      },
    ];
  }

  override componentDidMount() {
    this.getData();
  }

  getData() {
    let { pageIndex, pageSize } = this.state;
    this.setState({ loading: true });
    const reqData = {
      projectId: Config.projectId,
      keywords: this.state['keywords'],
      pageIndex,
      pageSize,
    };
    workSiteController.getWorkSites(reqData).then(data => {
      if (data) {
        this.setState({
          data: data.list,
          loading: false,
          allCount: data.allCount,
        });
      } else {
        alert(_l('加载失败'), 3);
      }
    });
  }

  onSelectChange = (selectedRowKeys: Key[]) => {
    this.setState({ selectedRowKeys });
  };

  /* 不传参 = 新建（两个字段都是 undefined）；编辑时传整条 record。
     新建按钮原先把 showSiteDialog 直接 bind 给 onClick，于是 MouseEvent 被当成
     这个参数传进来，从事件对象上取 workSiteName / workSiteId 碰巧都是 undefined ——
     行为对，但全靠 MouseEvent 恰好没有这两个属性。strictBindCallApply 打开后当场报出来。 */
  showSiteDialog({ workSiteName, workSiteId }: { workSiteName?: string; workSiteId?: string } = {}) {
    this.setState({
      siteVisible: true,
      workSiteName,
      workSiteId,
    });
  }

  showMergeDialog() {
    if (this.state['selectedRowKeys'].length > 1) {
      this.setState({
        mergeVisible: true,
      });
    } else {
      alert(_l('请至少选择2个要合并的工作地点'), 3);
    }
  }

  closeMergeDialog(value?: boolean) {
    this.setState(
      {
        mergeVisible: false,
        selectedRowKeys: value ? [] : this.state['selectedRowKeys'],
      },
      () => {
        value && this.getData();
      },
    );
  }

  deleteSite(ids: string | string[]) {
    const reqData = {
      workSiteIds: _.isArray(ids) ? ids : [ids],
      projectId: Config.projectId,
    };

    if (reqData.workSiteIds.length > 0) {
      Dialog.confirm({
        title: _l('确认删除所选择的工作地点？'),
        onOk: () => {
          workSiteController.deleteWorkSites(reqData).then(data => {
            if (data) {
              alert(_l('删除成功'));
              this.setState(
                {
                  selectedRowKeys: [],
                },
                () => this.getData(),
              );
            } else alert(_l('删除失败'), 2);
          });
        },
      });
    }
  }

  showMemberDialog(record: WorkSiteRow) {
    this.setState({
      memberVisible: true,
      workSiteId: record.workSiteId,
      userCount: record.userCount,
    });
  }

  closeMenberDialog() {
    this.setState({
      memberVisible: false,
      workSiteId: '',
    });
  }

  updateValue(value: string) {
    this.setState({
      siteVisible: false,
      workSiteName: '',
      workSiteId: '',
    });
    if (value) {
      this.getData();
    }
  }

  handleKeyDown(e: KeyboardEvent<HTMLInputElement> | React.MouseEvent<HTMLSpanElement>) {
    if ((e.nativeEvent as globalThis.KeyboardEvent).keyCode === 13) {
      this.getData();
    }
  }

  handleChange(e: ChangeEvent<HTMLInputElement>) {
    this.setState({
      keywords: (e.target.value || '').trim(),
    });
  }

  handleClear() {
    this.setState(
      {
        keywords: '',
      },
      () => {
        this.getData();
      },
    );
  }

  override render() {
    const {
      keywords,
      loading,
      selectedRowKeys,
      data,
      siteVisible,
      workSiteId,
      workSiteName,
      mergeVisible,
      memberVisible,
      userCount = 0,
      pageSize,
      pageIndex = 1,
      allCount = 0,
    } = this.state;
    const rowSelection = {
      selectedRowKeys,
      onChange: this.onSelectChange,
    };
    const detail = {
      icon: 'icon-map',
      desc: _l('无工作地点'),
    };
    const WorkPlaceEmpty = () => <Empty detail={detail} />;
    return (
      <div className="orgManagementWrap">
        <div className="orgManagementHeader justifyContentLeft">
          <Icon
            icon="backspace"
            className="Hand mRight18 TxtMiddle Font24 adminHeaderIconColor"
            onClick={() => this.props.setLevel(1)}
          ></Icon>
          <span className="Font17">{_l('工作地点')}</span>
        </div>
        <div className="orgManagementContent">
          <div className="itemMain userManageWorkSite">
            <CreateOrEditDialog
              visible={siteVisible}
              projectId={Config.projectId}
              workSiteId={workSiteId}
              workSiteName={workSiteName}
              updateValue={this.updateValue.bind(this)}
            />
            <MergeDialog
              visible={mergeVisible}
              selectedRowKeys={selectedRowKeys}
              options={data}
              workSiteId={selectedRowKeys}
              projectId={Config.projectId}
              closeMergeDialog={this.closeMergeDialog.bind(this)}
            />
            {memberVisible && (
              <EditMemberDialog
                visible={memberVisible}
                workSiteId={workSiteId}
                userCount={userCount}
                projectId={Config.projectId}
                closeMenberDialog={this.closeMenberDialog.bind(this)}
                getData={this.getData.bind(this)}
              />
            )}
            <div className="clearfix pBottom35 pLeft25 pRight25">
              <div className="Left">
                {selectedRowKeys.length ? (
                  <div className="workSiteToolbox">
                    <span className="Font16">{_l(`已选择 %0 条`, selectedRowKeys.length)}</span>
                    <div
                      className="iconText colorPrimary mLeft32 adminHoverColor"
                      onClick={this.showMergeDialog.bind(this)}
                    >
                      <span className="icon icon-sp_filter_none_white"></span>
                      <span>{_l('合并')}</span>
                    </div>
                    <div
                      className="iconText mLeft24 adminHoverDeleteColor"
                      onClick={this.deleteSite.bind(this, selectedRowKeys)}
                    >
                      <span className="icon icon-trash"></span>
                      <span>{_l('删除')}</span>
                    </div>
                  </div>
                ) : (
                  <button
                    className="ming Button Button--primary Button--small itemCreate"
                    onClick={() => this.showSiteDialog()}
                  >
                    {_l('新建')}
                  </button>
                )}
              </div>
              <div className="searchContainer Right Relative" ref={box => { this.box = box; }}>
                <span
                  className="icon-search btnSearch textSecondary"
                  title={_l('搜索')}
                  onClick={this.handleKeyDown.bind(this)}
                />
                <input
                  name="componentWorkPlace"
                  autoComplete="off"
                  value={keywords}
                  onKeyDown={this.handleKeyDown.bind(this)}
                  onChange={e => this.handleChange(e)}
                  type="text"
                  className="searchInput textPrimary"
                  placeholder={_l('搜索')}
                />
                {keywords && (
                  <span
                    className="Font14 icon-cancel textPlaceholder Hand Absolute"
                    style={{
                      top: '8px',
                      right: '8px',
                    }}
                    onClick={() => this.handleClear()}
                  />
                )}
              </div>
            </div>
            <div className="dataView">
              <ConfigProvider renderEmpty={WorkPlaceEmpty}>
                <Spin indicator={<LoadDiv />} spinning={loading}>
                  <Table<WorkSiteRow>
                    rowSelection={rowSelection}
                    rowKey={record => record.workSiteId}
                    columns={this.columns}
                    dataSource={data}
                    pagination={
                      allCount > pageSize
                        ? {
                            position: (['bottomCenters'] as string[] as NonNullable<TablePaginationConfig['position']>),
                            pageSize,
                            total: allCount,
                            current: pageIndex,
                            onChange: pageIndex => {
                              this.setState({ pageIndex }, () => {
                                this.getData();
                              });
                            },
                            itemRender: (_current, type, originalElement) => {
                              if (type === 'prev') {
                                return <a className="page">{_l('上一页')}</a>;
                              }

                              if (type === 'next') {
                                return <a className="page">{_l('下一页')}</a>;
                              }

                              return originalElement;
                            },
                          }
                        : false
                    }
                    scroll={{ y: 'calc(100dvh - 345px)' }}
                  />
                </Spin>
              </ConfigProvider>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
