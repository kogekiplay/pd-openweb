import { Fragment, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Icon, LoadDiv, QiniuUpload, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import appManagementAjax from 'src/api/appManagement';

const FileListWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  min-height: 0;
  border-radius: var(--radius-md);
  overflow-y: auto;
  border: 1px dashed var(--color-border-secondary);
  box-sizing: border-box;
  margin-bottom: var(--space-5);
  flex: 1;
  padding: var(--space-8) 0 var(--space-8) 56px;
  ::-webkit-scrollbar-thumb {
    background: var(--color-background-secondary);
    background-clip: padding-box;
  }
  .upgradeAppUploadButton {
    width: fit-content;
  }
`;

const FileItemWrap = styled.div`
  display: flex;
  align-items: center;
  .itemInfo {
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-secondary);
    width: 310px;
    height: 72px;
    padding: 0 var(--space-6) 0 var(--space-4);
    display: flex;
    align-items: center;
    .iconWrap {
      width: 40px;
      height: 40px;
      display: inline-block;
      background: var(--color-background-primary);
      border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
      color: var(--color-white);
      text-align: center;
      line-height: 40px;
      .icon,
      svg {
        vertical-align: middle !important;
      }
    }
  }
  .addFileButton {
    .iconWrap {
      border: 1px dashed var(--color-text-disabled);
    }
  }
  .greenColor {
    color: var(--color-success-text);
  }
  .redColor {
    color: var(--color-error-text);
  }
  .passwordInputBox {
    width: 248px;
    line-height: 40px;
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-sm);
    padding: 0 var(--space-3);
    box-sizing: border-box;
    &.focus {
      border: 1px solid var(--color-primary);
    }
  }
