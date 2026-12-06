import { Component } from 'react';
import createUploader from 'src/utils/createUploader';
import RegExpValidator from 'src/utils/expression';
import { UploadError } from 'src/utils/uploader/constants';

type UploadFileProps = { fileName?: string | undefined; updateUploadInfo: (file: { fileName: string; fileUrl: string }) => void };

export default class UploadFile extends Component<UploadFileProps> {
  declare con: HTMLButtonElement | null | undefined;

  constructor(props: UploadFileProps) {
    super(props);
    this.state = {};
  }
  override componentDidMount() {
    this.uploadFile();
  }
  uploadFile() {
    let isUploading = false;
    const _this = this;
    createUploader({
      runtimes: 'html5',
      max_file_count: 1,
      browse_button: _this.con!,
      drop_element: 'importExcelBox',
      multi_selection: false,
      max_file_size: '4mb',
      filters: [
        {
          title: 'File',
          extensions: 'xlsx,xls',
        },
      ],
      init: {
        BeforeUpload: function (up, file) {
          // 导入过程进行锁定，文件上传功能失效
          if (isUploading) {
            up.stop();
            up.removeFile(file);
            alert(_l('数据导入中，请稍后使用该功能'), 3);
            return false;
          }

          if (
            RegExpValidator.getExtOfFileName(file.name) != 'xlsx' &&
            RegExpValidator.getExtOfFileName(file.name) != 'xls'
          ) {
            alert(_l('上传失败，文件错误，请下载专用模板'), 2);
            up.stop();
            up.removeFile(file);
            return false;
          }

          // 开始上传
          isUploading = true;
          return undefined;
        },
        FileUploaded(up, file, info) {
          up.stop();
          _this.props.updateUploadInfo({
            fileName: file.name,
            fileUrl: md.global.FileStoreConfig.documentHost + '/' + info.response.key,
          });

          isUploading = false;
        },
        Error(_up, error) {
          isUploading = false;
          if (error.code === UploadError.FILE_SIZE_ERROR) {
            if (!error.uploadErrorHandled) {
              alert(_l('单个文件大小超过4MB，无法支持上传'), 2);
            }
          } else {
            if (!error.uploadErrorHandled) {
              alert(_l('上传失败，请稍后再试。'), 2);
            }
          }
        },
      },
    });
  }
  override render() {
    const { fileName } = this.props;
    return (
      <button
        id="upload_field"
        ref={con => { this.con = con; }}
        type="button"
        className="ming Button uploadBtnStyle mTop30"
      >
        {fileName ? _l('重新上传') : _l('上传文件')}
      </button>
    );
  }
}
