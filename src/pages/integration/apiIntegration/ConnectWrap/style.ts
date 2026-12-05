import styled from 'styled-components';

export const ConnetWrap = styled.div`
  .maxWidth100 {
    max-width: 100px;
  }
  .scrollDiv {
    height: 0px;
  }
  p {
    margin: 0;
  }
  .chooseTypeContent {
    gap: 10px;
  }
  .chooseTypeCon {
    .Radio-text {
      font-weight: 600;
    }
  }
  height: 100%;
  position: relative;
  .head {
    transition: height 0.2s;
    &.isFix {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 56px;
      padding-top: 10px;
      z-index: 10;
      .leftCon {
        position: absolute;
        z-index: 0;
        max-width: calc(50% - 230px);
        .des {
          display: none;
        }
        .logo {
          width: 32px;
          height: 32px;
          i {
            display: inline;
          }
        }
      }
      .tabCon {
        z-index: 1;
        li {
          padding-top: 10px;
        }
      }
      .node {
        position: fixed;
        right: 24px;
        height: 35px;
      }
    }
    .node {
    }
    padding: var(--space-5) var(--space-5) 0 37px;
    border-bottom: 1px solid var(--color-border-primary);
    background: var(--color-background-primary);
    .logo {
      width: 64px;
      height: 64px;
      background: var(--color-background-primary);
      border: 1px solid var(--color-border-secondary);
      border-radius: var(--radius-pill);
    }
  }
  .connectTop {
    .icon {
      opacity: 0;
    }
    .docUrl {
      opacity: 1;
    }
    &:hover {
      .icon {
        opacity: 1;
        &:hover {
          color: var(--color-primary) !important;
        }
      }
    }
  }
  .tabCon {
    text-align: center;
    li {
      font-size: 15px;
      font-weight: 600;
      color: var(--color-text-title);
      display: inline-block;
      margin: 0 18px;
      padding: var(--space-6) var(--space-2) 10px;
      box-sizing: border-box;
      border-bottom: 3px solid transparent;
      &.disble {
        color: var(--color-text-secondary);
      }
      &.isCur {
        color: var(--color-primary-text);
        border-bottom: 3px solid var(--color-primary);
      }
    }
  }
  .listCon {
    .chooseAuthType {
      width: 880px;
      padding: var(--space-6);
      margin: 22px auto 0;
      background: var(--color-background-primary);
      border: 1px solid var(--color-border-primary);
      box-shadow: var(--shadow-lg);
      border-radius: var(--radius-lg);
      text-align: center;
      .title {
        height: 24px;
        font-size: 17px;
        font-weight: 600;
        line-height: 22px;
        color: var(--color-text-title);
      }
      .btn {
        margin: 40px auto 0;
        padding: 11px 50px;
        background: var(--color-primary-solid);
        color: var(--color-white);
        line-height: 1em;
        border-radius: var(--radius-pill);

        &.disabled {
          opacity: 0.5;
        }
        &:hover {
          background: var(--color-primary-dark);
        }
      }
    }
  }
  .infoDes {
    height: 34px;
  }
`;

export const UpgradeContentWrap = styled.div`
  display: flex;
  height: 100%;
  bottom: 0;
  position: absolute;
  left: 0;
  right: 0;
  z-index: -1;
  .unusualSkeletonWrap {
    width: 240px;
    height: 100%;
    background-color: var(--color-background-primary);
  }
  .unusualContent {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    flex: 1;
    background-color: var(--color-background-primary);
    box-shadow: var(--shadow-sm);
    .imgWrap {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 110px;
      height: 110px;
      line-height: 110px;
      border-radius: 50%;
      text-align: center;
      background-color: var(--color-background-secondary);
    }
  }
`;
