import _ from 'lodash';
import flowNode from '../api/flowNode';
import process from '../api/process';
import appManagementApi from 'src/api/appManagement';
import homeAppApi from 'src/api/homeApp';
import { APP_TYPE, RELATION_TYPE } from '../WorkflowSettings/enum';
import type { AppDispatch, GetState } from 'src/redux/types';

const getAppLangDetail = async flowInfo => {
  const appId = _.get(flowInfo, 'relationId');

  if (_.isEmpty(flowInfo) || flowInfo.relationType !== RELATION_TYPE.APP || !appId) return;

  try {
    const langInfo = flowInfo.langInfo || (await homeAppApi.getAppLangInfo({ appId }, { silent: true }));

    if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
      const lang = await appManagementApi.getAppLangDetail(
        {
          appId,
          appLangId: langInfo.appLangId,
          projectId: langInfo.projectId || flowInfo.companyId,
        },
        { silent: true },
      );

      window[`langData-${appId}`] = (lang || {}).items || [];
      window[`langVersion-${appId}`] = langInfo.version;
    }
  } catch {
    // 语言包加载失败不影响工作流编辑页打开
  }
};

// 获取工作流基础信息
export const getFlowInfo = processId => (dispatch: AppDispatch) => {
  process
    .getProcessPublish({ processId }, { isIntegration: location.pathname.indexOf('/integration') > -1 })
    .then(async result => {
      await getAppLangDetail(result);

      dispatch({
        type: 'GET_FLOW_INFO',
        data: result,
      });
    });
};

// 更新工作流基础信息
export const updateProcess = (companyId, processId, obj) => (dispatch: AppDispatch) => {
  process
    .updateProcess({
      companyId,
      processId,
      ...obj,
    })
    .then(result => {
      dispatch({
        type: 'UPDATE_PROCESS',
        data: result,
      });
    });
};

// 更新发布状态
export const updatePublishState = obj => (dispatch: AppDispatch, getState: GetState) => {
  const { workflowDetail } = getState().workflow;

  dispatch({
    type: 'UPDATE_PUBLIC_STATE',
    obj,
  });

  if (!obj.pending && obj.state !== 13) {
    getProcessById(workflowDetail.id, null)(dispatch);
  }
};

type CanvasSession = { processId: string };
const canvasSessions = new WeakMap<AppDispatch, CanvasSession>();
const branchSaves = new WeakMap<AppDispatch, Map<string, Promise<void>>>();

// 获取工作流配置详情
export const getProcessById =
  (processId: string, count: number | null = 200) =>
  (dispatch: AppDispatch) => {
    const prior = canvasSessions.get(dispatch);
    const session = prior?.processId === processId ? prior : { processId };
    canvasSessions.set(dispatch, session);
    flowNode.get({ processId, count }, { isIntegration: location.pathname.indexOf('/integration') > -1 }).then(result => {
      if (canvasSessions.get(dispatch) !== session) return;
      const isSimple = count && Object.keys(result.flowNodeMap).length > count;

      dispatch({
        type: 'GET_PROCESS_INFO',
        data: Object.assign({}, result, { isSimple }),
      });

      if (isSimple) {
        getProcessById(processId, null)(dispatch);
      }
    });
  };

// 清除工作流数据
export const clearSource = () => (dispatch: AppDispatch) => {
  canvasSessions.delete(dispatch);
  dispatch({
    type: 'CLEAR_FLOW_SOURCE',
  });
  dispatch({
    type: 'CLEAR_SOURCE',
  });
};

// 获得审批流程对象对应的节点ID
const getApprovalProcessNodeId = (flowNodeMap, processId) => {
  let nodeId;

  Object.keys(flowNodeMap).forEach(key => {
    if (flowNodeMap[key].processNode && flowNodeMap[key].processNode.id === processId) {
      nodeId = key;
    }
  });

  return nodeId;
};

// 添加工作流节点
export const addFlowNode =
  (processId, args, callback = () => {}) =>
  (dispatch: AppDispatch, getState: GetState) => {
    flowNode
      .add({
        processId,
        ...args,
      })
      .then(result => {
        const { workflowDetail } = _.cloneDeep(getState().workflow);
        const addFlowNodes = _.get(result, 'addFlowNodes') || [];
        const updateFlowNodes = _.get(result, 'updateFlowNodes') || [];

        if (workflowDetail.id !== processId) {
          const nodeId = getApprovalProcessNodeId(workflowDetail.flowNodeMap, processId);

          if (nodeId) {
            addFlowNodes.concat(updateFlowNodes).forEach(item => {
              if ((workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id] || {}).appType === 9) {
                workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id].nextId = item.nextId;
              } else {
                workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id] = item;
              }
            });
          }
        } else {
          addFlowNodes.concat(updateFlowNodes).forEach(item => {
            workflowDetail.flowNodeMap[item.id] = item;
          });
        }

        dispatch({
          type: 'ADD_FLOW_NODE',
          data: workflowDetail,
        });

        dispatch({
          type: 'UPDATE_PUBLISH_STATUS',
          publishStatus: 1,
        });

        if (addFlowNodes[0]) {
          callback(addFlowNodes[0]);
        }
      });
  };

