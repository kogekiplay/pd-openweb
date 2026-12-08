import type { Middleware } from 'redux';
// ajax controllers
import _ from 'lodash';
import departmentController from 'src/api/department';
import importUserController from 'src/api/importUser';
import projectController from 'src/api/project';
import userController from 'src/api/user';
import Config from '../../../../config';
import { ACTIONS } from '../constant';

let promise: ApiResult | null = null;
let prePromiseType: string | null = null;
const promiseList: string[] = [
  ACTIONS.ALL_USER_REQUEST,
  ACTIONS.INACTIVE_USER_REQUEST,
  ACTIONS.APPROVAL_USER_REQUEST,
  ACTIONS.USER_REQUEST,
];

const getApiByRequestType = (type: string, { departmentId }: RequestParams) => {
  if (type === ACTIONS.USER_REQUEST) {
    return departmentId ? departmentController.getProjectDepartmentUsers : departmentController.getNoDepartmentUsers;
  }

  const dict: Record<string, (args: ApiArgs) => ApiResult> = {
    [ACTIONS.ALL_USER_REQUEST]: userController.pagedNormalUserList, //全公司
    [ACTIONS.INACTIVE_USER_REQUEST]: importUserController.getImportUserDetails, //未激活成员
    [ACTIONS.APPROVAL_USER_REQUEST]: userController.getApprovalUser, //待管理员审核
    [ACTIONS.INACTIVE_LOAD]: importUserController.getUnusedInfosByProjectIdCount, //整个网络的导入用户，未被使用的总数
    [ACTIONS.APPROVAL_LOAD]: projectController.getProjectUnauditedUserCount, //获取网络内待审批用户数量
  };
  const handler = dict[type];
  if (handler === undefined) throw new Error('ajaxController method not found.');
  return handler;
};

// special symbol for interpreted by this redux middleware
export const CALL_API = Symbol('CALL_API');

// define and export middleware
type RequestParams = ApiArgs & { departmentId?: string };
type Action = {
  type?: string | undefined;
  [CALL_API]?: { types: [string, string, string]; params: RequestParams; afterRequest?: () => void };
};

const middleware: Middleware = () => next => unknownAction => {
  const action = unknownAction as Action;
  const callAPI = action[CALL_API];

  if (typeof callAPI === 'undefined') {
    // common sync actions, hand action directly
    return next(action);
  }

  const { types } = callAPI;

  if (!Array.isArray(types) || types.length !== 3) {
    throw new Error('Expected an array of three action types.');
  }

  const actionWith = (payload: { type: string; response?: unknown; error?: unknown }) => {
    const finalAction = { ...action, ...payload };
    // remove special symbol and hand action to common sync reducer
    delete finalAction[CALL_API];
    return finalAction;
  };

  const [requestType, successType, failureType] = types;
  // handle pending state
  next(
    actionWith({
      type: requestType,
    }),
  );
  const { params, afterRequest } = callAPI;
  const requestFunc = getApiByRequestType(requestType, params);

  if (promise && promiseList.includes(requestType) && promiseList.includes(prePromiseType!)) {
    promise.abort();
  }

  promise = requestFunc(Object.assign({}, params, { projectId: Config.projectId }));
  prePromiseType = requestType;
  promise.then(
    response => {
      if (promise && promise['state']) {
        const state: unknown = promise['state'];
        if (typeof state !== 'function') throw new TypeError('Invalid request state method');
        if (Reflect.apply(state, promise, []) === 'abort') return false;
      }

      next(
        actionWith({
          response: response,
          type: successType,
        }),
      );

      if (successType === 'INACTIVE_USER_SUCCESS' && !_.isUndefined(response.allCount)) {
        next(
          actionWith({
            response: response.allCount,
            type: 'INACTIVE_SUCCESS',
          }),
        );
      }

      if (successType === 'APPROVAL_USER_SUCCESS' && !_.isUndefined(response.users.allCount)) {
        next(
          actionWith({
            response: response.users.allCount,
            type: 'APPROVAL_SUCCESS',
          }),
        );
      }

      if (_.isFunction(afterRequest)) {
        // callback
        afterRequest.call(null);
      }
      return undefined;
    },
    error =>
      next(
        actionWith({
          error,
          type: failureType,
        }),
      ),
  );

  return promise;
};

export default middleware;
