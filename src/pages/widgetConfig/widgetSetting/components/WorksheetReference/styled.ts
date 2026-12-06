import styled from 'styled-components';

export const ReferenceWrap = styled.div`
  min-height: 500px;
  height: ${props => `${props.height}px`};
  display: flex;
  border-top: 1px solid var(--color-border-primary);

  .infoContent {
    background: var(--color-yellow-black);
    padding: var(--space-4) var(--space-5);
    span {
      word-break: keep-all;
    }
  }

  .sidebarContainer {
    width: 216px;
    border-right: 1px solid var(--color-border-primary);
    box-sizing: border-box;
    padding: var(--space-3);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    .sidebarItem {
      width: 100%;
      line-height: 32px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      padding: 0 var(--space-2);
      display: flex;
      align-items: center;
      justify-content: space-between;
      .Num {
        color: var(--color-text-disabled);
      }
      &:hover {
        background: var(--color-overlay-ink-4);
      }
      &.active {
        background: var(--color-primary-transparent);
      }
    }
  }
  .referenceContainer {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--color-background-secondary);
    .navDesc {
      padding: var(--space-3) 0;
    }
    .subnavContainer {
      height: 43px;
      border-bottom: 1px solid var(--color-border-primary);
      box-sizing: border-box;
      display: flex;
      align-items: center;
      padding: 0 var(--space-5);
      .subnavItem {
        padding: 0 var(--space-3);
        color: var(--color-text-secondary);
        line-height: 42px;
        cursor: pointer;
        border-bottom: 3px solid transparent;
        &:hover {
          color: var(--color-primary-text);
        }
        &.active {
          color: var(--color-primary-text);
          border-bottom-color: var(--color-primary);
        }
      }
    }
    .referenceContent {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      padding: 0 var(--space-5);
      .emptyContent {
        height: 100%;
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      .referenceItem {
        width: 100%;
        height: auto;
        margin-bottom: 10px;
        padding: var(--space-3) var(--space-4);
        box-sizing: border-box;
        background: var(--color-background-primary);
        border-radius: var(--radius-sm);
        border: 1px solid var(--color-border-secondary);

        .controlName {
          cursor: pointer;
          i {
            color: var(--color-text-secondary);
          }
          &:not(.isPassive):hover {
            color: var(--color-primary-text) !important;
            i {
              color: var(--color-primary-text) !important;
            }
          }
        }
        .pLeft22 {
          padding-left: 22px;
        }
        .pLeft44 {
          padding-left: 44px;
        }

        .ruleContent {
          display: flex;
          align-items: center;
          justify-content: space-between;
          .ruleStatus {
            width: 80px;
            text-align: right;
            .point {
              width: 6px;
              height: 6px;
              border-radius: 50%;
            }
          }
        }
      }
    }
  }
`;

export const ExtraTime = styled.span`
  display: inline-block;
  width: 125px;
  font-size: var(--font-sm);
  font-weight: normal;
  text-align: right;
  color: var(--color-text-tertiary);
  .getBtn {
    ${props =>
      props.isLoading
        ? 'display:inline-block;animation: rotate 2s linear infinite;color: var(--color-primary-text);'
        : 'display:none;'}
  }
  .time {
    ${props => (props.isLoading ? 'display: none;' : 'display: block;')}
  }
  &:hover {
    .time {
      display: none;
    }
    .getBtn {
      display: inline-block;
    }
  }
`;
