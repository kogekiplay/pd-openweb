import styled from 'styled-components';

export const BillInfoWrap = styled.div`
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  .billInfoHeader {
    .title {
      color: 'var(--color-text-title)';
      font-size: 17px;
      font-weight: 600;
    }
    .invoiceSetting {
      color: var(--color-primary-text);
      margin: 0 var(--space-2);
    }
  }
  .accountInfo {
    display: flex;
    align-items: center;
    i,
    .balance {
      color: var(--color-primary-text);
      margin: 0 var(--space-2);
    }
    .eyeIcon {
      width: 20px;
      height: 20px;
      font-size: var(--font-md);
      display: inline-block;
      text-align: center;
      vertical-align: middle;
      line-height: 20px;
      border-radius: 50%;
      &:hover {
        background: var(--color-background-hover);
      }
    }
    .recharge,
    .warningBtn {
      display: inline-block;
      height: 24px;
      line-height: 24px;
      background-color: var(--color-primary-solid);
      color: var(--color-white);
      font-size: var(--font-xs);
      padding: 0 var(--space-4);
      border-radius: var(--radius-sm);
      &:hover {
        background-color: var(--color-primary-dark);
      }
    }
    .warningBtn {
      background-color: var(--color-background-primary);
      border: 1px solid var(--color-primary);
      line-height: 22px;
      color: var(--color-primary-text);
      &:hover {
        background-color: var(--color-background-primary);
        border: 1px solid var(--color-primary-dark);
        color: var(--color-primary-dark);
      }
    }
  }
  .emptyList {
    text-align: center;
    padding: var(--space-6) 0;
  }

  .listHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: var(--space-6);
    .recordType {
      display: flex;
      li {
        border-bottom: 2px solid transparent;
        transition: all 0.25s;
        line-height: 36px;
        cursor: pointer;
        padding: 6px;
        &.active,
        &:hover {
          border-bottom-color: var(--color-primary);
        }
      }
    }
    .dataFilter {
      display: flex;
      align-items: center;
      .rows {
        margin: 0 var(--space-3);
      }
      .date {
        transition: all 0.25s;
        max-width: 240px;
        cursor: pointer;
      }
      .dateRange {
        margin: 0 var(--space-2);
        background: var(--color-primary-transparent);
        color: var(--color-primary-text);
        padding: 0 var(--space-3);
        border-radius: var(--radius-sm);
        display: inline-block;
        line-height: 28px;
        cursor: pointer;
        i {
          margin-left: var(--space-1);
        }
      }
    }

    .exportBtn {
      cursor: pointer;
      &.disabledExportBtn {
        cursor: not-allowed;
      }
    }

    .switchPage {
      cursor: pointer;
      display: flex;
      .prevPage,
      .nextPage {
        &.disable {
          color: var(--color-text-secondary);
          cursor: not-allowed;
        }
      }
    }
  }
  .listTitle {
    display: flex;
    align-items: center;
    padding: var(--space-3) 0;
    border-top: 1px solid var(--color-border-primary);
    border-bottom: 1px solid var(--color-border-primary);
    .item {
      text-align: left;
      width: 10%;
      .ming.Dropdown .Dropdown--input {
        padding: 0;
      }
    }
    .time {
      width: 140px;
    }
    .type {
      width: 24%;
    }
    .operation {
      width: 60px;
      text-align: center;
    }
    .agentBillingDetail {
      width: 80px;
      text-align: center;
      flex: 0 0 80px;
    }
    .rechargeType {
      flex: 1;
      padding-right: 10px;
    }
  }
  .recordList {
    flex: 1;
    li {
      display: flex;
      justify-content: space-between;
      align-items: center;
      height: 48px;
      cursor: pointer;
      transition: all 0.25s;
      &:hover {
        background-color: var(--color-background-hover);
      }

      .item {
        text-align: left;
        width: 10%;
      }
      .time {
        width: 140px;
      }
      .type {
        width: 24%;
        > span {
          max-width: 100%;
        }
      }
      .operation {
        width: 60px;
        text-align: center;
      }
      .agentBillingDetail {
        width: 80px;
        text-align: center;
        flex: 0 0 80px;
      }

      .billStatus {
        padding: 0 5px;
        .ming.Menu {
          width: 100px;
        }
      }
      .rechargeType {
        flex: 1;
        padding-right: 10px;
      }
    }
  }

  .createPerson,
  .paidPerson {
    .billOwner {
      font-size: 0;
      img {
        vertical-align: baseline;
      }
    }
  }

  .goToPay {
    padding: 0 var(--space-3);
    background-color: var(--color-warning-solid);
    color: var(--color-white);
    line-height: 24px;
    border-radius: var(--radius-pill);
  }

  .recordItem {
    .createPerson,
    .paidPerson {
      display: flex;
      align-items: center;
      img {
        width: 24px;
        height: 24px;
        border-radius: 50%;
      }
      > span {
        margin-left: 6px;
      }
    }
  }

  .listTitle.aiBenefitListTitle,
  .recordList.aiBenefitRecordList li {
    display: flex;
    justify-content: flex-start;
    gap: 18px;
    .item {
      min-width: 0;
    }
    .time {
      flex: 0 0 200px;
      width: 200px;
    }
    .type {
      flex: 1;
      padding-right: 0;
    }
    .aiBenefitPoint {
      text-align: right;
    }
    .aiBenefitPoint {
      flex: 0 0 180px;
      width: 180px;
    }
    .createPerson {
      flex: 0 0 180px;
      width: 180px;
      margin-left: 50px;
    }
    .agentBillingDetail {
      flex: 0 0 80px;
      width: 80px;
      text-align: center;
    }
  }
`;
export const AccountIdOperation = styled.ul`
  padding: 6px 0;
  border-radius: var(--radius-sm);
  min-width: 120px;
  background-color: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  position: relative;
  input {
    /* display: none; */
  }
  li {
    padding: 0 var(--space-6);
    cursor: pointer;
    line-height: 36px;
    transition: all 0.25s;
    &:hover {
      background-color: var(--color-primary-solid);
      color: var(--color-white);
    }
  }
`;

export const DatePickerFilterWrap = styled(AccountIdOperation)``;
