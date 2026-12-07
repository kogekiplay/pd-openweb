import styled from 'styled-components';

export const Button = styled.div`
  line-height: 36px;
  text-align: center;
  background-color: var(--color-background-primary);
  cursor: pointer;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  transition: all 0.25s;
  i {
    margin-right: var(--space-1);
    &.active {
      color: var(--color-success);
    }
  }
  &:hover {
    background-color: var(--color-background-hover);
    box-shadow: 0 0 0 2px var(--color-background-hover);
  }
`;

export const DropdownOverlay = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: var(--color-background-card);
  min-height: 36px;
  overflow: auto;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  padding: 6px 0;
  max-width: 310px;
  .searchWrap {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 0 var(--space-4);
    margin-bottom: 6px;
    border-bottom: 1px solid var(--color-border-secondary);
    input {
      line-height: 36px;
      border: none;
      outline: none;
      padding-left: var(--space-2);
      &:focus-visible {
        box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
        border-radius: var(--radius-xs);
      }
    }
  }

  .dropdownContent {
    width: 100%;
    max-height: 320px;
    overflow-y: auto;
    .emptyText {
      margin: 0 auto;
      line-height: 38px;
      color: var(--color-text-tertiary);
      font-size: var(--font-sm);
      text-align: center;
    }
    &.grayDropdown .item {
      &:last-child {
        /* 下拉里最后一项是「删除」：图标留原色（非文本对比 3:1 够），
           文案走深一档。脚本没自动改这处，是因为块里紧跟着一条 i 选择器，
           被当成了图标块。 */
        i {
          color: var(--color-error);
        }
        color: var(--color-error-text);
      }
      &:hover {
        background: var(--color-background-hover);
      }
    }
    .item {
      display: flex;
      align-items: center;
      line-height: 36px;
      padding: 0 var(--space-4);
      cursor: pointer;
      transition: background-color color 0.25s;
      i {
        margin-right: var(--space-2);
        color: var(--color-text-tertiary);
      }
      .text {
        margin-right: 6px;
      }
      &.invalid {
        color: var(--color-error-text);
        i {
          color: var(--color-error);
        }
        &:not(disabled):hover {
          background-color: var(--color-error);
          color: var(--color-white);
          i {
            color: var(--color-white);
          }
        }
      }
      &.delete {
        &:not(disabled):not(.grayItem):hover {
          background-color: var(--color-error-bg);
          color: var(--color-error-text);
          i {
            color: var(--color-error);
          }
        }
      }
      &.disabled {
        cursor: not-allowed;
        color: var(--color-text-disabled);
      }
      &:not(disabled):not(.grayItem):hover {
        background-color: var(--color-primary-solid);
        color: var(--color-white);
        i {
          color: var(--color-white);
        }
      }
    }
  }
`;
