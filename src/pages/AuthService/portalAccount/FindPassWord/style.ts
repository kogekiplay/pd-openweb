import styled from 'styled-components';

export const Wrap = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  background-repeat: no-repeat;
  background-size: cover;
  overflow-x: hidden;
  overflow-y: auto;
  box-sizing: border-box;
  &.isCenter {
    padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px)
      env(safe-area-inset-left, 0px);
  }
  .backImageUrl {
    background-color: var(--color-border-secondary);
    background-position: center;
    flex: 1;
    background-repeat: no-repeat;
    background-size: cover;
    &.isM {
      position: fixed;
      width: 100%;
      min-height: 100%;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
    }
  }
  .portalBackLink {
    display: inline-flex;
    align-items: center;
    font-size: 15px;
    line-height: 22px;
    color: var(--color-text-secondary);
    &::before {
      content: '\\2190';
      margin-right: 6px;
      font-size: var(--font-2xl);
      line-height: 1;
    }
    &:hover {
      color: var(--color-primary-light);
    }
  }
`;
export const WrapCon = styled.div`
  .Hide {
    display: none;
  }
  .back {
    &:hover {
      color: var(--color-primary-text) !important;
    }
  }
  img {
    max-width: 100%;
    object-fit: contain;
  }
  border-radius: var(--radius-sm);
  padding: 48px 48px 72px 48px;
  box-sizing: border-box;
  width: 50%;
  max-width: 840px;
  min-width: 360px;
  height: 100%;
  background: var(--color-background-primary);
  .logoImageUrlIcon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    div {
      height: 28px;
    }
  }
  p {
    margin: 0;
    padding: 0;
  }
  .messageConBox {
    max-width: 400px;
    margin: 100px auto;
  }
  .tipConBox {
    margin: 80px auto 0;
    font-weight: 600;
  }
  &.isCenterCon {
    border-radius: var(--radius-sm);
    width: 480px;
    background: var(--color-background-primary);
    height: auto;
    box-shadow: var(--shadow-lg);
    position: relative;
    z-index: 1;
    margin: auto;
    .messageConBox {
      margin: 0 auto;
    }
    &.isTipCon {
      min-height: 500px;
      height: auto;
    }
  }
  &.isM {
    position: relative;
    z-index: 1;
    width: 95%;
    min-width: 95%;
    height: auto;
    padding: calc(48px + env(safe-area-inset-top, 0px)) max(var(--space-6), env(safe-area-inset-right, 0px))
      calc(48px + env(safe-area-inset-bottom, 0px)) max(var(--space-6), env(safe-area-inset-left, 0px));
    margin: auto;
    .messageConBox {
      margin: 0 auto;
    }
    &.isTipCon {
      min-height: 500px;
      height: auto;
    }
  }
  .txtIcon {
    text-align: center;
    padding-bottom: 10px;
    .Icon {
      font-size: 74px;
    }
  }
  .txtConsole {
    font-size: var(--font-2xl);
    font-weight: 500;
    text-align: center;
  }
  .pageTitle {
    margin-bottom: var(--space-8);
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    text-overflow: ellipsis;
    word-break: break-all;
    width: 100%;
    overflow: hidden;
    line-height: 1.5;
  }
  .loginBtn {
    background: var(--color-primary-solid);
    height: 48px;
    border-radius: var(--radius-sm);
    line-height: 48px;
    color: var(--color-on-primary);
    font-weight: bold;
    font-size: var(--font-lg);
    &:hover {
      background: var(--color-primary-dark);
    }
    &:active {
      background: var(--color-primary-dark);
    }
    &.sending {
      background: var(--color-background-disabled);
      color: var(--color-text-disabled);
    }
    &.disable {
      cursor: default;
      background: var(--color-background-disabled) !important;
      color: var(--color-text-disabled) !important;
    }
  }
  &.isR {
    margin: 0 0 0 auto;
    overflow: auto;
    .messageBox .mesDiv.errorDiv .warnTips {
      top: 100%;
      left: 0;
    }
  }
`;
