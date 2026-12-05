import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Input } from 'antd';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';

const EditInputCon = styled.div`
  display: flex;
  overflow: hidden;
  .backupFileName {
    display: inline-block;
    font-weight: 600;
  }
  .input {
    border: none;
    border-bottom: 2px solid var(--color-primary);
    padding: var(--space-1) 0;
  }
  .ant-input:focus,
  .ant-input-focused {
    box-shadow: unset;
  }
  .editIcon {
    display: inline-block;
    &.hidden {
      display: none !important;
    }
  }
`;

type BackupFile = { id?: string | undefined; backupFileName?: string | undefined };
type BackupEditProps = {
  actCurrentFileInfo?: BackupFile;
  projectId: string;
  appId: string;
  updateFileList: (file: BackupFile) => void;
};
type RenameQueue = { savedName: string; tail?: Promise<void> };
const renameQueues = new Map<string, RenameQueue>();

export default function EditInput(props: BackupEditProps) {
  const { actCurrentFileInfo = {}, projectId, appId } = props;
  const { id, backupFileName = '' } = actCurrentFileInfo;
  const key = JSON.stringify([projectId, appId, id]);
  const [canEdit, setCanEdit] = useState(false);
  const [value, setValue] = useState(backupFileName);
  const current = useRef<{ key: string; props: BackupEditProps } | null>(null);
  const editVersion = useRef(0);
  const editing = useRef(false);

  useLayoutEffect(() => {
    current.current = { key, props };
    return () => {
      current.current = null;
    };
  }, [key, props]);

  useLayoutEffect(() => {
    if (!editing.current && !renameQueues.has(key)) setValue(backupFileName);
  }, [key, backupFileName]);

  const submit = () => {
    $('.editIcon').removeClass('hidden');
    editing.current = false;
    setCanEdit(false);
    const existing = renameQueues.get(key);
    if (!value) return setValue(existing?.savedName ?? backupFileName);
    if (!existing && value === backupFileName) return;

    const queue = existing || { savedName: backupFileName };
    const version = editVersion.current;
    const fileName = value;
    const rename = async () => {
      let success = fileName === queue.savedName;
      if (!success) {
        try {
          success = !!(await appManagementAjax.renameBackupFileName({
            projectId,
            appId,
            id,
            fileName,
            fileOldName: queue.savedName,
          }));
        } catch {
          // Rejected requests use the same rollback as an unsuccessful response.
        }
      }
      if (success) queue.savedName = fileName;
      const mounted = current.current;
      if (mounted?.key !== key) return;
      if (version === editVersion.current) setValue(queue.savedName);
      if (success) {
        alert(_l('修改成功'));
        // The parent callback maps its current list snapshot. Flush it before another row publishes.
        flushSync(() =>
          mounted.props.updateFileList({ ...mounted.props.actCurrentFileInfo, backupFileName: fileName }),
        );
      } else {
        alert(_l('修改失败'), 2);
      }
    };
    const pending = queue.tail ? queue.tail.then(rename, rename) : rename();
    queue.tail = pending;
    renameQueues.set(key, queue);
    const clear = () => {
      if (queue.tail === pending) renameQueues.delete(key);
    };
    void pending.then(clear, clear);
  };

  return (
    <EditInputCon>
      {!canEdit && <span className="backupFileName ellipsis">{value}</span>}
      {canEdit && (
        <Input
          className="input flex"
          value={value}
          onChange={e => {
            let value = e.target.value.trim();
            setValue(value);
          }}
          onBlur={submit}
          onFocus={() => {
            $('.editIcon').addClass('hidden');
          }}
        />
      )}
      <span
        className="editIcon"
        onClick={e => {
          setTimeout(() => {
            $('.input').focus();
          }, 50);
          e.stopPropagation();
          editVersion.current += 1;
          editing.current = true;
          setCanEdit(true);
          $('.editIcon').addClass('hidden');
        }}
      >
        <Icon icon="edit" className="Hand mLeft4 iconEdit textTertiary" />
      </span>
    </EditInputCon>
  );
}
