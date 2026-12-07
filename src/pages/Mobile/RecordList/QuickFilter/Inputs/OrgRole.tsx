import { useState } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import SelectOrgRole from 'mobile/components/SelectOrgRole';

const OrgRoleCon = styled.div`
  position: relative;
  .addBtn {
    position: relative;
    display: inline-block;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    text-align: center;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    &::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }
  .rightArrow {
    position: absolute;
    right: 0;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-placeholder);
  }
`;
const OrgRoleItem = styled.span`
  display: inline-block;
  height: 28px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-pill);
  margin: 0 var(--space-2) 10px 0;
  padding-right: var(--space-3);
  line-height: 28px;
  .userAvatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
  .userName {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    margin: 0 var(--space-5) 0 var(--space-2);
    vertical-align: middle;
  }
  .icon-close {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -8px;
    }
  }
`;

type SelectedItem = { organizeId: string; organizeName: string };
interface Props {
  control: FormControl;
  values?: SelectedItem[] | undefined;
  onChange?: ((change: { values: SelectedItem[] }) => void) | undefined;
  projectId?: string | undefined;
  appId?: string | undefined;
  isMultiple?: boolean | undefined;
}

export default function OrgRole(props: Props) {
  const { control, values = [], onChange = () => {}, projectId, isMultiple } = props;
  const [showSelectOrgRole, setShowSelectOrgRole] = useState(false);

  const onSave = (data: SelectedItem[]) => {
    onChange({ values: isMultiple ? _.uniqBy([...values, ...data], 'organizeId') : data });
  };

  const deleteCurrentRoles = (item: SelectedItem) => {
    onChange({ values: values.filter(v => v.organizeId !== item.organizeId) });
  };

  return (
    <div className="controlWrapper">
      <div className="Font14 bold mBottom15 controlName">{control.controlName}</div>
      <OrgRoleCon>
        {values.map(item => (
          <OrgRoleItem key={item.organizeId}>
            <span className="userName">{item.organizeName}</span>
            <Icon icon="close" onClick={() => deleteCurrentRoles(item)} />
          </OrgRoleItem>
        ))}
        {((!isMultiple && _.isEmpty(values)) || isMultiple) && (
          <span
            className="addBtn"
            onClick={() => {
              setShowSelectOrgRole(true);
            }}
          >
            <Icon icon="add" />
          </span>
        )}
        {!isMultiple && !_.isEmpty(values) && (
          <Icon
            onClick={() => {
              setShowSelectOrgRole(true);
            }}
            icon="arrow-right-border"
            className="rightArrow"
          />
        )}
      </OrgRoleCon>
      {showSelectOrgRole && (
        <SelectOrgRole
          projectId={projectId}
          visible={showSelectOrgRole}
          unique={!isMultiple}
          onSave={onSave}
          onClose={() => setShowSelectOrgRole(false)}
        />
      )}
    </div>
  );
}
