import { Component } from 'react';
import { Dialog } from 'ming-ui';
import UploadFile from './UploadFile';
import './index.less';

type UploadedFile = File & { key: string };
interface DialogUploadProps {
  visible?: boolean | undefined;
  onCancel: () => void;
  fileUploaded: (file: UploadedFile) => void;
}

export default class DialogUpload extends Component<DialogUploadProps, object> {
  constructor(props: DialogUploadProps) {
    super(props);
    this.state = {};
  }
  fileUploaded = (file: UploadedFile) => {
    this.props.fileUploaded(file);
  };
  override render() {
    const { visible } = this.props;
    return (
      <Dialog
        width={544}
        height={426}
        title={<span className="Bold">{_l('上传Excel文件')}</span>}
        visible={visible}
        footer={null}
        onCancel={() => this.props.onCancel()}
      >
        <UploadFile onCancel={this.props.onCancel} fileUploaded={this.fileUploaded} />
      </Dialog>
    );
  }
}
