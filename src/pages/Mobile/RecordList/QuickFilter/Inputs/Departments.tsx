import { useState } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import SelectUser from 'mobile/components/SelectUser';
import { getTabTypeBySelectUser } from 'src/pages/worksheet/common/WorkSheetFilter/util';

const DepartmentsCon = styled.div`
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
      inset: -5px;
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
const DepartmentsItem = styled.span`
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
      inset: -6px;
    }
  }
`;

type SelectedItem = { departmentId: string; departmentName: string };
interface Props {
  control: FormControl;
  values?: SelectedItem[] | undefined;
  onChange?: ((change: { values: SelectedItem[] }) => void) | undefined;
  projectId?: string | undefined;
  appId?: string | undefined;
  isMultiple?: boolean | undefined;
}

export default function Departments(props: Props) {
  const { control, values = [], onChange = () => {}, projectId, appId, isMultiple } = props;

  const [showSelectDepartment, setShowSelectDepartment] = useState(false);

  const onSave = (data: SelectedItem[]) => {
    onChange({ values: isMultiple ? _.uniqBy([...values, ...data], 'departmentId') : data });
  };

  const deleteCurrentDepartment = (item: SelectedItem) => {
    onChange({ values: values.filter(v => v.departmentId !== item.departmentId) });
  };

  return (
    <div className="controlWrapper">
      <div className="Font14 bold mBottom15 controlName">{control.controlName}</div>
      <DepartmentsCon>
        {values.map(item => (
          <DepartmentsItem key={item.departmentId}>
            <span className="userName">{item.departmentName}</span>
            <Icon icon="close" onClick={() => deleteCurrentDepartment(item)} />
          </DepartmentsItem>
        ))}
        {((!isMultiple && _.isEmpty(values)) || isMultiple) && (
          <span
            className="addBtn"
            onClick={() => {
              setShowSelectDepartment(true);
            }}
          >
            <Icon icon="add" />
          </span>
        )}
        {!isMultiple && !_.isEmpty(values) && (
          <Icon
            onClick={() => {
              setShowSelectDepartment(true);
            }}
            icon="arrow-right-border"
            className="rightArrow"
          />
        )}
      </DepartmentsCon>

      {showSelectDepartment && (
        <SelectUser
          projectId={projectId || 'f67ec501-a8f8-4c8f-ab49-556d96ce26aa'}
          visible={true}
          type="department"
          onlyOne={!isMultiple}
          onClose={() => setShowSelectDepartment(false)}
          onSave={onSave}
          appId={appId}
          userType={getTabTypeBySelectUser(control)}
        />
      )}
    </div>
  );
}
