import styled from 'styled-components';

export const FlexCenter = styled.div`
  display: flex;
  align-items: center;
`;

export const TextEllipsis = styled.div`
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

export const Text = styled.p`
  font-size: var(--font-sm);
  color: ${props => (props.color ? props.color : 'var(--color-text-title)')};
  text-align: ${props => props.align || 'initial'};
`;

export const Fixed = styled.div`
  position: absolute;
  top: 0;
  right: ${props => (props.right ? 0 : 'initial')};
  left: ${props => (props.left ? 0 : 'initial')};
  bottom: 0;
`;

export const Button = styled.button`
  width: ${props => (props.fullWidth ? '100%' : 'auto')};
  padding: 0 var(--space-8);
  line-height: 36px;
  height: 36px;
  color: var(--color-white);
  background-color: ${props => props.bgColor || 'var(--color-primary)'};
  border-radius: var(--radius-sm);
  outline: none;
  cursor: pointer;
  border: 1px solid transparent;
  &:focus-visible {
    box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
  }
`;

export const RevertButton = styled(Button)`
  color: ${props => props.color || 'var(--color-primary)'};
  border: 1px solid currentColor;
  background: ${props => props.bgColor || 'transparent'};
  &:hover {
    background-color: var(--color-primary-transparent);
  }
`;

export const Height100 = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
`;

export const Circle = styled(FlexCenter)`
  width: ${props => props.size || 36}px;
  height: ${props => props.size || 36}px;
  border-radius: 50%;
`;
