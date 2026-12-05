process.env['NODE_ENV'] = 'development';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { transformSync } = require('../../../../../scripts/spec-harness.ts') as {
  transformSync: (source: string, options: import('@babel/core').InputOptions) => { code: string };
};

const previewFile = path.resolve(__dirname, 'LottiePreview.tsx');
const menuFile = path.resolve(__dirname, 'AddViewDisplayMenu.tsx');
const previewSource = fs.readFileSync(previewFile, 'utf8');
const menuSource = fs.readFileSync(menuFile, 'utf8');

// 1. 源码契约：AddViewDisplayMenu 彻底移除 react-lottie 引用，改为懒加载 LottiePreview 且保留 234px 防跳动预留
assert.doesNotMatch(menuSource, /['"]react-lottie['"]/, 'AddViewDisplayMenu.tsx 不得残留 react-lottie 引用');
assert.doesNotMatch(menuSource, /^import .* from ['"]\.\/lottie\//m);
assert.match(menuSource, /import\(['"]\.\/LottiePreview['"]\)/);
assert.match(menuSource, /min-height:\s*234px;/);

// 2. 轻量 Hook 沙盒验证 LottiePreview 正常播放、减弱动效静止首帧、切换 animationData 与卸载 destroy() 清理
interface MockAnim {
  params: Record<string, unknown>;
  goToAndStopCalls: Array<[number, boolean]>;
  destroyCalls: number;
  listeners: Map<string, Set<() => void>>;
  goToAndStop: (frame: number, isFrame: boolean) => void;
  destroy: () => void;
  addEventListener: (name: string, fn: () => void) => void;
  removeEventListener: (name: string, fn: () => void) => void;
  emit: (name: string) => void;
}

const loadedAnims: MockAnim[] = [];
const mockLottie = {
  loadAnimation(params: Record<string, unknown>): MockAnim {
    const listeners = new Map<string, Set<() => void>>();
    const anim: MockAnim = {
      params,
      goToAndStopCalls: [],
      destroyCalls: 0,
      listeners,
      goToAndStop(frame: number, isFrame: boolean) {
        anim.goToAndStopCalls.push([frame, isFrame]);
      },
      destroy() {
        anim.destroyCalls += 1;
      },
      addEventListener(name: string, fn: () => void) {
        const set = listeners.get(name) ?? new Set<() => void>();
        set.add(fn);
        listeners.set(name, set);
      },
      removeEventListener(name: string, fn: () => void) {
        listeners.get(name)?.delete(fn);
      },
      emit(name: string) {
        for (const fn of listeners.get(name) ?? []) fn();
      },
    };
    loadedAnims.push(anim);
    return anim;
  },
};

function createHookHarness() {
  const refs: Array<{ current: unknown }> = [];
  let refIdx = 0;
  let effectCleanup: (() => void) | undefined;
  let lastDeps: readonly unknown[] | undefined;
  let pendingEffect: (() => (() => void) | void) | undefined;

  const reactStub = {
    useRef<T>(initial: T): { current: T } {
      const idx = refIdx++;
      if (!refs[idx]) refs[idx] = { current: initial };
      return refs[idx] as { current: T };
    },
    useEffect(fn: () => (() => void) | void, deps: readonly unknown[]) {
      const changed = !lastDeps || deps.length !== lastDeps.length || deps.some((d, i) => !Object.is(d, lastDeps![i]));
      if (changed) {
        lastDeps = deps;
        pendingEffect = fn;
      }
    },
  };

  const moduleObj = { exports: {} as Record<string, unknown> };
  const compiled = transformSync(previewSource, { filename: previewFile }).code;
  new Function('module', 'exports', 'require', compiled)(
    moduleObj,
    moduleObj.exports,
    (specifier: string): unknown => {
      switch (specifier) {
        case 'react':
          return reactStub;
        case 'react/jsx-runtime':
          return require('react/jsx-runtime');
        case 'lottie-web':
          return { __esModule: true, default: mockLottie };
        default:
          throw new Error(`Unexpected import: ${specifier}`);
      }
    },
  );

  const LottiePreview = moduleObj.exports['default'] as (props: Record<string, unknown>) => {
    type: string;
    props: Record<string, unknown>;
  };
  const fakeContainer = { tagName: 'DIV' };

  return {
    render(props: Record<string, unknown>) {
      refIdx = 0;
      pendingEffect = undefined;
      const vnode = LottiePreview(props);
      assert.equal(vnode.type, 'div');
      assert.equal(vnode.props['aria-hidden'], 'true');
      const refObj = vnode.props['ref'] as { current: unknown };
      refObj.current = fakeContainer;
      if (pendingEffect) {
        effectCleanup?.();
        const cleanup = pendingEffect();
        effectCleanup = typeof cleanup === 'function' ? cleanup : undefined;
      }
      return vnode;
    },
    unmount() {
      effectCleanup?.();
      effectCleanup = undefined;
    },
    fakeContainer,
  };
}

const g = globalThis as unknown as {
  document?: { documentElement: { getAttribute: (name: string) => string | null } };
  window?: { matchMedia?: (query: string) => { matches: boolean } };
};
const prevDocument = g.document;
const prevWindow = g.window;

try {
  // 2a. 正常播放 + onComplete + 切换 animationData 销毁旧实例 + 卸载 destroy()
  let motionAttr: string | null = 'full';
  let mediaReduced = false;
  g.document = {
    documentElement: {
      getAttribute: (name: string) => (name === 'data-pd-motion' ? motionAttr : null),
    },
  };
  g.window = {
    matchMedia: () => ({ matches: mediaReduced }),
  };

  const harness = createHookHarness();
  const dataA = { v: '5.0.0', nm: 'sheet' };
  const dataB = { v: '5.0.0', nm: 'board' };
  let completed = 0;

  harness.render({
    animationData: dataA,
    loop: false,
    autoplay: true,
    onComplete: () => {
      completed += 1;
    },
  });

  assert.equal(loadedAnims.length, 1);
  const anim1 = loadedAnims[0]!;
  assert.strictEqual(anim1.params['container'], harness.fakeContainer);
  assert.equal(anim1.params['renderer'], 'svg');
  assert.equal(anim1.params['loop'], false);
  assert.equal(anim1.params['autoplay'], true);
  assert.strictEqual(anim1.params['animationData'], dataA);
  assert.deepEqual(anim1.params['rendererSettings'], { preserveAspectRatio: 'xMidYMid slice' });
  assert.equal(anim1.goToAndStopCalls.length, 0);

  anim1.emit('complete');
  assert.equal(completed, 1);

  // 切换 animationData 必须先销毁旧实例再加载新实例
  harness.render({
    animationData: dataB,
    loop: false,
    autoplay: true,
    onComplete: () => {
      completed += 10;
    },
  });
  assert.equal(anim1.destroyCalls, 1, '切换 animationData 时必须销毁旧动画');
  assert.equal(anim1.listeners.get('complete')?.size ?? 0, 0, '旧实例 complete 监听必须解绑');
  assert.equal(loadedAnims.length, 2);
  const anim2 = loadedAnims[1]!;
  assert.strictEqual(anim2.params['animationData'], dataB);
  anim2.emit('complete');
  assert.equal(completed, 11);

  harness.unmount();
  assert.equal(anim2.destroyCalls, 1, '卸载时必须调用 destroy()');

  // 2b. data-pd-motion="reduced" 时 autoplay=false 且静止首帧 goToAndStop(0, true)
  motionAttr = 'reduced';
  const reducedHarness = createHookHarness();
  reducedHarness.render({ animationData: dataA, autoplay: true });
  const anim3 = loadedAnims[2]!;
  assert.equal(anim3.params['autoplay'], false, '减弱动效下 autoplay 必须为 false');
  assert.deepEqual(anim3.goToAndStopCalls, [[0, true]], '减弱动效下必须调用 goToAndStop(0, true) 渲染首帧');
  reducedHarness.unmount();
  assert.equal(anim3.destroyCalls, 1);

  // 2c. prefers-reduced-motion: reduce 同样静止首帧
  motionAttr = 'full';
  mediaReduced = true;
  const mediaHarness = createHookHarness();
  mediaHarness.render({ animationData: dataB, autoplay: true });
  const anim4 = loadedAnims[3]!;
  assert.equal(anim4.params['autoplay'], false);
  assert.deepEqual(anim4.goToAndStopCalls, [[0, true]]);
  mediaHarness.unmount();
  assert.equal(anim4.destroyCalls, 1);
} finally {
  if (prevDocument === undefined) delete g.document;
  else g.document = prevDocument;
  if (prevWindow === undefined) delete g.window;
  else g.window = prevWindow;
}

console.log('ViewItems/LottiePreview.spec: 播放/减弱动效首帧静止/切换销毁与零 react-lottie 契约全部通过');

async function verifyHoverPreviews() {
  const React: typeof import('react') = require('react');
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  const { document } = browser;
  const container = document.createElement('div');
  document.body.append(container);
  Object.assign(globalThis, {
    window: browser,
    document,
    IS_REACT_ACT_ENVIRONMENT: true,
    md: { global: { Account: { projects: [] }, SysSettings: { enableMap: true } } },
    _l: (text: string) => text,
  });
  const { createRoot } = require('react-dom/client');
  const files = {
    sheet: 'table', board: 'board', calendar: 'calendar', gallery: 'gallery', detail: 'detail',
    structure: 'structure', map: 'map', gunter: 'gantt', resource: 'resources',
  };
  const views = Object.keys(files).map(id => ({ id, text: id }));
  const imports: string[] = [];
  let failBoard = true;
  const Trigger = ({ children, popup }: { children: import('react').ReactNode; popup: import('react').ReactNode }) => {
    const [visible, setVisible] = React.useState(false);
    return React.createElement('section', {
      onMouseOver: () => setVisible(true),
      onMouseOut: () => setVisible(false),
    }, children, visible && popup);
  };
  const code = transformSync(menuSource, {
    filename: menuFile,
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  }).code;
  const module = { exports: {} as { default?: import('react').ComponentType<Record<string, unknown>> } };
  new Function('module', 'exports', 'require', code)(module, module.exports, (request: string): unknown => {
    if (request === '@rc-component/trigger') return Trigger;
    if (request === 'ming-ui') return { Icon: () => null };
    if (request === 'src/components/checkPermission') return { checkPermission: () => false };
    if (request === 'src/pages/Admin/enum') return { PERMISSION_ENUM: {} };
    if (request === 'src/pages/worksheet/constants/enum.js') return { VIEW_TYPE_ICON: views };
    if (request === './LottiePreview') {
      return ({ animationData }: { animationData: { name: string } }) =>
        React.createElement('output', null, animationData.name);
    }
    if (request.startsWith('./lottie/')) {
      imports.push(request);
      if (failBoard && request === './lottie/board.json') throw new Error('Chunk unavailable');
      return { name: request };
    }
    if (request.startsWith('src/') || request === './img/customview.png') return {};
    return require(request);
  });
  const { default: AddViewDisplayMenu } = module.exports;
  assert.ok(AddViewDisplayMenu);
  const selected: unknown[] = [];
  const root = createRoot(container);
  try {
    await React.act(async () => root.render(React.createElement(AddViewDisplayMenu, { onClick: (view: unknown) => selected.push(view) })));
    assert.deepEqual(imports, []);
    const triggers = [...container.querySelectorAll('section')];
    assert.equal(triggers.length, views.length);
    const hover = async (index: number, entering: boolean) => {
      await React.act(async () => {
        triggers[index]?.dispatchEvent(new browser.MouseEvent(entering ? 'mouseover' : 'mouseout', { bubbles: true }));
      });
    };
    await hover(1, true);
    assert.equal(container.querySelector('output'), null);
    await hover(1, false);
    failBoard = false;
    for (const [index, name] of Object.values(files).entries()) {
      const expected = `./lottie/${name}.json`;
      const previousCount = imports.length;
      await hover(index, true);
      assert.equal(container.querySelector('output')?.textContent, expected);
      assert.deepEqual(imports.slice(previousCount), [expected]);
      await hover(index, false);
      assert.equal(container.querySelector('output'), null);
    }
    await React.act(async () => container.querySelector<import('happy-dom').HTMLElement>('.viewTypeItem')?.click());
    assert.deepEqual(selected, [{ id: 'sheet' }]);
  } finally {
    await React.act(async () => root.unmount());
    await browser.close();
  }
  console.log('AddViewDisplayMenu: nine on-hover payloads, failed-load retry and view selection passed');
}

verifyHoverPreviews().catch(error => { console.error(error); process.exitCode = 1; });
