import styled from 'styled-components';
import { browserIsMobile } from 'src/utils/common';

export const WrapCom = styled.div`
  .mHeight100 {
    min-height: 100%;
  }
  flex-direction: column;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 100%;
  overflow: auto;
  background-color: ${browserIsMobile() ? 'var(--color-background-primary)' : 'var(--color-background-tertiary)'};
  background-image: ${browserIsMobile()
    ? 'none'
    : 'radial-gradient(900px circle at 14% 8%, var(--color-primary-transparent-light), transparent 58%), radial-gradient(760px circle at 88% 92%, var(--color-mingo-transparent-light), transparent 56%)'};
  background-repeat: no-repeat;
  background-size: cover;
  background-position: center;
  .loginBox {
    flex: 1 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: auto;
    box-sizing: border-box;
    padding: var(--space-6) 0;
    .loginContainer {
      width: 100%;
      min-width: 400px;
      max-width: 480px;
      min-height: 440px;
      padding: var(--space-8) 40px 36px;
      box-sizing: border-box;
      margin: 0 auto;
      background: var(--color-background-card);
      border: 1px solid var(--color-border-secondary);
      border-radius: var(--radius-xl);
      margin-bottom: 15px;
      position: relative;
      box-shadow: var(--shadow-xl);
      transition:
        min-width 0.35s cubic-bezier(0.25, 0.1, 0.25, 1),
        max-width 0.35s cubic-bezier(0.25, 0.1, 0.25, 1),
        padding 0.35s cubic-bezier(0.25, 0.1, 0.25, 1);
      .mesDiv {
        border-radius: var(--radius-sm);
        transition:
          border-color 0.16s ease,
          box-shadow 0.16s ease;
        input:focus {
          border-color: var(--color-primary);
          box-shadow: 0 0 0 2px var(--color-primary-transparent);
        }
      }
      .authServiceLang {
        position: absolute;
        top: 36px;
        right: 40px;
        z-index: 2;
        gap: var(--space-1);
        .iconCon {
          font-size: var(--font-lg);
        }
        .txt,
        .iconCon,
        .icon-arrow-down-border {
          color: var(--color-text-secondary);
        }
        .ming.Dropdown {
          line-height: 20px;
          .Dropdown--input {
            min-height: 20px;
            padding: 0;
            background: transparent;
          }
          .value {
            max-width: none;
          }
        }
      }
      .loadingLine {
        height: 3px;
        width: 10px;
        position: absolute;
        left: 0;
        top: 0;
        background: var(--color-primary);
        animation-name: fadeMove;
        animation-duration: 1s;
        animation-timing-function: ease-in-out;
        animation-iteration-count: infinite;
        animation-direction: normal;
        animation-fill-mode: forwards;
      }
      @keyframes fadeMove {
        from {
          width: 10px;
          left: 0;
        }
        50% {
          width: 100px;
          left: 40%;
        }
        to {
          width: 10px;
          left: calc(100% - 10px);
        }
      }
      .titleHeader {
        line-height: 1;
        .title {
          text-align: left;
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--color-text-primary);
          line-height: 1.35;
        }
      }
      &.createOrgContainer {
        flex: 0 0 auto;
        min-height: auto;
        margin-bottom: 0;
        padding-bottom: 64px;

        .titleHeader {
          p {
            line-height: 22px;
          }
        }
      }
    }
  }

  @media screen and (max-width: 600px) {
    background-color: var(--color-background-primary);
    background-image: none;
    .loginBox {
      flex: 1 0 auto;
      padding: 46px 0;
      align-items: flex-start;
      min-height: auto;
      .loginContainer {
        margin: 0;
        min-width: 0;
        min-height: 0;
        width: 100%;
        max-width: 100%;
        padding: var(--space-8) var(--space-6) 23px;
        background: var(--color-background-primary);
        border: none;
        border-radius: 0;
        box-shadow: none;
        &.createOrgContainer {
          padding-bottom: 40px;
        }
        .authServiceLang {
          top: 32px;
          right: 24px;
        }
      }
    }
  }
`;
