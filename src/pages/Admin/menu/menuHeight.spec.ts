const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { mock }: typeof import('node:test') = require('node:test');

const harness = require('../../../../scripts/spec-harness.ts') as {
  transformFileSync: (filePath: string) => { code?: string | null } | null;
  jsxRuntimeFrom: <E>(createElement: (type: unknown, props: Record<string, unknown>, ...children: unknown[]) => E) => unknown;
};

interface MockSubListStyle {
  height: string;
  transitionProperty: string;
  transitionDuration: string;
}

interface MockSubListElement {
  style: MockSubListStyle;
  contentHeight: number;
  renderedHeight: number | undefined;
  readonly scrollHeight: number;
  readonly offsetHeight: number;
  getBoundingClientRect(): { height: number };
}

function mockSubList(contentHeight: number, initialHeight = '0px') {
  const style: MockSubListStyle = {
    height: initialHeight,
    transitionProperty: 'height',
    transitionDuration: '',
  };
  const startHeights: string[] = [];
  let reflowCount = 0;

  const element: MockSubListElement = {
    style,
    contentHeight,
    renderedHeight: undefined,
    get scrollHeight() {
      const explicit = style.height === 'auto' || style.height === '' ? 0 : Number.parseFloat(style.height) || 0;
      return Math.max(this.contentHeight, explicit);
    },
    get offsetHeight() {
      assert.equal(style.transitionProperty, 'none', '强制回流前必须先关闭 transitionProperty');
      reflowCount += 1;
      startHeights.push(style.height);
      return Math.round(
        style.height === 'auto' || style.height === '' ? this.contentHeight : Number.parseFloat(style.height) || 0,
      );
    },
    getBoundingClientRect() {
      return {
        height:
          this.renderedHeight ??
          (style.height === 'auto' || style.height === ''
            ? this.contentHeight
            : Number.parseFloat(style.height) || 0),
      };
    },
  };

  return {
    element,
    startHeights,
    getReflowCount: () => reflowCount,
  };
}

interface AdminMenuModuleExports {
  stripIconPrefix: (icon?: string) => string;
  shouldReduceAdminMenuMotion: () => boolean;
  animateAdminSubListHeight: (
    element: MockSubListElement,
    expanded: boolean,
    reducedMotion?: boolean,
  ) => (() => void) | undefined;
  AdminMenuSubList: (props: { expanded: boolean; className?: string; children?: unknown }) => {
    type: unknown;
    props: Record<string, unknown>;
  };
}

// 轻量 React Hook 驱动，用于在纯 Node 环境里验证 AdminMenuSubList 的 mount / update / unmount 生命周期
function loadAdminMenuModule() {
  let activeRefs: Array<{ current: unknown }> = [];
  let refCursor = 0;
  let lastEffectDeps: unknown[] | undefined;
  let lastEffectCleanup: (() => void) | undefined;
  let pendingEffect: (() => void | (() => void)) | null = null;

  const fakeReact = {
    Component: class Component {},
    useRef<T>(initialValue: T) {
      if (refCursor >= activeRefs.length) {
        activeRefs.push({ current: initialValue });
      }
      const ref = activeRefs[refCursor] as { current: T };
      refCursor += 1;
      return ref;
    },
    useLayoutEffect(effect: () => void | (() => void), deps?: unknown[]) {
      const depsChanged =
        !lastEffectDeps ||
        !deps ||
        deps.length !== lastEffectDeps.length ||
        deps.some((dep, i) => !Object.is(dep, lastEffectDeps![i]));
      if (depsChanged) {
        lastEffectDeps = deps ? [...deps] : undefined;
        pendingEffect = effect;
      }
    },
    createElement(type: unknown, props: Record<string, unknown>, ...children: unknown[]) {
      return { type, props: { ...props, children } };
    },
  };

  const jsxRuntime = harness.jsxRuntimeFrom(fakeReact.createElement);
  const indexPath = path.join(__dirname, 'index.tsx');
  const transformed = harness.transformFileSync(indexPath);
  assert.ok(transformed?.code, '编译 src/pages/Admin/menu/index.tsx 失败');

  const mod: { exports: Partial<AdminMenuModuleExports> } = { exports: {} };
  const noop = () => undefined;
  const passthrough = <T,>(x: T): T => x;

  const localRequire = (request: string): unknown => {
    if (request === 'react') return fakeReact;
    if (request === 'react/jsx-runtime') return jsxRuntime;
    if (request === 'classnames') return require('classnames');
    if (request === 'lodash') return require('lodash');
    if (request === './index.less') return {};
    if (request === 'react-redux') return { shallowEqual: Object.is };
    if (request === 'react-router') return { generatePath: noop, matchPath: noop };
    if (request === '@rc-component/trigger') return noop;
    if (request === 'ming-ui') return { Icon: noop, MdLink: noop, UpgradeIcon: noop };
    if (request === 'ming-ui/antd-components') return { Tooltip: noop };
    if (request === 'src/router/navigateTo') return { navigateTo: noop };
    if (request === 'src/utils/common') return { getPathWithoutSubPath: passthrough };
    if (request === 'src/utils/enum') return { VersionProductType: {} };
    if (request === 'src/utils/project') return { getCurrentProject: () => ({}), getFeatureStatus: () => '1' };
    if (request === '../../../router/withRouter') return passthrough;
    if (request === '../config') return { getProjectIdFromPath: () => 'proj-1' };
    return require(request);
  };

  const fn = new Function('require', 'module', 'exports', transformed.code);
  fn(localRequire, mod, mod.exports);

  const exportsObj = mod.exports as AdminMenuModuleExports;

  const mountSubList = (element: MockSubListElement, initialExpanded: boolean) => {
    activeRefs = [];
    refCursor = 0;
    lastEffectDeps = undefined;
    lastEffectCleanup = undefined;
    pendingEffect = null;

    const flush = (expanded: boolean) => {
      refCursor = 0;
      const tree = exportsObj.AdminMenuSubList({
        expanded,
        className: 'manageItems overflowHidden',
      });
      assert.equal(tree.type, 'ul');
      assert.equal(tree.props['className'], 'manageItems overflowHidden');
      if (activeRefs[0]) {
        activeRefs[0].current = element;
      }
      if (pendingEffect) {
        const effectToRun = pendingEffect;
        pendingEffect = null;
        if (lastEffectCleanup) {
          lastEffectCleanup();
          lastEffectCleanup = undefined;
        }
        const cleanup = effectToRun();
        if (typeof cleanup === 'function') {
          lastEffectCleanup = cleanup;
        }
      }
    };

    flush(initialExpanded);

    return {
      update(expanded: boolean) {
        flush(expanded);
      },
      unmount() {
        if (lastEffectCleanup) {
          lastEffectCleanup();
          lastEffectCleanup = undefined;
        }
      },
    };
  };

  return { exportsObj, mountSubList };
}

