import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import lottie from 'lottie-web';

export interface LottiePreviewProps {
  animationData: Record<string, unknown>;
  loop?: boolean | number | undefined;
  autoplay?: boolean | undefined;
  preserveAspectRatio?: string | undefined;
  width?: number | string | undefined;
  height?: number | string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  onComplete?: (() => void) | undefined;
}

export function isReducedMotionPreferred(): boolean {
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-pd-motion') === 'reduced') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export default function LottiePreview({
  animationData,
  loop = false,
  autoplay = true,
  preserveAspectRatio = 'xMidYMid slice',
  width,
  height,
  className,
  style,
  onComplete,
}: LottiePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !animationData) {
      return undefined;
    }

    const reducedMotion = isReducedMotionPreferred();
    const shouldAutoplay = autoplay && !reducedMotion;
    const anim = lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop,
      autoplay: shouldAutoplay,
      animationData,
      rendererSettings: {
        preserveAspectRatio,
      },
    });

    if (reducedMotion) {
      anim.goToAndStop(0, true);
    }

    const handleComplete = () => {
      onCompleteRef.current?.();
    };
    anim.addEventListener('complete', handleComplete);

    return () => {
      anim.removeEventListener('complete', handleComplete);
      anim.destroy();
    };
  }, [animationData, loop, autoplay, preserveAspectRatio]);

  return <div ref={containerRef} className={className} style={{ width, height, ...style }} aria-hidden="true" />;
}
