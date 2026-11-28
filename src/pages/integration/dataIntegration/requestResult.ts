export function getIntegrationErrorMessage(result: unknown, fallback: string): string {
  if (!result || typeof result !== 'object') return fallback;
  const details = result as { errorMsg?: unknown; errorMsgList?: unknown; errorMessage?: unknown };
  const first = Array.isArray(details.errorMsgList) ? details.errorMsgList[0] : undefined;
  const message = [first, details.errorMsg, details.errorMessage].find(
    (value): value is string => typeof value === 'string' && Boolean(value),
  );
  return message || fallback;
}

export function getScheduleConfigUpdateError(result: unknown, fallback: string): string {
  return result === true ? '' : getIntegrationErrorMessage(result, fallback);
}

export function isSuccessfulDatasourceUpdate(result: unknown): boolean {
  return (
    result === true ||
    (typeof result === 'string' && Boolean(result)) ||
    (typeof result === 'object' && result !== null && 'isSucceeded' in result && result.isSucceeded === true)
  );
}
