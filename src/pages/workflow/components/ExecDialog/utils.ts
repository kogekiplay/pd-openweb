interface ApproveAuth {
  passTypeList?: unknown[] | undefined;
  overruleTypeList?: unknown[] | undefined;
}

type ActionButtonDescriptions = Record<number, unknown>;
interface ApproveActionOptions {
  action?: string | undefined;
  auth?: ApproveAuth | undefined;
  encrypt?: boolean | undefined;
  btnDescMap?: ActionButtonDescriptions | undefined;
  backFlowNodeCount?: number | undefined;
}

const APPROVE_ACTION_BUTTON_DESC_KEYS: Record<string, number> = {
  pass: 4,
  overrule: 5,
  return: 17,
};

// auth 是这一步审批允许的操作方式：通过 / 否决各一张列表
export function getApproveActionTypeList(
  action: string | undefined,
  auth: ApproveAuth = {},
) {
  return action === 'pass' ? auth.passTypeList || [] : auth.overruleTypeList || [];
}

export function hasApproveActionButtonDesc(action: string, btnDescMap: ActionButtonDescriptions = {}) {
  const descKey = APPROVE_ACTION_BUTTON_DESC_KEYS[action];

  return !!String(btnDescMap[descKey!] || '').trim();
}

export function canDirectSubmitApproveAction({
  action,
  auth = {},
  encrypt = false,
  btnDescMap = {},
  backFlowNodeCount = 0,
}: ApproveActionOptions = {}) {
  if (
    !APPROVE_ACTION_BUTTON_DESC_KEYS[action!] ||
    encrypt ||
    hasApproveActionButtonDesc(action!, btnDescMap) ||
    (action === 'return' && backFlowNodeCount > 1)
  ) {
    return false;
  }

  const typeList = getApproveActionTypeList(action, auth);

  return typeList.length === 1 && typeList[0] === 101;
}

export function getOperationLogActionText(
  action: number,
  btnMap: Record<number, string> | null | undefined,
  operationLogAction: Record<number, string>,
  translateInfo?: Record<string, string | undefined> | null,
) {
  btnMap = btnMap || {};
  operationLogAction = operationLogAction || {};
  translateInfo = translateInfo || {};

  return translateInfo[`btnmap_${action}`] || btnMap[action] || operationLogAction[action] || '';
}
