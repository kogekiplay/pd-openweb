import { useEffect, useRef, useState } from 'react';
import { func, number, string } from 'prop-types';
import styled from 'styled-components';
import { Modal, RadioGroup, SvgIcon } from 'ming-ui';
import { dialogSelectIcon } from 'ming-ui/functions';
import OrgNameMultipleLanguages from 'src/pages/Admin/components/OrgNameMultipleLanguages.jsx';

const RadioGroupComp = styled(RadioGroup)`
  .ming.Radio {
    flex: 1;
  }
`;

const IconInputCon = styled.div`
  display: flex;
  padding: var(--space-2) 0 var(--space-2) var(--space-3);
  height: 36px;
  align-items: center;
  border: 1px solid var(--color-border-tertiary);
  border-radius: var(--radius-sm);
  &.focus {
    border-color: var(--color-primary);
  }
  input {
    flex: 1;
    border: none;
  }
  .changeIconBtn {
    cursor: pointer;
    padding: 0 10px;
    border-left: 1px solid var(--color-border-primary);
    font-size: 0px;
  }
`;

type GroupChange = { name: string | undefined; groupType: number; icon: string; langData: unknown[] };
type EditGroupProps = {
  projectId?: string | null | undefined;
  editingGroupId?: string | undefined;
  name?: string | undefined;
  icon?: string | undefined;
  groupType?: number | undefined;
  type?: string | undefined;
  onChange?: (group: GroupChange) => void;
  onCancel?: () => void;
  hasManageAppAuth?: boolean | undefined;
  actions?: { dispatch: (action: { type: string; data: object }) => void } | undefined;
  projectGroupsLang?: object | undefined;
};

function IconInput(props: EditGroupProps & { setIcon: (icon: string) => void; setName: (name: string) => void; setLangData?: import('react').Dispatch<import('react').SetStateAction<unknown[]>> }) {
  const { projectId, icon, name, setIcon, setName, groupType, editingGroupId, type, actions, projectGroupsLang } =
    props;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  return (
    <IconInputCon>
      <input
        name="editGroup"
        autoComplete="off"
        ref={inputRef}
        type="text"
        value={name}
        placeholder={_l('例：产品管理')}
        onChange={e => setName(e.target.value.slice(0, 32))}
      />
      {groupType === 1 && type === 'edit' && (
        <OrgNameMultipleLanguages
          className="mRight10"
          type={20}
          projectId={projectId!}
          correlationId={editingGroupId}
          currentLangName={name}
          updateName={(data = {}) => {
            actions!.dispatch({
              type: 'PROJECT_GROUPS_NAME_LANG',
              data: {
                ...projectGroupsLang,
                [editingGroupId!]: { ...data, projectId, correlationId: editingGroupId },
              },
            });
          }}
        />
      )}
      <span
        onClick={() => {
          dialogSelectIcon({
            hideColor: true,
            hideInput: true,
            projectId,
            icon,
            name,
            iconColor: 'var(--color-text-secondary)',
            onModify: (newIcon: { icon: string }) => setIcon(newIcon.icon),
          });
        }}
      >
        <SvgIcon
          className="changeIconBtn"
          size={18}
          url={`${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`}
          fill="var(--color-text-secondary)"
        />
      </span>
    </IconInputCon>
  );
}

IconInput.propTypes = {
  projectId: string,
  name: string,
  icon: string,
  setName: func,
  setIcon: func,
};

export default function EditGroup(props: EditGroupProps) {
  const { hasManageAppAuth, type = 'add', projectId, editingGroupId, onChange = () => {}, onCancel = () => {} } = props;
  const [groupType, setGroupType] = useState(props.groupType || 0);
  const [name, setName] = useState(props.name);
  const [icon, setIcon] = useState(props.icon || '8_4_folder');
  const [langData, setLangData] = useState<unknown[]>([]);

  return (
    <Modal
      visible
      width={480}
      bodyStyle={{ padding: 'var(--space-4) var(--space-6)' }}
      onOk={() => {
        if (!(name || '').trim()) {
          alert(_l('请填写名称'), 3);
          return;
        }

        onChange({
          name,
          groupType,
          icon,
          langData,
        });
      }}
      onCancel={onCancel}
    >
      <div className="Font17 Bold">{type === 'add' ? _l('添加分组') : _l('编辑分组')}</div>
      <div className="Font14 mTop20 mBottom8">{_l('名称')}</div>
      <IconInput
        {...props}
        projectId={projectId!}
        icon={icon}
        groupType={Number(groupType)}
        editingGroupId={editingGroupId}
        name={name}
        type={type}
        setIcon={setIcon}
        setName={setName}
        setLangData={setLangData}
      />
      <div className="Font14 mTop24 mBottom8">{_l('使用范围')}</div>
      <RadioGroupComp
        className="mBottom20"
        // disabled={disabled}
        data={[
          { text: _l('个人'), value: 0 },
          { text: _l('组织'), value: 1, disabled: !hasManageAppAuth },
        ]}
        checkedValue={Number(groupType)}
        onChange={setGroupType}
        size="small"
      />
    </Modal>
  );
}

EditGroup.propTypes = {
  projectId: string,
  type: string,
  name: string,
  groupType: number,
  icon: string,
  onChange: func,
  onCancel: func,
};
