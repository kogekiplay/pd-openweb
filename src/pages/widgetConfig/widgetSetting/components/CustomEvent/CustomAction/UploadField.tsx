import { Component } from 'react';
import { Progress } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { formatFileSize } from 'src/utils/common';
import createUploader from 'src/utils/createUploader';
import RegExpValidator from 'src/utils/expression';
import { UploadError } from 'src/utils/uploader/constants';

const UploadWrap = styled.div`
  height: 390px;
  border: 1px dashed var(--color-border-primary);
  border-radius: var(--radius-sm);
  .icon {
    color: var(--color-text-disabled);
  }
  &.active,
  &:hover {
    border-color: var(--color-primary);
    background: var(--color-primary-transparent);
    .icon {
      color: var(--color-primary);
    }
  }
`;

const UploadListWrap = styled.div`
  height: 390px;
  display: flex;
  flex-direction: column;
  .listContent {
    flex: 1;
    min-height: 1;
    overflow-y: auto;
  }
  .uploadItem {
    width: 100%;
    display: flex;
    line-height: 54px;
    border-bottom: 1px solid var(--color-border-primary);
    .mp3Icon {
      width: 20px;
      height: 23px;
    }
    .deleteIcon {
      font-size: var(--font-md);
      color: var(--color-text-tertiary);
      &:hover {
        color: var(--color-text-secondary);
      }
    }
    .ant-progress {
      margin-left: 0px !important;
    }
  }
  .uploadFooter {
    margin-top: var(--space-5);
    display: flex;
    margin: 0 0 0 auto;
    .footerBtn {
      padding: var(--space-2) var(--space-6);
      cursor: pointer;
      border-radius: var(--radius-sm);
    }
    .uploadBtn {
      border: 1px solid var(--color-primary);
      color: var(--color-primary-text);
      margin-right: var(--space-5);
      &:hover {
        background: var(--color-primary-solid);
        border-color: var(--color-primary);
        color: var(--color-white);
      }
    }
    .submitBtn {
      background: var(--color-primary-solid);
      color: var(--color-white);
      &:hover {
        background: var(--color-primary-dark);
      }
    }
  }
`;

interface UploadFileProps {
  [key: string]: any;
  fileUploaded?: any;
}

interface UploadFileState {
  [key: string]: any;
  isComplete?: boolean;
  files?: any;
}

export default class UploadFile extends Component<UploadFileProps, UploadFileState> {
  constructor(props: UploadFile['props']) {
    super(props);
    this.state = {
      files: [],
      isComplete: false,
    };
    this.deleteFileKey = [];
    this.cacheFile = [];
  }

  // 这些原来都是隐式挂上去的，TS 下不声明就是 TS2339
  deleteFileKey: any;
  cacheFile: any;
  uploader: any;
  uploadMp3: any;

  override componentDidMount() {
    this.initUpload();
  }

  override componentDidUpdate(_prevProps: any, prevState: any) {
    if (prevState.isComplete !== this.state.isComplete) {
      this.initUpload();
    }
  }

