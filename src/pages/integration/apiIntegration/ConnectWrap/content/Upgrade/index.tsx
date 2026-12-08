import { Fragment, useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import { Steps } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, FullScreenCurtain, Icon, LoadDiv, QiniuUpload, Support } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import AppManagementAjax from 'src/pages/workflow/api/ApiManagement.js';
import importActiveImg from 'src/pages/Admin/app/appManagement/img/import_active.png';
import importDisabledImg from 'src/pages/Admin/app/appManagement/img/import_disabled.png';
import { UPGRADE_ERRORMSG } from 'src/pages/AppSettings/config.js';
import { formatFileSize } from 'src/utils/common';
import UpgradeItemWrap from './UpgradeItemWrap';

const Wrap = styled.div`
  width: 100%;
  height: 100%;
  background: var(--color-background-primary);
  .headerCon {
    width: 100%;
    height: 50px;
    background: var(--color-background-primary);
    box-shadow: var(--shadow-sm);
    border-radius: 0px 0px 0px 0px;
    position: sticky;
    top: 0;
  }
  .upgradeProcessContent {
    width: 70%;
    height: 100%;
    display: flex;
    flex-direction: column;
    margin: 0px auto 0;
    padding-top: 90px;
    .pBottom68 {
      padding-bottom: 68px;
    }
    .ant-steps-item-icon {
      width: 30px;
      height: 30px;
      font-size: 15px;
      line-height: 30px;
      .ant-steps-item-icon-number {
        top: -1.5px;
      }
    }
    .ant-steps-item-wait .ant-steps-item-icon {
      background: var(--color-border-secondary);
      border-color: var(--color-border-secondary);
    }
    .ant-steps-item-finish .ant-steps-item-icon {
      border-color: var(--color-primary-transparent);
      background: var(--color-primary-transparent);
    }
    .ant-steps-item-finish .ant-steps-item-icon-number {
      color: var(--color-primary);
    }
    .ant-steps-item-wait .ant-steps-item-icon-number {
      color: var(--color-text-secondary);
    }
    .ant-steps-item-title {
      line-height: 30px;
    }
    .ant-steps-item-process .ant-steps-item-title,
    .ant-steps-item-finish .ant-steps-item-title {
      color: var(--color-text-title);
      font-weight: 600;
    }
    .ant-steps-item-wait .ant-steps-item-title {
      color: var(--color-text-tertiary);
      font-weight: 600;
    }
    .ant-steps-item-process .ant-steps-item-title::after,
    .ant-steps-item-finish .ant-steps-item-title::after {
      background-color: var(--color-border-secondary);
    }
  }
  .upgradeProcessFooter {
    width: 100%;
    height: 68px;
    position: fixed;
    bottom: 0;
    left: 0;
    background-color: var(--color-background-primary);
    box-shadow: var(--shadow-md);
    z-index: 1000;
    .actionContent {
      width: 70%;
      height: 100%;
      margin: 0 auto;
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }
  }
  .pBottom68 {
    padding-bottom: 68px;
  }
  .uploadWrap {
    width: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    overflow-y: auto;
    border: 1px dashed var(--color-border-secondary);
    box-sizing: border-box;
    margin-bottom: var(--space-5);
    .uploadImg {
      width: 52px;
      height: 59px;
      margin-bottom: 15px;
    }
    .passwordInputBox {
      width: 250px;
      line-height: 34px;
      border: 1px solid var(--color-primary);
      border-radius: var(--radius-sm);
      padding: 0 var(--space-3);
      box-sizing: border-box;
    }
    .errTip {
      color: var(--color-error-text);
    }
  }
  .scopeLoadingWrap {
    height: calc(~'100% - 68px');
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
`;
const ITEMS = [
  { title: _l('上传文件'), key: 'renderUploadFile' },
  { title: _l('升级范围'), key: 'renderUpgradeScope' },
  { title: _l('开始导入') },
];

