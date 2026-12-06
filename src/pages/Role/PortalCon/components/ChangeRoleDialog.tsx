import { useEffect, useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog, Dropdown } from 'ming-ui';
import { getTranslateInfo } from 'src/utils/app';

const ChangeRoleDialogWrap = styled.div`
  display: flex;
  & > span {
    line-height: 36px;
    margin-right: var(--space-4);
  }
  .topActDrop {
    flex-shrink: 0;
    min-width: 0;
  }
  .Dropdown--input {
    border-radius: var(--radius-sm);
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    display: flex;
    line-height: 36px;
    padding: 0 10px !important;
    .value {
      flex: 1;
      max-width: 100% !important;
    }
    .Dropdown--placeholder {
      flex: 1;
    }
    i {
      &::before {
        line-height: 36px;
      }
    }
  }
`;

interface RoleOption { roleId: string; name: string; isDefault?: boolean | undefined }
interface ChangeRoleDialogProps {
  appId?: string | undefined;
  setChangeRoleDialog: (visible: boolean) => void;
  changeRoleDialog: boolean;
  roleList?: RoleOption[] | undefined;
  title?: string | undefined;
  onOk: (roleId: string) => void;
}

export default function ChangeRoleDialog(props: ChangeRoleDialogProps) {
  const { appId, setChangeRoleDialog, changeRoleDialog, roleList = [], title } = props;
  const [roleId, setRoleId] = useState<string | undefined>('');
  useEffect(() => {
    setRoleId((roleList.find(o => o.isDefault) || ({} as Partial<RoleOption>)).roleId);
  }, [roleList]);
  return (
    <Dialog
      title={title || _l('选择角色')}
      okText={_l('确认')}
      cancelText={_l('取消')}
      className="changeRoleDialog"
      headerClass="changeRoleDialogTitle"
      bodyClass="changeRoleDialogCon"
      onCancel={() => {
        setChangeRoleDialog(false);
      }}
      onOk={() => {
        if (!roleId) {
          alert(_l('请选择角色'), 3);
          return;
        }

        props.onOk(roleId);
        setChangeRoleDialog(false);
      }}
      visible={changeRoleDialog}
      updateTrigger="fasle"
    >
      <ChangeRoleDialogWrap>
        <span className="">{_l('角色')}</span>
        <Dropdown
          isAppendToBody
          placeholder={_l('请选择角色')}
          data={roleList.map(o => {
            return { ...o, value: o.roleId, text: getTranslateInfo(appId!, null, o.roleId).name || o.name };
          })}
          value={roleId}
          className={cx('flex InlineBlock topActDrop mLeft16')}
          onChange={newValue => {
            setRoleId(newValue);
          }}
        />
      </ChangeRoleDialogWrap>
    </Dialog>
  );
}