const { exportsObj, mountSubList } = loadAdminMenuModule();
const { animateAdminSubListHeight, shouldReduceAdminMenuMotion, stripIconPrefix } = exportsObj;

// 1. 源码守卫：严禁残留 * 48 硬编码高度，并统一走 <Icon />
{
  const source = fs.readFileSync(path.join(__dirname, 'index.tsx'), 'utf8');
  assert.equal(/\*\s*48\b/.test(source), false, 'src/pages/Admin/menu/index.tsx 不得残留 * 48 硬编码高度');
  assert.equal(/subMenuList\.length\s*\*/.test(source), false, '不得按 subMenuList.length 估算展开高度');
  assert.match(source, /<AdminMenuSubList\b/, '展开分组列表必须使用 AdminMenuSubList');
  assert.match(source, /<Icon\b[^>]*icon=\{stripIconPrefix\(icon\)\}/, '左侧导航分组图标必须走 <Icon />');
  assert.match(
    source,
    /<Icon\b[^>]*icon=\{isExtend\s*\?\s*'back-02'\s*:\s*'next-02'\}/,
    '侧栏收起/展开按钮图标必须走 <Icon />',
  );
  assert.match(
    source,
    /<Icon\b[^>]*icon=\{isExpanded\s*\?\s*'arrow-down-border'\s*:\s*'arrow-up-border'\}/,
    '分组展开箭头图标必须走 <Icon />',
  );
}

// 2. stripIconPrefix 正确剥离 icon- 前缀
assert.equal(stripIconPrefix('icon-home_page'), 'home_page');
assert.equal(stripIconPrefix('icon-device_hub'), 'device_hub');
assert.equal(stripIconPrefix('security'), 'security');
assert.equal(stripIconPrefix(undefined), '');

