import type { StructureDispatch, StructureGetState } from '../types';
﻿import departmentController from 'src/api/department';

/**
 * 搜索
 * @param keywords
 */
export const fetchSearchResult = (keywords: string) => (dispatch: StructureDispatch, getState: StructureGetState) => {
  const { current, entities, search } = getState();
  const { projectId } = current;
  const requestId = search.requestId + 1;
  dispatch({ type: 'SEARCH_STARTED', projectId, requestId, keywords });

  const isCurrent = () => {
    const state = getState();
    return state.current.projectId === projectId && state.search.requestId === requestId;
  };

  return departmentController
    .searchDeptAndUsers({
      keywords,
      projectId,
      includeDisabled: entities.showDisabledDepartment,
    })
    .then(
      result => {
        if (!isCurrent()) return;
        dispatch({ type: 'SEARCH_SUCCESS', projectId, requestId, result });
        if (isCurrent()) dispatch({ type: 'UPDATE_SEARCH_USERS', searchUsers: result?.users || [] });
      },
      () => {
        if (isCurrent()) dispatch({ type: 'SEARCH_FAILURE', projectId, requestId });
      },
    );
};

export const CLEAR_KEYWORDS = 'CLEAR_KEYWORDS';
/**
 * 清除搜索关键字
 * @returns {{type: object}}
 */
export const clearSearchKeywords = () => {
  return {
    type: CLEAR_KEYWORDS,
  };
};

export const CUSTOM_LIST = 'CUSTOM_LIST';

/**
 * 搜索结果点击选中用户后 添加到userList
 * @param {array} accountIds - 用户accountId array
 * @returns {{object}}
 */
export const getCustomList = (accountIds: string[]) => {
  return {
    type: CUSTOM_LIST,
    accountIds,
  };
};
