import { Fragment, useEffect, useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Checkbox, Dialog, LoadDiv, Support, SvgIcon } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';

const CreateBackupCon = styled.div`
  font-size: var(--font-sm);
  line-height: 17px;
  &.emptyWrap {
    height: 216px;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .warning {
    background: var(--color-warning-bg);
    height: 32px;
    line-height: 32px;
    color: var(--color-warning-text);
    .icon {
      color: var(--color-warning);
    }
  }
  .limitNum {
    color: var(--color-error-text);
  }
  .FontW {
    font-weight: 600;
  }
  .appIcon {
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
    width: 36px;
    height: 36px;
    border-radius: var(--radius-sm);
    > div,
    > div > div {
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
  }
`;

const Footer = styled.div`
  font-size: var(--font-md);
  line-height: 36px;
  min-height: 36px;
  span {
    font-size: var(--font-md);
    line-height: 36px;
    min-height: 36px;
    display: inline-block;
    box-sizing: border-box;
    text-shadow: none;
    border: none;
    outline: none;
    border-radius: var(--radius-sm);
    color: var(--color-white);
    vertical-align: middle;
    cursor: pointer;
    width: 92px;
    text-align: center;
    &:focus-visible {
      outline: 2px solid var(--color-primary-focus-outer);
      outline-offset: 2px;
    }
  }
  .cancelBtn {
    color: var(--color-text-tertiary);
  }
  .cancelBtn:hover {
    color: var(--color-primary-text);
  }
  .disabledConfirmBtn {
    color: var(--color-text-disabled);
    background: var(--color-background-disabled);
  }
  .confirmBtn {
    color: var(--color-on-primary);
    background: var(--color-primary-solid);
    cursor: pointer;
  }
  .confirmBtn:hover {
    background-color: var(--color-primary-dark);
  }
  .disabledBtn {
    cursor: not-allowed;
    background-color: var(--color-background-disabled);
    color: var(--color-text-disabled);
    &:hover {
      background-color: var(--color-background-disabled);
    }
  }
`;

type CreateBackupProps = {
  appId: string;
  projectId: string;
  appName: string;
  data?: { iconColor?: string | undefined; iconUrl?: string | undefined } | undefined;
  validLimit?: number | undefined;
  getList?: (() => void) | undefined;
  closeDialog: () => void;
  openManageBackupDrawer: () => void;
};

export default function CreateBackupModal(props: CreateBackupProps) {
  const { appId, projectId, appName, data = {}, getList = () => {} } = props;
  const [validLimit, setValidLimit] = useState(0);
  const [currentValid, setCurrentValid] = useState(0);
  const [countLoading, setCountLoading] = useState(true);
  const [containData, setContainData] = useState(false);
  const [countInfo, setCountInfo] = useState<{ appItemTotal?: number | undefined; rowTotal?: number | undefined }>({});

  useEffect(() => {
    if (!appId) return;
    getBackupCount();
    getAppSupportInfo();
  }, [appId]);

  const getBackupCount = () => {
    appManagementAjax.getValidBackupFileInfo({ appId, projectId }).then(res => {
      setCountLoading(false);
      setValidLimit(res.validLimit);
      setCurrentValid(res.currentValid);
    });
  };

  const getAppSupportInfo = () => {
    appManagementAjax.getAppSupportInfo({ appId }).then(res => {
      setCountInfo(res);
    });
  };

  const onOk = () => {
    if (!countInfo.appItemTotal) return;

    if (validLimit !== -1 && currentValid >= validLimit) {
      alert(
        window.platformENV.isHap
          ? _l('备份文件已达上限，升级旗舰版可以无限备份')
          : _l('备份文件已达上限，升级至付费版可以无限备份'),
        3,
      );
      props.closeDialog();
      props.openManageBackupDrawer();
      return;
    }

    appManagementAjax
      .backup({
        appId,
        containData,
      })
      .then(res => {
        if (res === 1) {
          getList();
        } else if (res === 2) {
          alert(
            window.platformENV.isHap
              ? _l('备份文件已达上限，升级旗舰版可以无限备份')
              : _l('备份文件已达上限，升级至付费版可以无限备份'),
            3,
          );
        }
      });

    props.closeDialog();
  };

  return (
    <Dialog
      title={_l('备份')}
      visible={true}
      width={580}
      onCancel={() => props.closeDialog()}
      className="createIndexDialog"
      overlayClosable={false}
      okText={_l('备份')}
      footer={
        <Footer className="flexRow">
          <div className="textTertiary flex TxtLeft Font13">
            {validLimit !== -1 ? _l('已备份:%0', `${currentValid}/${validLimit}`) : ''}
          </div>
          <span className="cancelBtn" onClick={props.closeDialog}>
            {_l('取消')}
          </span>
          <span className={cx('confirmBtn', { disabledBtn: !countInfo.appItemTotal })} {...{ type: "primary" }} onClick={onOk}>
            {_l('确认')}
          </span>
        </Footer>
      }
    >
      {countLoading ? (
        <CreateBackupCon className="emptyWrap">
          <LoadDiv />
        </CreateBackupCon>
      ) : (
        <CreateBackupCon>
          <div className="Font12 textTertiary mBottom12">{_l('正在备份应用：')}</div>
          <div className="flexRow mBottom30">
            <div className="appIcon mRight12" style={{ background: data.iconColor }}>
              <SvgIcon url={data.iconUrl} fill="var(--color-white)" size={24} />
            </div>
            <div>
              <div className="bold Font16 textPrimary">{appName}</div>
              <div className="textTertiary Font12 mTop3">{_l('共有 %0 个应用项', countInfo.appItemTotal)}</div>
            </div>
          </div>
          {((!window.platformENV.isOverseas && !window.platformENV.isLocal) ||
            md.global.SysSettings.enableBackupWorksheetData) && (
            <Fragment>
              <div className="flexRow alignItemsCenter">
                <Checkbox
                  text={_l('同时备份数据')}
                  checked={containData}
                  onClick={(checked: boolean) => {
                    setContainData(!checked);
                  }}
                />
              </div>

              <div className="Font12 textTertiary pLeft24">{_l('预计共有 %0 行记录', countInfo.rowTotal)}</div>
            </Fragment>
          )}

          {validLimit === -1 ? (
            <Fragment>
              <div className="mTop50"> - {_l('不限制备份文件个数')}</div>
              <div>
                {'-' + ' '}
                {window.platformENV.isOverseas || window.platformENV.isLocal
                  ? _l('每个备份文件仅保留%0天有效期，超过%0天的会自动删除', md.global.SysSettings.appBackupRecycleDays)
                  : _l('备份文件一年有效，占用应用附件存储量')}
                <Support text={_l('帮助')} type={3} href="https://help.mingdao.com/application/backup-restore" />
              </div>
            </Fragment>
          ) : (
            <Fragment>
              <div className="mTop50"> - {_l('每个应用最多可备份10个文件')}</div>
              <div>
                - {_l('每个备份文件仅保留60天有效期，超过60天的会自动删除')}
                <Support text={_l('帮助')} type={3} href="https://help.mingdao.com/application/backup-restore" />
              </div>
            </Fragment>
          )}
        </CreateBackupCon>
      )}
    </Dialog>
  );
}
