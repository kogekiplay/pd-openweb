import { useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { htmlEncodeReg } from 'src/utils/common';

const Con = styled.div`
  .createWorksheetTitle {
    margin-bottom: 10px;
  }
`;

const EditWorkSheetItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-secondary);
  padding: 10px;
  cursor: pointer;
  margin-bottom: var(--space-2);
  .name {
    font-size: var(--font-md);
    color: var(--color-text-title);
    line-clamp: 1;
  }
  .description {
    font-size: var(--font-sm);
    color: var(--color-text-tertiary);
    line-clamp: 2;
  }
  &.disabled {
    cursor: not-allowed;
    color: var(--color-text-disabled);
    background: var(--color-background-disabled);
  }
  &:not(.disabled):hover {
    border-color: var(--color-border-hover);
    background: var(--color-background-hover);
  }
`;

interface CreatedWorksheetControl {
  controlId: string;
  worksheetName?: string | undefined;
  worksheetDescription?: string | undefined;
  dataSource?: string | undefined;
  hint?: string | undefined;
}

interface CreatedWorksheetProps {
  relateControls?: CreatedWorksheetControl[] | undefined;
  onEditWorkSheet?: ((details: { worksheetId?: string | undefined; worksheetName?: string | undefined; worksheetDescription?: string | undefined }) => void) | undefined;
}

export default function NewCreatedWorkSheets({ relateControls = [], onEditWorkSheet = () => {} }: CreatedWorksheetProps) {
  const [disabledIdsMap, setDisabledIdsMap] = useState<Record<string, boolean>>({});
  return (
    <Con>
      <div
        className="createWorksheetTitle"
        dangerouslySetInnerHTML={{
          __html: _l(
            '已新建关联表 <b>%0</b>。点击开始为您继续生成关联表字段。',
            relateControls.map(item => htmlEncodeReg(item.worksheetName)).join('、'),
          ),
        }}
      />
      {relateControls.map((item, i) => (
        <EditWorkSheetItem
          onClick={() => {
            if (disabledIdsMap[item.controlId]) return;
            onEditWorkSheet({
              worksheetId: item.dataSource,
              worksheetName: item.worksheetName,
              worksheetDescription: item.hint,
            });
            setDisabledIdsMap(prev => ({ ...prev, [item.controlId]: true }));
          }}
          className={cx({ disabled: disabledIdsMap[item.controlId] })}
          key={i}
        >
          <div
            className="name"
            dangerouslySetInnerHTML={{
              __html: _l('生成 <b>%0</b> 表字段', htmlEncodeReg(item.worksheetName)),
            }}
          />
          <div className="description">{item.worksheetDescription}</div>
        </EditWorkSheetItem>
      ))}
    </Con>
  );
}
