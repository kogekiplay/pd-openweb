import styled from 'styled-components';
import { Icon } from 'ming-ui';

const ErrorIconWrap = styled.div`
  width: 90px;
  height: 90px;
  background: var(--color-background-primary);
  border-radius: 50%;
  border: 2px solid var(--color-background-secondary);
  text-align: center;
  .icon {
    line-height: 90px;
  }
`;

export default ({ className }: { className?: string; [key: string]: any }) => {
  return (
    <ErrorIconWrap className={className}>
      <Icon icon="account_balance_wallet" className="Font50 textDisabled" />
    </ErrorIconWrap>
  );
};