`;

const CHECK_FILE_ERROR_TEXT: Record<string, string> = {
  '-1': _l('请求校验异常'),
  1: _l('文件中包含多个应用'),
  4: _l('重试超过6次'),
  5: _l('解析错误'),
  6: _l('工作表数量超标'),
  50: _l('无法导入，应用在回收站中或已被彻底删除'),
  51: _l('无法导入，应用在其他组织中已存在'),
};

const MAX_FILES = 20;

type UpgradeFile = {
  fileName: string;
  key: string;
  url?: string | undefined;
  code?: number | undefined;
  batchId?: string | undefined;
  password?: string | undefined;
  appInfo?: { iconColor?: string | undefined; iconUrl?: string | undefined; name?: string | undefined } | undefined;
};
type UploadFile = Omit<import('src/utils/createUploader').UploaderFile, 'key'> & { key: string | undefined };
type UpgradeFileProps = {
  files: UpgradeFile[];
  projectId: string;
  addFilesLoading?: boolean | undefined;
  batchCheckFiles(files: (UploadFile | UpgradeFile)[], retry?: boolean): void;
  updateFiles(files: UpgradeFile[]): void;
};

export default function UpgradeFileList(props: UpgradeFileProps) {
  const { files, projectId, addFilesLoading, batchCheckFiles, updateFiles } = props;
  const [passwords, setPasswords] = useState<Record<string, string | undefined>>({});
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const uploadFiles = useRef<UploadFile[]>([]);

  const onDelete = (fileName: string) => {
    const item = _.find(files, l => l.fileName === fileName);
    const password = (passwords[item!.fileName] || '').trim();

    appManagementAjax
      .batchImportCheck({
        projectId,
        removed: true,
        password,
        ..._.pick(item, ['batchId', 'url']),
      })
      .then(res => {
        switch (res.code) {
          case 0:
            updateFiles(files.filter(l => l.fileName !== fileName));
            break;
          case 10004:
            password ? alert(_l('密码不正确，请重新输入密码'), 2) : alert(_l('删除失败'), 2);
            break;
          default:
            alert(_l('删除失败'), 2);
        }
      });
  };

  const renderItemStatus = (item: UpgradeFile) => {
    switch (item.code) {
      case 0:
        return <span className="textTertiary">{_l('已上传')}</span>;
      case -1:
      case 1:
      case 4:
      case 5:
      case 6:
        return (
          <Fragment>
            <Icon icon="info_outline" className="mRight3 redColor Font15" />
            <span className="redColor">{CHECK_FILE_ERROR_TEXT[String(item.code)]}</span>
          </Fragment>
        );
      case 2:
      case 3:
        return (
          <Fragment>
            <input
              name="upgradeFileList"
              autoComplete="off"
              className={cx('passwordInputBox mRight20', { focus: focusKey === item.key })}
              placeholder={_l('请输入密码')}
              value={passwords[item.fileName]}
              onChange={e => setPasswords({ ...passwords, [item.fileName]: e.target.value })}
              onFocus={() => setFocusKey(item.key)}
            />
            <Button
              type="primary"
              disabled={!(passwords[item.fileName] || '').trim()}
              onClick={() => batchCheckFiles([{ ...item, password: passwords[item.fileName]!.trim() }], true)}
            >
              {_l('确认')}
            </Button>
            {focusKey === item.key && (
              <Tooltip title={_l('将当前输入的密码自动填入所有应用密码框')} placement="top">
                <span
                  className="colorPrimary mLeft10 Hand"
                  onClick={() => {
                    const newPasswords = files.reduce<Record<string, string | undefined>>((obj, v) => {
                      obj[v.fileName] = passwords[item.fileName];
                      return obj;
                    }, {});
                    setPasswords({ ...passwords, ...newPasswords });
                  }}
                >
                  {_l('一键复用')}
                </span>
              </Tooltip>
            )}
          </Fragment>
        );
      case 50:
      case 51:
        return <span className="redColor">{CHECK_FILE_ERROR_TEXT[String(item.code)]}</span>;
      default:
        return null;
    }
  };

  const renderAddButton = () => {
    const count = files.length || 0;

    return (
      <QiniuUpload
        className="upgradeAppUploadButton mTop24"
        key={`upgradeAppUploadButton-${count}`}
        options={{
          filters: {
            mime_types: [{ extensions: 'mdy' }],
          },
        }}
        onUploaded={(_up, file, response) => {
          const { key } = response;
          uploadFiles.current = uploadFiles.current.concat({ ...file, key });
        }}
        onUploadComplete={() => {
          if (uploadFiles.current.length) {
            batchCheckFiles(uploadFiles.current.slice(0, MAX_FILES - count));
            uploadFiles.current = [];
          }
        }}
        onError={(_up, err) => {
          if (!err.uploadErrorHandled) {
            alert(_l('文件上传失败'), 3);
          }
        }}
      >
        <FileItemWrap className="Hand">
          <div className="itemInfo addFileButton">
            <span className="iconWrap mRight10">
              <Icon icon="add" className="icon Font16 textDisabled" />
            </span>
            <span className="flex overflow_ellipsis Font15 colorPrimary">{_l('上传文件')}</span>
          </div>
        </FileItemWrap>
      </QiniuUpload>
    );
  };

  return (
    <FileListWrap>
      {files.map((item, i) => {
        const appInfo: NonNullable<UpgradeFile['appInfo']> = _.get(item, 'apps[0]') || {};
        return (
          <FileItemWrap key={`UpgradeFileList-${i}-${item.fileName}`}>
            <div className="itemInfo mRight20">
              <span className="iconWrap mRight10" style={{ background: appInfo.iconColor }}>
                <SvgIcon url={appInfo.iconUrl} fill="var(--color-white)" size={24} />
              </span>
              <span className="flex name overflow_ellipsis Font15">{appInfo.name}</span>
              <span className="remove Font13 textTertiary Hand" onClick={() => onDelete(item.fileName)}>
                {_l('移除')}
              </span>
            </div>
            {_.includes([50, 51], item.code) ? (
              <Icon icon="closeelement-bg-circle" className="mRight16 redColor Font20" />
            ) : (
              <Icon
                icon="check_circle"
                className={cx('mRight16 Font20', item.code === 0 ? 'greenColor' : 'textDisabled')}
              />
            )}
            {renderItemStatus(item)}
          </FileItemWrap>
        );
      })}
      {addFilesLoading && <LoadDiv size="middle" className="" />}
      {files.length < MAX_FILES && renderAddButton()}
    </FileListWrap>
  );
}
