import type { ComponentType } from 'react';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { transformFileSync } = require('../../../../../scripts/spec-harness.ts') as {
  transformFileSync: (filePath: string, opts?: Record<string, unknown>) => { code: string };
};

interface MotionValueLike {
  get: () => number;
  set: (next: number) => void;
}

// 1. 源码静态约束：移除逐帧 useMotionValueEvent、改用 useReducedMotionConfig，且 IndexSide/ 零桌面现代化标记
for (const filename of ['Animated.tsx', 'index.tsx']) {
  const src = fs.readFileSync(path.join(__dirname, filename), 'utf8');
  assert.equal(
    /desktopModern|desktop-modern|data-pd-desktop|__PD_DESKTOP/i.test(src),
    false,
    `${filename} 禁止包含任何桌面现代化专属标记`,
  );
}
const animatedSrc = fs.readFileSync(path.join(__dirname, 'Animated.tsx'), 'utf8');
assert.equal(animatedSrc.includes('useMotionValueEvent'), false, 'Animated.tsx 必须移除逐帧 useMotionValueEvent');
assert.equal(
  animatedSrc.includes('useReducedMotionConfig'),
  true,
  'Animated.tsx 必须使用 useReducedMotionConfig 响应外层 MotionConfig 与系统偏好',
);

