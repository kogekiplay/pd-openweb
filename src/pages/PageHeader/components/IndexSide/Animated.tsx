import { useEffect, useState } from 'react';
import { animate, useMotionValue, useReducedMotionConfig } from 'motion/react';
import { SPRING_DEFAULT } from 'src/utils/spring';
import IndexSide from './index';

/** 收起时的横向位移，与 IndexSide 自己的 defaultProps.posX 保持一致。 */
const CLOSED_X = -352;

/**
 * 统一三处页头的侧栏滑入动画（NativeHeader / HubAndPluginHeader / AppPkgHeader-AppDetail）。
 *
 * 性能设计：
 *   - 动画位移通过 MotionValue (`motionX`) 直驱 GPU 合成层 `<motion.div style={{ x: motionX }}>`，
 *     彻底消除每帧 `setState` 触发的 60fps 全子树 React 重渲染；
 *   - `Content.tsx` 仅在 `loading && posX !== 0` 时展示骨架屏，因此仅在状态切换与 `onComplete`
 *     落地时更新一次 `settledPosX`，动画中间帧 0 次 React 重渲染；
 *   - 通过 `useReducedMotionConfig()` 合并外层 `<MotionConfig reducedMotion="always" | "never" | "user">`
 *     与系统 `prefers-reduced-motion`，减弱动效模式下直接瞬达目标位置。
 */
export default function AnimatedIndexSide(props: { visible?: boolean; [key: string]: unknown }) {
  const { visible } = props;
  const target = visible ? 0 : CLOSED_X;
  const shouldReduceMotion = Boolean(useReducedMotionConfig());
  // 挂载即取目标值：保持无首帧入场动画的既有语义。
  const x = useMotionValue(target);
  const [settledPosX, setSettledPosX] = useState(target);

  useEffect(() => {
    if (shouldReduceMotion || x.get() === target) {
      x.set(target);
      setSettledPosX(target);
      return undefined;
    }

    if (target === CLOSED_X) {
      setSettledPosX(CLOSED_X);
    }

    const controls = animate(x, target, {
      ...SPRING_DEFAULT,
      onComplete: () => {
        setSettledPosX(target);
      },
    });
    return () => {
      controls.stop();
    };
  }, [target, shouldReduceMotion, x]);

  return <IndexSide {...props} posX={settledPosX} motionX={x} />;
}
