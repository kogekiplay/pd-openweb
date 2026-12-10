import { Fragment, useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dropdown, Icon, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { dialogSelectApp } from 'ming-ui/functions';
import appManagement from 'src/api/appManagement';
import PageTableCon from 'src/pages/Admin/components/PageTableCon';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import withRouter from '../../../../../router/withRouter';
import IsAppAdmin from '../../../components/IsAppAdmin';
import ConfirmMoveDialog from '../component/ConfirmMoveDialog';
import MoveDataBaseDialog from '../component/MoveDataBaseDialog';
import './ManageDataBase.less';

const ActionOpWrap = styled.ul`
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

const APP_STATUS_OPTIONS = [
  { text: _l('全部状态'), value: '' },
  { text: _l('开启'), value: 1 },
  { text: _l('关闭'), value: 0 },
];

function ManageDataBase(props: { history: ApiPayload; projectId: string; id: string; location: ApiPayload }) {
  const { history, projectId, id, location } = props;
  const baseInfo = _.get(location, 'state') || {};
  const [keywords, setKeywords] = useState<string | undefined>(undefined);
  const [appStatus, setAppStatus] = useState('');
  const [data, setData] = useState<{
    apps?: HapApi.MD.Entity.Apk.AppForProjectModel[] | undefined;
    total?: number | undefined;
  }>({});
  const [pageIndex, setPageIndex] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionOp, setActionOp] = useState(undefined);
  const [dataBaseDialog, setDataBaseDialog] = useState<{ visible: boolean; appId?: React.MouseEvent<HTMLLIElement>; appInfo?: { appId: string; appName: string } }>({ visible: false });
  const [confirmDialog, setConfirmDialog] = useState<{ visible: boolean; type?: "remove" | "move"; dataBaseInfo?: { id: string; name: string }; appInfo?: { appId?: string; appName?: string } }>({ visible: false });

  const COLUMNS = [
    {
      title: _l('应用'),
      dataIndex: 'appName',
      classNames: 'appName',
      width: 200,
      ellipsis: true,
      render: (_value: unknown, record: { appId: string; appName: string; iconUrl: string; iconColor: string }) => {
        return (
          <div className="appRowName flexRow">
            <IsAppAdmin
              className=""
              appId={record.appId}
              appName={record.appName}
              iconUrl={record.iconUrl}
              iconColor={record.iconColor}
              createType={2}
            />
          </div>
        );
      },
    },
    {
      title: _l('工作表数'),
      dataIndex: 'sheetCount',
      classNames: 'sheetCount',
      width: 100,
    },
    {
      title: _l('状态'),
      dataIndex: 'status',
      classNames: 'status',
      width: 120,
      render: (value: number) => {
        return (
          <span className={value === 1 ? 'allowCreateColor' : 'textPrimary'}>
            {value === 1 ? _l('开启中') : _l('已关闭')}
          </span>
        );
      },
    },
    {
      title: _l('创建时间'),
      dataIndex: 'ctime',
      classNames: 'ctime',
      width: 140,
      render: (value: moment.MomentInput) => moment(value).format('YYYY-MM-DD'),
    },
    {
      title: _l('添加时间'),
      dataIndex: 'migrateTime',
      classNames: 'migrateTime',
      width: 160,
      render: (value: ApiPayload, record: ApiPayload) =>
        value || record.ctime ? moment(value || record.ctime).format('YYYY-MM-DD HH:mm') : '',
    },
    {
      title: _l('拥有者'),
      dataIndex: 'addUser',
      classNames: 'addUser',
      ellipsis: true,
      width: 160,
      render: (_value: unknown, record: { createAccountInfo: ApiPayload; caid: string }) => {
        return (
          <div className="valignWrapper">
            <UserHead
              size={28}
              projectId={projectId}
              user={{ userHead: record.createAccountInfo.avatar, accountId: record.caid }}
            />
            <div className="mLeft12 ellipsis flex mRight20">{record.createAccountInfo.fullName}</div>
          </div>
        );
      },
    },
    {
      title: '',
      dataIndex: 'appId',
      classNames: 'optionWrapTr w50 mRight20',
      width: 50,
      render: (value: ApiPayload, record: ApiPayload) => {
        return (
          <Trigger
            popupVisible={actionOp === value}
            onPopupVisibleChange={visible => setActionOp(visible ? value : undefined)}
            action={['click']}
            popupAlign={{ points: ['tr', 'bc'], offset: [15, 0], overflow: { adjustX: true, adjustY: true } }}
            popup={
              <ActionOpWrap>
                <li
                  onClick={value => {
                    setActionOp(undefined);
                    setDataBaseDialog({ visible: true, appId: value, appInfo: record });
                  }}
                >
                  {_l('迁移到')}
                </li>
                <li
                  onClick={() => {
                    setActionOp(undefined);
                    setConfirmDialog({
                      visible: true,
                      type: 'remove',
                      appInfo: _.pick(record, ['appId', 'appName']),
                      dataBaseInfo: { id, name: baseInfo.name },
                    });
                  }}
                >
                  {_l('移出')}
                </li>
              </ActionOpWrap>
            }
          >
            <Icon icon="moreop" className="Font18 textTertiary hoverColorPrimaryLight Hand" />
          </Trigger>
        );
      },
    },
  ];

  useEffect(() => {
    getApp();
  }, [pageIndex, appStatus]);

  const getApp = (param?: ApiArgs|undefined) => {
    setLoading(true);
    appManagement
      .getAppsForProject({
        projectId,
        status: appStatus,
        pageIndex,
        pageSize: 50,
        keyword: (keywords || '').trim(),
        containsLink: true,
        dbInstanceId: id,
        filterDBType: 2,
        ...param,
      })
      .then(({ apps, total }) => {
        setLoading(false);
        setData({ apps: apps, total: total });
      });
  };

  const handleSearch = (param: { keyWords?: string | undefined } = {}) => {
    const { keyWords = keywords } = param;
    setKeywords(keyWords);
    getApp({ keyword: (keyWords || '').trim() });
  };

  const onSearch = _.debounce(keywords => handleSearch({ keyWords: keywords }), 500);

  const handleChangeStatus = (value: ApiPayload) => setAppStatus(value);

  const onAdd = () => {
    dialogSelectApp({
      unique: true,
      projectId,
      title: _l('添加应用'),
      externParam: {
        dbInstanceId: '',
        filterDBType: 1,
      },
      onOk: (value: ApiPayload) => {
        setConfirmDialog({
          visible: true,
          type: 'move',
          dataBaseInfo: { id, name: baseInfo.name },
          appInfo: _.pick(value[0], ['appId', 'appName']),
        });
      },
    });
  };

  const renderFilters = () => {
    return (
      <div className="listActionCon flexRow alignItemsCenter">
        <Dropdown
          className="statusSelectWrap"
          data={APP_STATUS_OPTIONS}
          value={appStatus}
          border
          onChange={handleChangeStatus}
        />
        <div className="search InlineBlock mLeft16">
          <SearchInput className="roleSearch" placeholder={_l('应用名称')} value={keywords} onChange={onSearch} />
        </div>
        <span className="flex"></span>
        {!!baseInfo.status && (
          <div className="addAppBtn Hand mLeft20 TxtTop Bold" onClick={onAdd}>
            <Icon type="add" />
            {_l('应用')}
          </div>
        )}
      </div>
    );
  };

  const onMoveOk = (dataBaseInfo: ApiPayload) => {
    setConfirmDialog({
      visible: true,
      type: 'move',
      dataBaseInfo,
      appInfo: _.pick(dataBaseDialog.appInfo, ['appId', 'appName']),
    });
    setDataBaseDialog({ visible: false });
    getApp({ pageIndex: 1 });
    setPageIndex(1);
  };

  return (
    <Fragment>
      <div className="manageDataBase">
        <div className="HeaderWrap exclusiveCompHeader">
          <span className="icon-backspace Font22 hoverColorPrimary" onClick={() => history.go(-1)}></span>
          <span className="dataAuthorizeLabel">{_l('应用管理')}</span>
          <span className="dataAuthorizeName textSecondary flex">{baseInfo.name}</span>
          <Tooltip title={_l('刷新')}>
            <Icon icon="refresh1" className="Font22 textTertiary hoverColorPrimary" onClick={() => getApp()} />
          </Tooltip>
        </div>
        <div className="ContentWrap">
          {renderFilters()}
          <div className="flex overflowHidden mTop16">
            <PageTableCon
              loading={loading}
              columns={COLUMNS}
              dataSource={data.apps || []}
              count={_.get(data, 'total') || 0}
              paginationInfo={{ pageIndex, pageSize: 50 }}
              getDataSource={getApp}
            />
          </div>
        </div>
      </div>
      {dataBaseDialog.visible && (
        <MoveDataBaseDialog
          visible={dataBaseDialog.visible}
          projectId={projectId}
          filterId={id}
          onOk={onMoveOk}
          onCancel={() => setDataBaseDialog({ visible: false })}
        />
      )}
      {confirmDialog.visible && (
        <ConfirmMoveDialog
          {...confirmDialog}
          projectId={projectId}
          onClose={() => setConfirmDialog({ visible: false })}
        />
      )}
    </Fragment>
  );
}

export default withRouter(ManageDataBase);
