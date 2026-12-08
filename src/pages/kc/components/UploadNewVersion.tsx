import React from 'react';
import type { Validator } from 'prop-types';
import type { Uploader } from 'src/utils/uploader/types';
import service from '../api/service';
import createUploader from 'src/utils/createUploader';
import RegExpValidator from 'src/utils/expression';
import { UPLOAD_ERROR } from '../constant/enum';
import uploadNewVersionDailog from './kcUploadNewVersion/kcUploadNewVersion';

class UploadNewVersion extends React.Component<any, any> {
  // 这些原来都是隐式挂上去的，TS 下不声明就是 TS2339
  uploader: ReturnType<typeof createUploader> | undefined;
  con: HTMLSpanElement | null | undefined;
  declare dialog: ReturnType<typeof uploadNewVersionDailog>;

  static override propTypes() {
    const { propTypes } = React as typeof React & { propTypes: { object: Validator<object>; func: Validator<Function> } };
    return { item: propTypes.object, callback: propTypes.func };
  }

  override componentDidMount() {
    const _this = this;
    const MAX_FILE_COUNT = 1;
    this.uploader = createUploader({
      runtimes: 'html5',
      max_file_count: MAX_FILE_COUNT,
      browse_button: this.con!,
      multi_selection: false,
      error_callback(errorType, errorFiles) {
        switch (errorType) {
          case UPLOAD_ERROR.TOO_MANY_FILES:
            alert(_l('支持每次选择%0个文件，超过的请您分批次选择', MAX_FILE_COUNT));
            break;
          case UPLOAD_ERROR.INVALID_FILES:
            alert(_l('%0个文件格式不被支持，没有加入上传队列', errorFiles.length));
            break;
          default:
            break;
        }
      },
      before_upload_check: (_up, files) =>
        service.getUsage().then(usage => {
          if (usage.used! + files.reduce((total, file) => total + (file.size || 0), 0) > usage.total!) {
            throw _l('选择的文件超过本月上传流量上限');
          }
        }),
      init: {
        FilesAdded(up, files) {
          console.log('FilesAdded');
          const item = _this.props['item'];
          const file = files[0];
          const targetFileExt = item.ext;
          const newVersionExt = RegExpValidator.getExtOfFileName(file!.name);

          if (RegExpValidator.fileIsPicture('.' + targetFileExt)) {
            if (!RegExpValidator.fileIsPicture('.' + newVersionExt)) {
              alert(_l('请选择图片文件'), 3);
              up.setOption('auto_start', false);
              return;
            }
          } else if (newVersionExt.toLowerCase() !== targetFileExt.toLowerCase()) {
            alert(_l('请选择相同格式的文件'), 3);
            up.setOption('auto_start', false);
            return;
          }

          up.setOption('auto_start', true);
          (up as Uploader & { splice(start: number, count: number): void }).splice(0, up.files.length - 1);
          _this.dialog = uploadNewVersionDailog(item, file, _this.props['callback']);
        },
        Error() {},
        UploadProgress(_up, file) {
          _this.dialog.setProcess((file.loaded / file.size) * 100);
        },
        FileUploaded(_up, _file, info) {
          _this.dialog.uploaded(info.response as Parameters<typeof _this.dialog.uploaded>[0]);
        },
      },
    });
  }

  override render() {
    return (
      <span
        className="newVersionFile"
        ref={con => {
          this.con = con;
        }}
      />
    );
  }
}

export default UploadNewVersion;