// 删除工作流节点
export const deleteFlowNode = (processId, nodeId) => (dispatch: AppDispatch, getState: GetState) => {
  flowNode
    .delete({
      nodeId,
      processId,
    })
    .then(result => {
      const { workflowDetail } = _.cloneDeep(getState().workflow);

      if (workflowDetail.id !== processId) {
        const nodeId = getApprovalProcessNodeId(workflowDetail.flowNodeMap, processId);

        if (nodeId) {
          // 删除节点数据
          result.deleteFlowNodes.forEach(item => {
            delete workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id];
          });

          // 更新老数据
          result.updateFlowNodes.forEach(item => {
            if ((workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id] || {}).appType === 9) {
              workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id].nextId = item.nextId;
            } else {
              workflowDetail.flowNodeMap[nodeId].processNode.flowNodeMap[item.id] = item;
            }
          });
        }
      } else {
        // 删除节点数据
        result.deleteFlowNodes.forEach(item => {
          delete workflowDetail.flowNodeMap[item.id];
        });

        // 更新老数据
        result.updateFlowNodes.forEach(item => {
          workflowDetail.flowNodeMap[item.id] = item;
        });
      }

      dispatch({
        type: 'DELETE_FLOW_NODE',
        data: workflowDetail,
      });

      dispatch({
        type: 'UPDATE_PUBLISH_STATUS',
        publishStatus: 1,
      });
    });
};

// 修改工作流节点的名称
export const updateFlowNodeName = (processId, nodeId, name: string) => (dispatch: AppDispatch, getState: GetState) => {
  flowNode
    .updateFlowNodeName({
      nodeId,
      processId,
      name,
    })
    .then(() => {
      const { workflowDetail } = _.cloneDeep(getState().workflow);

      if (workflowDetail.id !== processId) {
        const approvalNodeId = getApprovalProcessNodeId(workflowDetail.flowNodeMap, processId);

        workflowDetail.flowNodeMap[approvalNodeId].processNode.flowNodeMap[nodeId].name = name;
      } else {
        workflowDetail.flowNodeMap[nodeId].name = name;
      }

      dispatch({
        type: 'UPDATE_FLOW_NODE_NAME',
        data: workflowDetail,
      });

      dispatch({
        type: 'UPDATE_PUBLISH_STATUS',
        publishStatus: 1,
      });
    });
};

// 更新单个节点数据
export const updateNodeData = (processId, data) => (dispatch: AppDispatch, getState: GetState) => {
  const { workflowDetail } = _.cloneDeep(getState().workflow);

  if (workflowDetail.id !== processId) {
    const approvalNodeId = getApprovalProcessNodeId(workflowDetail.flowNodeMap, processId);
    const approvalProcessNode = _.get(workflowDetail, `flowNodeMap.${approvalNodeId}.processNode`);

    if (!approvalProcessNode) {
      getProcessById(workflowDetail.id, null)(dispatch);
      return;
    }

    approvalProcessNode.flowNodeMap[data.id] = data;
  } else {
    workflowDetail.flowNodeMap[data.id] = data;
  }

  dispatch({
    type: 'UPDATE_NODE_DATA',
    data: workflowDetail,
  });

  dispatch({
    type: 'UPDATE_PUBLIC_STATE',
    obj: {
      publishStatus: 1,
      ...(data.typeId === 0 && _.includes([APP_TYPE.SHEET, APP_TYPE.DATE], data.appType)
        ? { startAppId: data.appId }
        : {}),
    },
  });
};

// 更新单个节点说明
export const updateNodeDesc = (processId, id, alias, desc) => (dispatch: AppDispatch, getState: GetState) => {
  const { workflowDetail } = _.cloneDeep(getState().workflow);

  if (workflowDetail.id !== processId) {
    const approvalNodeId = getApprovalProcessNodeId(workflowDetail.flowNodeMap, processId);

    workflowDetail.flowNodeMap[approvalNodeId].processNode.flowNodeMap[id].alias = alias;
    workflowDetail.flowNodeMap[approvalNodeId].processNode.flowNodeMap[id].desc = desc;
  } else {
    workflowDetail.flowNodeMap[id].alias = alias;
    workflowDetail.flowNodeMap[id].desc = desc;
  }

  dispatch({
    type: 'UPDATE_NODE_DATA',
    data: workflowDetail,
  });

  dispatch({
    type: 'UPDATE_PUBLISH_STATUS',
    publishStatus: 1,
  });
};

type BranchChange = { gatewayType: number } | { flowIds: string[] };

