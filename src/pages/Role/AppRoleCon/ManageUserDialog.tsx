import { useEffect } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, LoadDiv } from 'ming-ui';
import { dialogSelectUser } from 'ming-ui/functions';
import AppAjax from 'src/api/appManagement';
import HomeAjax from 'src/api/homeApp';
import * as actions from 'src/pages/Role/AppRoleCon/redux/actions';
import UserTable from 'src/pages/Role/AppRoleCon/UserCon/UserListCon/index.jsx';
import 'src/pages/Role/style.less';
import { canEditApp, canEditData, getUserRole } from 'src/pages/worksheet/redux/actions/util';
import type { RootState } from 'src/redux/types';

const Wrapper = styled.div`
  min-height: 640px; //最小高度
  height: 100%;
  overflow: hidden;
  .iconBG {
    width: 32px;
    height: 32px;
    background: var(--color-primary);
    border-radius: var(--radius-pill);
  }
  .wrapTr:not(.checkBoxTr):not(.optionWrapTr) {
    width: calc(calc(calc(100% - 30px - 38px) / 100) * 15);
  }
  .ming.Dropdown .Dropdown--input,
  .dropdownTrigger .Dropdown--input {
    padding: 0;
  }
  .topActDrop .Dropdown--input {
    display: flex;
    align-items: center;
    & > span.value {
      display: inline-block;
      flex: 1;
    }
    .icon {
      display: block;
    }
  }
  .memberTag {
    font-size: var(--font-xs);
    color: var(--color-primary-text);
    padding: 2px 6px;
    border-radius: var(--radius-lg);
    background: var(--color-primary-transparent);
    display: inline-block;
    flex-shrink: 0;
  }
  .ownerTag {
    color: var(--color-on-primary);
    background: var(--color-primary-solid);
    font-weight: bold;
    padding: 2px 6px;
    font-size: var(--font-xs);
    border-radius: var(--radius-lg);
    display: inline-block;
    flex-shrink: 0;
  }
`;

type ManageUserProps = { appId: string; projectId?: string; onCancel: () => void; [key: string]: any };
type AppPermissions = { permissionType?: number; isLock?: boolean };

function ManageUserDialog(props: ManageUserProps) {
  const {
    onCancel,
    appId,
    getRoleSummary,
    getUserList,
    appRole,
    setAppRoleSummary,
    setUserList,
    SetAppRolePagingModel,
    setLoading,
  } = props;
  const [{ loading, appDetail, notify }, setState] = useSetState({
    loading: true,
    appDetail: {} as AppPermissions,
    notify: false,
  });
  useEffect(() => {
    setLoading(true);
    HomeAjax.getApp({
      appId,
    }).then(appDetail => {
      setState({
        appDetail,
        // isExternal: appDetail.sourceType === 55
      });
      getRoleSummary(appId);
      getUserList({ appId }, true);
    });
    AppAjax.getAppRoleSetting({ appId }).then(data => {
      setState({ notify: data.notify });
    });
    return () => {
      setUserList([]);
      setAppRoleSummary([]);
      SetAppRolePagingModel(null);
    };
  }, []);

  useEffect(() => {
    setState({
      loading: appRole.pageLoading,
    });
  }, [appRole]);

  /**
   * 转交他人
   */
  const transferApp = () => {
    const { projectId, appId, onCancel } = props;

    dialogSelectUser({
      showMoreInvite: false,
      SelectUserSettings: {
        projectId,
        filterAll: true,
        filterFriend: true,
        filterOthers: true,
        filterOtherProject: true,
        unique: true,
        callback: users => {
          AppAjax.updateAppOwner({
            appId,
            memberId: users[0].accountId,
          }).then(res => {
            if (res) {
              onCancel();
              // location.reload();
            } else {
              alert(_l('托付失败'), 2);
            }
          });
        },
      },
    });
  };

  let { isOwner, isAdmin } = getUserRole(appDetail.permissionType!);
  isAdmin = isOwner || isAdmin;
  const editApp = canEditApp(appDetail.permissionType!, appDetail.isLock);
  const editUser = canEditData(appDetail.permissionType!);

  const updateAppRoleNotify = () => {
    const { appId } = props;
    AppAjax.updateAppRoleNotify({ appId, notify: !notify }).then(data => {
      if (data) {
        setState({ notify: !notify });
      }
    });
  };

  return (
    <Dialog
      visible
      title={null}
      width={1000}
      footer={null}
      onCancel={() => {
        onCancel();
      }}
      bodyClass={'pAll0 manageUserDialogBody flexColumn'}
      headerClass={'pAll0'}
      dialogClasses="manageUserDialog"
    >
      <Wrapper className="flex flexColumn">
        {loading ? (
          <LoadDiv />
        ) : (
          <UserTable
            {...props}
            notify={notify}
            updateAppRoleNotify={updateAppRoleNotify}
            appDetail={appDetail}
            isAdmin={isAdmin}
            isOwner={isOwner}
            canEditUser={editUser}
            canEditApp={editApp}
            isExternal={true}
            roleList={_.get(props, 'appRole.roleInfos') || []}
            freshNum={() => getUserList({ appId }, true)}
            transferApp={() => transferApp()}
          />
        )}
      </Wrapper>
    </Dialog>
  );
}

const mapStateToProps = (state: RootState) => ({
  appRole: state.appRole,
});
const mapDispatchToProps = (dispatch: import('redux').Dispatch) => bindActionCreators(actions, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(ManageUserDialog);
