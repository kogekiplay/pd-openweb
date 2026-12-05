import styled from 'styled-components';

export const Wrap = styled.div`
  width: 400px;
  .boxEditFastFilterCover {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    right: 0;
    z-index: 12;
    background: var(--color-background-overlay-light);
  }
  .boxEditFastFilter {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 400px;
    background: var(--color-background-primary);
    box-shadow: var(--shadow-md);
    right: 0;
    z-index: 12;
    .ant-radio-checked::after {
      position: absolute;
      top: initial;
      left: 0;
      width: 16px;
      height: 16px;
      bottom: 0;
    }
    .topHeader {
      height: 56px;
      min-height: 56px;
      padding: 0 var(--space-6);
      display: flex;
      align-items: center;
      justify-content: start;
      border-bottom: 1px solid var(--color-border-secondary);
      font-size: var(--font-lg);
      font-weight: 500;
      span {
        flex: 1;
      }
      .icon-close {
        color: var(--color-text-tertiary) !important;
        &:hover {
          color: var(--color-primary);
        }
      }
    }
    .con {
      overflow: auto;
      padding: 0 var(--space-6);
      .title {
        padding-top: var(--space-6);
        margin-top: 0 !important;
        font-weight: bold;
        font-size: var(--font-sm);
        font-size: var(--font-sm);
      }
      .ant-radio-input {
        display: none !important;
      }
      .active {
        .inputBox {
          border: 1px solid var(--color-primary);
        }
      }
      .inputBox {
        width: 100%;
        display: flex;
        line-height: 36px;
        height: 36px;
        opacity: 1;
        background: var(--color-background-primary);
        border: 1px solid var(--color-border-primary);
        border-radius: var(--radius-sm);
        padding: 0 var(--space-3) 0 var(--space-3);
        .icon {
          line-height: 35px;
        }
        &.timeRange {
          padding: 0 0 0 var(--space-3);
          .act {
            width: 18px;
            height: 18px;
            margin-right: 5px;
          }
          .clearTimeRange,
          .changeTimeRange {
            position: absolute;
            left: 0;
            top: 50%;
            transform: translateY(-50%);
            display: block;
            &.clearTimeRange {
              display: none;
            }
          }
          &:hover {
            .clearTimeRange {
              display: block;
            }
            .changeTimeRange {
              display: none;
            }
          }
        }
        .itemText {
          text-align: left;
          flex: 1;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }
      }
      .Dropdown {
        width: 100%;
        display: flex;
        line-height: 36px;
        height: 36px;
        opacity: 1;
        background: var(--color-background-primary);
        border-radius: var(--radius-sm);
        margin-top: var(--space-2);
        box-sizing: border-box;
        & > div {
          flex: 1;
        }
        .Dropdown--input {
          padding: 0 var(--space-2) 0 var(--space-3);
          width: 100%;
          display: flex;
          border: 1px solid var(--color-border-primary);
          border-radius: var(--radius-sm);
          height: 36px;
          &.active {
            border: 1px solid var(--color-primary);
          }
          .value,
          .Dropdown--placeholder {
            flex: 1;
            max-width: 100%;
          }
          .Icon {
            line-height: 36px;
            font-size: var(--font-xl);
          }
          .icon-arrow-down-border {
            font-size: var(--font-md);
          }
          .List {
            width: 100%;
            top: 104% !important;
          }
        }
      }
      .ming.Menu {
        width: 100%;
        top: 104% !important;
      }
      .ant-radio-group {
        display: block;
        .ant-radio-wrapper {
          width: 50%;
          display: inline-block;
          margin: 0;
          vertical-align: top;
        }
      }
    }

    .dropTimeWrap {
      .aroundList {
        max-height: 320px;
        overflow: scroll;
        label {
          display: block;
          padding: var(--space-2) 15px;
        }
      }
      .Dropdown--hr {
        height: 1px;
        margin-top: 6px;
        margin-bottom: 6px;
        background: var(--color-border-primary);
        &:last-child {
          display: none;
        }
      }
    }
  }
  .RelateRecordDropdown-selected {
    height: auto;
  }
  input[type='number'] {
    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
      margin: 0;
      -webkit-appearance: none !important;
    }
  }
  .ming.Input {
    font-size: var(--font-sm);
  }
  .disabledBtn {
    cursor: not-allowed;
  }
  .loadingMask {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--color-background-overlay-white);
    z-index: 1000;
    cursor: not-allowed;
    pointer-events: all;
  }
`;
