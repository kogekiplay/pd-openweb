import _ from 'lodash';
import organizeAjax from 'src/api/organize.js';
import type { AppDispatch, GetState } from 'src/redux/types';

const PAGE_SIZE = 50;
let ajaxRequest: ApiResult | null = null;

export const updateProjectId = (projectId: string) => (dispatch: AppDispatch) => {
  dispatch({ type: 'CHANGE_PROJECT_ID', projectId });
};

export const getRoleList =
  (isAdd: boolean, orgRoleGroupId = '') =>
  (dispatch: AppDispatch, getState: GetState) => {
    const {
      rolePageInfo = { pageIndex: 1, isMore: false },
      projectId,
      roleList = [],
      searchValue,
      isRequestUserList,
      currentRole,
    } = getState().orgManagePage.roleManage;
    const { pageIndex } = rolePageInfo;

    if (ajaxRequest && ajaxRequest.abort) {
      ajaxRequest.abort();
    }

    ajaxRequest = organizeAjax.getOrganizes({
      pageIndex: pageIndex || 1,
      pageSize: PAGE_SIZE,
      projectId,
      keywords: searchValue,
      orgRoleGroupId,
    });
    ajaxRequest.then(res => {
      let temp =
        _.find(
          res.list || [],
          v => v.organizeId === currentRole.organizeId || v.organizeName === currentRole.organizeName,
        ) ||
        (res.list && !_.isEmpty(res.list) && res.list[0]) ||
        {};
      let copyRolePageInfo = { ...rolePageInfo };
      let list = pageIndex > 1 ? roleList.concat(res.list) : res.list;
      copyRolePageInfo.isMore = res.list && res.list.length >= PAGE_SIZE;
      dispatch(updateRolePageInfo({ ...rolePageInfo, isMore: res.list && res.list.length >= PAGE_SIZE }));
      dispatch(updateRoleList(list || []));
      dispatch({
        type: 'UPDATE_IS_LOADING',
        isLoading: false,
      });
      if (isAdd && pageIndex !== 1) {
        temp = res.list && !_.isEmpty(res.list) && res.list[res.list.length - 1];
        dispatch(updateCurrentRole(temp));
      } else if (pageIndex === 1) {
        dispatch(updateCurrentRole(temp));
        (isRequestUserList || isAdd) && !_.isEmpty(temp) && dispatch(getUserList({ roleId: temp.organizeId }));
      }
    });
  };

export const updateRoleList = (list: ApiPayload[]) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_ROLE_LIST_DATA', roleList: list });
};

export const updateRolePageInfo = (data: { pageIndex?: number; isMore?: boolean }) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_ROLE_PAGE_INFO', data });
};

export const updateCurrentRole = (currentRole: ApiPayload) => (dispatch: AppDispatch) => {
  if (!currentRole.organizeId) {
    updateUserPageIndex(1);
    dispatch({ type: 'UPDATE_USER_LIST', userList: [] });
    dispatch({ type: 'UPDATE_USER_COUNT', allUserCount: 0 });
  }

  dispatch({ type: 'UPDATE_CURRENT_ROLE', currentRole });
};

export const updateSearchValue = (searchValue: string) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_SEARCH_VALUE', searchValue });
  dispatch({ type: 'UPDATE_ROLE_PAGE_INFO', data: { pageIndex: 1, isMore: false } });
};

export const updateUserPageIndex = (userPageIndex: number) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_USER_PAGE_INDEX', userPageIndex });
};

export const getUserList = (params?: { roleId?: string | undefined }) => (dispatch: AppDispatch, getState: GetState) => {
  const { roleId } = params || {};
  const { projectId, userPageIndex } = getState().orgManagePage.roleManage;
  dispatch({ type: 'UPDATE_USER_LOADING', userLoading: true });
  organizeAjax
    .pagedOrganizeAccounts({
      organizeId: roleId || '',
      pageIndex: userPageIndex || 1,
      pageSize: PAGE_SIZE,
      keywords: '',
      projectId,
    })
    .then(res => {
      const { list = [], allCount } = res;
      dispatch({ type: 'UPDATE_USER_LIST', userList: list });
      dispatch({ type: 'UPDATE_USER_LOADING', userLoading: false });
      dispatch({ type: 'UPDATE_USER_COUNT', allUserCount: allCount });
    });
};

export const updateUserLoading = (userLoading: boolean) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_USER_LOADING', userLoading });
};

export const updateSelectUserIds = (selectUserIds: string[]) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_SELECT_USER_IDS', selectUserIds });
};

export const updateIsImportRole = (data: boolean) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_IS_IMPORT_ROLE', data });
};

export const updateIsRequestList = (data: boolean) => (dispatch: AppDispatch) => {
  dispatch({ type: 'UPDATE_IS_REQUEST_LIST', data });
};
