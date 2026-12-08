import type { AttachmentValue } from 'src/utils/controlTypes';
import type { ShareAttachmentInput } from 'src/components/shareAttachment/shareAttachment';
import type { AttachmentContext } from 'src/utils/attachmentContextTypes';
import _ from 'lodash';
import qs from 'query-string';
import { getFileExtends } from 'src/components/UploadFiles/utils';
import { downloadFile, pathCompletion } from 'src/utils/common';
import RegExpValidator from 'src/utils/expression';

type FileAttachment = AttachmentValue & { downloadUrl?: string | undefined; attachmentType?: number | undefined };
type DownloadLog = Partial<Record<'controlId' | 'rowId' | 'parentWorksheetId' | 'parentRowId', string | undefined>>;

export const handleShare = (data: FileAttachment, isDownload: boolean | undefined, attachmentContext?: AttachmentContext) => {
  if (!md.global.Account.accountId) {
    window.open(pathCompletion(`/login?ReturnUrl=${location.href}`));
    return;
  }

  if (!isDownload) {
    alert(_l('您权限不足，无法分享，请联系管理员或文件上传者'), 3);
    return;
  }

  // 分享弹层要的形状，和 AttachmentValue 不是一回事（字段名都不同：id/name/path/size）
  let attachment: {
    id?: string | undefined;
    name?: string | undefined;
    ext?: string | undefined;
    size?: number | undefined;
    path?: string | undefined;
    previewUrl?: string | undefined;
    viewUrl?: string | undefined;
  } = {};
  let attachmentType = 1;

  if (data.refId) {
    // 知识文件
    attachmentType = 2;
    attachment = {
      id: data.refId,
      name: data.originalFilename,
      ext: getFileExtends(data.ext),
      size: data.filesize,
      path: `${data.filepath}${data.filename}`,
      previewUrl: data.previewUrl,
      viewUrl: data.viewUrl,
    };
  } else {
    attachment = {
      id: data.fileID,
      name: data.originalFilename || RegExpValidator.getNameOfFileName(data.filename!),
      ext: getFileExtends(data.ext),
      size: data.filesize,
      path: `${data.filepath}${data.filename}`,
      previewUrl: data.previewUrl,
      viewUrl: data.viewUrl,
    };
  }

  import('src/components/shareAttachment/shareAttachment').then(share => {
    const params: ShareAttachmentInput = {
      attachmentType,
      attachmentContext,
    };
    const isPicture = RegExpValidator.fileIsPicture('.' + attachment.ext!.slice(attachment.ext!.indexOf('.') + 1));
    params.id = attachment.id;
    params.name = attachment.name;
    params.ext = `.${attachment.ext}`;
    params.size = attachment.size || 0; // 临时
    params.imgSrc = isPicture
      ? `${attachment.previewUrl!.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/2/w/490')}`
      : undefined;
    params.qiniuPath = attachment.path;
    params.isKcFolder = data.attachmentType === 5;
    share.default(params, {
      performUpdateItem: () => {},
    });
  });
};

export const handleSaveKcCloud = (data: FileAttachment, isDownload: boolean | undefined) => {
  if (!md.global.Account.accountId) {
    window.open(pathCompletion(`/login?ReturnUrl=${location.href}`));
    return;
  }

  if (!isDownload) {
    alert(_l('您权限不足，无法保存，请联系管理员或文件上传者'), 3);
    return;
  }

  let nodeType = 0;
  // 存到知识中心时交给 saveToKnowledge 的来源：知识文件给 nodeId，普通附件给 fileID
  let sourceData: { nodeId?: string; isShareFolder?: boolean; fileID?: string | undefined } = {};

  if (data.refId) {
    nodeType = 2;
    sourceData.nodeId = data.refId;
    sourceData.isShareFolder = data.attachmentType === 5;
  } else {
    nodeType = 1;
    sourceData.fileID = data.fileID;
  }

  import('src/components/kc/folderSelectDialog/folderSelectDialog').then(folderDg => {
    folderDg
      .default({
        dialogTitle: _l('选择路径'),
        isFolderNode: 1,
        selectedItems: null,
        zIndex: 9999,
      })
      .then(result => {
        import('src/components/kc/saveToKnowledge/saveToKnowledge').then(saveToKnowledge => {
          saveToKnowledge
            .default(nodeType, sourceData)
            .save(result)
            .then(function () {
              alert(_l('保存成功'));
            })
            .catch(function () {
              alert(_l('保存失败'), 2);
            });
        });
      });
  });
};

export const handleDownload = (data: FileAttachment, isDownload: boolean | undefined, logData?: DownloadLog) => {
  const logExtend = logData
    ? '&' + qs.stringify(_.pick(logData, ['controlId', 'rowId', 'parentWorksheetId', 'parentRowId']))
    : '';
  const url = data.downloadUrl
    ? data.downloadUrl
    : data.attachmentType == 5
      ? `${data.downloadUrl}&shareFolderId=${data.refId}`
      : `${md.global.Config.AjaxApiUrl}file/downDocument?fileID=${data.fileID}`;

  if (isDownload) {
    window.open(downloadFile(url + logExtend));
  } else {
    alert(_l('您权限不足，无法下载，请联系管理员或文件上传者'), 3);
  }
};

export const loadImage = (url: string) => {
  // 【写出 <HTMLImageElement>】不写的话是 Promise<unknown>，调用方 .then(image => image.width)
  // 就报「width 不存在」。resolve 的确实是 new Image()，这不是放宽是写准。
  return new Promise<HTMLImageElement>((reslove, reject) => {
    const image = new Image();

    image.onload = () => {
      reslove(image);
    };

    image.onerror = error => {
      reject(error);
    };

    image.src = url;
  });
};
