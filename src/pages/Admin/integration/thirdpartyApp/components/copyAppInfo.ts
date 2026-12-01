export interface ThirdPartyAppCopyInfo {
  appKey?: string | null | undefined;
  appSecret?: string | null | undefined;
  callbackUrl?: string | null | undefined;
}

const DEFAULT_CALLBACK_LABEL = '回调地址';

export function formatThirdPartyAppCopyText(
  item: ThirdPartyAppCopyInfo | null | undefined,
  callbackLabel?: string | null | undefined,
): string {
  const appKey = item?.appKey ?? '';
  const appSecret = item?.appSecret ?? '';
  const callbackUrl = item?.callbackUrl ?? '';
  const resolvedCallbackLabel = callbackLabel || DEFAULT_CALLBACK_LABEL;

  return [`App Key: ${appKey}`, `App Secret: ${appSecret}`, `${resolvedCallbackLabel}: ${callbackUrl}`].join('\n');
}
