import styled from 'styled-components';

export const Wrap = styled.div`
  height: 100dvh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: var(--space-5);
`;

export const LoginDialog = styled.div`
  border-radius: var(--radius-lg);
  padding: 40px 30px;
  box-shadow: var(--shadow-md);
  max-width: 320px;
`;

export const LoginTitle = styled.div`
  font-size: var(--font-xl);
  color: var(--color-text-primary);
  margin-bottom: 30px;
`;

export const ReturnButton = styled.button`
  background-color: var(--color-primary-solid);
  border: none;
  border-radius: var(--radius-md);
  padding: 14px 40px;
  font-size: var(--font-lg);
  margin-bottom: 15px;
  transition: background-color 0.3s;

  &:active {
    background-color: var(--color-primary-dark);
  }
`;

export const HintText = styled.div`
  color: var(--color-text-secondary);
`;
