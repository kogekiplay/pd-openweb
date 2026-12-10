import _ from 'lodash';
import appManagementAjax from 'src/api/appManagement.js';
import type { AppDispatch, GetState } from 'src/redux/types';
import { initData } from '../UserCon/config';
import type { AppRolePagingModel } from './reduces';

export const setLoading = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_ROLE_LOADING', data });
  };
};

//角色列表
export const setRoleId = (data: string) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_ROLEID', data });
  };
};

// 快捷标签只用来切当前角色；不传 roleId 时落到 'all'
export const setQuickTag = (data: { roleId?: string } = {}) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_QUICKTAG', data });
    dispatch(setRoleId(data.roleId || 'all'));
  };
};

//选择列表数据
export const setSelectedIds = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_SELECTLIST', data });
  };
};

//成员对象
export const setUser = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_APPUSER', data });
  };
};

//成员列表
export const setUserList = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_APPUSER_LIST', data });
  };
};

//申请数据
export const setApplyList = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_APPLYINFO', data });
  };
};

//外协数据
export const setOutsourcingList = (data: HapApi.MD.Web.Ajax.ResultModel.App.AppRole.GetOutsourcingMembersResult) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_OUTSOURCING', data });
  };
};

//角色列表数据
export const setAppRoleSummary = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_APPROLESUMMARY', data });
  };
};

export const SetAppRolePagingModel = (data: ApiPayload) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    dispatch({ type: 'UPDATE_APPROLEPAGINGMODEL', data });
  };
};

const outsourcingRequests = new WeakMap<GetState, { appId: string; request: ApiResult; loading: boolean }>();

export const getOutList = (props: { appId: string }, isOut: boolean) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { appId } = props;
    const { appRolePagingModel = {} } = getState().appRole;
    const previous = outsourcingRequests.get(getState);
    const request = appManagementAjax.getOutsourcingMembers({
      appId,
      ..._.pick(appRolePagingModel, ['pageIndex', 'pageSize']),
    });
    const pending = { appId, request, loading: isOut || !!previous?.loading };
    outsourcingRequests.set(getState, pending);
    previous?.request.abort();
    if (isOut) dispatch({ type: 'UPDATE_ROLE_LOADING', data: true });

    const finish = () => {
      if (outsourcingRequests.get(getState) !== pending) return;
      outsourcingRequests.delete(getState);
      if (pending.loading) dispatch({ type: 'UPDATE_ROLE_LOADING', data: false });
    };
    return request
      .then(res => {
        if (outsourcingRequests.get(getState) === pending) dispatch(setOutsourcingList(res));
        finish();
      })
      .catch(finish);
  };
};

let ajaxAppRoleSummary: ApiResult | null = null;

export const getRoleSummary = (appId: string, cb?: (...args: ApiPayload[]) => ApiPayload, loading?: boolean) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    if (ajaxAppRoleSummary) {
      ajaxAppRoleSummary.abort();
    }

    loading && dispatch({ type: 'ROLE_UPDATE_PAGE_LOADING', data: true });
    ajaxAppRoleSummary = appManagementAjax.getAppRoleSummary({
      appId,
    });
    ajaxAppRoleSummary.then(res => {
      if (!res.roleInfos) {
        location.reload();
        return;
      }

      dispatch(setAppRoleSummary(res.roleInfos || []));
      dispatch({ type: 'UPDATE_APPROLESUMMARY_ROLELIMITINFO', data: _.omit(res, ['roleInfos']) });
      dispatch({ type: 'ROLE_UPDATE_PAGE_LOADING', data: false });
      cb && cb(res.roleInfos || []);
    });
  };
};

let ajaxApply: ApiResult | null = null;

