import { memo } from 'react';
import styled from 'styled-components';
import { Icon } from 'ming-ui';

const IconDimensionWrapper = styled.div`
  position: fixed;
  right: calc(28px + env(safe-area-inset-right, 0px));
  bottom: calc(90px + env(safe-area-inset-bottom, 0px));
  display: flex;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--color-background-card);
  box-shadow: var(--shadow-md);
  z-index: 999;
  .icon {
    color: var(--color-text-tertiary);
    font-size: var(--font-3xl);
  }
`;

const IconDimension = ({ dimension, changeDimension }: { dimension: string; changeDimension: () => void }) => {
  return (
    <IconDimensionWrapper onClick={() => changeDimension()}>
      <Icon icon={dimension === 'month' ? 'week' : 'month'} />
    </IconDimensionWrapper>
  );
};

export default memo(IconDimension);