// 2. 真实 motion/react <MotionConfig> 集成测试：覆盖 always / never / user、0 中间帧重渲染、首帧无动画与卸载 stop()
{
  let osReducedMotion = false;
  const mqListeners = new Set<() => void>();
  const fakeMatchMedia = (query: string) => ({
    media: query,
    get matches() {
      return osReducedMotion;
    },
    addEventListener: (_type: string, fn: () => void) => {
      mqListeners.add(fn);
    },
    removeEventListener: (_type: string, fn: () => void) => {
      mqListeners.delete(fn);
    },
    addListener: (fn: () => void) => {
      mqListeners.add(fn);
    },
    removeListener: (fn: () => void) => {
      mqListeners.delete(fn);
    },
  });

  const setOsReducedMotion = (next: boolean) => {
    osReducedMotion = next;
    for (const fn of [...mqListeners]) fn();
  };

  const g = globalThis as unknown as Record<string, unknown>;
  const prevWindow = g['window'];
  g['window'] = { matchMedia: fakeMatchMedia };

  try {
    const motionReact = require('motion/react') as typeof import('motion/react');

    interface HarnessOptions {
      reducedMotionMode: 'always' | 'never' | 'user';
      initialVisible: boolean;
    }

    const createAnimatedHarness = ({ reducedMotionMode, initialVisible }: HarnessOptions) => {
      let animateCalls = 0;
      let stopCalls = 0;
      let activeOnComplete: (() => void) | null = null;
      let currentMotionVal: MotionValueLike | null = null;
      let stateValue: number | undefined;
      let stateWrites = 0;
      let effectDeps: unknown[] | undefined;
      let effectCleanup: (() => void) | void;
      let pendingEffect: (() => (() => void) | void) | null = null;
      let lastIndexSideProps: Record<string, unknown> = {};
      let indexSideRenderCount = 0;

      const FakeIndexSide = (props: Record<string, unknown>) => {
        indexSideRenderCount += 1;
        lastIndexSideProps = props;
        return React.createElement('div', { 'data-pos-x': String(props['posX']) });
      };

      const mod: { exports: { default?: ComponentType<Record<string, unknown>> } } = { exports: {} };
      const { code } = transformFileSync(path.join(__dirname, 'Animated.tsx'), {
        babelrc: false,
        plugins: ['@babel/plugin-transform-modules-commonjs'],
      });
      // eslint-disable-next-line no-new-func
      new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
        if (req === 'react') {
          return {
            ...React,
            useState(init: number) {
              if (stateValue === undefined) stateValue = init;
              const setState = (next: number) => {
                if (next !== stateValue) {
                  stateValue = next;
                  stateWrites += 1;
                }
              };
              return [stateValue, setState];
            },
            useEffect(effect: () => (() => void) | void, deps?: unknown[]) {
              const changed =
                !effectDeps ||
                !deps ||
                deps.length !== effectDeps.length ||
                deps.some((d, i) => !Object.is(d, effectDeps?.[i]));
              if (changed) {
                effectDeps = deps;
                pendingEffect = effect;
              }
            },
          };
        }
        if (req === 'motion/react') {
          return {
            ...motionReact,
            // 保留真实 useReducedMotionConfig（读取真实 MotionConfigContext + 系统 prefers-reduced-motion）
            useReducedMotionConfig: motionReact.useReducedMotionConfig,
            // 跨次 renderToStaticMarkup 保持同一个真实 MotionValue 实例
            useMotionValue: (init: number) => {
              if (!currentMotionVal) {
                currentMotionVal = motionReact.motionValue(init);
              }
              return currentMotionVal;
            },
            animate: (_mv: MotionValueLike, _to: number, opts?: { onComplete?: () => void }) => {
              animateCalls += 1;
              activeOnComplete = opts?.onComplete ?? null;
              return {
                stop: () => {
                  stopCalls += 1;
                },
              };
            },
          };
        }
        if (req === 'src/utils/spring') return { SPRING_DEFAULT: { type: 'spring', stiffness: 300, damping: 30 } };
        if (req === './index') return { __esModule: true, default: FakeIndexSide };
        return require(req);
      });

      const AnimatedIndexSide = mod.exports.default;
      assert.ok(AnimatedIndexSide, 'AnimatedIndexSide 默认导出缺失');

      const render = (visible: boolean, mode = reducedMotionMode) => {
        renderToStaticMarkup(
          React.createElement(
            motionReact.MotionConfig,
            { reducedMotion: mode },
            React.createElement(AnimatedIndexSide, { visible, onClose: () => {} }),
          ),
        );
        if (pendingEffect) {
          const fn = pendingEffect;
          pendingEffect = null;
          if (typeof effectCleanup === 'function') effectCleanup();
          effectCleanup = fn();
        }
        return lastIndexSideProps;
      };

      const unmount = () => {
        if (typeof effectCleanup === 'function') {
          effectCleanup();
          effectCleanup = undefined;
        }
      };

      // 初始挂载
      const mountedProps = render(initialVisible);
      return {
        mountedProps,
        render,
        unmount,
        getMotionVal: () => currentMotionVal,
        getPosX: () => stateValue,
        getStateWrites: () => stateWrites,
        getAnimateCalls: () => animateCalls,
        getStopCalls: () => stopCalls,
        getRenderCount: () => indexSideRenderCount,
        completeAnimation: () => {
          assert.ok(activeOnComplete, 'animate 必须注册 onComplete 回调');
          activeOnComplete();
        },
      };
    };

    // 2a. 系统允许动效 + <MotionConfig reducedMotion="always">：不启动弹簧，展开与收起均立即瞬达
    setOsReducedMotion(false);
    {
      const h = createAnimatedHarness({ reducedMotionMode: 'always', initialVisible: false });
      assert.equal(h.mountedProps['posX'], -352, '挂载首帧静止在 -352');
      assert.equal(h.getAnimateCalls(), 0, '首帧不得播放入场动画');

      // visible: false -> true
      h.render(true);
      assert.equal(h.getAnimateCalls(), 0, 'MotionConfig reducedMotion="always" 下展开不得启动弹簧');
      assert.equal(h.getMotionVal()?.get(), 0, 'MotionConfig reducedMotion="always" 下 x 必须立即瞬达 0');
      assert.equal(h.getPosX(), 0, 'MotionConfig reducedMotion="always" 下 settledPosX 必须立即为 0（骨架屏不滞留）');
      const settledOpen = h.render(true);
      assert.equal(settledOpen['posX'], 0);

      // visible: true -> false
      h.render(false);
      assert.equal(h.getAnimateCalls(), 0, 'MotionConfig reducedMotion="always" 下收起不得启动弹簧');
      assert.equal(h.getMotionVal()?.get(), -352, 'MotionConfig reducedMotion="always" 下 x 必须立即瞬达 -352');
      assert.equal(h.getPosX(), -352, 'MotionConfig reducedMotion="always" 下 settledPosX 必须立即为 -352');
      h.unmount();
    }

    // 2b. <MotionConfig reducedMotion="never">：即使系统 prefers-reduced-motion=reduce，仍走弹簧且中间帧 0 次重渲染
    setOsReducedMotion(true);
    {
      const h = createAnimatedHarness({ reducedMotionMode: 'never', initialVisible: false });
      assert.equal(h.getAnimateCalls(), 0);

      const openingProps = h.render(true);
      assert.equal(openingProps['posX'], -352, '展开动画进行中 posX 保持非零以维持骨架屏语义');
      assert.equal(h.getAnimateCalls(), 1, 'MotionConfig reducedMotion="never" 即使系统减弱动效也必须走弹簧');

      const writesBeforeFrames = h.getStateWrites();
      const rendersBeforeFrames = h.getRenderCount();
      for (let frame = 1; frame <= 30; frame += 1) {
        h.getMotionVal()?.set(-352 + Math.round((352 * frame) / 31));
      }
      assert.equal(h.getStateWrites(), writesBeforeFrames, '动画中间帧推进绝不能触发 React state 更新');
      assert.equal(h.getRenderCount(), rendersBeforeFrames, '动画中间帧推进期间 IndexSide 必须 0 次重渲染');

      h.completeAnimation();
      assert.equal(h.getStateWrites(), writesBeforeFrames + 1);
      assert.equal(h.getPosX(), 0);
      const settled = h.render(true);
      assert.equal(settled['posX'], 0);

      h.unmount();
      assert.equal(h.getStopCalls(), 1, '卸载时必须调用 controls.stop() 清理动画');
    }

    // 2c. <MotionConfig reducedMotion="user">（默认）：严格跟随系统 prefers-reduced-motion
    setOsReducedMotion(false);
    {
      const h = createAnimatedHarness({ reducedMotionMode: 'user', initialVisible: false });
      const opening = h.render(true);
      assert.equal(opening['posX'], -352);
      assert.equal(h.getAnimateCalls(), 1, 'reducedMotion="user" + OS 允许动效时必须启动弹簧');

      const writesBefore = h.getStateWrites();
      for (let frame = 1; frame <= 20; frame += 1) {
        h.getMotionVal()?.set(-352 + frame * 15);
      }
      assert.equal(h.getStateWrites(), writesBefore, '中间帧 0 次 React 重渲染');
      h.completeAnimation();
      assert.equal(h.getPosX(), 0);
      h.unmount();
      assert.equal(h.getStopCalls(), 1);
    }

    setOsReducedMotion(true);
    {
      const h = createAnimatedHarness({ reducedMotionMode: 'user', initialVisible: false });
      h.render(true);
      assert.equal(h.getAnimateCalls(), 0, 'reducedMotion="user" + OS prefers-reduced-motion=reduce 时必须跳过弹簧');
      assert.equal(h.getMotionVal()?.get(), 0);
      assert.equal(h.getPosX(), 0);
      h.unmount();
    }
  } finally {
    if (prevWindow === undefined) delete g['window'];
    else g['window'] = prevWindow;
  }
}

