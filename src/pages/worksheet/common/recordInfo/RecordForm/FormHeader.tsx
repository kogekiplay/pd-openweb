import { useLayoutEffect, useRef } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon, UserHead, UserName } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { RECORD_INFO_FROM } from 'worksheet/constants/enum';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { getTranslateInfo } from 'src/utils/app';
import { pathCompletion } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { dateConvertToUserZone } from 'src/utils/project';
import { updateRecordOwner } from '../crtl';

type RecordAccount = { accountId?: string; avatar?: string; fullname?: string };
type FormHeaderProps = {
  recordbase: { worksheetId: string; recordId: string; recordTitle?: React.ReactNode; isSmall?: boolean; editLockedUser?: RecordAccount };
  recordinfo: {
    allowEdit?: boolean;
    projectId?: string;
    ownerAccount?: RecordAccount;
    worksheetName?: string;
    createTime?: string;
    updateTime?: string;
    createAccount?: RecordAccount;
    editAccount?: RecordAccount;
    formData: FormControl[];
    appId: string;
    entityName?: string;
    isLock?: boolean;
  };
  view?: { controls?: string[] } | undefined;
  updateRecordDialogOwner: (account: unknown, record: unknown) => void;
  sheetSwitchPermit?: Parameters<typeof isOpenPermit>[1];
  viewId?: string | undefined;
  maskinfo?: { maskPermissions?: Record<string, boolean>; handleUnMask?: () => void } | undefined;
  from?: number | undefined;
  isLock?: boolean | undefined;
  isRecordLock?: boolean | undefined;
  hideFormHeader?: boolean | undefined;
};

