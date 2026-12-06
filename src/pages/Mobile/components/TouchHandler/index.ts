import { useEffect } from 'react';
import type { ReactNode } from 'react';

export default function TouchHandler(props: { touchClassName: string; onClose: () => void; children?: ReactNode }) {
  const { touchClassName, onClose } = props;
  let startX: number | null = null;
  let startY: number | null = null;

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(touchClassName);

    const touchstart = (e: TouchEvent) => {
      startX = e.changedTouches[0]!.pageX;
      startY = e.changedTouches[0]!.pageY;
    };

    const touchmove = (e: TouchEvent) => {
      let moveEndX = e.changedTouches[0]!.pageX;
      let moveEndY = e.changedTouches[0]!.pageY;
      let X = moveEndX - startX!;
      let Y = moveEndY - startY!;

      if (Math.abs(X) > Math.abs(Y) && X > 160) {
        onClose();
      }
    };

    if (el) {
      el.addEventListener('touchstart', touchstart, false);
      el.addEventListener('touchmove', touchmove, false);
    }

    return () => {
      if (el) {
        el.removeEventListener('touchstart', touchstart, false);
        el.removeEventListener('touchmove', touchmove, false);
      }
    };
  }, []);
  return props.children;
}
