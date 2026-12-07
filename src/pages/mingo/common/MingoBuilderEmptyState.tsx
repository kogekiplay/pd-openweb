import React, { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import mingoLogo from './images/mingo-logo.png';

const APP_BUILDER_SELECTOR = '[data-mingo-app-builder="true"]:not([aria-hidden="true"])';

const gradientShiftDiagonal = keyframes`
  0% {
    background-position: 100% 100%;
  }
  100% {
    background-position: 0% 0%;
  }
`;

const Wrap = styled.div<{ $rightOffset: number; $compact: boolean }>`
  position: absolute;
  top: 0;
  right: ${(p: { $rightOffset: number }) => p.$rightOffset}px;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 var(--space-8) 10vh;
  text-align: center;
  pointer-events: none;
  overflow: hidden;
  background: var(--color-background-primary);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: linear-gradient(
      135deg,
      var(--color-background-primary) 0%,
      var(--color-mingo-transparent-light) 25%,
      var(--color-mingo-transparent) 50%,
      var(--color-mingo-transparent-light) 75%,
      var(--color-background-primary) 100%
    );
    background-size: 400% 400%;
    animation: ${gradientShiftDiagonal} 6s linear infinite;
    z-index: 1;
  }

  > * {
    position: relative;
    z-index: 3;
  }

  .brand-wordmark {
    display: block;
    width: 328px;
    max-width: 60%;
    height: auto;
    margin: 0 auto;
  }

  .title {
    margin-top: ${(p: { $compact: boolean }) => (p.$compact ? 20 : 30)}px;
    color: var(--color-text-primary);
    font-size: ${(p: { $compact: boolean }) => (p.$compact ? 24 : 28)}px;
    line-height: 48px;
    font-weight: 500;
  }

  .description {
    margin-top: ${(p: { $compact: boolean }) => (p.$compact ? 0 : 8)}px;
    color: var(--color-text-secondary);
    font-size: ${(p: { $compact: boolean }) => (p.$compact ? 16 : 20)}px;
    line-height: ${(p: { $compact: boolean }) => (p.$compact ? 'normal' : '34px')};
    font-weight: 500;
  }
`;

export function useMingoAppBuilderVisible(
  containerRef: React.RefObject<HTMLElement | null>,
  { disabled = false, onVisibleChange }: { disabled?: boolean | undefined; onVisibleChange?: ((visible: boolean) => void) | undefined } = {},
) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (disabled) return undefined;

    const node = containerRef.current;

    if (!node) return undefined;

    const syncVisible = () => {
      const nextVisible = !!node.querySelector(APP_BUILDER_SELECTOR);

      setVisible(nextVisible);

      if (onVisibleChange) onVisibleChange(nextVisible);
    };

    const timer = setTimeout(syncVisible, 0);

    if (typeof MutationObserver === 'undefined') return () => clearTimeout(timer);

    const observer = new MutationObserver(syncVisible);

    observer.observe(node, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-hidden', 'data-mingo-app-builder'],
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [containerRef, disabled, onVisibleChange]);

  return disabled ? false : visible;
}

export interface MingoBuilderEmptyStateProps {
  rightOffset?: number | undefined;
  compact?: boolean | undefined;
}

export default function MingoBuilderEmptyState({ rightOffset = 0, compact = false }: MingoBuilderEmptyStateProps) {
  return (
    <Wrap $rightOffset={rightOffset} $compact={compact} data-mingo-builder-empty-state="true">
      <div>
        <img className="brand-wordmark" src={md.global.SysSettings.aiBrandLogoUrl || mingoLogo} alt="mingo" />
        <div className="title">{_l('正在为您搭建应用...')}</div>
        <div className="description">{_l('确认信息后，即可为您规划应用')}</div>
      </div>
    </Wrap>
  );
}
