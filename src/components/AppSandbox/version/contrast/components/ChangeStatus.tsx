import styled from 'styled-components';
import { CHANGE_STATUS, getChangeStatusLabel } from '../constants';

const STATUS_CONFIG = {
  [CHANGE_STATUS.ADDED]: {
    color: 'var(--color-success-text)',
    backgroundColor: 'var(--color-success-bg)',
  },
  [CHANGE_STATUS.UPDATED]: {
    color: 'var(--color-warning-text)',
    backgroundColor: 'var(--color-warning-bg)',
  },
  [CHANGE_STATUS.DELETED]: {
    color: 'var(--color-error)',
    backgroundColor: 'var(--color-error-bg)',
  },
};

const Status = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 24px;
  border-radius: var(--radius-sm);
  background-color: ${({ $backgroundColor }) => $backgroundColor};
  color: ${({ $color }) => $color};
  font-size: var(--font-xs);
  font-weight: 500;
  line-height: 24px;
  white-space: nowrap;
`;

export default function ChangeStatus({ status, className = '' }: { status: string; className?: string }) {
  const config = STATUS_CONFIG[status];

  if (!config) return null;

  return (
    <Status className={className} $backgroundColor={config.backgroundColor} $color={config.color}>
      {getChangeStatusLabel(status)}
    </Status>
  );
}