const saveBranch = (processId: string, nodeId: string, change: BranchChange, type: string) =>
  (dispatch: AppDispatch, getState: GetState) => {
    const { id: rootId } = getState().workflow.workflowDetail;
    const session = canvasSessions.get(dispatch);
    const key = JSON.stringify([processId, nodeId]);
    const pending = branchSaves.get(dispatch) ?? new Map<string, Promise<void>>();
    branchSaves.set(dispatch, pending);

    // 同一节点的服务端写入按操作顺序完成，审批子流程独立排队。
    const save = (pending.get(key) ?? Promise.resolve()).then(async () => {
      const result = await flowNode.saveNode({ processId, nodeId, ...change });
      if (result === false || canvasSessions.get(dispatch) !== session || (session && session.processId !== rootId)) return;
      const { workflowDetail } = _.cloneDeep(getState().workflow);
      if (workflowDetail.id !== rootId) return;

      const node = rootId === processId
        ? workflowDetail.flowNodeMap?.[nodeId]
        : Object.values<ApiPayload>(workflowDetail.flowNodeMap ?? {}).find(item => item.processNode?.id === processId)
          ?.processNode.flowNodeMap?.[nodeId];
      if (!node) return;
      Object.assign(node, change);
      dispatch({ type, data: workflowDetail });
      dispatch({ type: 'UPDATE_PUBLISH_STATUS', publishStatus: 1 });
    }).catch(() => {
      // 请求层已提示错误，失败的写入不能阻塞后续操作。
    });
    pending.set(key, save);
    return save.then(() => {
      if (pending.get(key) === save) pending.delete(key);
    });
  };

export const updateBranchGatewayType = (processId: string, nodeId: string, gatewayType: number) =>
  saveBranch(processId, nodeId, { gatewayType }, 'UPDATE_NODE_GATEWAY');

export const updateBranchSort = (processId: string, nodeId: string, flowIds: string[]) =>
  saveBranch(processId, nodeId, { flowIds: [...flowIds] }, 'UPDATE_BRANCH_SORT');

/**
 * 更新工作流测试状态 0: 进行中 1: 成功 2: 失败
 */
export const updateTestRunning = result => (dispatch: AppDispatch, getState: GetState) => {
  const { workflowTestRunning } = _.cloneDeep(getState().workflow);
  const { processId, flowNodeId, preFlowNodeId, running, instanceId, exception, toolNode } = result;

  const getToolId = ({ name }: { name?: string; [key: string]: any }) => {
    let toolNameReg = '';
    const TOOL_REG_MAP = {
      get_record_list: /^(.*?)(get_record_list)(.*?)$/,
      create_record: /^(.*?)(create_record)(.*?)$/,
      update_record: /^(.*?)(update_record)(.*?)$/,
      get_record_pivot_data: /^(.*?)(get_record_pivot_data)(.*?)$/,
      wf_pbp_: /^(.*?wf_pbp_)(.*?)$/,
      wf_api_: /^(.*?wf_api_)(.*?)$/,
      wf_email_: /^(.*?)(wf_email_)(.*?)$/,
      wf_send_: /^(.*?)(wf_send_)(.*?)$/,
      wf_knowledge_search_: /^(.*?)(wf_knowledge_search_)(.*?)$/,
    };

    for (const [key, value] of Object.entries(TOOL_REG_MAP)) {
      if (name.includes(key)) {
        toolNameReg = value;
      }
    }

    return name.replace(toolNameReg, '$2');
  };

  // 错误状态
  if (exception || workflowTestRunning[`${processId}_${flowNodeId}`]?.status === 2) {
    workflowTestRunning[`${processId}_${flowNodeId}`] = { status: 2, instanceId };

    dispatch({
      type: 'UPDATE_WORKFLOW_TEST_RUNNING',
      data: workflowTestRunning,
    });

    return;
  }

  if (running) {
    if (toolNode) {
      workflowTestRunning[`${processId}_${flowNodeId}`] = {
        ...workflowTestRunning[`${processId}_${flowNodeId}`],
        toolName: getToolId(toolNode),
      };
      workflowTestRunning[`${processId}_${flowNodeId}_${getToolId(toolNode)}`] = { status: 0 };
    } else {
      workflowTestRunning[`${processId}_${flowNodeId}`] = { status: 0, instanceId };
      workflowTestRunning[`${processId}_${preFlowNodeId}`] = { status: 1, instanceId };
    }
  } else {
    if (toolNode) {
      workflowTestRunning[`${processId}_${flowNodeId}_${getToolId(toolNode)}`] = { status: 1 };
    } else {
      workflowTestRunning[`${processId}_${flowNodeId}`] = { status: 1, instanceId };
    }
  }

  dispatch({
    type: 'UPDATE_WORKFLOW_TEST_RUNNING',
    data: workflowTestRunning,
  });
};

/**
 * 清空工作流测试状态
 */
export const clearTestRunning = () => {
  return {
    type: 'CLEAR_WORKFLOW_TEST_RUNNING',
    data: {},
  };
};