export default function FormHeader(props: FormHeaderProps) {
  const {
    isLock,
    hideFormHeader,
    recordbase,
    recordinfo,
    view = {},
    updateRecordDialogOwner,
    sheetSwitchPermit = {},
    viewId,
    maskinfo = {},
    from,
    isRecordLock,
  } = props;
  const { worksheetId, recordId, recordTitle, isSmall, editLockedUser } = recordbase;
  const {
    allowEdit,
    projectId,
    ownerAccount = {},
    worksheetName,
    createTime,
    updateTime,
    createAccount = {},
    editAccount = {},
    formData,
    appId,
    entityName,
  } = recordinfo;
  const isPublicShare =
    _.get(window, 'shareState.isPublicRecord') ||
    _.get(window, 'shareState.isPublicView') ||
    _.get(window, 'shareState.isPublicPage');
  const { maskPermissions, handleUnMask } = maskinfo;
  const ownerRef = useRef<HTMLSpanElement>(null);
  const ownerControl = _.find(formData, c => c.controlId === 'ownerid');
  const showOwner =
    ownerControl &&
    !_.isEmpty(ownerAccount) &&
    !_.find(view.controls, controlId => controlId === 'ownerid') &&
    (controlState(ownerControl).visible || ownerControl.controlId === 'ownerid');
  const ownerEditable = Boolean(
    showOwner &&
    !hideFormHeader &&
    !isPublicShare &&
    allowEdit &&
    controlState(ownerControl).editable &&
    !isLock &&
    !isRecordLock &&
    !recordinfo.isLock &&
    from !== RECORD_INFO_FROM.DRAFT &&
    !window.isPublicApp &&
    !editLockedUser,
  );
  const ownerContext = {
    ownerEditable,
    appId,
    projectId,
    ownerAccountId: ownerAccount.accountId,
    entityName,
    updateRecordDialogOwner,
  };
  const currentOwner = useRef(ownerContext);
  const ownerIntent = useRef<object | null>(null);

  useLayoutEffect(() => {
    currentOwner.current = ownerContext;
  });
  useLayoutEffect(() => () => {
    ownerIntent.current = null;
  }, [worksheetId, recordId, ownerEditable]);

  const openOwnerPicker = async () => {
    const target = ownerRef.current;
    if (!ownerEditable || !target?.isConnected || ownerIntent.current) return;
    const intent = {};
    ownerIntent.current = intent;
    const canSelect = () =>
      currentOwner.current.ownerEditable && ownerRef.current === target && target.isConnected && !window.isPublicApp;
    const stillCurrent = () => ownerIntent.current === intent && canSelect();
    try {
      const { handleChangeOwner } = await import(/* webpackChunkName: "owner-panel" */ '../changeOwner');
      if (!stillCurrent()) return;
      const { appId, projectId, ownerAccountId } = currentOwner.current;
      let submitted = false;
      handleChangeOwner({
        recordId,
        appId,
        ...(ownerAccountId === undefined ? {} : { ownerAccountId }),
        ...(projectId === undefined ? {} : { projectId }),
        target,
        changeOwner: async (_users, accountId) => {
          if (submitted || !canSelect()) return;
          submitted = true;
          try {
            const { account, record } = await updateRecordOwner({
              worksheetId,
              recordId,
              accountId: accountId === 'user-self' ? _.get(md, ['global', 'Account', 'accountId']) : accountId,
            });
            if (ownerRef.current === target && target.isConnected) {
              currentOwner.current.updateRecordDialogOwner(account, record);
            }
            alert(_l('修改成功'));
          } catch (thrown) {
            const err = thrown as ApiRejection;
            if (err && err.resultCode === 72) {
              alert(_l('%0已锁定，修改失败', currentOwner.current.entityName), 3);
              return;
            }
            console.log(err);
            alert(_l('修改失败'), 2);
          }
        },
      });
    } catch {
      if (stillCurrent()) alert(_l('加载失败，请重试'), 2);
    } finally {
      if (ownerIntent.current === intent) ownerIntent.current = null;
    }
  };

  let isOpenLogs = true;

  if (!isOpenPermit(permitList.recordLogSwitch, sheetSwitchPermit as Parameters<typeof isOpenPermit>[1], viewId)) {
    isOpenLogs = false;
  }

  return (
    <div className={cx('recordInfoFormHeader textTertiary', { isSmall })}>
      {!isPublicShare && !hideFormHeader && (
        <div className="worksheetNameCon mTop12">
          {!(window.isPublicApp || md.global.Account.isPortal) ? (
            <a
              className="worksheetName textTertiary InlineBlock"
              target="_blank"
              href={pathCompletion(`/worksheet/${worksheetId}`)}
            >
              {getTranslateInfo(appId, null, worksheetId).name || worksheetName}
            </a>
          ) : (
            <span className="worksheetName textTertiary InlineBlock">
              {getTranslateInfo(appId, null, worksheetId).name || worksheetName}
            </span>
          )}
          <div className="right">
            {createTime && isOpenLogs && (
              <span className="lastLog InlineBlock Font12 textTertiary">
                {createTimeSpan(dateConvertToUserZone(createTime === updateTime ? createTime : updateTime))}
                &nbsp;
                <span
                  className="userName ellipsis"
                  title={createTime === updateTime ? createAccount.fullname : editAccount.fullname}
                >
                  {createTime === updateTime ? createAccount.fullname : editAccount.fullname}
                </span>
                <span className="mRight3">{createTime === updateTime ? _l('创建') : _l('更新了')}</span>
              </span>
            )}
            {showOwner && (
              <span className={cx('owner Font12 textTertiary', { noBorder: !isOpenLogs })}>
                {_l('拥有者')}：
                <span
                  className={cx('ownerBlock', { disabled: !ownerEditable, Hand: ownerEditable })}
                  ref={ownerRef}
                  key={JSON.stringify([worksheetId, recordId])}
                  onClick={openOwnerPicker}
                >
                  <span className="InlineBlock">
                    <UserHead
                      className="cursorDefault"
                      size={24}
                      user={{
                        accountId: ownerAccount.accountId,
                        userHead: ownerAccount.avatar,
                      }}
                      appId={appId}
                      projectId={projectId}
                      headClick={() => {}}
                    />
                  </span>
                  <span className="textPrimary mLeft4">{ownerAccount.fullname}</span>
                  <Icon icon="arrow-down" className="Hand Font12 textSecondary mLeft4" />
                </span>
              </span>
            )}
          </div>
        </div>
      )}
      <div className="recordTitle flex">
        <span className={cx({ maskHoverTheme: maskPermissions })}>
          {recordTitle}
          {maskPermissions && (
            <Icon
              icon="eye_off"
              className="Hand Font20 textDisabled mLeft4"
              style={{ verticalAlign: 'middle' }}
              onClick={e => {
                if (!maskPermissions) return;
                e.stopPropagation();
                if (_.isFunction(handleUnMask)) {
                  handleUnMask();
                }
              }}
            />
          )}
        </span>
      </div>

      {editLockedUser && (
        <div className="lockedUserInfo">
          <div className="lineTag" />
          <Tooltip title={_l('当前记录不允许多人同时编辑。请稍后重试')} placement="bottom">
            <Icon icon="workflow_write" className="Font16 colorPrimary mLeft5 mRight5" />
          </Tooltip>
          <UserName
            user={{ userName: editLockedUser.fullname, accountId: editLockedUser.accountId }}
            projectId={projectId}
            appId={appId}
            className="userName"
          />
          <div className="mLeft5 textSecondary">{_l('编辑中···')}</div>
        </div>
      )}
    </div>
  );
}

FormHeader.propTypes = {
  recordbase: PropTypes.shape({}),
  recordinfo: PropTypes.shape({}),
  view: PropTypes.shape({}),
  updateRecordDialogOwner: PropTypes.func,
};
