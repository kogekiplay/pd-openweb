import { useLayoutEffect, useRef } from 'react';

const TRANSITION_MS = 300;

function settleHeight(element: HTMLDivElement, expanded: boolean): void {
  element.hidden = !expanded;
  element.style.height = expanded ? '' : '0px';
}

export function animateGroupHeight(element: HTMLDivElement, expanded: boolean): (() => void) | undefined {
  const startHeight = element.hidden ? 0 : element.getBoundingClientRect().height;
  const { style } = element;
  const previousTransition = style.transitionProperty;
  element.hidden = false;
  style.transitionProperty = 'none';

  // 在 0 高度下读内容，避免快速反向时当前高度撑大 scrollHeight。
  style.height = '0px';
  const targetHeight = expanded ? element.scrollHeight : 0;
  if (startHeight === targetHeight) {
    settleHeight(element, expanded);
    style.transitionProperty = previousTransition;
    return undefined;
  }

  style.height = `${startHeight}px`;
  // 提交起点，再恢复 CSS 的 height 过渡。
  void element.offsetHeight;
  style.transitionProperty = previousTransition;
  style.transitionDuration = `${TRANSITION_MS}ms`;
  style.height = `${targetHeight}px`;

  const timer = setTimeout(() => settleHeight(element, expanded), TRANSITION_MS);
  return () => clearTimeout(timer);
}

export default function useGroupHeight(expanded: boolean, animate = true) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<{ element: HTMLDivElement; expanded: boolean }>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const last = previous.current;
    if (!element) {
      previous.current = null;
      return undefined;
    }

    previous.current = { element, expanded };
    if (animate && last?.element === element && last.expanded !== expanded) {
      return animateGroupHeight(element, expanded);
    }

    settleHeight(element, expanded);
    return undefined;
  }, [expanded, animate]);

  return ref;
}
