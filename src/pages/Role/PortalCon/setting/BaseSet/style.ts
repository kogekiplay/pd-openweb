import styled from 'styled-components';

export const Wrap = styled.div`
  position: relative;
  height: calc(100% - 100px);
  overflow: hidden;
  .setCheckbox {
    width: 130px;
  }
  .content {
    padding: var(--space-6);
    height: calc(100% - 68px);
    overflow: auto;
  }
  .LineHeight18 {
    line-height: 18px;
  }
  .pageTitle {
    width: 592px;
    height: 36px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-sm);
    padding: 0 14px;
    &:hover {
      border: 1px solid var(--color-text-disabled);
    }
    &:focus {
      border: 1px solid var(--color-primary);
    }
  }
  .urlH,
  .urlEnd {
    padding: 0 var(--space-5);
    height: 36px;
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm) 0px 0px var(--radius-sm);
    line-height: 36px;
    box-sizing: border-box;
    vertical-align: middle;
    &.url {
      border-radius: var(--radius-sm);
    }
  }
  .urlEnd {
    border-radius: 0px var(--radius-sm) var(--radius-sm) 0px;
  }
  input.domainName {
    width: 200px;
    height: 36px;
    padding: 0 var(--space-3);
    line-height: 36px;
    background: var(--color-background-primary);
    border-top: 1px solid var(--color-background-secondary);
    border-bottom: 1px solid var(--color-background-secondary);
    box-sizing: border-box;
    vertical-align: middle;
    border-left: 0;
    border-right: 0;
  }
  .exAccountSendCon {
    height: 36px;
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    padding: 0 var(--space-4);
    line-height: 36px;
    .editFlow {
      color: var(--color-primary-text);
    }
  }
  .rangePicker {
    width: 420px;
    margin-left: 44px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-sm);
  }
  .cardSelect {
    font-size: var(--font-xs) !important;
    .ant-select-selection-item-remove:hover {
      color: var(--color-primary-text) !important;
    }
  }
`;
export const SwitchStyle = styled.div`
  display: inline-block;
  .switchText {
    line-height: 24px;
    font-size: var(--font-sm);
  }
  .icon {
    vertical-align: middle;
    &-ic_toggle_on {
      color: var(--color-success);
    }
    &-ic_toggle_off {
      color: var(--color-text-disabled);
    }
  }
`;
