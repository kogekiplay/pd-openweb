import { getRowDetail } from 'worksheet/api';
import { getTitleTextFromControls } from 'src/utils/control';
import { isOwner } from './crtl';

interface ShareRequest {
  key: string;
  isCurrent: () => boolean;
}

let pendingShare: ShareRequest | undefined;

export async function handleShare({
  isCharge,
  appId,
  worksheetId,
  viewId,
  recordId,
  hidePublicShare,
  privateShare = true,
  title,
  ...rest
}) {
  const key = JSON.stringify([appId, worksheetId, viewId, recordId]);
  if (pendingShare?.key === key && pendingShare.isCurrent()) return;
  const href = typeof location === 'undefined' ? undefined : location.href;
  const recordContainer = typeof document === 'undefined'
    ? undefined
    : [...document.querySelectorAll('.recordInfoCon[data-record-id]')]
        .reverse()
        .find(element => element.getAttribute('data-record-id') === recordId);
  const request: ShareRequest = {
    key,
    isCurrent: () =>
      pendingShare === request &&
      (href === undefined || href === location.href) &&
      (!recordContainer || (recordContainer.isConnected && recordContainer.getAttribute('data-record-id') === recordId)),
  };
  pendingShare = request;
  try {
    const row = await getRowDetail({ appId, worksheetId, viewId, rowId: recordId });
    if (!request.isCurrent()) return;
    let recordTitle = getTitleTextFromControls(row.formData);
    let allowChange = isCharge || isOwner(row.ownerAccount, row.formData);
    let shareRange = row.shareRange;
    const { openShareDialog } = await import(
      /* webpackChunkName: "worksheet-share-dialog" */ 'src/pages/worksheet/components/Share'
    );
    if (!request.isCurrent()) return;
    openShareDialog({
      ...rest,
      from: 'recordInfo',
      title: title || _l('分享记录'),
      isPublic: shareRange === 2,
      isCharge: allowChange,
      hidePublicShare,
      privateShare,
      params: {
        appId,
        worksheetId,
        viewId,
        rowId: recordId,
        title: recordTitle,
      },
      getCopyContent: (_type, url) => `${url} ${row.entityName}：${recordTitle}`,
    });
  } catch (err) {
    if (!request.isCurrent()) return;
    alert(_l('分享失败'), 2);
    console.log(err);
  } finally {
    if (pendingShare === request) pendingShare = undefined;
  }
}