function Upgrade(props: any) {
  const { onClose = () => {}, info, onUpgrade, projectId } = props;
  const [
    { current, file, errTip, compareLoading, analyzeLoading, contrasts, batchCheckUpgradeLoading, url, upgradeId },
    setState,
  ] = useSetState<{
    current: number; contrasts: { apis?: any[] }; file: { name?: string; size?: number }; errTip: string | undefined;
    compareLoading: boolean; analyzeLoading?: boolean; batchCheckUpgradeLoading: boolean;
    url: string; upgradeId: string; password?: string; files?: unknown[];
  }>({
    current: 0,
    contrasts: {} as { apis?: any[] },
    file: {} as { name?: string; size?: number },
    errTip: _l('导入文件不在允许升级范围内'),
    compareLoading: false,
    batchCheckUpgradeLoading: false,
    url: '',
    upgradeId: '',
  });
  const uploaderWrap = useRef<any>(undefined);

  useEffect(() => {
    () => destroyUploadWrap();
  }, []);

  useEffect(() => {
    url && checkUpgrade();
  }, [url]);

  const destroyUploadWrap = () => {
    if (uploaderWrap.current && uploaderWrap.current.uploader) {
      uploaderWrap.current.uploader.destroy();
    }
  };

  //升级check
  const checkUpgrade = () => {
    setState({ compareLoading: true });
    AppManagementAjax.check(
      {
        fileName: file.name,
        id: info.id,
        projectId,
        url,
      },
      { isIntegration: true },
    )
      .then(res => {
        const { resultCode, contrasts = {}, id } = res;

        if (resultCode === 0) {
          setState({
            current: 1,
            compareLoading: false,
            analyzeLoading: false,
            errTip: '',
            contrasts,
            upgradeId: id,
          });
        } else {
          setState({
            password: '',
            compareLoading: false,
            analyzeLoading: false,
            contrasts: {},
            errTip: UPGRADE_ERRORMSG[resultCode],
          });
        }
      })
      .catch(() => {
        setState({ compareLoading: false, analyzeLoading: false });
      });
  };

  const onUploadComplete = (_up: any, file: any, response: any) => {
    const { key } = response;
    const fileInfo = { ...file, key };
    setState({
      file: fileInfo,
      url: md.global.FileStoreConfig.documentHost + '/' + fileInfo.key,
      errTip: '',
      analyzeLoading: false,
    });
  };

  const renderUploadFile = () => {
    return (
      <Fragment>
        <div className="textSecondary mBottom20">
          {_l('导入 API 配置文件，实现对当前 API 的快速升级，升级过程中不影响原有API正常使用。')}
          <Support text={_l('帮助')} type={3} href="https://help.mingdao.com/application/upgrade" />
        </div>
        <div className="uploadWrap flex">
          <Fragment>
            <img className="uploadImg" src={file.name ? importActiveImg : importDisabledImg}></img>
            {file.name ? (
              <Fragment>
                <div className="Font17">{file.name}</div>
                <div className="textSecondary mTop6">{_l('大小：%0', formatFileSize(file.size))}</div>
                {errTip && (
                  <div className="mTop15 errTip Font14">
                    <Icon icon="cancel" className="Font15 mRight6" />
                    <span>{_l(errTip)}</span>
                  </div>
                )}
              </Fragment>
            ) : (
              <div className="textDisabled">{_l('请选择.mdy格式的文件')}</div>
            )}
            {(analyzeLoading || compareLoading) && (
              <div className="flexRow mTop16">
                <div className="notificationIconWrap">
                  <Icon icon="loading_button" className="Font20 colorPrimary" />
                </div>
                <span className="textSecondary mLeft10">
                  {compareLoading ? _l('正在校验升级内容...') : _l('正在解析文件...')}
                </span>
              </div>
            )}
            {compareLoading && <div className="textTertiary Font14 mTop16">{_l('此步骤可能耗时较久，请耐心等待')}</div>}
          </Fragment>
          {!compareLoading && (
            <QiniuUpload
              ref={uploaderWrap}
              className="upgradeAppUpload mTop24"
              options={{
                filters: {
                  mime_types: [{ extensions: 'mdy' }],
                },
              }}
              onAdd={() => {
                setState({ errTip: '' });
              }}
              onBeforeUpload={(_up, file) => {
                !analyzeLoading && setState({ file: file, analyzeLoading: true });
              }}
              onUploaded={onUploadComplete}
              onError={(_up, err) => {
                setState({
                  file: {},
                  files: [],
                  url: '',
                  password: '',
                  errTip: err.uploadErrorMessage || _l('文件上传失败'),
                  analyzeLoading: false,
                });
              }}
            >
              {_.isEmpty(file) ? (
                <Button type="primary" radius className={cx({ Visibility: analyzeLoading })}>
                  {_l('上传文件')}
                </Button>
              ) : (
                <div className={cx('colorPrimary Hand', { Visibility: analyzeLoading })}>{_l('重新上传')}</div>
              )}
            </QiniuUpload>
          )}
        </div>
      </Fragment>
    );
  };

  const renderUpgradeScope = () => {
    return (
      <div className={cx('pBottom68', { h100: batchCheckUpgradeLoading })}>
        <div className="Font14 mBottom20">
          {_l('导入 API 配置文件，实现对当前 API 的快速升级，升级过程中不影响原有API正常使用。')}
        </div>
        {batchCheckUpgradeLoading ? (
          <div className="h100 scopeLoadingWrap">
            <LoadDiv size="middle" className="mBottom14" />
            <div className="textTertiary Font13 TxtCenter">{_l('数据正在加载中...')}</div>
          </div>
        ) : _.isEmpty(contrasts.apis) ? (
          ''
        ) : (
          <UpgradeItemWrap itemList={contrasts.apis || []} />
        )}
      </div>
    );
  };

  //导入
  const handleUpgrade = () => {
    AppManagementAjax.importApi(
      {
        packageId: info.id,
        id: upgradeId,
      },
      { isIntegration: true },
    );
    onUpgrade();
    onClose();
  };

  const renderFooter = () => {
    return (
      <div className="upgradeProcessFooter">
        <div className="actionContent">
          <Button type="primary" className="mLeft30" disabled={batchCheckUpgradeLoading} onClick={handleUpgrade}>
            {_l('开始导入')}
          </Button>
        </div>
      </div>
    );
  };

  const renderCon = () => {
    switch (current) {
      case 0:
        return renderUploadFile();
      default:
        return renderUpgradeScope();
    }
  };

  return (
    <FullScreenCurtain>
      <Wrap className="">
        <div className="headerCon flexRow alignItemsCenter pLeft30">
          <div className="flex">
            <Tooltip title={_l('返回上一步')} placement="bottom">
              <Icon icon="backspace" className="mRight8 Hand hoverColorPrimary Font18" onClick={() => onClose()} />
            </Tooltip>
            <span className="Font18 Bold mLeft10">{_l('导入升级')}</span>
          </div>
          <div className="textTertiary Font14 mRight24">
            <Support title={_l('帮助')} type={1} href="https://help.mingdao.com/application/upgrade" />
          </div>
        </div>
        <div className={cx('upgradeProcessContent')}>
          <Fragment>
            <Steps
              current={current}
              className="mBottom20"
              items={ITEMS.map(item => ({ key: item.title, title: item.title, disabled: true }))}
            />
          </Fragment>
          {renderCon()}
          {current !== 0 && renderFooter()}
        </div>
      </Wrap>
    </FullScreenCurtain>
  );
}

export default (props: any) => FunctionWrap(Upgrade, { ...props });