mock.timers.enable({ apis: ['setTimeout'] });
try {
  // 3. 覆盖三档密度（紧凑 28px / 标准 34px / 舒展 40px）展开与收起过渡，展开后归 auto（零留白）
  for (const rowHeight of [28, 34, 40]) {
    const itemCount = 5;
    const itemGap = 4;
    const realHeight = (rowHeight + itemGap) * itemCount;
    const { element, startHeights } = mockSubList(realHeight);

    const stopOpen = animateAdminSubListHeight(element, true, false);
    assert.ok(stopOpen, '展开过渡应返回清理函数');
    assert.equal(element.style.transitionDuration, '200ms');
    assert.equal(element.style.height, `${realHeight}px`);

    mock.timers.tick(199);
    assert.equal(element.style.height, `${realHeight}px`, '200ms 前应保持目标像素高度过渡');

    mock.timers.tick(1);
    assert.equal(element.style.height, 'auto', '展开完成后必须恢复 height: auto，杜绝底部留白');
    assert.equal(element.style.transitionDuration, '');

    // 模拟在展开态切换密度（例如切换到紧凑 28px）或子项被私有化配置过滤减少：height: auto 自动贴合新高度
    const nextHeight = (28 + itemGap) * 4;
    element.contentHeight = nextHeight;
    assert.equal(element.getBoundingClientRect().height, nextHeight, 'auto 高度应立即贴合新密度/过滤后内容');

    // 收起：从当前实测高度平滑归 0px
    const stopClose = animateAdminSubListHeight(element, false, false);
    assert.ok(stopClose, '收起过渡应返回清理函数');
    assert.deepEqual(startHeights, ['0px', `${nextHeight}px`]);
    assert.equal(element.style.height, '0px');
    assert.equal(element.style.transitionDuration, '200ms');

    mock.timers.tick(200);
    assert.equal(element.style.height, '0px');
    assert.equal(element.style.transitionDuration, '');
  }

  // 4. 快速连点反转：取消未完成 timer、以当前渲染高度为起点并重测 scrollHeight
  {
    const { element, startHeights } = mockSubList(220);
    const stopOpening = animateAdminSubListHeight(element, true, false);
    assert.ok(stopOpening);
    mock.timers.tick(80);
    element.renderedHeight = 96.5;
    stopOpening();

    const stopClosing = animateAdminSubListHeight(element, false, false);
    assert.ok(stopClosing);
    assert.equal(element.style.height, '0px');
    mock.timers.tick(60);
    element.renderedHeight = 42.25;
    element.contentHeight = 168;
    stopClosing();

    const stopReopen = animateAdminSubListHeight(element, true, false);
    assert.ok(stopReopen);
    assert.deepEqual(startHeights, ['0px', '96.5px', '42.25px']);
    assert.equal(element.style.height, '168px');

    // 若旧 timer 未被取消，这里会在 t=120ms/140ms 误触发把 height 改坏
    mock.timers.tick(199);
    assert.equal(element.style.height, '168px');
    mock.timers.tick(1);
    assert.equal(element.style.height, 'auto');
  }

  // 5. 组件生命周期：挂载直接落位、连点自动清理旧 timer、卸载清理未完成 timer
  {
    const { element } = mockSubList(190);
    const mounted = mountSubList(element, false);
    assert.equal(element.style.height, '0px', '初始收起态应直接落位 0px');

    mounted.update(true);
    assert.equal(element.style.height, '190px', '展开切换应过渡到实测 scrollHeight');

    mock.timers.tick(100);
    element.renderedHeight = 110;
    // 中途卸载：必须清理 timer，后续 tick 不得再把 height 改成 auto
    mounted.unmount();
    element.style.height = '110px';
    mock.timers.tick(200);
    assert.equal(element.style.height, '110px', '卸载后未完成 timer 必须被清理');
  }

  // 6. 尊重 data-pd-motion="reduced" 与 prefers-reduced-motion: reduce
  {
    const prevDocument = globalThis.document;
    const prevWindow = globalThis.window;
    try {
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: {
          documentElement: {
            getAttribute: (name: string) => (name === 'data-pd-motion' ? 'reduced' : null),
          },
        },
      });
      assert.equal(shouldReduceAdminMenuMotion(), true, 'data-pd-motion="reduced" 必须触发降噪模式');

      const { element } = mockSubList(200);
      const stop = animateAdminSubListHeight(element, true);
      assert.equal(stop, undefined, '降噪模式下不应启动过渡 timer');
      assert.equal(element.style.height, 'auto', '降噪模式展开应直接落位 auto');

      const stopClose = animateAdminSubListHeight(element, false);
      assert.equal(stopClose, undefined, '降噪模式收起不应启动过渡 timer');
      assert.equal(element.style.height, '0px', '降噪模式收起应直接落位 0px');

      // 切换回非 data-pd-motion="reduced"，验证 prefers-reduced-motion: reduce 媒体查询
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: {
          documentElement: {
            getAttribute: () => 'full',
          },
        },
      });
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: {
          matchMedia: (query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)',
          }),
        },
      });
      assert.equal(shouldReduceAdminMenuMotion(), true, 'prefers-reduced-motion: reduce 必须触发降噪模式');
    } finally {
      if (prevDocument === undefined) {
        delete (globalThis as Record<string, unknown>)['document'];
      } else {
        Object.defineProperty(globalThis, 'document', { configurable: true, value: prevDocument });
      }
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>)['window'];
      } else {
        Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
      }
    }
  }

  // 7. 空列表（例如全部子项被私有化开关隐藏）安全无 timer 落位
  {
    const { element } = mockSubList(0);
    assert.equal(animateAdminSubListHeight(element, true, false), undefined);
    assert.equal(element.style.height, 'auto');
    assert.equal(animateAdminSubListHeight(element, false, false), undefined);
    assert.equal(element.style.height, '0px');
  }
} finally {
  mock.timers.reset();
}

console.log('PASS Admin/menu/menuHeight.spec: 实测高度展开/收起、归 auto 零留白、快速反转、卸载清理与降噪全部通过');
