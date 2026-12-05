import { bool } from 'prop-types';
import styled from 'styled-components';

const Con = styled.div`
  position: relative;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  background: var(--color-background-primary);
  .line {
    position: absolute;
    left: 3px;
    top: 6.5px;
    height: 1px;
    width: 8px;
    background: var(--color-text-secondary);
  }
  .line-vertical {
    transform: rotate(${({ folded }) => (folded ? '90deg' : '0deg')});
  }
  .line-horizontal {
    transform: rotate(${({ folded }) => (folded ? '180deg' : '0deg')});
  }
  &:hover {
    border-color: var(--color-primary);
    .line {
      background: var(--color-primary);
      transition: transform 0.2s ease-in;
    }
  }
`;

interface Props {
  folded?: boolean | undefined;
}

function CollapseExpandButton(props: Props) {
  const { folded } = props;
  return (
    <Con folded={folded}>
      <div className="line line-vertical"></div>
      <div className="line line-horizontal"></div>
    </Con>
  );
}

CollapseExpandButton.propTypes = {
  folded: bool,
};

export default CollapseExpandButton;
