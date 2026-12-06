import styled from 'styled-components';

export const Wrap = styled.div`
  background-color: var(--color-background-secondary);
  background-repeat: no-repeat;
  background-size: cover;
  min-height: 100%;
  background-position: center;
  height: auto;
  .contentWrap {
    background: var(--color-background-secondary);
    height: 100dvh;
    .contentBox {
      width: 80%;
      max-width: 1000px;
      height: 396px;
      border-radius: var(--radius-sm);
      margin: 0 auto;
      background: var(--color-background-primary);
      &.mobileContainerWidth {
        width: 95%;
      }
      &.privacyHieght {
        height: calc(~'100% - 50px');
        padding-bottom: var(--space-6);
      }
    }
    .title {
      margin-bottom: 64px;
    }
    .protocol {
      .Checkbox {
        .Checkbox-box {
          width: 16px;
          height: 16px;
          margin-right: 10px;
        }
      }
    }
    .password {
      width: 300px;
      margin-bottom: 80px;
    }
    .disabled {
      background-color: var(--color-text-tertiary);
      cursor: not-allowed;
    }
  }
  .w300 {
    width: 300px;
  }
  .pLeft26 {
    padding-left: 26px;
  }

  .privacyContent {
    height: 1000px;
    margin: 0 80px;
    overflow: auto;
    .termsCon {
      background: var(--color-background-primary);
      max-width: 900px;
      padding: 50px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border-primary);
      box-sizing: border-box;
    }
    .titleMain {
      text-align: center;
      font-size: 28px;
      margin: 0px 0 10px;
    }
    .desMain {
      text-align: center;
      font-size: var(--font-xs);
      margin-bottom: 50px;
    }
    .sytkConTitle {
      margin-top: 40px;
      font-size: var(--font-xl);
      line-height: 34px;
    }
    .sytkcon p {
      font-size: var(--font-md);
      line-height: 24px;
      margin: 0;
    }
    #ckepop {
      height: 30px;
      padding: 60px 0 60px 10px;
    }
    .bold {
      font-weight: bold;
    }
  }
`;
