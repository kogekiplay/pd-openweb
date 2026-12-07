import React from 'react';
import cx from 'classnames';
import copy from 'copy-to-clipboard';
import { Dialog, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { ICON_ROLE_TYPE, sysRoleType } from 'src/pages/Role/config.js';
import DropOption from 'src/pages/Role/PortalCon/components/DropOption';
import { APP_ROLE_TYPE } from 'src/pages/worksheet/constants/enum';
import { navigateTo } from 'src/router/navigateTo';
import { getTranslateInfo } from 'src/utils/app';

type RoleOptionProps = {
  setQuickTag: (patch: { roleId: string; tab: 'user' | 'roleSet' }) => void;
  onChange: (patch: { roleId: string }) => void;
  exitRole: (roleId: string) => void;
  delDialog: (role: ApiPayload) => void;
  roleList: Array<{ roleId: string } & Record<string, ApiPayload>>;
};

export default class ItemCon extends React.Component<any, any> {
  override render() {
    const {
      setRoleId,
      SetAppRolePagingModel,
      setSelectedIds,
      isOwner,
      appId,
      canEditApp,
      selectDebugRole = [],
    } = this.props;
    const { data, roleId } = this.props;
    const isSystemRole = sysRoleType.includes(data.roleType);

    const optList = [];

    //离开自己所在的角色
    if (data.isMyRole && !(isOwner && data.roleType === APP_ROLE_TYPE.ADMIN_ROLE) && !selectDebugRole.length) {
      //拥有者不能离开管理员角色
      optList.push({ value: 0, text: _l('离开') });
    }

    //编辑自己有权限的自定义角色
    if (canEditApp) {
      optList.push({
        value: 1,
        text: isSystemRole ? _l('查看角色') : _l('编辑角色'),
        showLine: !isSystemRole && data.isMyRole,
      });
      if (data.roleId) {
        optList.push({ value: 'copyId', text: _l('复制 ID') });
      }
      if (!isSystemRole) {
        optList.push({ value: 2, type: 'err', text: _l('删除') });
      }
    }

    return (
      <li
        className={cx('flexRow alignItemsCenter navRoleLi', {
          cur: roleId === data.roleId,
          Relative: roleId !== data.roleId,
        })}
        onClick={() => {
          (this.props as RoleOptionProps).setQuickTag({ roleId: data.roleId, tab: 'user' });
          (this.props as RoleOptionProps).onChange({
            roleId: data.roleId,
          });
          navigateTo(`/app/${appId}/role`);
          setRoleId(data.roleId);
          SetAppRolePagingModel(null);
          setSelectedIds([]);
        }}
      >
        <span
          className="flex flexRow alignItemsCenter TxtMiddle Font14 overflow_ellipsis breakAll InlineBlock"
          title={data.name}
        >
          {roleId !== data.roleId && data.isMyRole && <span className="isMyRole mRight3 InlineBlock TxtMiddle" />}
          {ICON_ROLE_TYPE[data.roleType] && <Icon icon={ICON_ROLE_TYPE[data.roleType]} className="Font16 mRight6" />}
          {getTranslateInfo(appId, null, data.roleId).name || data.name}
        </span>

        {optList.length > 0 ? (
          <div className="optionNs Relative">
            <DropOption
              dataList={optList}
              showHeader={() => {
                if (!data.isMyRole || isSystemRole) {
                  return null;
                }

                return (
                  <div className="textSecondary Font12" style={{ padding: '6px var(--space-4)' }}>
                    {_l('我所在的角色')}
                  </div>
                );
              }}
              onAction={async it => {
                if (it.value === 0) {
                  Dialog.confirm({
                    title: <span className="Red">{_l('你确认离开此角色吗？')}</span>,
                    buttonType: 'danger',
                    description: _l('离开所有角色后你将不能访问此应用'),
                    onOk: () => {
                      (this.props as RoleOptionProps).exitRole(data.roleId);
                    },
                  });
                } else if (it.value === 1) {
                  (this.props as RoleOptionProps).setQuickTag({ roleId: data.roleId, tab: 'roleSet' });
                } else if (it.value === 'copyId') {
                  const copied = await copy(data.roleId).catch(() => false);
                  alert(copied ? _l('复制成功') : _l('复制失败'), copied ? 1 : 2);
                } else if (it.value === 2) {
                  (this.props as RoleOptionProps).delDialog(
                    (this.props as RoleOptionProps).roleList.find(it => it.roleId === data.roleId),
                  );
                }
              }}
            />
            {data.totalCount > 0 && <span className="num">{data.totalCount}</span>}
          </div>
        ) : (
          data.totalCount > 0 && <span className="num">{data.totalCount}</span>
        )}
        {!!data.description && (
          <Tooltip title={getTranslateInfo(appId, null, data.roleId).description || data.description}>
            <Icon icon="info_outline" className="Font16 textTertiary mLeft7" />
          </Tooltip>
        )}
      </li>
    );
  }
}