export const getApplyList = (props: { appId: string }, isApply: boolean) => {
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    const { appId } = props;
    isApply && dispatch({ type: 'UPDATE_ROLE_LOADING', data: true });
    if (ajaxApply) {
      ajaxApply.abort();
    }

    ajaxApply = appManagementAjax.getAppApplyInfo({
      appId,
    });
    ajaxApply.then(res => {
      dispatch(setApplyList(res));
      isApply && dispatch({ type: 'UPDATE_ROLE_LOADING', data: false });
    });
  };
};

let ajax: ApiResult | null = null;

const isDefaultPagingModel = (appRolePagingModel: Partial<AppRolePagingModel> = {}) => {
  const { keywords = '', searchMemberType = 0 } = appRolePagingModel;

  return !keywords && !searchMemberType;
};

export const getUserList = (props: { appId: string }, isUserList: boolean) => {
  // isAllCount 用于左侧nav的计数 全部
  return (dispatch: AppDispatch, getState: GetState) => {
    // 默认值永远用不到（reducer 初值就是 initData），写成同一个值只为类型如实
    const { appRolePagingModel = initData, roleId = 'all', userList = [] } = getState().appRole;
    const { pageIndex = 1 } = appRolePagingModel;
    const { appId } = props;
    isUserList && dispatch({ type: 'UPDATE_ROLE_LOADING', data: true });
    if (ajax) {
      ajax.abort();
    }

    ajax = ['all', 'apply', 'outsourcing'].includes(roleId)
      ? appManagementAjax.getTotalMember({
          appId,
          ...appRolePagingModel,
        })
      : appManagementAjax.getMembersByRole({
          appId,
          roleId,
          ...appRolePagingModel,
        });
    ajax.then(res => {
      roleId === 'all' &&
        isDefaultPagingModel(appRolePagingModel) &&
        dispatch({ type: 'UPDATE_APPUSER_LIST_ALL_TOTAL', data: res.totalCount });
      dispatch(setUser(res));
      dispatch(setUserList(pageIndex > 1 ? userList.concat(res.memberModels || []) : res.memberModels || []));
      isUserList && dispatch({ type: 'UPDATE_ROLE_LOADING', data: false });
    });
  };
};

let CountAllAjax: ApiResult | null = null;

export const getUserAllCount = (props: { appId: string }) => {
  // isAllCount 用于左侧nav的计数 全部
  return (dispatch: (...args: ApiPayload[]) => ApiPayload) => {
    const { appId } = props;

    if (CountAllAjax) {
      CountAllAjax.abort();
    }

    CountAllAjax = appManagementAjax.getTotalMember({
      appId,
    });
    CountAllAjax.then(res => {
      dispatch({ type: 'UPDATE_APPUSER_LIST_ALL_TOTAL', data: res.totalCount });
    });
  };
};
// const list = [
//   {
//     name: '全部',
//     roleId: 'all',
//   },
//   {
//     name: '申请加入',
//     roleId: 'apply',
//   },
//   {
//     name: '外协用户',
//     roleId: 'outsourcing',
//   },
// ];

//获取nav
export const fetchAllNavCount = (props: { canEditUser: boolean; appId: string }) => {
  return (dispatch: AppDispatch, getState: GetState) => {
    const { canEditUser } = props;

    if (canEditUser) {
      const { roleId = 'all' } = getState().appRole;
      dispatch(getRoleSummary(props.appId));
      dispatch(getApplyList(props, ['apply'].includes(roleId)));
      dispatch(getOutList(props, ['outsourcing'].includes(roleId)));
      // dispatch(getUserList(props, false));//为了获取计数
    } else {
      const pending = outsourcingRequests.get(getState);
      if (pending && pending.appId !== props.appId) {
        outsourcingRequests.delete(getState);
        pending.request.abort();
        if (pending.loading) dispatch({ type: 'UPDATE_ROLE_LOADING', data: false });
      }
      dispatch(
        getRoleSummary(props.appId, (list: ApiPayload) => {
          dispatch(setRoleId((list[0] || {}).roleId));
        }),
      );
    }
  };
};
