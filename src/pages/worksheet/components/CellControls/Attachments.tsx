import type { AttachmentContext } from 'src/utils/attachmentContextTypes';
import type { ControlAdvancedSetting } from 'src/utils/controlTypes';
import { forwardRef, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useClickAway } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, { get, isFunction } from 'lodash';
import { bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { deleteAttachmentOfControl } from 'worksheet/api';
import { downloadAttachmentById, openControlAttachmentInNewTab } from 'worksheet/controllers/record';
import { checkValueByFilterRegex } from 'src/components/Form/core/formUtils';
import previewAttachments from 'src/components/previewAttachments/previewAttachments';
import UploadFilesTrigger from 'src/components/UploadFilesTrigger';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { browserIsMobile, formatFileSize, getClassNameByExt } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { AttachmentValue } from 'src/utils/controlTypes';
import RegExpValidator from 'src/utils/expression';
import { addBehaviorLog, compatibleMDJS } from 'src/utils/project';
import RecordInfoContext from 'worksheet/common/recordInfo/RecordInfoContext';
import { FROM } from './enum';

const Con = styled.div`
  &:hover {
    .CutCon {
      margin-right: 34px;
    }
    ${({ tableType }) =>
      tableType !== 'classic'
        ? `.OperateIcon {
      display: inline-block;
    }`
        : ''}
  }
  &.canedit.focusShowEditIcon.focus:not(.isediting) {
    .OperateIcon {
      display: inline-block;
    }
  }
`;

const CutCon = styled.div`
  overflow: hidden;
  white-space: nowrap;
`;

const EditingCon = styled.div`
  padding: 5px 6px 0px;
  box-shadow: inset 0 0 0 2px var(--color-primary-focus) !important;
  background-color: var(--color-background-primary);
`;

const AttachmentCon = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  margin-right: var(--space-1);
  vertical-align: middle;
  border-radius: var(--radius-sm);
  overflow: hidden;
  cursor: pointer;
  margin-bottom: 5px;
  &:hover {
    .hoverMask {
      display: inline-block;
    }
    background-color: var(--color-overlay-ink-5);
  }
`;

const AttachmentImageCon = styled.div`
  position: relative;
  img {
    border-radius: var(--radius-sm);
    vertical-align: middle;
    min-width: 21px;
    object-fit: cover;
  }
  &.circle {
    border-radius: 50%;
    overflow: hidden;
    .shadowInset {
      border-radius: 50%;
    }
  }
`;

const AttachmentDoc = styled.span`
  vertical-align: middle;
  flex-shrink: 0;
`;

const AttachmentDocFileName = styled.span`
  padding: 0 6px;
  &:not(.isSingleFile) {
    .name {
      max-width: 200px;
    }
  }
  .ellipsis {
    display: inline-block;
  }
  .ext {
    max-width: 100px;
  }
`;

const ShadowInset = styled.span`
  position: absolute;
  border-radius: var(--radius-sm);
  width: 100%;
  height: 100%;
  box-shadow: inset 0px 0px 0px 1px var(--color-overlay-ink-5);
`;

const ImageHoverMask = styled.span`
  position: absolute;
  border-radius: var(--radius-sm);
  width: 100%;
  height: 100%;
  background-color: var(--color-overlay-ink-5);
  display: none;
`;

const OperateIcon = styled.div`
  display: none;
  position: absolute;
  right: 4px;
  top: 4px;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  background: var(--color-background-primary);
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: var(--font-lg);
  cursor: pointer;
`;

const HoverPreviewPanelCon = styled.div`
  text-align: center;
  width: 240px;
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  background-color: var(--color-background-card);
  overflow: hidden;
  .fileDetail {
    text-align: left;
    font-size: var(--font-sm);
    padding: var(--space-2) var(--space-4);
    word-break: break-all;
  }
  .fileName {
    color: var(--color-text-title);
  }
  .panelFooter {
    margin-top: 2px;
  }
  .fileSize {
    color: var(--color-text-tertiary);
  }
  .downloadBtn,
  .openInNewTabBtn {
    margin-right: var(--space-4);
  }
  .downloadBtn,
  .deleteBtn,
  .openInNewTabBtn {
    cursor: pointer;
    float: right;
    color: var(--color-text-tertiary);
    font-size: var(--font-xl);
    &:not(.disabled):hover {
      color: var(--color-error-text);
    }
    &.disabled {
      cursor: not-allowed;
    }
  }
`;

const ImageCoverCon = styled.div`
  background-color: var(--color-background-secondary);
  height: 160px;
  display: flex;
  justify-content: center;
  align-items: center;
`;

const ImageCover = styled.img`
  max-width: 100%;
  max-height: 160px;
  object-fit: contain;
  &.loading {
    width: 240px;
    height: 160px;
    filter: blur(2px);
  }
`;

const Add = styled.div`
  cursor: pointer;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  position: relative;
  margin-right: var(--space-1);
  margin-bottom: 5px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--color-border-primary);
  background-color: var(--color-background-tertiary);
  .icon {
    font-size: var(--font-lg);
    color: var(--color-text-placeholder);
    line-height: inherit;
  }
