import styled from 'styled-components';

export const AddRelate = styled.div`
  .intro {
    font-size: var(--font-md);
    span {
      margin-left: 6px;
      color: var(--color-primary-text);
    }
  }
  .relateWrap {
    position: relative;
    margin-top: 40px;
    min-height: 300px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-md);
    padding: var(--space-5) 18px;
    .relateWarning {
      height: 44px;
      background: var(--color-background-secondary);
      border: 1px solid var(--color-border-primary);
      display: flex;
      align-items: center;
      padding: 0 14px;
      margin-top: var(--space-4);
      &.active {
        background: var(--color-primary-transparent);
        border: 1px solid var(--color-primary);
      }
    }
    .selectItem {
      margin: var(--space-6) 0 6px 0;
    }
  }
  .relateTypeTab {
    display: flex;
    position: absolute;
    top: -18px;
    background: var(--color-background-primary);
    left: 50%;
    border-radius: var(--radius-sm);
    transform: translateX(-50%);
    overflow: hidden;
    width: max-content;
    li {
      line-height: 34px;
      padding: 0 22px;
      transition: all 0.25s;
      border: 1px solid var(--color-text-disabled);
      cursor: pointer;
      &:last-child {
        margin-left: -1px !important;
        border-left: none !important;
      }
      &:first-child {
        border-right: 1px solid var(--color-primary) !important;
      }

      &.active,
      &:hover {
        color: var(--color-primary-text);
        border: 1px solid var(--color-primary);
      }
      &.active {
        font-weight: bold;
      }
    }
  }
  .footerBtn {
    text-align: right;
    margin-top: var(--space-8);
  }
  .existRelateWrap {
    .emptyHint {
      margin-top: 120px;
      text-align: center;
    }
    li {
      height: 36px;
      display: flex;
      align-items: center;
      padding: 0px var(--space-2);
      border-radius: var(--radius-sm);
      cursor: pointer;
      &:hover {
        background-color: var(--color-background-hover);
      }
      &.active {
        background-color: var(--color-primary-10);
      }

      .Width18 {
        width: 18px;
      }
    }
  }
  .relateListWrap {
    max-height: 260px;
    overflow: auto;
    .title {
      margin: var(--space-3) 0;
      span {
        margin: 0 var(--space-1);
      }
    }
  }
`;

export const FilterContent = styled.div`
  min-height: 344px;
  .filterContent {
    .conditionItemContent {
      padding-right: 0 !important;
      display: flex;
      .dynamicSource {
        width: 130px;
        border-color: var(--color-border-secondary);
        height: 36px;
        border-radius: var(--radius-sm);
        box-shadow: none !important;
        font-size: var(--font-sm);
        &.flexItem {
          flex: 1;
          min-width: 0;
          margin-right: 0px;
        }
        .ant-select-suffix {
          margin-top: -8px !important;
        }
        &.ant-select,
        & .ant-select {
          --ant-select-border-color: var(--color-border-secondary);
          --ant-select-border-radius: var(--radius-sm);
          box-shadow: none !important;
        }
        &.ant-select-single .ant-select-content,
        .ant-select-single .ant-select-content {
          line-height: 34px;
        }
        .ant-select-content {
          height: 36px;
          width: 130px;
          .ant-select-input {
            height: 34px;
          }
          .ant-select-selection-item,
          .ant-select-content-value {
            line-height: 34px;
          }
        }
      }
      .conditionValue {
        flex: 1;
        margin-left: var(--space-3);
        min-width: 0;
        .optionCheckbox {
          word-break: break-all;
          display: inline-block;
          line-height: 26px;
        }
      }
      .deletedColumn {
        margin-left: var(--space-3);
      }
    }
    .worksheetFilterDateCondition {
      & > div {
        width: 100%;
        display: flex;
        align-items: center;
        .dateValue,
        .dateType,
        .customDate {
          flex: 1;
        }
        .dateValue,
        .customDate {
          margin-left: 10px;
          margin-top: 0 !important;
        }
        .dateValue {
          display: flex;
          align-items: center;
        }
        .dateInputCon .ming.Dropdown {
          height: 34px;
          background: none;
        }
      }
    }
    .worksheetFilterNumberCondition {
      .numberRange {
        & > div {
          flex: 1;
          min-width: 0;
          input {
            width: 100%;
          }
        }
      }
    }
  }
`;
