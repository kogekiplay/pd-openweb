type DepartmentValue = { departmentId?: string | undefined; departmentName?: string | undefined };
import type { QuickFilterInputProps, FilterValueProps } from './Areas';
import { useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import { arrayOf, func, string } from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { quickSelectDept } from 'ming-ui/functions';
import type { DepartmentChoice } from 'ming-ui/functions/dialogSelectDept/types';
import { BaseSelectedItem } from './Styles';

const Con = styled.div`
  display: flex;
  align-items: center;
  min-height: 32px;
  line-height: 32px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  border: 1px solid ${({ active }) => (active ? 'var(--color-primary)' : 'var(--border-color)')} !important;
  .clearIcon {
    display: none;
  }
  &:hover {
    .clearIcon {
      display: inline-block;
    }
  }
  ${({ isEmpty }) => (!isEmpty ? '&:hover { .downIcon { display: none;} }' : '')}
`;

const DepartmentsCon = styled.div`
  cursor: pointer;
  flex: 1;
  overflow: hidden;
  font-size: var(--font-sm);
  min-height: 32px;
  padding: 0 0 0 10px;
`;

const DepartmentsText = styled.div`
  font-size: var(--font-sm);
  color: var(--color-text-title);
`;

const StyledIcon = styled.i`
  cursor: pointer;
  font-size: var(--font-sm);
  color: var(--color-text-tertiary);
  margin-right: var(--space-2);
`;

const Empty = styled.span`
  color: var(--color-text-disabled);
`;

export default function Departments(props: QuickFilterInputProps) {
  const { values = [], projectId, isMultiple, onChange = () => {} } = props as FilterValueProps<DepartmentValue>;
  const [active, setActive] = useState<boolean | undefined>();
  // 跟着 props.values 走的镜像，供异步回调里读到最新值
  const valueRef = useRef<DepartmentValue[]>([]);

  useEffect(() => {
    valueRef.current = values;
  }, [values]);

  return (
    <Con
      isEmpty={!values.length}
      active={active}
      onClick={(e: import('react').MouseEvent) => {
        if (!_.find(md.global.Account.projects, item => item.projectId === projectId)) {
          alert(_l('您不是该组织成员，无法获取其部门列表，请联系组织管理员'), 3);
          return;
        }

        setActive(true);
        quickSelectDept(e.target as HTMLElement, {
          unique: !isMultiple,
          projectId,
          isIncludeRoot: false,
          showCurrentUserDept: true,
          selectedDepartment: values as DepartmentChoice[],
          onClose: () => setActive(false),
          selectFn: (data, isCancel: boolean | DepartmentChoice[] | null | undefined = false) => {
            const first = data[0];
            if (!first) {
              return;
            }

            setActive(false);
            onChange({
              values: isMultiple
                ? isCancel
                  ? valueRef.current.filter(l => l.departmentId !== first.departmentId)
                  : _.uniqBy([...valueRef.current, ...data], 'departmentId')
                : data,
            });
          },
        });
      }}
    >
      <DepartmentsCon>
        {!values.length && <Empty>{_l('请选择')}</Empty>}
        {!isMultiple && !!values.length && (
          <DepartmentsText className="departmentsText ellipsis" title={values[0]!.departmentName}>
            {values[0]!.departmentName}
          </DepartmentsText>
        )}
        {isMultiple &&
          values.map((v, i) => (
            <BaseSelectedItem key={i}>
              <span className="name ellipsis">{v.departmentName}</span>
              <Icon
                icon="delete"
                className="textTertiary font10 Hand"
                onClick={e => {
                  e.stopPropagation();
                  onChange({ values: values.filter(d => d.departmentId !== v.departmentId) });
                }}
              />
            </BaseSelectedItem>
          ))}
      </DepartmentsCon>
      <StyledIcon className="icon icon-arrow-down-border downIcon" />
      {!!values.length && (
        <StyledIcon
          className="icon icon-cancel clearIcon"
          onClick={(e: import('react').MouseEvent) => {
            onChange({ values: [] });
            e.stopPropagation();
          }}
        />
      )}
    </Con>
  );
}

Departments.propTypes = {
  projectId: string,
  values: arrayOf(string),
  onChange: func,
};
