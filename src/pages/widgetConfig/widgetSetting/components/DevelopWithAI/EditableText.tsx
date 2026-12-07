import { useRef, useState } from 'react';
import styled from 'styled-components';
import { Icon, Input } from 'ming-ui';

const Con = styled.div`
  display: flex;
  align-items: center;
  font-size: var(--font-lg);
  color: var(--color-text-title);
  font-weight: bold;
  input {
    border: none !important;
    font-size: var(--font-lg) !important;
    color: var(--color-text-title) !important;
    font-weight: bold !important;
    padding-left: 0 !important;
  }
`;

export default function EditableText(props: { value: string; onChange: (value: string) => void }) {
  const { onChange } = props;
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(props.value);
  const [isEditing, setIsEditing] = useState(false);
  return (
    <Con>
      {isEditing && (
        <Input
          value={value}
          manualRef={ref}
          onChange={setValue}
          onBlur={e => {
            if (!(value || '').trim()) {
              alert(_l('字段名称不能为空'), 3);
              if (ref.current) {
                ref.current.focus();
                e.preventDefault();
              }

              return;
            }

            setIsEditing(false);
            onChange(value);
          }}
        />
      )}
      {!isEditing && <div className="text">{value}</div>}
      {!isEditing && (
        <Icon
          icon="edit"
          className="Font16 textSecondary mLeft10 Hand"
          onClick={() => {
            setIsEditing(true);
            setTimeout(() => {
              if (ref.current) {
                ref.current.focus();
              }
            }, 10);
          }}
        />
      )}
    </Con>
  );
}
