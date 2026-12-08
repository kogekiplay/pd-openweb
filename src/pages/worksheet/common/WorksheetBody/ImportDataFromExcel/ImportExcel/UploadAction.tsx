import React from 'react';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import { UPLOAD_STATUS } from 'src/pages/kc/constant/enum';

export default class UploadAction extends React.Component<any, any> {
  static override propTypes = {
    status: PropTypes.number,
    cancelUpload: PropTypes.func,
    retryUpload: PropTypes.func,
    deleteFile: PropTypes.func,
  };

  override render() {
    const { status, cancelUpload, retryUpload, deleteFile } = this.props;
    let show = true;
    let icon, action, title;

    switch (status) {
      case UPLOAD_STATUS.ERROR:
        return (
          <div className="flexRow alignItemsCenter">
            <div className="fileListActionBtn Hand hoverColorPrimary" title={_l('重试')} onClick={retryUpload}>
              <Icon icon="turnLeft" className="Font14" />
            </div>
            <div className="fileListActionBtn Hand hoverColorPrimary mLeft8" title={_l('删除')} onClick={deleteFile}>
              <span className="textIcon">×</span>
            </div>
          </div>
        );
      case UPLOAD_STATUS.QUEUE:
      case UPLOAD_STATUS.UPLOADING:
        icon = <span className="textIcon">×</span>;
        title = _l('取消');
        action = cancelUpload;
        break;
      case UPLOAD_STATUS.COMPLETE:
        icon = <span className="textIcon">×</span>;
        title = _l('删除');
        action = deleteFile;
        break;
      default:
        show = false;
        break;
    }

    return (
      show && (
        <div className="fileListActionBtn Hand hoverColorPrimary" title={title} {...({ icon: icon } as object)} onClick={action}>
          {icon}
        </div>
      )
    );
  }
}
