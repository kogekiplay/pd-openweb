import styled from 'styled-components';

// 通用普通胶囊
export const CustomCommonCapsule = styled.span`
  display: inline-block;
  padding: 2px var(--space-3);
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border-primary);
  word-break: break-all;
  white-space: pre-wrap;
`;

// 选项胶囊
export const CustomOptionCapsule = styled.span`
  position: relative;
  display: inline-block;
  ${props =>
    props.inPopup
      ? 'padding: 2px 0 2px 18px;'
      : 'padding: 2px var(--space-3) 2px 30px;border-radius: var(--radius-xl);border: 1px solid var(--color-border-primary);'}
  word-break: break-all;
  white-space: pre-wrap;

  &::after {
    content: '';
    position: absolute;
    left: ${props => (props.inPopup ? '0' : '12px')};
    top: 50%;
    transform: translateY(-50%);
    width: 12px;
    height: 12px;
    border-radius: var(--radius-circle);
    background: ${props => props.tagColor || 'var(--color-background-secondary)'};
  }
`;