`;

function addAttachmentIndex(submitData, enumDefault: number) {
  // 补充 index
  if ([2, 3].includes(enumDefault)) {
    // 旧的在前
    submitData.attachmentData.forEach((data, index: number) => {
      data.index = index;
    });
    submitData.attachments.forEach((data, index: number) => {
      data.index = submitData.attachmentData.length + index;
    });
    submitData.knowledgeAtts.forEach((data, index: number) => {
      data.index = submitData.attachmentData.length + submitData.attachments.length + index;
    });
  } else {
    // 新的在前
    submitData.attachments.forEach((data, index: number) => {
      data.index = index;
    });
    submitData.knowledgeAtts.forEach((data, index: number) => {
      data.index = submitData.attachments.length + index;
    });
    submitData.attachmentData.forEach((data, index: number) => {
      data.index = submitData.attachments.length + submitData.knowledgeAtts.length + index;
    });
  }

  return submitData;
}

function parseValue(valueStr = '[]') {
  let value = [];

  try {
    value = JSON.parse(valueStr);
    if (value.attachmentData && value.attachments && value.knowledgeAtts) {
      value = [...value.attachments, ...value.knowledgeAtts, ...value.attachmentData];
    }

    value = value.map(attachment => {
      const newAttachment =
        attachment.createTime || !_.isUndefined(attachment.fileSize)
          ? {
              ext: attachment.ext || attachment.fileExt,
              fileID: attachment.fileID || attachment.fileId,
              originalFilename: attachment.originalFileName || attachment.originalFilename,
              previewUrl:
                attachment.previewUrl ||
                attachment.viewUrl ||
                attachment.url ||
                `${attachment.serverName}${attachment.key}`,
              refId: attachment.refID || attachment.refId,
              shareUrl: attachment.shareUrl,
              filesize: attachment.fileSize || attachment.filesize,
            }
          : attachment;

      if (newAttachment.ext === '.') {
        newAttachment.ext = '';
      }

      newAttachment.origin = attachment;
      return newAttachment;
    });
  } catch (err) {
    console.log(err);
    return [];
  }

  return value;
}

interface CellPreviewFile extends AttachmentValue {
  origin: { url?: string | undefined };
}
export interface CellAttachmentPreviewOptions extends AttachmentContext {
  attachments: CellPreviewFile[];
  index: number;
  sheetSwitchPermit?: HapApi.MD.Entity.Worksheet.SwitchPermitModel[] | undefined;
  viewId?: string | undefined;
  disableDownload?: boolean | undefined;
  handleOpenControlAttachmentInNewTab?: ((fileId?: string, options?: { openAsPopup?: boolean }) => void) | undefined;
  fileId?: string | undefined;
  advancedSetting: ControlAdvancedSetting;
  allowEdit?: boolean | undefined;
  onlyEditSelf?: boolean | undefined;
  projectId?: string | undefined;
  sourceControlId?: string | undefined;
}
/** Keep the original one extension getter read and native missing-method failure; no false nonnull extension claim. */
function nativeAttachmentExtension(attachment: CellPreviewFile): string {
  const extension = attachment.ext;
  const read: { get(target: unknown, key: string, receiver: unknown): unknown } = Reflect;
  const slice: { apply(target: unknown, receiver: unknown, args: unknown[]): string } = Reflect;
  return slice.apply(read.get(extension === undefined ? extension : Object(extension), 'slice', extension), extension, [1]);
}

function previewAttachment({
  attachments,
  index,
  sheetSwitchPermit = [],
  viewId = '',
  disableDownload,
  handleOpenControlAttachmentInNewTab,
  worksheetId,
  recordId,
  fileId,
  controlId,
  from,
  advancedSetting,
  allowEdit,
  onlyEditSelf,
  projectId,
  masterWorksheetId,
  masterRecordId,
  masterControlId,
  sourceControlId,
  instanceId,
  workId,
}: CellAttachmentPreviewOptions) {
  const recordAttachmentSwitch = isOpenPermit(permitList.recordAttachmentSwitch, sheetSwitchPermit, viewId);
  let hideFunctions = ['editFileName', 'saveToKnowlege'];
  const allowDownload = advancedSetting.allowdownload || '1';

  if (!recordAttachmentSwitch || disableDownload || allowDownload === '0') {
    /* 是否不可下载 且 不可保存到知识和分享 */
    hideFunctions.push('download', 'share');
  }

  addBehaviorLog('previewFile', worksheetId, { fileId, rowId: recordId });
  const attachmentsData = attachments.map(attachment => {
    if (attachment.fileID && attachment.fileID.slice(0, 2) === 'o_') {
      return Object.assign({}, attachment, {
        previewAttachmentType: 'QINIU',
        path: attachment.origin.url || attachment.previewUrl,
        ext: nativeAttachmentExtension(attachment),
        name: attachment.originalFilename || _l('图片'),
      });
    }

    return Object.assign({}, attachment, {
      previewAttachmentType: 'COMMON_ID',
    });
  });
  compatibleMDJS(
    'previewImage',
    {
      index: index || 0,
      files: attachmentsData,
      worksheetId,
      rowId: recordId,
      controlId,
      download: allowDownload === '1' && (!!_.get(window, 'shareState.shareId') || recordAttachmentSwitch),
    },
    () => {
      previewAttachments(
        {
          index: index || 0,
          fromType: 4,
          attachments: attachmentsData,
          showThumbnail: true,
          hideFunctions: hideFunctions,
          disableNoPeimission: true,
          worksheetId,
          // index is captured from this private parsed array's render/map operation; keep native failure if violated.
          fileId: attachments[index]!.fileID,
          recordId,
          controlId,
          from,
          allowEdit,
          onlyEditSelf,
          projectId,
          masterWorksheetId,
          masterRecordId,
          masterControlId,
          sourceControlId,
          instanceId,
          workId,
        },
        {
          openControlAttachmentInNewTab: handleOpenControlAttachmentInNewTab,
        },
      );
    },
  );
}

function HoverPreviewPanel(props) {
  const {
    isPicture,
    shouldUseOriginalPreviewUrl,
    isSubList,
    editable,
    cell = {},
    attachment = {},
    cellInfo = {},
    smallThumbnailUrl,
    onUpdate,
    deleteLocalAttachment,
    sheetSwitchPermit,
    masterData,
    from,
    projectId,
    instanceId,
    workId,
  } = props;
  const { originalFilename, ext = '', filesize } = attachment;
  const { controlId, advancedSetting, sourceControlId } = cell;
  const { appId, viewId, worksheetId, recordId, disableDownload } = cellInfo;
  const [loadedImageUrl, setLoadedImageUrl] = useState('');
  const allowDelete =
    !(get(window, 'shareState.shareId') && !recordId.startsWith('temp-') && !recordId.startsWith('default-')) &&
    (advancedSetting.allowdelete || '1');
  const allowDownload = !get(window, 'shareState.isPublicQuery') && (advancedSetting.allowdownload || '1');
  const recordAttachmentSwitch =
    !!_.get(window, 'shareState.shareId') || isOpenPermit(permitList.recordAttachmentSwitch, sheetSwitchPermit, viewId);
  const downloadable =
    recordAttachmentSwitch &&
    !disableDownload &&
    attachment.fileID &&
    attachment.fileID.length === 36 &&
    allowDownload === '1';
  const previewUrl = attachment.previewUrl || '';
  const imageUrl = shouldUseOriginalPreviewUrl
    ? previewUrl
    : previewUrl.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/2/h/160');
  const loading = isPicture && loadedImageUrl !== imageUrl;
  const allowNewPage = recordId && !recordId.startsWith('temp-') && _.isEmpty(window.shareState);

  const handleOpenControlAttachmentInNewTab = (fileId, options = {}) => {
    addBehaviorLog('previewFile', worksheetId, { fileId, rowId: recordId });
    const openOptions = _.omitBy(options, _.isUndefined);

    openControlAttachmentInNewTab(
      _.assign(
        _.pick(cellInfo, ['appId', 'recordId', 'worksheetId']),
        {
          viewId: !isSubList ? cell.viewId : undefined,
          controlId,
          fileId,
          projectId,
          getType: from === 21 ? from : undefined,
        },
        openOptions,
      ),
    );
  };

  useEffect(() => {
    if (!imageUrl) return undefined;
    let canceled = false;
    const image = new Image();

    image.onload = () => {
      if (!canceled) {
        setLoadedImageUrl(imageUrl);
      }
    };

    image.src = imageUrl;
    return () => {
      canceled = true;
    };
  }, [imageUrl]);
  function handleDelete() {
    if (isSubList) {
      deleteLocalAttachment(attachment.fileID);
    } else {
      deleteAttachmentOfControl(
        {
          appId,
          viewId,
          worksheetId,
          recordId,
          controlId,
          attachment,
        },
        (err, data) => {
          if (err) {
            alert(_l('删除失败，请稍后重试'), 2);
          } else {
            onUpdate(data[controlId]);
          }
        },
      );
    }
  }

  return (
    <HoverPreviewPanelCon
      onClick={e => {
        e.stopPropagation();
        if (e.shiftKey) {
          handleOpenControlAttachmentInNewTab(attachment.fileID);
        }
      }}
    >
      {isPicture && (
        <ImageCoverCon>
          <ImageCover
            src={loading ? smallThumbnailUrl : imageUrl}
            className={loading ? 'loading' : ''}
            // src={attachment.previewUrl.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/2/h/160')}
          />
        </ImageCoverCon>
      )}
      <div className="fileDetail">
        <div className="fileName">{originalFilename + ext}</div>
        <div className="panelFooter">
          <span className="fileSize">{formatFileSize(filesize)}</span>
          {allowDelete === '1' && (
            <Tooltip title={_l('删除')}>
              <Icon
                icon="trash"
                className={cx('deleteBtn', { disabled: !editable })}
                onClick={editable ? handleDelete : () => {}}
              />
            </Tooltip>
          )}
          {downloadable && (
            <Tooltip title={_l('下载')}>
              <Icon
                icon="download"
                className="downloadBtn hoverColorPrimary"
                onClick={() =>
                  downloadAttachmentById({
                    fileId: attachment.fileID,
                    refId: attachment.refId,
                    worksheetId,
                    rowId: recordId,
                    controlId,
                    parentWorksheetId: _.get(masterData, 'worksheetId'),
                    parentRowId: _.get(masterData, 'recordId'),
                    masterControlId: _.get(masterData, 'controlId'),
                    sourceControlId: sourceControlId,
                    instanceId,
                    workId,
                    from,
                  })
                }
              />
            </Tooltip>
          )}
          {allowNewPage && (
            <Tooltip title={_l('浮窗打开')}>
              <Icon
                icon="rectangle_2"
                className="openInNewTabBtn hoverColorPrimary"
                onClick={() => handleOpenControlAttachmentInNewTab(attachment.fileID, { openAsPopup: true })}
              />
            </Tooltip>
          )}
          {allowNewPage && (
            <Tooltip title={_l('新页面打开')} shortcut={window.isMacOs ? _l('⇧单击') : _l('Shift+单击')}>
              <Icon
                icon="launch"
                className="openInNewTabBtn hoverColorPrimary"
                onClick={() => handleOpenControlAttachmentInNewTab(attachment.fileID)}
              />
            </Tooltip>
          )}
        </div>
      </div>
    </HoverPreviewPanelCon>
  );
}

const getMasterData = masterData => (isFunction(masterData) ? masterData() : masterData);

function AttachmentImage(props) {
  // 【showShape 要单独摘出来】下面是 `<img {...props}>`，不摘就会落到真实 <img> 上，
  // React 报 "does not recognize the showShape prop on a DOM element"。
  // 它只给这里选形状用（circle / rect），不是 img 的属性。
  const { showShape, style = {}, ...imgProps } = props;
  let { width, height, objectFit } = style;

  if (showShape === 'circle' || showShape === 'rect') {
    width = height;
  }

  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = imgRef.current;

    return () => {
      if (image) image.src = '';
    };
  }, []);
  return (
    <AttachmentImageCon className={showShape}>
      <ImageHoverMask className="hoverMask" />
      <ShadowInset className="shadowInset" />
      <img {...imgProps} style={{ width, height, objectFit }} ref={imgRef} />
    </AttachmentImageCon>
  );
}

function Attachment(props) {
  const {
    showShape,
    objectFit,
    showFileName,
    isTrash,
    isSubList,
    editable,
    index,
    viewId,
    row = {},
    cell,
    cellInfo,
    cellWidth,
    fileWidth,
    fileHeight,
    attachments,
    sheetSwitchPermit,
    onUpdate,
    deleteLocalAttachment,
    projectId,
    instanceId,
    workId,
  } = props;
  const { appId, recordId, worksheetId, from, masterData = () => {} } = cellInfo;
  const { attachment } = props;
  const attachmentPreviewKey = `${attachment.fileID || ''}-${attachment.previewUrl || ''}-${attachment.ext || ''}`;
  const [imageLoadErrorKey, setImageLoadErrorKey] = useState('');
  const isPicture = RegExpValidator.fileIsPicture(attachment.ext) && imageLoadErrorKey !== attachmentPreviewKey;
  const shouldUseOriginalPreviewUrl = ['.HEIC', '.HEIF'].includes((attachment.ext || '').toLocaleUpperCase());
  const previewUrl = attachment.previewUrl || '';
  const smallThumbnailUrl = shouldUseOriginalPreviewUrl
    ? previewUrl
    : previewUrl.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/2/h/' + fileHeight);

  const isSingleFile = attachments.length === 1;
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleClick = e => {
    e.stopPropagation();

    if (row.fakeCreatedAt) {
      return;
    }

    if (attachment && !!attachment.refId && !attachment.shareUrl) {
      alert(_l('您权限不足，无法预览，请联系管理员或文件上传者'), 3);
      return;
    }

    // Shift+单击：在新页面打开
    if (e.shiftKey && !isTrash && !browserIsMobile()) {
      openControlAttachmentInNewTab({
        appId,
        recordId,
        viewId: !isSubList ? viewId : undefined,
        worksheetId,
        controlId: cell.controlId,
        fileId: attachment.fileID,
        projectId,
        getType: from === 21 ? from : undefined,
      });
      return;
    }

    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
      // 双击事件，直接返回
      return;
    }

    clickTimeoutRef.current = setTimeout(() => {
      clickTimeoutRef.current = null;
      const currentMasterData = getMasterData(masterData);

      previewAttachment({
        attachments,
        index,
        sheetSwitchPermit,
        viewId,
        disableDownload: cellInfo.disableDownload,
        handleOpenControlAttachmentInNewTab:
          isTrash || browserIsMobile()
            ? undefined
            : (fileId, options = {}) => {
                openControlAttachmentInNewTab({
                  appId,
                  recordId,
                  viewId: !isSubList ? viewId : undefined,
                  worksheetId,
                  controlId: cell.controlId,
                  fileId,
                  projectId,
                  getType: from === 21 ? from : undefined,
                  ...options,
                });
              },
        worksheetId,
        recordId,
        fileId: attachment.fileID,
        controlId: cell.controlId,
        from,
        advancedSetting: cell.advancedSetting,
        allowEdit: controlState(cell, from).editable && _.get(cell, 'advancedSetting.allowedit') === '1',
        onlyEditSelf: _.get(cell, 'advancedSetting.onlyeditself') === '1',
        projectId,
        masterWorksheetId: _.get(currentMasterData, 'worksheetId'),
        masterRecordId: _.get(currentMasterData, 'recordId'),
        masterControlId: _.get(currentMasterData, 'controlId'),
        sourceControlId: cell.sourceControlId,
        instanceId,
        workId,
      });
    }, 300);
  };

  const handleDoubleClick = e => {
    e.stopPropagation();
    if (isTrash || browserIsMobile()) return;
    if (attachment && !!attachment.refId && !attachment.shareUrl) {
      alert(_l('您权限不足，无法预览，请联系管理员或文件上传者'), 3);
      return;
    }

    openControlAttachmentInNewTab({
      appId,
      recordId,
      viewId: !isSubList ? viewId : undefined,
      worksheetId,
      controlId: cell.controlId,
      fileId: attachment.fileID,
      projectId,
      getType: from === 21 ? from : undefined,
      openAsPopup: true,
    });
  };

  useEffect(() => {
    // 清理定时器
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  return (
    <Trigger
      action={browserIsMobile() ? [] : ['hover']}
      popup={
        <HoverPreviewPanel
          isPicture={isPicture}
          shouldUseOriginalPreviewUrl={shouldUseOriginalPreviewUrl}
          isSubList={isSubList}
          editable={editable && !(cell.required && isSingleFile && !isSubList)}
          sheetSwitchPermit={sheetSwitchPermit}
          attachment={attachment}
          smallThumbnailUrl={smallThumbnailUrl}
          cell={cell}
          cellInfo={cellInfo}
          masterData={getMasterData(masterData)}
          onUpdate={onUpdate}
          deleteLocalAttachment={deleteLocalAttachment}
          from={from}
          projectId={projectId}
          instanceId={instanceId}
          workId={workId}
        />
      }
      getPopupContainer={() => document.body}
      autoDestroy
      mouseEnterDelay={0.4}
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [0, 4],
        overflow: {
          adjustY: true,
          adjustX: true,
        },
      }}
    >
      <AttachmentCon
        className="AttachmentCon"
        style={{ maxWidth: cellWidth }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {isPicture ? (
          <AttachmentImage
            showShape={showShape}
            crossOrigin="anonymous"
            role="presentation"
            src={smallThumbnailUrl}
            onError={() => setImageLoadErrorKey(attachmentPreviewKey)}
            style={{ width: 'auto', height: fileHeight, objectFit }}
          />
        ) : (
          <AttachmentDoc
            className={`fileIcon ${getClassNameByExt(attachment.ext)}`}
            style={{ width: fileWidth, height: fileHeight }}
          />
        )}
        {showFileName && (
          <AttachmentDocFileName className={cx('ellipsis', { isSingleFile })}>
            <span className="name ellipsis">{attachment.originalFilename}</span>
            <span className="ext ellipsis">{attachment.ext || ''}</span>
          </AttachmentDocFileName>
        )}
      </AttachmentCon>
    </Trigger>
  );
}

function CellAttachments(props, sourceRef) {
  const {
    isTrash,
    isSubList,
    from = 1,
    tableType,
    className,
    style,
    projectId,
    appId,
    worksheetId,
    viewId,
    sheetSwitchPermit,
    isediting,
    columnStyle,
    row = {},
    cell = {},
    rowHeight = 34,
    popupContainer,
    onClick,
    updateEditingStatus,
    updateCell,
    onValidate,
    ...rest
  } = props;
  let { editable } = props;
  const { value, strDefault = '', advancedSetting = {}, enumDefault } = cell;
  const { recordBaseInfo } = useContext(RecordInfoContext) || props;
  const showShape =
    {
      4: 'rect',
      5: 'circle',
    }[String(columnStyle.showtype)] || '';
  const objectFit =
    {
      0: 'cover',
      1: 'contain',
    }[String(columnStyle.coverFillType)] || 'cover';
  const [, onlyAllowMobileInput] = strDefault.split('');
  const allowupload = advancedSetting.allowupload || '1';

  if (cell.type === 14 && onlyAllowMobileInput === '1') {
    editable = false;
  }

  const [uploadFileVisible, setUploadFileVisible] = useState(true);
  const parsedAttachments = useMemo(() => parseValue(value), [value]);
  const [attachmentsState, setAttachmentsState] = useState(() => ({
    value,
    attachments: parsedAttachments,
  }));
  const attachments = attachmentsState.value === value ? attachmentsState.attachments : parsedAttachments;

  const setAttachments = nextAttachments => {
    setAttachmentsState({
      value,
      attachments: nextAttachments,
    });
  };

  const [temporaryAttachments, setTemporaryAttachments] = useState([]);
  const [temporaryKnowledgeAtts, setTemporaryKnowledgeAtts] = useState([]);
  const showFileValue = _.isUndefined(advancedSetting.showfilename)
    ? _.includes(['2', '3'], advancedSetting.showtype)
      ? '1'
      : '0'
    : advancedSetting.showfilename;
  const showFileName =
    (from === FROM.COMMON && showFileValue === '1') ||
    (from === FROM.CARD && attachments.length === 1 && !RegExpValidator.fileIsPicture(attachments[0].ext));
  const fileHeight = showFileValue === '1' ? 24 : rowHeight - 10;
  const fileWidth = (fileHeight * 21) / 24;
  useImperativeHandle(sourceRef, () => ({
    handleTableKeyDown(e) {
      switch (e.key) {
        case 'Escape':
          updateEditingStatus(false);
          setUploadFileVisible(true);
          break;
        default:
      }
    },
  }));
  const ref = useRef(null);
  useClickAway(ref, e => {
    if (
      !e.target.closest(
        [
          '#folderSelectDialog_container',
          '.addLinkFileDialog',
          '.attachmentsPreview',
          '.UploadFilesTriggerPanel',
          '.triggerTraget',
          '.folderSelectDialog',
          '.fileDetail',
          '.pcUploadModal',
        ].join(','),
      )
    ) {
      updateEditingStatus(false);
      setUploadFileVisible(true);
    }
  });
  function handleChange(_attachments?) {
    const attachmentList = _attachments || attachments;
    // 附件控件的存值形状：三个桶（已存的 / 本次新传的 / 知识中心引用的）
    const submitData: {
      attachmentData?: AttachmentValue[];
      attachments?: AttachmentValue[];
      knowledgeAtts?: AttachmentValue[];
    } = {};
    const tempSavedAttachments = attachmentList.filter(c => /^o_/.test(c.fileID) && !c.refId).map(c => c.origin);
    const tempSavedKcAttachments = attachmentList.filter(c => /^o_/.test(c.fileID) && c.refId).map(c => c.origin);
    submitData.attachmentData = attachmentList.filter(c => !/^o_/.test(c.fileID)).map(c => c.origin);
    submitData.attachments = (temporaryAttachments || [])
      .filter(c => /^o_/.test(c.fileID))
      .concat(tempSavedAttachments)
      .map(a => ({ ...a, isEdit: false }));
    submitData.knowledgeAtts =
      (temporaryKnowledgeAtts || []).concat(tempSavedKcAttachments).map(a => ({ ...a, isEdit: false })) || [];
    const newValue = JSON.stringify(addAttachmentIndex(submitData, enumDefault));
    updateCell(
      {
        editType: 1,
        value: newValue,
      },
      {
        callback: data => {
          setAttachments(parseValue(data[cell.controlId]));
        },
      },
    );
    // 附件通过上传/选择即时提交，不走输入/失焦校验流程；必填报错后重新上传需主动重新校验，
    // 以清掉持久化在 cellErrors 中的旧错误，否则错误状态不会重置。
    if (isFunction(onValidate)) {
      onValidate(newValue);
    }

    updateEditingStatus(false);
    setUploadFileVisible(true);
    setTemporaryAttachments([]);
    setTemporaryKnowledgeAtts([]);
  }

  const attachmentsComp = attachments.map((attachment, index: number) => (
    <Attachment
      // 附件的 fileID / 上传中的 id 都可能缺，兜底用下标
      key={attachment.fileID || attachment.fileId || attachment.id || index}
      showShape={showShape}
      objectFit={objectFit}
      showFileName={showFileName}
      isTrash={isTrash}
      isSubList={isSubList}
      editable={editable}
      row={row}
      cell={cell}
      popupContainer={popupContainer}
      attachment={attachment}
      cellWidth={style.width - 12}
      fileHeight={fileHeight}
      fileWidth={fileWidth}
      cellInfo={props}
      index={index}
      attachments={attachments}
      sheetSwitchPermit={sheetSwitchPermit}
      viewId={viewId}
      projectId={projectId}
      instanceId={_.get(recordBaseInfo, 'instanceId')}
      workId={_.get(recordBaseInfo, 'workId')}
      onUpdate={valueStr => {
        setAttachments(parseValue(valueStr));
      }}
      deleteLocalAttachment={id => {
        handleChange(attachments.filter(a => a.fileID !== id));
      }}
    />
  ));

  if (isediting && allowupload === '1') {
    const popContent = (
      <UploadFilesTrigger
        specialFilter={target => ref.current.contains(target)}
        allowUploadFileFromMobile
        appId={appId}
        worksheetId={worksheetId}
        controlId={cell.controlId}
        recordId={rest.recordId}
        originCount={attachments.length}
        advancedSetting={advancedSetting}
        id={cell.controlId + rest.recordId}
        projectId={projectId}
        noWrap
        autoDestroy={!window.isSafari} // 不是 Safari
        popupVisible={editable && (uploadFileVisible || !attachments.length)}
        from={from}
        canAddLink={false}
        minWidth={130}
        showAttInfo={false}
        canPcUpload={true}
        attachmentData={[]}
        temporaryData={temporaryAttachments}
        onTemporaryDataUpdate={res => {
          setTemporaryAttachments(res);
        }}
        kcAttachmentData={temporaryKnowledgeAtts}
        onKcAttachmentDataUpdate={res => {
          setTemporaryKnowledgeAtts(res);
        }}
        getPopupContainer={() => document.body}
        onCancel={() => {
          setUploadFileVisible(false);
        }}
        onClose={() => {
          setUploadFileVisible(false);
          if (temporaryAttachments?.length && temporaryAttachments.some(t => !t.key)) {
            setTemporaryAttachments([]);
          }

          if (temporaryKnowledgeAtts?.length && temporaryKnowledgeAtts.some(t => !t.key)) {
            setTemporaryAttachments([]);
          }
        }}
        onOk={() => {
          handleChange();
        }}
        checkValueByFilterRegex={(name: string) => {
          const formData = isFunction(props.rowFormData) ? props.rowFormData() : props.rowFormData;
          return checkValueByFilterRegex(
            { advancedSetting },
            RegExpValidator.getNameOfFileName(name),
            formData,
            rest.recordId,
          );
        }}
      >
        <EditingCon ref={ref} style={{ width: style.width, minHeight: style.height }}>
          {attachmentsComp}
          {allowupload === '1' && (
            <Add
              style={{ width: fileWidth, height: fileHeight, lineHeight: fileHeight - 2 + 'px' }}
              onClick={() => setUploadFileVisible(true)}
            >
              <Icon icon="plus" />
            </Add>
          )}
        </EditingCon>
      </UploadFilesTrigger>
    );
    return (
      <Trigger
        zIndex={99}
        popup={popContent}
        getPopupContainer={popupContainer}
        popupClassName="filterTrigger"
        popupVisible={isediting}
        autoDestroy
        popupAlign={{
          points: ['tl', 'tl'],
          overflow: { adjustY: true },
        }}
      >
        <div className={className} style={style} onClick={onClick} />
      </Trigger>
    );
  }

  return (
    <Con
      className={cx(className, { canedit: editable })}
      tableType={tableType}
      style={style}
      onClick={allowupload === '1' ? onClick : undefined}
    >
      {/* 任意行高恒定单行展示：缩略图撑满行高，超出列宽部分由右侧遮盖裁剪，不换行 */}
      <CutCon className="CutCon">{attachmentsComp}</CutCon>
      {editable && allowupload === '1' && (
        <OperateIcon className="OperateIcon">
          <Icon
            icon="attachment"
            className="hoverColorPrimary"
            onClick={e => {
              e.stopPropagation();
              updateEditingStatus(true);
            }}
          />
        </OperateIcon>
      )}
    </Con>
  );
}

CellAttachments.propTypes = {
  className: string,
  style: string,
  isediting: bool,
  error: bool,
  cell: shape({}),
  rowHeight: number,
  popupContainer: func,
  onClick: func,
  updateEditingStatus: func,
};

export default forwardRef(CellAttachments);