// 3. 直接渲染 IndexSide（有/无 motionX）均兼容
{
  const loadIndexSide = () => {
    const mod: { exports: { default?: React.ComponentType<Record<string, unknown>> } } = { exports: {} };
    const { code } = transformFileSync(path.join(__dirname, 'index.tsx'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    const FakeMotionDiv = ({ children, ...rest }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement('div', { 'data-motion-div': '1', className: rest['className'] as string }, children);
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', code)(mod, mod.exports, (req: string) => {
      if (req === 'antd') {
        return {
          Dropdown: ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children),
          Menu: Object.assign(({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children), {
            Item: ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children),
          }),
        };
      }
      if (req === 'motion/react') return { motion: { div: FakeMotionDiv } };
      if (req === 'ming-ui') {
        return {
          Icon: () => React.createElement('i'),
          MdLink: ({ children }: { children?: React.ReactNode }) => React.createElement('a', null, children),
        };
      }
      if (req === 'ming-ui/components/ClickAway') return { __esModule: true, default: { wrap: (c: unknown) => c } };
      if (req === 'src/router/navigateTo') return { navigateTo: () => {} };
      if (req === './Content') return { __esModule: true, default: () => React.createElement('section', null, 'content') };
      if (req.endsWith('.less')) return {};
      return require(req);
    });
    assert.ok(mod.exports.default, 'IndexSide 默认导出缺失');
    return mod.exports.default;
  };

  const g = globalThis as unknown as Record<string, unknown>;
  const prevL = g['_l'];
  try {
    g['_l'] = (s: string) => s;
    const IndexSide = loadIndexSide();

    // 不传 motionX：100% 保留原有 translate3d(${posX}px,0,0)
    const legacyHtml = renderToStaticMarkup(React.createElement(IndexSide, { posX: -120, onClose: () => {} }));
    assert.match(legacyHtml, /class="indexSideWrap"/);
    assert.match(legacyHtml, /transform:translate3d\(-120px,0,0\)/);
    assert.equal(legacyHtml.includes('data-motion-div'), false);

    // 传入 motionX：使用 GPU 合成层 <motion.div>
    const motionHtml = renderToStaticMarkup(
      React.createElement(IndexSide, { posX: 0, motionX: { get: () => 0 }, onClose: () => {} }),
    );
    assert.match(motionHtml, /data-motion-div="1"/);
    assert.match(motionHtml, /class="indexSideWrap"/);
  } finally {
    if (prevL === undefined) delete g['_l'];
    else g['_l'] = prevL;
  }
}

console.log(
  'IndexSide/Animated.spec: 真实 MotionConfig(always/never/user) / 0 中间帧重渲染 / 卸载 stop() / 无 motionX 经典回退断言全部通过',
);
