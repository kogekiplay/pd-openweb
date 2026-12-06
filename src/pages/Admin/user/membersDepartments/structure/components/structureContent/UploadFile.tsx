import { Component } from 'react';
import { checkCertification } from 'src/components/checkCertification';
import createUploader from 'src/utils/createUploader';
import RegExpValidator from 'src/utils/expression';
import { UploadError } from 'src/utils/uploader/constants';

type Props = {
  needCheckCert?: boolean | undefined;
  projectId?: string | undefined;
  fileName?: string | undefined;
  updateUploadInfo: (info: { fileName: string; fileUrl: string }) => void;
};

export default class UploadFile extends Component<Props, object> {
  declare con: HTMLButtonElement | null | undefined;

  constructor(props: Props) {
    super(props);
    this.state = {};
  }
  override componentDidMount() {
    this.uploadFile();
  }
  uploadFile() {
    const { needCheckCert, projectId } = this.props;
    let isUploading = false;
    let isChecked = false;
    const _this = this;

    createUploader({
      runtimes: 'html5',
      max_file_count: 1,
      browse_button: _this.con as HTMLButtonElement,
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
        Browse: function (up) {
          if (needCheckCert && !isChecked) {
            checkCertification({
              projectId,
              checkSuccess: () => {
                isChecked = true;
                up.trigger('Browse');
              },
            });
            return false; // 阻止文件选择弹层
          }
          return undefined;
        },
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
            alert(_l('上传失败，文件错误，请下载专用模板'), 3);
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
