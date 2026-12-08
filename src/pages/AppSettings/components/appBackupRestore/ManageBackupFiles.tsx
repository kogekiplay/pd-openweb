import { useEffect, useState } from 'react';
import { Drawer } from 'antd';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, UpgradeIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import appManagementAjax from 'src/api/appManagement';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { isAppSandboxInProduction } from 'src/utils/domain/app/sandbox';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import AppSettingHeader from '../AppSettingHeader';
import ActionLogs from './components/ActionLogs';
import BackupFiles from './components/BackupFiles';
import backupFromFiles from './components/BackupFromFiles';
import RegularBackup from './components/RegularBackup';
import CreateAppBackupDialog from './CreateAppBackupDialog';
import { cycleWeekText } from './enum';
import './less/manageBackupFiles.less';

const DrawerWrap = styled(Drawer)`
  .ant-drawer-content-wrapper {
    width: 500px !important;
  }
  /* antd 5 删掉了 .ant-drawer-wrapper-body 这一层，这里去掉它。
     antd 4 的 .ant-drawer-wrapper-body 本来也只有 display/flex-direction/宽高，
     没有 padding，所以这条 padding:0 对它一直是空操作，删掉不改变任何渲染。
     删完只剩 .ant-drawer-body，与下面那条合并。 */
  .ant-drawer-body {
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
`;
const Refresh = styled.span`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  text-align: center;
  color: var(--color-text-tertiary);
  padding-top: 3px;
  box-sizing: border-box;
  margin-right: 30px;
  margin-left: 10px;
  cursor: pointer;
  &:hover {
    background-color: var(--color-background-hover);
    color: var(--color-primary-text);
  }
`;
const ActionWrap = styled.div`
  .act {
    display: flex;
    align-items: center;
    font-size: var(--font-md);
    color: var(--color-text-secondary);
    cursor: pointer;
    .icon {
      color: var(--color-text-tertiary);
      font-size: var(--font-xl);
    }
    &:hover {
      color: var(--color-primary-text);
      .icon {
        color: var(--color-primary);
      }
    }
  }
`;

