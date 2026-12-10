import React from 'react';
import cx from 'classnames';
import * as Immutable from 'immutable';
import _ from 'lodash';
import { Button, Dialog, Support } from 'ming-ui';
import appManagementController from 'src/api/appManagement';
import { UPLOAD_ERROR, UPLOAD_STATUS } from 'src/pages/kc/constant/enum';
import * as utils from 'src/pages/kc/utils';
import createUploader from 'src/utils/createUploader';
import { alertIfNotUnauthorized } from 'src/utils/services/request/error';
import { UploadError } from 'src/utils/uploader/constants';
import type { Uploader, UploaderFile } from 'src/utils/uploader/types';
import UploadAction from './UploadAction';
import UploadProgress from './UploadProgress';
import './index.less';

export default class ImportExcel extends React.Component<any, any> {
  declare uploader: Uploader;
  private previewPending = false;

  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      fileList: Immutable.OrderedMap(),
      filePaths: [],
      loading: false,
    };
  }

  override componentDidMount() {
    const comp = this;
    this.uploader = createUploader({
      runtimes: 'html5',
      max_file_count: 1,
      browse_button: 'selectFileTrigger',
      drop_element: 'uploadExcel',
      max_file_size: '10mb',
      bucket: 3,
      chunk_size: '10mb',
      type: 8,
      filters: {
        mime_types: [{ title: 'Excel files', extensions: 'xlsx,xls,xlsm,csv' }],
        max_file_size: '10mb',
        prevent_duplicates: true,
      },
      error_callback(errorType) {
        if (errorType === UPLOAD_ERROR.TOO_MANY_FILES) {
          alert(_l('只允许上传单个文件'), 2);
        }
      },
      init: {
        FilesAdded(_up, files) {
          comp.setState(({ fileList }: { fileList?: ApiPayload }) => ({
            fileList: fileList.withMutations((rows: { set: (arg0: string,arg1: { name: string; nativeFile: File; relativePath: string|undefined; loaded: number; size: number; status: number; errorText: string; }) => void; }) => {
              _.forEach(files, file => {
                rows.set(file.id, {
                  name: file.name,
                  nativeFile: file.getNative(),
                  relativePath: file.getSource().relativePath,
                  loaded: file.loaded,
                  size: file.size,
                  status: file.mdUploadErrorType ? UPLOAD_STATUS.ERROR : UPLOAD_STATUS.QUEUE,
                  errorText: '',
                });
              });
            }),
          }));
        },
        FilesRemoved(_up, files) {
          comp.setState(({ fileList }: { fileList?: ApiPayload }) => ({
            fileList: fileList.withMutations((rows: ApiPayload) => {
              _.forEach(files, file => {
                // 上传器会移除终止失败的队列项，保留错误行供用户重试。
                if (rows.get(file.id)?.status !== UPLOAD_STATUS.ERROR) rows.delete(file.id);
              });
            }),
          }));
        },
        Error(_up, err, errTip) {
          if (err.code === UploadError.FILE_SIZE_ERROR) {
            if (!err.uploadErrorHandled) {
              alert(_l('单个文件大小超过10MB，无法支持上传'), 2);
            }
          } else {
            if (!err.uploadErrorHandled) {
              alert(_l('上传失败，请稍后再试。'), 2);
            }
          }

          const file = err.file;
          if (!file) return;
          comp.setState(({ fileList }: { fileList?: ApiPayload }) => ({
            fileList: fileList.update(
              file.id,
              (fileItem: ApiPayload) => fileItem && { ...fileItem, errorText: errTip, status: UPLOAD_STATUS.ERROR },
            ),
          }));
        },
        UploadProgress(_up, file: UploaderFile) {
          comp.setState(({ fileList }: { fileList?: ApiPayload }) => ({
            fileList: fileList.update(
              file.id,
              (fileItem: ApiPayload) => fileItem && { ...fileItem, loaded: file.loaded, status: UPLOAD_STATUS.UPLOADING },
            ),
          }));
        },
        FileUploaded(_up, file, info) {
          const path = md.global.FileStoreConfig.documentHost + '/' + info.response.key;
          comp.setState(({ fileList, filePaths }: { fileList?: ApiPayload; filePaths?: ApiPayload }) => ({
            filePaths: filePaths.concat({ id: path, type: 1, name: file.name }),
            fileList: fileList.update(
              file.id,
              (fileItem: ApiPayload) =>
                fileItem && {
                  ...fileItem,
                  status: UPLOAD_STATUS.COMPLETE,
                  name: file.name,
                  ext: file.name.split('.').pop(),
                  path,
                },
            ),
          }));
        },
      },
    });
  }

  cancelUpload = (id: string) => {
    if (!this.uploader.files.some(file => file.id === id)) {
      alert(_l('取消失败'), 3);
      return;
    }
    this.uploader.removeFile(id);
  };

  retryUpload = (id: string) => {
    const selectFile = this.state['fileList'].get(id);
    if (!selectFile || selectFile.isRef || !selectFile.nativeFile) return;
    this.uploader.removeFile(id);
    this.setState(({ fileList }: { fileList?: ApiPayload }) => ({ fileList: fileList.delete(id) }));
    this.uploader.addFile(selectFile.nativeFile);
  };

  deleteFile = (id: string) => {
    const selectFile = this.state['fileList'].get(id);
    if (!selectFile) return;
    if (!selectFile.isRef) this.uploader.removeFile(id);
    const targetPath = selectFile.isRef ? id : selectFile.path;
    this.setState((prev: { fileList: Immutable.OrderedMap<string, unknown>; filePaths: Array<{ id: string }> }) => ({
      fileList: prev.fileList.remove(id),
      filePaths: targetPath ? prev.filePaths.filter(item => item.id !== targetPath) : prev.filePaths,
    }));
  };

  onNext = async () => {
    if (this.previewPending) return;
    const { hideUploadExcel, worksheetId, extendOptions } = this.props;
    const file = this.state['filePaths'][0];
    if (!file || file.type !== 1) return;
    const { masterSheetId, masterWorksheetId, rowId, controlId } = extendOptions || {};
    const filePath = file.id;
    const isCurrentFile = () => this.state['filePaths'][0] === file && this.props['worksheetId'] === worksheetId;

    this.previewPending = true;
    this.setState({ loading: true });

    try {
      const token = await appManagementController.getToken(
        {
          tokenType: 10,
          worksheetId,
          filePath,
          masterWorksheetId: masterWorksheetId || masterSheetId,
          rowId,
          controlId,
        },
        { silent: true },
      );
      if (!isCurrentFile()) return;
      const data = await window.mdyAPI(
        '',
        '',
        { token, filePath, worksheetId, accountId: md.global.Account.accountId },
        {
          ajaxOptions: {
            type: 'GET',
            url: `${md.global.Config.WorksheetDownUrl}/ExportExcel/GetPreviewExcel`,
          },
          customParseResponse: true,
        },
      );
      if (!isCurrentFile()) return;
      if (data?.status !== 1) {
        alert(_l('导入失败，请稍后重试'), 2);
        return;
      }

      hideUploadExcel(data.data, { filePath, fileName: file.name, token }, data.message);
    } catch (error) {
      if (isCurrentFile()) {
        alertIfNotUnauthorized(error, _l('导入失败，请稍后重试'), 2);
      }
    } finally {
      this.previewPending = false;
      this.setState({ loading: false });
    }
  };

  override render() {
    const { hideUploadExcel } = this.props;
    const { fileList } = this.state;
    const { worksheetExcelImportDataLimitCount } = md.global.SysSettings;

    return (
      <Dialog
        className="workSheetUploadExcel"
        visible={true}
        title={_l('数据导入 - 上传Excel（1/3）')}
        description={
          <div>
            {_l(
              '支持10MB以内的xls、xlsx、csv文件, 最大行数不超过%0行，列数不超过200列；导入多选类型的控件，请确保Excel字段内各个选项/人员用“，”隔开；导入地区控件，省市县之间以“/”隔开，如：江西省/上饶市/铅山县，如填写的地区格式没有“/”，则会按照名称精准匹配',
              worksheetExcelImportDataLimitCount,
            )}
            <Support type={3} href="https://help.mingdao.com/worksheet/import-excel-data" text={_l('使用帮助')} />
          </div>
        }
        overlayClosable={false}
        width="960"
        anim={false}
        footer={null}
        onCancel={hideUploadExcel}
      >
        <div className="flexColumn h100">
          <div
            id="uploadExcel"
            className="uploadExcel flexColumn flex"
            onDragOver={() => this.setState({ dragOver: true })}
            onDragLeave={() => this.setState({ dragOver: false })}
            onDrop={() => this.setState({ dragOver: false })}
          >
            <div className="optionContent">
              <div className="dropContainer borderColorPrimary bgColorPrimaryTransparent">
                <div
                  className={cx(
                    'uploadIcon icon-cloud_upload',
                    this.state['dragOver'] ? 'colorPrimary' : 'colorPrimaryLight',
                  )}
                />
                <div className="dropDesc">
                  {this.state['dragOver'] ? _l('松开鼠标开始上传') : _l('拖拽文件到这里上传')}
                </div>
              </div>
              <div className={cx('chooseBtnContainer', fileList.size > 0 && 'Hidden')}>
                <div
                  className="chooseBtn hoverBgColorPrimaryDark bgColorPrimary"
                  onClick={() => {
                    $('#selectFileTrigger').click();
                  }}
                >
                  {_l('选择文件')}
                </div>
                <input type="file" className="hide" id="selectFileTrigger" />
              </div>
            </div>
            {!!fileList.size && (
              <div>
                <div className="fileList fileListHeader">
                  <div className="fileListItem">
                    <div className="fileListName">{_l('文件')}</div>
                    <div className="fileListSize">{_l('大小')}</div>
                    <div className="fileListProgress">{_l('状态')}</div>
                    <div className="fileListAction">{_l('操作')}</div>
                  </div>
                </div>
              </div>
            )}
            {!!fileList.size && (
              <div className="fileList fileListBody">
                <ul>
                  {fileList
                    .map((file: { name?: ApiPayload; size?: ApiPayload; loaded?: ApiPayload; status?: ApiPayload; errorText?: ApiPayload }, id: string) => (
                      <li key={id} className="fileListItem">
                        <div className="fileListName" title={file.name}>
                          <span className="type fileIcon-excel" />
                          {file.name}
                        </div>
                        <div className="fileListSize">{utils.humanFileSize(file.size)}</div>
                        <div className="fileListProgress">
                          <UploadProgress
                            percentage={file.loaded / file.size}
                            status={file.status}
                            errorText={file.errorText}
                          />
                        </div>
                        <div className="fileListAction">
                          <UploadAction
                            status={file.status}
                            deleteFile={() => this.deleteFile(id)}
                            cancelUpload={() => this.cancelUpload(id)}
                            retryUpload={() => this.retryUpload(id)}
                          />
                        </div>
                      </li>
                    ))
                    .valueSeq()
                    .toArray()}
                </ul>
              </div>
            )}
          </div>
          {fileList.size > 0 && (
            <div className="buttons">
              <Button
                loading={
                  this.state['loading'] ||
                  fileList.filter(
(                    item: { status: number; }) => item.status === UPLOAD_STATUS.UPLOADING || item.status === UPLOAD_STATUS.QUEUE,
                  ).size > 0
                }
                disabled={fileList.filter((item: { status: number; }) => item.status === UPLOAD_STATUS.ERROR).size > 0}
                onClick={this.onNext}
              >
                {_l('下一步')}
              </Button>
            </div>
          )}
        </div>
      </Dialog>
    );
  }
}
