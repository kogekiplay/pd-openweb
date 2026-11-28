export const HIDDEN_SYSTEM_RULE_CONTROL_IDS = ['ctime', 'utime'] as const;

export function isHiddenSystemRuleControlId(controlId: string | undefined): boolean {
  return Boolean(controlId && (HIDDEN_SYSTEM_RULE_CONTROL_IDS as readonly string[]).includes(controlId));
}

export function isAlwaysAvailableRuleControl(controlId: string | undefined, recordId?: string): boolean {
  if (!controlId) return false;
  return (Boolean(recordId) && controlId === 'rowid') || isHiddenSystemRuleControlId(controlId);
}

export function isAlwaysAvailableDynamicControl(controlId: string | undefined): boolean {
  if (!controlId) return false;
  return controlId === 'currenttime' || controlId === 'user-self' || isHiddenSystemRuleControlId(controlId);
}
