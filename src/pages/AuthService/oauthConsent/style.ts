import styled from 'styled-components';

const MOBILE_BREAKPOINT = '768px';

export const PageWrap = styled.div`
  min-height: 100dvh;
  width: 100%;
  box-sizing: border-box;
  background-color: var(--color-background-secondary);
  color: var(--color-text-primary);

  .titleTxt {
    color: var(--color-text-primary);
  }

  .textString {
    color: var(--color-text-secondary);
  }

  .topLine {
    border-top: 1px solid var(--color-border-primary);
  }

  .cancelBtn {
    border-color: var(--color-border-secondary) !important;
    color: var(--color-text-primary) !important;
  }

  @media (max-width: ${MOBILE_BREAKPOINT}) {
    background-color: var(--color-background-primary);
    padding: calc(40px + env(safe-area-inset-top, 0px)) max(var(--space-4), env(safe-area-inset-right, 0px))
      calc(var(--space-4) + env(safe-area-inset-bottom, 0px)) max(var(--space-4), env(safe-area-inset-left, 0px));
    align-items: flex-start;
  }
`;

export const Card = styled.div`
  width: 400px;
  min-height: 400px;
  max-width: 100%;
  border-radius: var(--radius-lg);
  padding: var(--space-8);
  background-color: var(--color-background-card);
  border: 1px solid var(--color-border-secondary);
  box-shadow: var(--shadow-lg);
  box-sizing: border-box;

  @media (max-width: ${MOBILE_BREAKPOINT}) {
    width: 100%;
    border: none;
    box-shadow: none;
    padding: var(--space-8) var(--space-6) 28px;
    border-radius: 0;
  }
`;

export const LogoWrap = styled.div`
  width: auto;
  height: 72px;
  display: block;
  margin: 0 auto var(--space-6);
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  &.flexCenter {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  &.logoPlaceholder {
    background: var(--color-background-inverse);
  }
`;

export const ErrorIconWrap = styled.div`
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: var(--color-error-bg);
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const ErrorContent = styled.div`
  padding: 46px 0 46px;
  text-align: center;
`;

export const BtnGroup = styled.div`
  .authorizeBtn {
    background-color: var(--color-primary-solid) !important;
    border-color: var(--color-primary-solid) !important;
    color: var(--color-on-primary) !important;
    &:hover {
      background-color: var(--color-primary-solid-hover) !important;
      border-color: var(--color-primary-solid-hover) !important;
    }
  }
`;

export const ScopeListWrap = styled.ul`
  list-style: none;
  margin: 0;
  li {
    position: relative;
    padding-left: 14px;
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 11px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--color-border-strong);
    }
  }

  @media (max-width: ${MOBILE_BREAKPOINT}) {
    padding-left: var(--space-1);
    li {
      padding-left: var(--space-3);
    }
  }
`;
