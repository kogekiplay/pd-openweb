import { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, FunctionWrap } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement.js';
import { pathCompletion } from 'src/utils/platform/navigation/path';
import { addBehaviorLog } from 'src/utils/services/project';

const DialogCom = styled(Dialog)`
  .checkAdminDialog {
    .Button--primary {
      background: var(--color-background-secondary);
      color: var(--color-primary-text);
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
`;

interface AppAdminCheckProps {
  appId: string;
  appName?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
  onCancel?: (() => void) | undefined;
  callback?: (() => void) | undefined;
}

function CheckIsAppAdminCon(props: AppAdminCheckProps) {
  const { appId, appName, title, description, onCancel = () => {}, callback } = props;
  const [loading, setLoading] = useState(false);

  // 检测是否是应用管理员
  const checkAppAdminForUser = () => {
    setLoading(true);
    appManagementAjax.checkAppAdminForUser({ appId }).then(res => {
      if (res) {
        onCancel();
        if (_.isFunction(callback)) {
          callback();
          return;
        }

        addBehaviorLog('app', appId); // 浏览应用埋点
        window.open(pathCompletion(`/app/${appId}`), '_blank');
      } else {
        setLoading(false);
      }
    });
  };

  // 设为应用管理员
  const addRoleMemberForAppAdmin = () => {
    appManagementAjax
      .addRoleMemberForAppAdmin({
        appId,
      })
      .then(res => {
        onCancel();
        if (res) {
          if (_.isFunction(callback)) {
            callback();
            return;
          }

          addBehaviorLog('app', appId); // 浏览应用埋点
          window.open(pathCompletion(`/app/${appId}`), '_blank');
        }
      });
  };

  useEffect(() => {
    checkAppAdminForUser();
  }, []);

  return (
    <DialogCom
      visible
      className={cx({ checkAdminDialog: loading })}
      title={title || _l('管理应用“%0”', appName)}
      description={description || _l('如果你不是应用的管理员，需要将自己加为管理员以获得权限')}
      cancelText=""
      okText={loading ? _l('验证权限...') : _l('加为此应用管理员')}
      onOk={loading ? () => {} : addRoleMemberForAppAdmin}
      onCancel={onCancel}
    />
  );
}

export default (props: AppAdminCheckProps) => {
  FunctionWrap(CheckIsAppAdminCon, props);
};
