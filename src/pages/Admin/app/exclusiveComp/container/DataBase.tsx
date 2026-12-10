import { Fragment, useCallback, useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Button, Dialog, Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import projectAjax from 'src/api/project';
import { pathCompletion } from 'src/utils/common';
import withRouter from '../../../../../router/withRouter';
import ConnectDataBase from '../component/ConnectDataBase';
import DataBaseImg from '../images/database.png';
import './DataBase.less';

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
    a {
      color: var(--color-text-title);
      transition: none !important;
    }
    &:hover {
      background-color: var(--color-primary-solid);
      color: var(--color-white);
      a {
        color: var(--color-white);
      }
    }
  }
`;

const DISPLAY_DATA = [
  {
    label: _l('存储应用数'),
    key: 'numberOfApp',
    defaultValue: 0,
  },
  {
    label: _l('数据库地址'),
    key: 'host',
    defaultValue: '',
  },
  {
    label: _l('新增应用'),
    key: 'status',
    format: (l: number) => (
      <span className={l === 1 ? 'allowCreateColor' : 'textPrimary'}>{l === 1 ? _l('允许') : _l('不允许')}</span>
    ),
    defaultValue: '',
  },
];

type DbInstance = {
  id: string; name: string; host: string; port: number; account: string;
  dbName: string; other: string; status: number; remark: string; numberOfApp: number;
} & Record<string, ApiPayload>;

function DataBase(props: { projectId: ApiPayload; refresh: ApiPayload; history: ApiPayload; }) {
  const { projectId, refresh, history } = props;
  const [createConnect, setCreateConnect] = useState<{ visible: boolean; id: string | undefined; data: Record<string, ApiPayload>; numberOfApp?: number }>({ visible: false, id: undefined, data: {} });
  const [list, setList] = useState<DbInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [popupVisibleId, setPopupVisibleId] = useState<string | false | undefined>(undefined);
  // 接口回来之前显示 '-'，之后是接口给的数字
  const [limit, setLimit] = useState<number | string>('-');

  const getLimit = useCallback(() => {
    projectAjax.getDBInstanceLimit({ projectId }).then(res => {
      setLimit(res);
    });
  }, [projectId]);

  const getList = useCallback(() => {
    projectAjax.getDBInstances({ projectId }).then(res => {
      setList(res);
      setLoading(false);
    });
  }, [projectId]);

  useEffect(() => {
    getList();
    getLimit();
  }, [getLimit, getList]);

  useEffect(() => {
    if (refresh === -1) return;

    getList();
  }, [getList, refresh]);

  const onCreate = () => {
    setCreateConnect({ visible: true, id: undefined, data: {} });
  };

  const onEdit = (item: DbInstance) => {
    const data = {
      name: item.name,
      host: item.host,
      port: item.port,
      account: item.account,
      password: item['password'],
      dbName: item.dbName,
      other: item.other,
      status: item.status,
      remark: item.remark,
    };
    setCreateConnect({ visible: true, id: item.id, data: data, numberOfApp: item.numberOfApp });
    setPopupVisibleId(false);
  };

  const onRemove = (item: { name?: string | number | undefined; id?: ApiPayload; }) => {
    projectAjax
      .removeDBInstance({
        projectId,
        instanceId: item.id,
      })
      .then(res => {
        if (res) {
          alert(_l('删除成功'));
          getList();
        } else alert(_l('该实例不可删除'), 3);
      });
  };

  const removeDialog = (item: { name: string|number|undefined; }) => {
    setPopupVisibleId(false);
    Dialog.confirm({
      title: _l('请确认是否删除%0数据库？', item.name),
      onOk: () => onRemove(item),
      okText: _l('确定'),
    });
  };

  const toManage = (item: { id?: ApiPayload }) =>
    history.push(pathCompletion(`/admin/database/${projectId}/${item.id}`, { hasDomain: false }), item);

  const renderPopup = (item: DbInstance) => {
    return (
      <MoreOperateMenu>
        <li onClick={() => onEdit(item)}>{_l('编辑')}</li>
        {item.numberOfApp === 0 && <li onClick={() => removeDialog(item)}>{_l('删除')}</li>}
      </MoreOperateMenu>
    );
  };

  const renderEmpty = () => {
    return (
      <div className="emptyWrap">
        <img src={DataBaseImg} />
        <div className="Font22 Bold mBottom24">{_l('数据库')}</div>
        <div className="textCon">
          {window.platformENV.isPlatform && !window.platformENV.isLocal && !window.platformENV.isOverseas
            ? _l(
                '可将指定应用内的所有工作表数据存储到专属数据库中，免受系统默认数据库的影响，适用于隔离等场景，系统默认支持最多创建%0个可用专属数据库实例；管理员创建应用时，可选择专属数据库。',
                limit,
              )
            : _l(
                '可将指定应用内的所有工作表数据存储到专属数据库中，免受系统默认数据库的影响，适用于隔离等场景，当前支持最多创建%0个可用专属数据库实例；管理员创建应用时，可选择专属数据库。',
                limit,
              )}
        </div>
        <Button icon="add" radius className="dataBaseCreateButton Font14" onClick={onCreate}>
          {_l('创建')}
        </Button>
      </div>
    );
  };

  const renderContent = () => {
    return (
      <Fragment>
        <div className="dataBaseExplain">
          <span className="textCon flex">
            {window.platformENV.isPlatform && !window.platformENV.isLocal && !window.platformENV.isOverseas
              ? _l(
                  '可将指定应用内的所有工作表数据存储到专属数据库中，免受系统默认数据库的影响，适用于隔离等场景，系统默认支持最多创建%0个可用专属数据库实例；管理员创建应用时，可选择专属数据库。',
                  limit,
                )
              : _l(
                  '可将指定应用内的所有工作表数据存储到专属数据库中，免受系统默认数据库的影响，适用于隔离等场景，当前支持最多创建%0个可用专属数据库实例；管理员创建应用时，可选择专属数据库。',
                  limit,
                )}
          </span>
          <span className="createDataBaseButton Hand" onClick={onCreate}>
            <Icon icon="add" className="mRight3" />
            {_l('创建')}
          </span>
        </div>
        <ul className="exclusiveCompList">
          {list.map(item => (
            <li key={`database-${item.id}`}>
              <div className="header">
                <div className="left">
                  <span className="valignWrapper" onClick={() => toManage(item)}>
                    <span className="imgCon mRight8 Hand">
                      <img src={DataBaseImg} />
                    </span>
                    <span className="name flex mRight8 Font15 Bold Hand">{item.name}</span>
                  </span>
                  {item.remark && (
                    <Tooltip title={item.remark}>
                      <span className="icon-info_outline Font16 textDisabled"></span>
                    </Tooltip>
                  )}
                </div>
                <div className="right">
                  <span className="manageBtn" onClick={() => toManage(item)}>
                    {_l('应用管理')}
                  </span>
                  <Trigger
                    popupVisible={popupVisibleId === item.id}
                    action={['click']}
                    popupAlign={{ points: ['tr', 'bc'], offset: [15, 0] }}
                    popup={renderPopup(item)}
                    onPopupVisibleChange={visible => {
                      setPopupVisibleId(visible ? item.id : undefined);
                    }}
                  >
                    <Icon icon="moreop" className="textDisabled Font20 mLeft24 hoverColorPrimaryLight Hand" />
                  </Trigger>
                </div>
              </div>
              <div className="content Font13 valignWrapper">
                {DISPLAY_DATA.map((l, index) => {
                  const itemValue = item[l.key] || l.defaultValue;

                  return (
                    <div key={index}>
                      <div className="label textTertiary mBottom8">{l.label}</div>
                      <div className="value">{l.format ? l.format(itemValue) : itemValue}</div>
                    </div>
                  );
                })}
                <div></div>
              </div>
            </li>
          ))}
        </ul>
      </Fragment>
    );
  };

  const closeConnectDialog = () => {
    setCreateConnect({ visible: false, id: undefined, data: {} });
  };

  const createSuccess = () => {
    setCreateConnect({ visible: false, id: undefined, data: {} });
    getList();
  };

  return (
    <div className="dataBaseWrap flex">
      {loading ? <LoadDiv /> : list.length === 0 ? renderEmpty() : renderContent()}
      {createConnect.visible && (
        <ConnectDataBase
          id={createConnect.id}
          projectId={projectId}
          info={createConnect.data}
          numberOfApp={createConnect.numberOfApp || 0}
          onOk={createSuccess}
          onClose={closeConnectDialog}
        />
      )}
    </div>
  );
}

export default withRouter(DataBase);
