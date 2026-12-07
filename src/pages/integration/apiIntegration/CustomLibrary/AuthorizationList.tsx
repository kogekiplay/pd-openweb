type AuthorizationItem = { id: string; status: number; name?: string; ownerAccount?: any; apks?: { name?: string }[]; [key: string]: any };
import { useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import { Drawer } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import packageVersionAjax from 'src/pages/workflow/api/packageVersion';

const AuthListDrawer = styled(Drawer)`
  color: var(--color-text-title);
  .ant-drawer-mask {
    background-color: transparent;
  }
  .ant-drawer-content-wrapper {
    box-shadow: var(--shadow-xl);
  }
  .ant-drawer-header {
    border-bottom: 0;
    padding: var(--space-6);
    .ant-drawer-header-title {
      flex-direction: row-reverse;
      .ant-drawer-title {
        font-size: 17px;
        font-weight: 600;
      }
      .ant-drawer-close {
        padding: 0;
        margin-right: 0;
        margin-top: -20px;
      }
    }
  }
  .ant-drawer-body {
    padding: 0px;
    display: flex;
    flex-direction: column;

    .empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      .iconCon {
        width: 130px;
        height: 130px;
        text-align: center;
        background: var(--color-background-secondary);
        border-radius: 50%;
        color: var(--color-text-placeholder);
        i {
          line-height: 130px;
        }
      }
    }
  }
`;

const ListItem = styled.div`
  display: flex;
  align-items: center;
  padding: var(--space-6) var(--space-3);
  margin: 0 var(--space-6);
  border-bottom: 1px solid var(--color-border-secondary);
  &.titleItem {
    padding: var(--space-3);
    color: var(--color-text-secondary);
  }
  &:not(.titleItem):hover {
    background: var(--color-background-secondary);
  }
  .applyUser,
  .name,
  .apps {
    flex: 3;
    width: 0;
  }
  .createdDate {
    flex: 4;
  }
  .status,
  .operate {
    flex: 2;
  }

  .reject {
    color: var(--color-error-text);
  }
  .agree {
    color: var(--color-success-text);
  }
  .reviewing {
    color: var(--color-primary-text);
  }
`;

export default function AuthorizationList(props: Record<string, any>) {
  const { hasManageAuth, companyId, onClose, onApproveSuccess } = props;
  const [fetchState, setFetchState] = useSetState({ loading: true, pageIndex: 1, noMore: false });
  const [authorizationList, setAuthorizationList] = useState<AuthorizationItem[]>([]);
  const statusObj: Record<number, { color: string; text: string }> = {
    0: { color: 'reject', text: _l('已拒绝') },
    1: { color: 'reviewing', text: _l('待审核') },
    3: { color: 'agree', text: _l('已同意') },
  };

  useEffect(() => {
    onFetchList();
  }, [fetchState.loading, fetchState.pageIndex]);

  const onFetchList = () => {
    if (!fetchState.loading) {
      return;
    }

    packageVersionAjax
      .getAuthorizationList(
        {
          companyId,
          isOwner: !hasManageAuth,
          pageIndex: fetchState.pageIndex,
          pageSize: 50,
          status: [0, 1, 3],
        },
        { isIntegration: true },
      )
      .then(res => {
        if (res) {
          setAuthorizationList(fetchState.pageIndex > 1 ? authorizationList.concat(res) : res);
          setFetchState({ loading: false, noMore: res.length < 50 });
        }
      });
  };

  const onUpdateStatus = (id: string, status: number) => {
    packageVersionAjax.updateAuthorizeStatus({ id, status }, { isIntegration: true }).then(res => {
      if (res) {
        alert(status === 3 ? _l('同意使用') : _l('拒绝使用'));
        const newList = authorizationList.map(item => {
          return item.id === id ? { ...item, status } : item;
        });
        setAuthorizationList(newList);
        onApproveSuccess();
      }
    });
  };

  const onScrollEnd = () => {
    if (!fetchState.loading && !fetchState.noMore) {
      setFetchState({ loading: true, pageIndex: fetchState.pageIndex + 1 });
    }
  };

  const columns = [
    {
      dataIndex: 'applyUser',
      title: _l('申请人'),
      render: (item: AuthorizationItem) => (
        <div className="flexRow alignItemsCenter">
          <img src={(item.ownerAccount || {}).avatar} width={24} height={24} className="circle" />
          <span className="mLeft10 ellipsis" title={(item.ownerAccount || {}).fullName}>
            {(item.ownerAccount || {}).fullName}
          </span>
        </div>
      ),
    },
    {
      dataIndex: 'name',
      title: _l('名称'),
      render: (item: AuthorizationItem) => (
        <div className="ellipsis" title={item.name}>
          {item.name}
        </div>
      ),
    },
    {
      dataIndex: 'apps',
      title: _l('授权应用'),
      render: (item: AuthorizationItem) => (
        <div className="ellipsis" title={(item.apks || []).map(app => app.name).join(', ')}>
          {(item.apks || []).map(app => app.name).join(', ')}
        </div>
      ),
    },
    { dataIndex: 'createdDate', title: _l('申请时间') },
    {
      dataIndex: 'status',
      title: _l('状态'),
      render: (item: AuthorizationItem) => (
        <span className={(statusObj[item.status] || {}).color}>{(statusObj[item.status] || {}).text}</span>
      ),
    },
    {
      dataIndex: 'operate',
      title: _l('操作'),
      render: (item: AuthorizationItem) =>
        item.status === 1 ? (
          <div>
            <span className="agree pointer" onClick={() => onUpdateStatus(item.id, 3)}>
              {_l('同意')}
            </span>
            <span className="mLeft16 reject pointer" onClick={() => onUpdateStatus(item.id, 0)}>
              {_l('拒绝')}
            </span>
          </div>
        ) : null,
    },
  ];

  return (
    <AuthListDrawer
      open
      title={_l('API 申请使用审核')}
      size={840}
      placement="right"
      closeIcon={<Icon icon="close" className="Font18" />}
      onClose={onClose}
    >
      <ListItem className="titleItem">
        {columns
          .filter(item => hasManageAuth || !_.includes(['applyUser', 'operate'], item.dataIndex))
          .map((item, index) => {
            return (
              <div key={index} className={item.dataIndex}>
                {item.title}
              </div>
            );
          })}
      </ListItem>

      {fetchState.loading && fetchState.pageIndex === 1 ? (
        <LoadDiv className="mTop10" />
      ) : authorizationList.length ? (
        <ScrollView className="flex" onScrollEnd={onScrollEnd}>
          {authorizationList.map((dataItem, i) => {
            return (
              <ListItem key={i}>
                {columns
                  .filter(item => hasManageAuth || !_.includes(['applyUser', 'operate'], item.dataIndex))
                  .map((item, j) => {
                    return (
                      <div key={`${i}-${j}`} className={item.dataIndex}>
                        {item.render ? item.render(dataItem) : dataItem[item.dataIndex]}
                      </div>
                    );
                  })}
              </ListItem>
            );
          })}
        </ScrollView>
      ) : (
        <div className="empty">
          <div className="iconCon">
            <Icon icon="connect" className="Font64" />
          </div>
          <div className="mTop24 Font16 textTertiary">{_l('暂无使用申请')}</div>
        </div>
      )}
    </AuthListDrawer>
  );
}
