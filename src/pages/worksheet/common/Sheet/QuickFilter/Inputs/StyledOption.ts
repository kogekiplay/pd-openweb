import styled from 'styled-components';

const Option = styled.div`
  cursor: pointer;
  font-size: var(--font-xs);
  display: inline-flex;
  justify-content: center;
  align-items: center;
  margin: 2px 6px 2px 0;
  color: var(--color-text-title);
  padding: 0 var(--space-3);
  height: 28px;
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-pill);
  max-width: 200px;
  user-select: none;
  &.checked {
    color: var(--color-on-primary);
    border-color: var(--color-primary) !important;
    background-color: var(--color-primary-solid);
    &.multiple {
      .selectedIcon {
        font-size: var(--font-lg);
        margin: 0 5px 0 -6px;
      }
      color: var(--color-primary-text);
      background-color: var(--color-primary-transparent);
      border: 1px solid var(--color-info-border) !important;
    }
  }
  &:hover {
    border-color: var(--color-border-tertiary);
  }
`;

export default Option;