  initUpload() {
    this.uploader = createUploader({
      runtimes: 'html5',
      browse_button: this.uploadMp3,
      drop_element: 'uploadMp3',
      max_file_size: '10mb',
      max_file_count: 10,
      bucket: 3,
      filters: {
        mime_types: [{ extensions: 'mp3' }],
      },
      type: 0,
      init: {
        Error: (up, err) => {
          if (err.file) {
            const errorFileId = err.file.id;
            up.removeFile(err.file);
            this.setState(({ files }: { files?: any }) => ({
              files: files.filter((file: any) => file.id !== errorFileId),
            }));
          }

          const {
            file: { name },
            code,
          } = err as typeof err & { file: NonNullable<typeof err.file> };

          if (RegExpValidator.getExtOfFileName(name) != 'mp3') {
            alert(_l('文件类型错误，仅支持mp3文件'), 3);
            return;
          }

          if (code === UploadError.FILE_SIZE_ERROR) {
            alert(_l('文件过大，仅支持 10MB 以内的文件'), 3);
            return;
          }
        },
        FilesAdded: up => {
          up.setOption('auto_start', true);
        },
        UploadProgress: uploader => {
          let newFiles = _.unionBy(
            (this.state.files as { key?: string }[]).concat(
              uploader.files as ((typeof uploader.files)[number] & { key?: string })[],
            ),
            'key',
          );
          newFiles = newFiles.filter(i => !_.includes(this.deleteFileKey, i.key!));
          this.setState({ files: newFiles, dragOver: false });
        },
        FileUploaded: (up, _file, info) => {
          this.cacheFile.push(info);

          if (this.cacheFile.length === up.files.length) {
            let newVal = _.unionBy(
              (this.state.files as { key?: string }[]).concat(
                up.files as ((typeof up.files)[number] & { key?: string })[],
              ),
              'key',
            );
            newVal = newVal.filter(i => !_.includes(this.deleteFileKey, i.key!));
            this.setState({ files: newVal, isComplete: true }, () => {
              (up as typeof up & { splice(start: number, count: number): void }).splice(0, up.files.length);
              this.cacheFile = [];
              up.disableBrowse(false);
            });
          }
        },
      },
    });
  }

  override render() {
    const { files = [], dragOver } = this.state;

    if (files.length) {
      return (
        <UploadListWrap>
          <div className="uploadItem textTertiary">
            <div className="flex">{_l('文件')}</div>
            <div className="Width110">{_l('大小')}</div>
            <div className="Width250">{_l('状态')}</div>
            <div className="Width110">{_l('操作')}</div>
          </div>
          <div className="listContent">
            {files.map((file: any, index: number) => {
              return (
                <div key={index} className="uploadItem">
                  <div className="flex flexCenter flexRow overflow_ellipsis">
                    <div className="mRight20 fileIcon-mp3 mp3Icon" />
                    <span className="flex overflow_ellipsis pRight16">{file.name}</span>
                  </div>
                  <div className="Width110">{formatFileSize(file.size)}</div>
                  <div className="Width250 flexCenter">
                    <Progress
                      style={{ width: 196, marginLeft: '36px' }}
                      railColor="var(--color-border-secondary)"
                      strokeColor="var(--color-primary)"
                      strokeWidth={4}
                      percent={Math.floor((file.loaded / (file.size || 0)) * 100)}
                    />
                  </div>
                  <div className="Width110">
                    <Icon
                      icon="delete"
                      className="deleteIcon Font16 pointer"
                      onClick={() => {
                        this.deleteFileKey.push(file.key);
                        const newFiles = files.filter((_i: any, idx: number) => idx !== index);
                        this.setState({ files: newFiles }, () => {
                          if (_.isEmpty(newFiles)) {
                            this.setState({ isComplete: false });
                          }
                        });
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="uploadFooter">
            <div
              className="footerBtn uploadBtn"
              ref={node => {
                this.uploadMp3 = node;
              }}
            >
              {_l('继续上传')}
            </div>
            <div
              className="footerBtn submitBtn"
              onClick={() => {
                this.props.fileUploaded(files);
              }}
            >
              {_l('确定')}
            </div>
          </div>
        </UploadListWrap>
      );
    }

    return (
      <UploadWrap className={dragOver ? 'active' : ''}>
        <div
          id="uploadMp3"
          onDragOver={() => this.setState({ dragOver: true })}
          onDragLeave={() => this.setState({ dragOver: false })}
          ref={node => {
            this.uploadMp3 = node;
          }}
          className="h100 flexColumn justifyContentCenter alignItemsCenter Hand"
        >
          <Icon icon="upload_file" className="Font56 mBottom18" />
          <div className="Font14 mBottom12">{dragOver ? _l('松开鼠标开始上传') : _l('点击上传文件，或拖拽文件')}</div>
          <div className="textTertiary">{_l('支持10MB以内的mp3文件')}</div>
        </div>
      </UploadWrap>
    );
  }
}
