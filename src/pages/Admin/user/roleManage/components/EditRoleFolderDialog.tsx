import { useState } from 'react';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import organizeAjax from 'src/api/organize.js';

const Wrap = styled.div`
  .roleFolderName {
    border: 1px solid var(--color-border-tertiary);
    border-radius: var(--radius-sm);
    padding: 0 5px;
    height: 36px;
    line-height: 36px;
  }
`;

interface EditRoleFolderProps {
  visible: boolean;
  info: { name?: string | undefined; id?: string | undefined };
  projectId: string;
  refresh: () => void;
  onClose: () => void;
}

function EditRoleFolderDialog(props: EditRoleFolderProps) {
  const { visible, info, projectId, refresh, onClose } = props;

  const [name, setName] = useState(info.name || undefined);

  const onOk = () => {
    if (!name || !name.trim()) {
      alert(_l('请输入名称'), 3);
      return;
    }

    organizeAjax
      .upsertOrgRoleGroup({
        projectId,
        orgRoleGroupId: info.id,
        orgRoleGroupName: name,
      })
      .then(res => {
        switch (res) {
          case 0:
            alert(_l('添加失败'), 2);
            break;
          case 1:
            alert(_l('添加成功'));
            break;
          case 2:
            alert(_l('名称已存在'), 3);
            break;
          case 3:
            alert(_l('最多可添加50个分组'), 2);
            break;
        }

        res !== 2 && onClose();
        res === 1 && refresh();
      });
  };

  return (
    <Dialog
      visible={visible}
      title={info.id ? _l('编辑角色组') : _l('添加角色组')}
      okText={info.id ? _l('保存') : _l('添加')}
      onCancel={onClose}
      onOk={onOk}
    >
      <Wrap>
        <div className="Font14 mBottom13 mTop20">{_l('名称')}</div>
        <input
          name="editRoleFolderDialog"
          autoComplete="off"
          type="text"
          value={name}
          {...({ maxlength: "64" } as { maxlength: string; maxLength?: number })}
          autoFocus
          className="roleFolderName TxtBottom w100"
          onChange={e => setName(e.target.value || '')}
        />
      </Wrap>
    </Dialog>
  );
}

export default EditRoleFolderDialog;
