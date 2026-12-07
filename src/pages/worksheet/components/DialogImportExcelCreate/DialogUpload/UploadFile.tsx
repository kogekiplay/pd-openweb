import { Component } from 'react';
import { Progress } from 'antd';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { formatFileSize } from 'src/utils/common';
import createUploader from 'src/utils/createUploader';
import RegExpValidator from 'src/utils/expression';
import { UploadError } from 'src/utils/uploader/constants';

const UploadWrap = styled.div`
  height: 340px;
  border: 1px dashed var(--color-border-secondary);
  .icon {
    color: var(--color-text-disabled);
  }
  &:hover {
    border: 1px dashed var(--color-primary);
    .icon {
      color: var(--color-primary);
    }
  }
`;

const UploadSuccess = styled.div`
  height: 340px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  .icon {
    color: var(--color-success);
  }
`;

export default class UploadFile extends Component<any, any> {
  declare uplaodaExcel: HTMLDivElement | null | undefined;

  declare uploader: ReturnType<typeof createUploader>;

  constructor(props: UploadFile['props']) {
    super(props);
    this.state = {};
  }

  override componentDidMount() {
    this.initUpload();
  }

  initUpload() {
    const { fileUploaded = () => {}, onFilesAdded = () => {}, type = 8, getTokenParam } = this.props;
    this.uploader = createUploader({
      runtimes: 'html5',
      browse_button: this.uplaodaExcel!,
      drop_element: 'uploadExcel',
      max_file_size: '20mb',
      max_file_count: 1,
      bucket: 3,
      filters: {
        mime_types: [{ extensions: 'xlsx,xls,csv' }],
      },
      type,
      getTokenParam,
      init: {
        Error: (_up, err) => {
          this.setState({ file: undefined });
          const {
            file: { name },
            code,
          } = err as typeof err & { file: { name: string } };

          if (
            RegExpValidator.getExtOfFileName(name) != 'xlsx' &&
            RegExpValidator.getExtOfFileName(name) != 'xls' &&
            RegExpValidator.getExtOfFileName(name) != 'csv'
          ) {
            alert(_l('文件类型错误，仅支持xls、xlsx、csv文件'), 3);
            return;
          }

          if (code === UploadError.FILE_SIZE_ERROR) {
            alert(_l('文件过大，仅支持 20MB 以内的文件'), 3);
            return;
          }
        },
        FilesAdded: up => {
          up.setOption('auto_start', true);
          onFilesAdded(up);
        },
        UploadProgress: (_uploader, file) => {
          this.setState({ file });
        },
        FileUploaded: (_up, file, info) => {
          this.setState({ file });
          fileUploaded({ ...file, key: info.response.key });
        },
      },
    });
  }
  override render() {
    const { style } = this.props;
    const { file = {} } = this.state;
    return file.name ? (
      <UploadSuccess style={style}>
        <Icon icon="new_excel" className="excelIcon mBottom18 Font50" />
        <div className="Font14">{file.name}</div>
        <Progress
          style={{ width: 196, marginLeft: '36px' }}
          railColor="var(--color-border-secondary)"
          strokeColor="var(--color-primary)"
          strokeWidth={8}
          percent={Math.floor((file.loaded / (file.size || 0)) * 100)}
        />
        <div className="textTertiary">{formatFileSize(file.size)}</div>
      </UploadSuccess>
    ) : (
      <UploadWrap style={style}>
        <div
          id="uploadExcel"
          ref={node => {
            this.uplaodaExcel = node;
          }}
          className="h100 flexColumn justifyContentCenter alignItemsCenter Hand"
        >
          <Icon icon="upload_file" className="Font48 mBottom18" />
          <div className="Font14 mBottom12">{_l('点击上传文件，或拖拽文件')}</div>
          <div className="textTertiary">{_l('支持 20MB 以内的 xls、xlsx、csv 文件')}</div>
        </div>
      </UploadWrap>
    );
  }
}
