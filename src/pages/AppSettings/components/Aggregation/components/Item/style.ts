import styled from 'styled-components';
import { Menu } from 'ming-ui';

export const Wrap = styled.div`
  .flexShrink0 {
    flex-shrink: 0;
    min-width: 0;
  }
  background: var(--color-background-primary);
  min-height: 68px;
  padding: var(--space-3) 0;
  margin: 0 40px;
  .iconCon {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-sm);
    flex-shrink: 0;
    min-width: 0;
    background: var(--color-background-tertiary);
    .iconTitle {
      color: var(--color-text-tertiary);
    }
    &.isRun {
      background: var(--color-primary-solid);
      .iconTitle {
        color: var(--color-white);
      }
    }
  }
  .moreActive {
    opacity: 0;
    &.show {
      opacity: 1;
    }
  }
  &:hover {
    background: var(--color-background-hover);
    .moreActive {
      opacity: 1;
    }
  }
  .ant-switch-checked {
    background-color: var(--color-task);
  }
`;

export const WrapS = styled(Menu)`
  .ming.Item .Item-content .Icon {
    left: 15px;
  }
  .ming.MenuItem .Item-content:not(.disabled):hover {
    .icon {
      color: var(--color-text-tertiary) !important;
    }
    .Red {
      color: var(--color-error-text) !important;
    }
  }
  .Red.ming.MenuItem .Item-content:not(.disabled):hover {
    color: var(--color-error-text) !important;
  }
`;
export const WrapDialog = styled.div`
  .ic {
    span {
      padding: var(--space-1) 6px;
      border-radius: var(--radius-sm);
      margin-left: -6px;
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
`;
