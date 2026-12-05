import type { MouseEvent, MouseEventHandler } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const Con = styled.div`
  display: inline-block;
  margin: 5px 10px 5px 0;
  position: relative;
  background: var(--color-background-disabled);
  border-radius: var(--radius-xs);
  max-width: 97%;
  padding: 0 var(--space-3);
  box-sizing: border-box;
  height: 32px;
  line-height: 32px;
`;

const DeleteButton = styled.span`
  position: absolute;
  top: -5px;
  right: -8px;
  font-size: var(--font-2xl);
  color: var(--color-text-secondary);
  line-height: 1em;
  overflow: hidden;
`;

const Title = styled.div`
  font-weight: 500;
  font-size: var(--font-md);
  color: var(--color-text-title);
  width: 100%;
`;

function click(func: () => void) {
  return (e: MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    func();
  };
}

interface RecordTagProps {
  disabled?: boolean | undefined;
  title?: string | undefined;
  enumDefault?: number | undefined;
  onClick?: MouseEventHandler<HTMLDivElement> | null | undefined;
  onDelete: () => void;
}

export default function RecordTag(props: RecordTagProps) {
  const { disabled, title, onClick, onDelete } = props;

  return (
    <Con onClick={onClick}>
      {!disabled && (
        <DeleteButton className="recordTagDeleteBtn" onClick={click(onDelete)}>
          <Icon icon="minus-square" />
        </DeleteButton>
      )}
      <Title className="ellipsis" title={title}>
        {title}
      </Title>
    </Con>
  );
}