export default function ManageBackupFiles(props: any) {
  const { appId, projectId, appName, permissionType, data } = props;
  const readonly = isAppSandboxInProduction(props.sandboxStatus);
  const [validLimit, setValidLimit] = useState(0);
  const [currentValid, setCurrentValid] = useState(0);
  const [createBackupVisible, setCreateBackUpVisible] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [countLoading, setCountLoading] = useState(true);
  const [backupInfo, setBackupInfo] = useState<{ isLoading: boolean; fileList: any[]; pageIndex: number; total?: number | undefined }>({ isLoading: false, fileList: [], pageIndex: 1 });
  const [backupTask, setBackupTask] = useState<{ status?: number | undefined }>({});
  const [popupVisible, setPopupVisible] = useState(false);
  const [backupTaskText, setBackupTaskText] = useState<string | undefined>();
  const { isLoading, fileList } = backupInfo;
  const featureType = getFeatureStatus(projectId, VersionProductType.regularBackup);

  const getList = ({ pageIndex = 1, ...rest }: { pageIndex?: number; orderType?: number } = {}) => {
    if (isLoading) return;
    setBackupInfo({ ...backupInfo, isLoading: true });
    appManagementAjax
      .pageGetBackupRestoreOperationLog({
        pageIndex: pageIndex,
        pageSize: 50,
        projectId,
        appId,
        isBackup: true,
        orderType: rest.orderType || 0,
        ...rest,
      })
      .then(({ list = [], total }) => {
        let temp = pageIndex === 1 ? list : fileList.concat(list);
        setBackupInfo({
          isLoading: false,
          fileList: temp,
          pageIndex,
          total,
        });
      });
  };

  const getBackupCount = () => {
    appManagementAjax
      .getValidBackupFileInfo({ appId, projectId })
      .then(res => {
        setValidLimit(res.validLimit);
        setCurrentValid(res.currentValid);
        setCountLoading(false);
      })
      .catch(() => {
        setCountLoading(false);
      });
  };

  // 获取备份定时任务
  const getBackupTask = () => {
    appManagementAjax.getBackupTask({ appId }).then(res => {
      const data = res.status === 1 ? res : { status: 0 };
      setBackupTask(data);
      handleUpdateBackupTxt(data);
    });
  };

  // 编辑备份定时任务
  const editBackupTaskInfo = (params: import('react').ComponentProps<typeof RegularBackup>['backupTask'] = {}) => {
    appManagementAjax
      .editBackupTaskInfo({
        appId,
        cycleType: params.cycleType,
        cycleValue: params.cycleValue || 1,
        datum: params.datum,
        status: params.status,
      })
      .then(res => {
        if (res) {
          const newData = params.status === 1 ? { ...backupTask, ...params } : { status: 0 };
          setBackupTask(newData);
          handleUpdateBackupTxt(newData);

          const alertText =
            backupTask.status === 1 && params.status === 1
              ? _l('定期备份已更新')
              : params.status === 1
                ? _l('定期备份已开启')
                : params.status === 0
                  ? _l('定期备份已关闭')
                  : '';

          alert(alertText);
        } else {
          alert(_l('定期备份失败'));
        }
      });
  };

  const handleUpdateBackupTxt = (data: { status?: number | undefined; cycleType?: number | undefined; cycleValue?: number | undefined } = {}) => {
    if (data.status === 0) {
      setBackupTaskText('');
      return;
    }

    let text = '';

    switch (data.cycleType) {
      case 1:
        // 每天
        text = _l('每天');
        break;
      case 2:
        // 每周
        text = cycleWeekText[data.cycleValue!] || _l('每周一');
        break;
      case 3:
        // 每月
        text = _l(`每月%0日`, data.cycleValue);
        break;
      default:
    }

    setBackupTaskText(text);
  };

  useEffect(() => {
    if (!appId) return;
    getList();
    getBackupCount();
    getBackupTask();
  }, [appId]);

  return (
    <div className="manageBackupFilesWrap flexColumn">
      <AppSettingHeader
        title={_l('备份与还原')}
        addBtnName={_l('备份')}
        description={
          countLoading
            ? ''
            : validLimit === -1
              ? _l('支持仅备份应用或者备份应用和数据，备份后的文件可以下载保存')
              : _l('每个应用最多创建10个备份文件，每个文件仅保留60天有效期。')
        }
        link="https://help.mingdao.com/application/backup-restore"
        extraTitleElement={
          <Refresh
            onClick={() => {
              setBackupInfo({ ...backupInfo, pageIndex: 1 });
              getList({ pageIndex: 1, orderType: 0 });
            }}
          >
            <Icon icon="refresh1" className="Font18" />
          </Refresh>
        }
        extraElement={
          <ActionWrap className="flexRow alignItemsCenter">
            {featureType && !_.isEmpty(backupTask) && (
              <div className="mRight16">
                <Trigger
                  action={['click']}
                  popupVisible={popupVisible}
                  popup={
                    <RegularBackup
                      appId={appId}
                      backupTask={backupTask}
                      popupVisible={popupVisible}
                      editBackupTaskInfo={editBackupTaskInfo}
                      updatePopupVisibleChange={visible => setPopupVisible(visible)}
                    />
                  }
                  popupAlign={{
                    points: ['tr', 'br'],
                    offset: [0, 10],
                    overflow: { adjustX: true, adjustY: true },
                  }}
                >
                  <span
                    className="mLeft5 Hand colorPrimary"
                    onClick={() => {
                      if (featureType === '2') {
                        buriedUpgradeVersionDialog(projectId, VersionProductType.regularBackup);
                        return;
                      }

                      setPopupVisible(true);
                    }}
                  >
                    {backupTaskText ? _l('定期备份') + '（' + backupTaskText + '）' : _l('设置定期备份')}
                  </span>
                </Trigger>
                {backupTask.status === 1 && (
                  <Tooltip title={_l('凌晨时段自动执行备份')}>
                    <Icon icon="info_outline" className="textTertiary Font16 Hand" />
                  </Tooltip>
                )}
                {featureType === '2' && <UpgradeIcon />}
              </div>
            )}
            <div
              className={readonly ? 'Hidden' : 'act mRight16'}
              onClick={() => {
                backupFromFiles({ appId, projectId, validLimit, getBackupCount });
              }}
            >
              <Icon icon="upload_file" className="mRight5" />
              <span>{_l('从文件还原')}</span>
            </div>
            <div className="act" onClick={() => setShowLog(true)}>
              <Icon icon="wysiwyg" className="mRight5" />
              <span>{_l('日志')}</span>
            </div>
          </ActionWrap>
        }
        handleAdd={() => setCreateBackUpVisible(true)}
      />

      <BackupFiles
        readonly={readonly}
        backupInfo={backupInfo}
        permissionType={permissionType}
        projectId={projectId}
        appId={appId}
        appName={appName}
        data={data}
        validLimit={validLimit}
        currentValid={currentValid}
        getList={getList}
        getBackupCount={getBackupCount}
        handleCreateBackup={() => setCreateBackUpVisible(true)}
      />

      {createBackupVisible && (
        <CreateAppBackupDialog
          projectId={projectId}
          appId={appId}
          appName={appName}
          data={data}
          validLimit={validLimit}
          openManageBackupDrawer={() => setCreateBackUpVisible(true)}
          closeDialog={() => setCreateBackUpVisible(false)}
          getList={getList}
        />
      )}

      {/* 这里原来还有一段 {showBackupFromFiles && <BackupFromFiles … />}。
          它是从声明式改成命令式弹窗之后遗留的残骸：BackupFromFiles 这个标识符
          在本文件里【从来没有定义过】（第 15 行 import 进来的是小写的
          backupFromFiles，而且那是个函数 —— 见其 export default props =>
          FunctionWrap(BackupFromFilesCom, {...props})，由第 270 行「从文件还原」
          按钮直接调用）。所以那段 JSX 一旦渲染就是 ReferenceError。
          之所以线上没炸，是因为 showBackupFromFiles 恒为 false：初值 false，
          唯一的 setter 调用就在那段死代码自己内部、且传的是 false。
          tsc 门禁把它报成 TS2552 Cannot find name 'BackupFromFiles'。连同
          useState 一起删掉，命令式那条路径不受影响。 */}

      {showLog && (
        <DrawerWrap
          title={_l('操作日志')}
          onClose={() => setShowLog(false)}
          open={showLog}
          styles={{ header: { display: 'none' } }}
        >
          <ActionLogs projectId={projectId} appId={appId} onClose={() => setShowLog(false)} />
        </DrawerWrap>
      )}
    </div>
  );
}
