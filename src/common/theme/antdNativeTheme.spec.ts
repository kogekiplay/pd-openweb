import type { ComponentType, PropsWithChildren, ReactElement } from 'react';
import type { ConfigProviderProps, ThemeConfig } from 'antd';
import type { SpecHarness } from '../../../scripts/spec-harness';
import type { WebviewCompatExports } from '../../../tools/audit-webview-compat';
import type { ThemeMode } from './palette';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { resolve }: typeof import('node:path') = require('node:path');
const Module: typeof import('node:module') = require('node:module');
const { test }: typeof import('node:test') = require('node:test');
const { createElement: h, Fragment, act, useContext, useLayoutEffect }: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { StyleProvider, createCache, extractStyle }: typeof import('@ant-design/cssinjs') = require('@ant-design/cssinjs');
const { readability }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');
const Antd: typeof import('antd') = require('antd');
const { theme } = Antd;
const { checkCssTextCompat }: WebviewCompatExports = require('../../../tools/audit-webview-compat.ts');
const { deferred, transformFileSync }: SpecHarness = require('../../../scripts/spec-harness.ts');

type Locale = NonNullable<ConfigProviderProps['locale']>;

// The Node runner uses Antd's CommonJS locale entry points. Compile import() to asynchronous
// require() so the spec can intercept the two chunk requests without changing the product loader.
function loadProvider(loadLocale: (id: string) => unknown = require): {
  default: ComponentType<PropsWithChildren<{ theme?: ThemeConfig; seed?: string | null }>>;
  getAntdStyleProviderProps: () => { hashPriority: 'low' | 'high' };
  locales: {
    getAntdLocale: (lang: string) => Locale;
    ensureAntdLocale: (lang: string) => Promise<Locale | undefined>;
    getAntdConfigProviderProps: (config?: ThemeConfig) => ConfigProviderProps;
  };
} {
  const config = require.resolve('../config/theme/antdConfig.ts');
  const provider = require.resolve('../providers/theme/AntdConfigProvider.tsx');
  function load(filename: string, resolve: (id: string) => unknown, dynamic = false) {
    const compiled = transformFileSync(filename, dynamic ? {
      plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
    } : {});
    assert.ok(compiled?.code);
    const mod = { exports: {} };
    // eslint-disable-next-line no-new-func
    new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, resolve);
    return mod.exports;
  }
  const requireConfig = Module.createRequire(config);
  const locales = load(config, id => {
    if (id.startsWith('antd/es/locale/')) return loadLocale(id.replace('/es/', '/lib/'));
    return requireConfig(id.replace(/^ming-ui\//, 'src/ming-ui/'));
  }, true);
  const requireProvider = Module.createRequire(provider);
  const exports = load(provider, id => {
    return id === 'src/common/config/theme/antdConfig' ? locales : requireProvider(id);
  });
  return { ...exports, locales } as ReturnType<typeof loadProvider>;
}

const { default: AntdConfigProvider, getAntdStyleProviderProps, locales: { getAntdConfigProviderProps } } = loadProvider();
const { antdTheme, buildThemeVars, PLATFORM_PRIMARY }: typeof import('./palette') = require('./palette.ts');
const { applyAppTheme, getThemeSnapshot, resetToPlatformTheme, subscribeThemeSnapshot } = require('./applyThemeVars.ts') as {
  applyAppTheme: (seed: string) => void;
  getThemeSnapshot: () => Readonly<{ rawSeed: string | null; seed: string; mode: ThemeMode }>;
  resetToPlatformTheme: () => void;
  subscribeThemeSnapshot: (listener: () => void) => () => void;
};

const seeds = [
  '#1fbcd5', '#9ca4a6', '#d98936', '#4caf50', '#2296f3', '#e91e63', '#0b64f6',
  '#3054eb', '#4051b6', '#732ed1', '#455a65', '#2d46c4', '#3a16af', '#ffff00', PLATFORM_PRIMARY,
];
const modes = ['light', 'dark'] as const;

test('Antd 6 原始种子与真实共享宿主 token 在 30 组明暗矩阵中一致', () => {
  for (const mode of modes) {
    for (const seed of seeds) {
      const config = antdTheme(seed, mode);
      const vars = buildThemeVars(seed, mode);
      assert.equal(config.token?.colorPrimary, seed);
      assert.equal(config.algorithm, mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm);
      assert.equal(config.components?.Button?.colorPrimary, vars['--color-primary-solid']);
      assert.equal(config.components?.Button?.colorPrimaryHover, vars['--color-primary-solid-hover']);
      assert.equal(config.token?.colorTextLightSolid, vars['--color-on-primary']);
      const pagination = config.components?.Pagination;
      assert.ok(pagination?.itemActiveBg && pagination.itemActiveColor && pagination.itemActiveColorHover);
      assert.equal(pagination.itemActiveBg, config.token?.colorBgContainer);
      assert.equal(pagination.itemBg, pagination.itemActiveBg);
      assert.ok(readability(pagination.itemActiveColor, pagination.itemActiveBg) >= 4.5, `${seed}/${mode}/Pagination`);
      assert.ok(readability(pagination.itemActiveColorHover, pagination.itemActiveBg) >= 4.5, `${seed}/${mode}/Pagination:hover`);
      const expected = Object.entries({ ...theme.getDesignToken(config), ...config.components });
      function Probe() {
        const { token } = theme.useToken();
        const actual = new Map(Object.entries(token));
        for (const [key, value] of expected) assert.deepEqual(actual.get(key), value, `${seed}/${mode}/${key}`);
        assert.equal(token.colorPrimary, vars['--color-primary']);
        assert.equal(token.colorPrimaryHover, vars['--color-primary-light']);
        assert.equal(token.colorPrimaryActive, vars['--color-primary-dark']);
        assert.equal(token.colorTextSecondary, vars['--color-text-secondary']);
        assert.equal(token.colorTextPlaceholder, vars['--color-text-placeholder']);
        assert.equal(token.colorBorder, vars['--color-border-primary']);
        assert.equal(token.colorBorderSecondary, vars['--color-border-secondary']);
        assert.equal(token.controlItemBgHover, vars['--color-background-hover']);
        assert.equal(token.controlItemBgActive, vars['--color-primary-transparent']);
        return h('span', null, token.colorPrimary);
      }
      assert.match(renderToStaticMarkup(h(AntdConfigProvider, { theme: config }, h(Probe))), /<span>/);
    }
  }
});

const panel = (component: { _InternalPanelDoNotUseOrYouWillBeFired: unknown }) =>
  component._InternalPanelDoNotUseOrYouWillBeFired as ComponentType<Record<string, unknown>>;

function styleFixtures(): Array<[string, ReactElement]> {
  const {
    Button, Cascader, Checkbox, Collapse, DatePicker, Divider, Drawer, Dropdown, Input, InputNumber, Menu,
    Modal, Pagination, Popover, Radio, Segmented, Select, Slider, Space, Switch, Table, Tabs, Tag, Tooltip,
    Tree, message, notification,
  } = Antd;
  const options = [{ value: 'first', label: 'First' }];
  const items = [{ key: 'first', label: 'First', children: 'Content' }];
  return [
    ['drawer', h(panel(Drawer), { title: 'Drawer' })],
    ['modal', h(panel(Modal), { title: 'Modal' })],
    ['btn-compact-item', h(Space.Compact, null, h(Button, { color: 'default', variant: 'solid' }, 'First'), h(Button, { color: 'default', variant: 'solid' }, 'Second'))],
    ['tabs', h(Tabs, { items })],
    ['checkbox', h(Checkbox, { defaultChecked: true, disabled: true }, 'Checkbox')],
    ['radio', h(Radio, { defaultChecked: true })],
    ['switch', h(Switch, { defaultChecked: true })],
    ['select-dropdown', h(panel(Select), { options, defaultValue: 'first' })],
    ['dropdown', h(panel(Dropdown), { menu: { items: [{ key: 'one', label: 'First' }] } })],
    ['popover', h(panel(Popover), { title: 'Popover', content: 'Content' })],
    ['picker', h(panel(DatePicker))],
    ['picker-range', h(DatePicker.RangePicker)],
    ['menu', h(Menu, { mode: 'inline', items: [{ key: 'one', label: 'First' }, { type: 'divider' }] })],
    ['tree', h(Tree, { treeData: [{ key: 'one', title: 'First' }] })],
    ['pagination', h(Pagination, { total: 120 })],
    ['divider', h(Divider)],
    ['slider', h(Slider, { defaultValue: 30 })],
    ['notification', h(panel(notification), { title: 'Notification' })],
    ['collapse', h(Collapse, { items })],
    ['tooltip', h(panel(Tooltip), { title: 'Tooltip' })],
    ['cascader', h(Cascader, { options })],
    ['segmented', h(Segmented, { options })],
    ['input', h(Input)],
    ['input-number', h(InputNumber)],
    ['tag', h(Tag, null, 'Tag')],
    ['table', h(Table, { columns: [{ title: 'First', dataIndex: 'first' }], dataSource: [] })],
    ['message', h(panel(message), { content: 'Message' })],
  ];
}

test('27 类 Antd 组件的亮暗 SSR CSS 通过受保护 WebView 检查', () => {
  const originalCss = Reflect.get(globalThis, 'CSS');
  try {
    for (const mode of modes) {
      for (const supportsWhere of [true, false]) {
        Reflect.set(globalThis, 'CSS', { supports: () => supportsWhere });
        const cache = createCache();
        const fixtures = styleFixtures();
        assert.equal(fixtures.length, 27);
        const html = renderToStaticMarkup(h(StyleProvider, { cache },
          h(AntdConfigProvider, { theme: antdTheme(seeds[2]!, mode) },
            fixtures.map(([name, node]) => h(Fragment, { key: name }, node))),
        ));
        const css = extractStyle(cache, true);
        for (const [name] of fixtures) assert.ok(css.includes(`.ant-${name}`), `${name} CSS 未提取`);
        assert.match(css, /\.ant-pagination-item-active\{[^}]*border-color:var\(--ant-color-primary\)/);
        assert.equal(getAntdStyleProviderProps().hashPriority, supportsWhere ? 'low' : 'high');
        assert.match(css, /-webkit-backdrop-filter:blur\(4px\)/);
        assert.match(css, /--ant-btn-compact-connect-border-color:var\(--hap-compact-border-value/);
        assert.match(html, /--hap-compact-border-value:rgba\(/);
        assert.deepEqual(checkCssTextCompat(css, `antd-${mode}.css`, 'full', true), []);
      }
    }
  } finally {
    if (originalCss === undefined) Reflect.deleteProperty(globalThis, 'CSS');
    else Reflect.set(globalThis, 'CSS', originalCss);
  }
});

const choiceSolid = 'var(--pd-accent-solid, var(--color-primary))';
const choiceOnSolid = 'var(--pd-accent-on-solid, var(--color-white))';

test('复选框和单选框只定制禁用态样式，保留禁用半选标记的原生颜色', () => {
  const providerProps = getAntdConfigProviderProps();
  const disabledChoice = {
    root: { color: 'var(--color-text-primary)', opacity: 0.6 },
    label: { color: 'var(--color-text-primary)' },
  };
  const disabledUnchecked = {
    ...disabledChoice,
    icon: { backgroundColor: 'var(--color-background-secondary)', borderColor: 'var(--color-border-primary)' },
  };
  for (const component of ['checkbox', 'radio'] as const) {
    const styles = providerProps[component]?.styles;
    assert.ok(typeof styles === 'function', component);
    for (const checked of [false, true]) {
      assert.deepEqual(styles({ props: { disabled: false, checked } }), {}, `${component} checked=${checked}`);
    }
    assert.deepEqual(styles({ props: { disabled: true, checked: false } }), disabledUnchecked, component);
    assert.deepEqual(styles({ props: { disabled: true, checked: true } }), {
      ...disabledChoice,
      icon: {
        backgroundColor: choiceSolid,
        borderColor: choiceSolid,
        '--ant-color-text-disabled': choiceOnSolid,
        '--ant-radio-dot-color-disabled': choiceOnSolid,
      },
    }, component);
    if (component === 'checkbox') {
      const props = { disabled: true, checked: false, indeterminate: true };
      assert.deepEqual(styles({ props }), disabledUnchecked);
    }
  }
});

test('禁用且选中的复选框和单选框在亮暗 SSR HTML 中使用实心强调色与对比色', () => {
  const fixtures = [
    ['checkbox', h(Antd.Checkbox, { checked: true, disabled: true })],
    ['radio', h(Antd.Radio, { checked: true, disabled: true })],
  ] as const;
  for (const mode of modes) {
    for (const [component, fixture] of fixtures) {
      const html = renderToStaticMarkup(h(AntdConfigProvider, { theme: antdTheme(PLATFORM_PRIMARY, mode) }, fixture));
      for (const declaration of [
        `background-color:${choiceSolid}`,
        `border-color:${choiceSolid}`,
        `--ant-color-text-disabled:${choiceOnSolid}`,
        `--ant-radio-dot-color-disabled:${choiceOnSolid}`,
      ]) {
        assert.ok(html.includes(declaration), `${mode} ${component} 缺少 ${declaration}`);
      }
    }
  }
});

test('亮暗文字开关显示开关文案，关闭时的文本使用主题主文本色', async () => {
  const less: { render(source: string): Promise<{ css: string }> } = require('less');
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const { css } = await less.render(readFileSync(resolve(__dirname, '../mdcss/themes/antd-color.less'), 'utf8'));
  const rule = css.match(/(\.ant-switch:not\(\.ant-switch-checked\) \.ant-switch-inner-unchecked)\s*\{\s*color:\s*var\(--color-text-primary\);\s*\}/);
  assert.ok(rule?.[1]);
  const browser = new Window();
  try {
    for (const mode of modes) {
      browser.document.body.innerHTML = renderToStaticMarkup(h(AntdConfigProvider, { theme: antdTheme(PLATFORM_PRIMARY, mode) },
        h(Fragment, null, ...[false, true].map(checked => h(Antd.Switch, {
          key: String(checked), checked, checkedChildren: '开', unCheckedChildren: '关',
        }))),
      ));
      const off = browser.document.querySelector('[role="switch"][aria-checked="false"]');
      const on = browser.document.querySelector('[role="switch"][aria-checked="true"]');
      assert.equal(off?.querySelector('.ant-switch-inner-unchecked')?.textContent, '关', mode);
      assert.equal(on?.querySelector('.ant-switch-inner-checked')?.textContent, '开', mode);
      assert.equal(browser.document.querySelectorAll(rule[1]).length, 1, mode);
      assert.equal(browser.document.querySelector(rule[1])?.closest('[role="switch"]'), off, mode);
    }
  } finally {
    await browser.happyDOM.close();
  }
});

test('共享 Modal 样式不裁切容器外的关闭按钮', () => {
  for (const mode of modes) {
    const styles = getAntdConfigProviderProps(antdTheme(PLATFORM_PRIMARY, mode)).modal?.styles;
    assert.ok(styles && typeof styles === 'object' && !Array.isArray(styles));
    assert.notEqual(styles.container?.overflow, 'hidden', mode);
  }
});

async function withAntdDom(run: (
  browser: import('happy-dom').Window,
  render: (element: ReactElement) => Promise<void>,
) => Promise<void>) {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  const { document } = browser;
  const globals = {
    window: browser, document, HTMLElement: browser.HTMLElement, Element: browser.Element,
    Node: browser.Node, ShadowRoot: browser.ShadowRoot, SVGElement: browser.SVGElement,
    getComputedStyle: browser.getComputedStyle.bind(browser), IS_REACT_ACT_ENVIRONMENT: true,
  };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);

  try {
    await run(browser, async element => {
      await act(async () => root.render(element));
    });
  } finally {
    await act(async () => root.unmount());
    await browser.happyDOM.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

test('共享 Modal 与 Drawer 遮罩默认使用原生模糊，减弱动效时关闭模糊', async () => {
  await withAntdDom(async ({ document }, render) => {
    for (const motion of [true, false]) {
      const config: ThemeConfig = { token: { motion } };
      const { modal, drawer } = getAntdConfigProviderProps(motion ? {} : config);
      assert.deepEqual(modal?.mask, { blur: motion });
      assert.deepEqual(drawer?.mask, { blur: motion });
      assert.ok(modal.styles && typeof modal.styles === 'object' && !Array.isArray(modal.styles));
      assert.equal(modal.styles.mask, undefined);
      assert.ok(typeof drawer.styles === 'function');
      assert.equal(drawer.styles({ props: { open: true } }).mask, undefined);

      await render(h(AntdConfigProvider, { theme: config },
        h(Antd.Modal, { open: true, mask: { closable: true } }, 'Record'),
        h(Antd.Drawer, { open: true, title: 'Drawer' }, 'Content'),
      ));
      for (const component of ['modal', 'drawer']) {
        const mask = document.querySelector(`.ant-${component}-mask`);
        assert.ok(mask, component);
        assert.equal(mask.classList.contains(`ant-${component}-mask-blur`), motion, component);
        assert.doesNotMatch(mask.getAttribute('style') ?? '', /backdrop-filter:\s*none\b/i, component);
      }
    }
  });
});

test('叠层 Modal/Drawer/DialogBase 仅首层保留遮罩模糊，忽略关闭保留 DOM 的前序遮罩并兼容 WebView', async () => {
  const less: { render(source: string): Promise<{ css: string }> } = require('less');
  const postcss: typeof import('postcss') = require('postcss');
  const { css } = await less.render(readFileSync(resolve(__dirname, '../mdcss/themes/antd-color.less'), 'utf8'));
  assert.deepEqual(checkCssTextCompat(css, 'antd-color.css', 'full', true), []);

  const root = postcss.parse(css);
  const baseRule = root.nodes.find(
    (node): node is import('postcss').Rule =>
      node.type === 'rule' &&
      node.selectors.includes('.ant-modal-mask-blur') &&
      node.selectors.includes('.ant-drawer-mask-blur'),
  );
  assert.ok(baseRule, 'antd-color.less 必须保留单层 .ant-modal-mask-blur / .ant-drawer-mask-blur 规则');
  for (const [prop, value] of [
    ['transform', 'translateZ(0)'],
    ['backface-visibility', 'hidden'],
    ['contain', 'strict'],
  ]) {
    assert.ok(
      baseRule.nodes.some(node => node.type === 'decl' && node.prop === prop && node.value === value),
      `单层规则缺少 ${prop}: ${value}`,
    );
  }

  const dedupRule = root.nodes.find(
    (node): node is import('postcss').Rule =>
      node.type === 'rule' &&
      node.nodes.some(
        decl => decl.type === 'decl' && decl.prop === 'backdrop-filter' && decl.value === 'none' && decl.important,
      ),
  );
  assert.ok(dedupRule, 'antd-color.less 必须包含叠层遮罩去模糊规则');
  for (const [prop, value, important] of [
    ['-webkit-backdrop-filter', 'none', true],
    ['backdrop-filter', 'none', true],
    ['transform', 'none', false],
    ['backface-visibility', 'visible', false],
    ['contain', 'none', false],
  ] as const) {
    assert.ok(
      dedupRule.nodes.some(
        node => node.type === 'decl' && node.prop === prop && node.value === value && Boolean(node.important) === important,
      ),
      `叠层去模糊规则缺少 ${prop}: ${value}${important ? ' !important' : ''}`,
    );
  }
  const dedupSelector = dedupRule.selector;

  await withAntdDom(async ({ document }, render) => {
    const config: ThemeConfig = { token: { motion: true } };
    const assertMatchedMasks = (expected: Array<import('happy-dom').Element>, label: string) => {
      const actual = [...document.querySelectorAll(dedupSelector)];
      const describe = (list: Array<import('happy-dom').Element>) =>
        list.map(el => `${el.closest('.ant-modal-root, .ant-drawer, .mui-dialog-container')?.className ?? ''} > ${el.className}`);
      assert.equal(
        actual.length === expected.length && actual.every((el, i) => el === expected[i]),
        true,
        `${label}: expected ${JSON.stringify(describe(expected))}, got ${JSON.stringify(describe(actual))}`,
      );
    };

    // 1. 单个打开的 Modal 保留模糊（不命中叠层去模糊选择器）
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Modal, { key: 'm1', open: true, rootClassName: 'stack-m1' }, 'M1'),
      null,
    ));
    const singleMask = document.querySelector('.stack-m1 .ant-modal-mask');
    assert.ok(singleMask?.classList.contains('ant-modal-mask-blur'));
    assertMatchedMasks([], '单层 Modal 必须保留模糊');

    // 2. 第一个 Modal 关闭保留 DOM（含关闭态 .ant-modal-mask-hidden 与退场态 .ant-fade-leave）+ 第二个 Modal 打开 -> 第二个保留模糊
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Modal, { key: 'm1', open: false, rootClassName: 'stack-m1' }, 'M1'),
      h(Antd.Modal, { key: 'm2', open: true, rootClassName: 'stack-m2' }, 'M2'),
    ));
    const closedFirstRoot = document.querySelector('.stack-m1');
    const secondOpenMask = document.querySelector('.stack-m2 .ant-modal-mask');
    assert.ok(closedFirstRoot && secondOpenMask?.classList.contains('ant-modal-mask-blur'));
    assertMatchedMasks([], '已关闭前序 Modal 不得误杀后开 Modal 模糊');

    const retainedMask = document.createElement('div');
    retainedMask.className = 'ant-modal-mask ant-modal-mask-blur ant-modal-mask-hidden';
    closedFirstRoot.prepend(retainedMask);
    try {
      assertMatchedMasks([], '前序已关闭保留 DOM（.ant-modal-mask-hidden）的 Modal 不得误杀后开 Modal 模糊');
      retainedMask.className = 'ant-modal-mask ant-modal-mask-blur ant-fade-leave ant-fade-leave-active';
      assertMatchedMasks([], '前序退场态（.ant-fade-leave）的 Modal 不得误杀后开 Modal 模糊');
      retainedMask.className = 'ant-modal-mask ant-modal-mask-blur';
      assertMatchedMasks([secondOpenMask], '前序遮罩处于可见态时后开 Modal 必须精确命中去模糊选择器');
    } finally {
      retainedMask.remove();
    }

    // 3a. 两个同时打开的 Modal（body 兄弟 Portal）：首层保留模糊，第二层精确命中去模糊选择器
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Modal, { key: 'm1', open: true, rootClassName: 'stack-m1' }, 'M1'),
      h(Antd.Modal, { key: 'm2', open: true, rootClassName: 'stack-m2' }, 'M2'),
    ));
    const firstMask = document.querySelector('.stack-m1 .ant-modal-mask');
    const secondMask = document.querySelector('.stack-m2 .ant-modal-mask');
    assert.ok(firstMask?.classList.contains('ant-modal-mask-blur'));
    assert.ok(secondMask?.classList.contains('ant-modal-mask-blur'));
    assertMatchedMasks([secondMask], '双层 Modal 叠加仅第二层去模糊');

    // 3b. 同容器（getContainer={false}）两个同时打开的 Modal：首层保留模糊，第二层精确命中去模糊选择器
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Modal, { key: 'im1', open: true, getContainer: false, rootClassName: 'inline-m1' }, 'IM1'),
      h(Antd.Modal, { key: 'im2', open: true, getContainer: false, rootClassName: 'inline-m2' }, 'IM2'),
    ));
    const inlineFirst = document.querySelector('.inline-m1 .ant-modal-mask');
    const inlineSecond = document.querySelector('.inline-m2 .ant-modal-mask');
    assert.ok(inlineFirst?.classList.contains('ant-modal-mask-blur'));
    assert.ok(inlineSecond?.classList.contains('ant-modal-mask-blur'));
    assertMatchedMasks([inlineSecond], '同容器双层 Modal 叠加仅第二层去模糊');

    // 3c. 先开 Drawer 后开 Modal：Drawer 保留模糊，Modal 精确命中去模糊；Drawer 关闭后 Modal 恢复模糊
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Drawer, { key: 'd1', open: true, rootClassName: 'stack-d1', title: 'D1' }, 'D1'),
      null,
    ));
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Drawer, { key: 'd1', open: true, rootClassName: 'stack-d1', title: 'D1' }, 'D1'),
      h(Antd.Modal, { key: 'm3', open: true, rootClassName: 'stack-m3' }, 'M3'),
    ));
    const drawerMask = document.querySelector('.stack-d1 .ant-drawer-mask');
    const modalOverDrawer = document.querySelector('.stack-m3 .ant-modal-mask');
    assert.ok(drawerMask?.classList.contains('ant-drawer-mask-blur'));
    assert.ok(modalOverDrawer?.classList.contains('ant-modal-mask-blur'));
    assertMatchedMasks([modalOverDrawer], '先开 Drawer 后开 Modal 仅 Modal 去模糊');

    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Drawer, { key: 'd1', open: false, rootClassName: 'stack-d1', title: 'D1' }, 'D1'),
      h(Antd.Modal, { key: 'm3', open: true, rootClassName: 'stack-m3' }, 'M3'),
    ));
    assertMatchedMasks([], 'Drawer 关闭后上层 Modal 恢复模糊');

    // 3d. 先开旧版 DialogBase 后开 Modal（以及反向叠加）：仅首层保留模糊，第二层精确命中去模糊
    await render(h(AntdConfigProvider, { theme: config },
      h(Antd.Modal, { key: 'm4', open: true, rootClassName: 'stack-m4' }, 'M4'),
    ));
    const modalMask4 = document.querySelector('.stack-m4 .ant-modal-mask');
    assert.ok(modalMask4);
    const legacyHostBefore = document.createElement('div');
    legacyHostBefore.innerHTML = '<div class="mui-dialog-container"><div class="mui-dialog-mask"></div></div>';
    document.body.prepend(legacyHostBefore);
    try {
      assertMatchedMasks([modalMask4], '先开 DialogBase 后开 Modal 仅 Modal 去模糊');
    } finally {
      legacyHostBefore.remove();
    }

    const legacyHostAfter = document.createElement('div');
    legacyHostAfter.innerHTML = '<div class="mui-dialog-container"><div class="mui-dialog-mask"></div></div>';
    document.body.append(legacyHostAfter);
    try {
      const legacyMask = legacyHostAfter.querySelector('.mui-dialog-mask');
      assert.ok(legacyMask);
      assertMatchedMasks([legacyMask], '先开 Modal 后开 DialogBase 仅 DialogBase 去模糊');
    } finally {
      legacyHostAfter.remove();
    }
  });
});

test('Drawer 和 Modal 默认允许外部聊天输入聚焦，透明抽屉点击遮罩仍可关闭', async () => {
  await withAntdDom(async (browser, render) => {
    const { document } = browser;
    const config: ThemeConfig = { token: { motion: true } };
    let drawerCloses = 0;

    for (const component of ['drawer', 'modal'] as const) {
      for (const trap of [undefined, true]) {
        const fixture = (open: boolean) => {
          const sharedProps = { open, key: `${component}-${trap}`, closable: false, ...(trap && { focusable: { trap } }) };
          const searchInput = h('input', { id: 'drawer-search' });
          const overlay = component === 'drawer'
            ? h(Antd.Drawer, {
                ...sharedProps,
                title: 'Messages',
                mask: { blur: false },
                styles: { mask: { backgroundColor: 'transparent' } },
                onClose: () => { drawerCloses++; },
              }, searchInput)
            : h(Antd.Modal, {
                ...sharedProps,
                title: 'Dialog',
                footer: null,
                forceRender: true,
                styles: { wrapper: { position: 'fixed' } },
              }, searchInput);
          return h(AntdConfigProvider, { theme: config }, overlay, h('textarea', { id: 'chat-input' }));
        };
        // The Modal checks the wrapper's computed position as it opens.
        if (component === 'modal') await render(fixture(false));
        await render(fixture(true));
        await act(async () => browser.happyDOM.waitUntilComplete());

        const search = document.querySelector<import('happy-dom').HTMLInputElement>('#drawer-search');
        const chat = document.querySelector<import('happy-dom').HTMLTextAreaElement>('#chat-input');
        const panel = search?.closest('[role="dialog"]');
        assert.ok(search && chat && panel);
        assert.equal(panel.contains(chat), false, 'ChatPanel must be outside the overlay DOM');
        // happy-dom has no layout. Give the search input a box so Antd's real focus lock can find it.
        search.getBoundingClientRect = () => new browser.DOMRect(0, 0, 120, 24);
        await act(async () => {
          search.focus();
          assert.equal(document.activeElement, search, component);
          chat.click();
          chat.focus();
        });
        assert.equal(document.activeElement?.id, trap ? 'drawer-search' : 'chat-input',
          `${component}: ${trap ? 'explicit trap must still work' : 'default must preserve external focus'}`);

        if (component === 'drawer' && !trap) {
          const mask = document.querySelector<import('happy-dom').HTMLElement>('.ant-drawer-mask');
          assert.ok(mask);
          assert.equal(mask.classList.contains('ant-drawer-mask-blur'), false);
          assert.equal(mask.style.backgroundColor, 'transparent');
          await act(async () => mask.click());
          assert.equal(drawerCloses, 1);
        }
      }
    }
  });
});

test('Compact 默认实心按钮的连接边保留 sRGB 混色的透明度', () => {
  const config: ThemeConfig = {
    components: {
      Button: {
        colorBgSolidHover: 'rgba(224, 0, 0, 0.5)',
        colorBgContainer: 'rgba(0, 0, 224, 0.25)',
      },
    },
  };
  const html = renderToStaticMarkup(h(AntdConfigProvider, { theme: config },
    h(Antd.Space.Compact, null, h(Antd.Button, { color: 'default', variant: 'solid' }, 'Compact')),
  ));
  assert.match(html, /--hap-compact-border-value:rgba\(192, 0, 32, 0\.4375\)/);
});

test('中英语无需请求，日语和繁中共享加载、使用各自兜底并可重试', async t => {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  let lang = 'en';
  Object.assign(browser, { getCurrentLang: () => lang });
  const globals = {
    window: browser, document: browser.document, HTMLElement: browser.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true,
  };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.assign(globalThis, globals);
  t.after(async () => {
    await browser.happyDOM.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });

  const japanese = deferred<unknown>();
  const traditional = deferred<unknown>();
  const requests: string[] = [];
  let failTraditional = true;
  const { default: Provider, locales } = loadProvider(id => {
    if (id.endsWith('/ja_JP')) {
      requests.push(id);
      return Object.assign(japanese.promise, { __esModule: true });
    }
    if (id.endsWith('/zh_TW')) {
      requests.push(id);
      if (failTraditional) {
        failTraditional = false;
        throw new Error('zh-TW chunk failed to load');
      }
      return Object.assign(traditional.promise, { __esModule: true });
    }
    return require(id);
  });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
  const seen: Array<string | undefined> = [];
  const config = antdTheme(PLATFORM_PRIMARY);
  function Probe() {
    const { locale } = useContext(Antd.ConfigProvider.ConfigContext);
    useLayoutEffect(() => { seen.push(locale?.locale); });
    return null;
  }
  const render = async (language: string) => {
    lang = language;
    await act(async () => root.render(h(Provider, { theme: config }, h(Probe))));
  };

  try {
    await render('en');
    await render('zh-Hans');
    assert.deepEqual(seen, ['en', 'zh-cn']);
    assert.equal((await locales.ensureAntdLocale('en'))?.locale, 'en');
    assert.equal((await locales.ensureAntdLocale('zh-Hans'))?.locale, 'zh-cn');
    assert.deepEqual(requests, []);

    await render('ja');
    assert.equal(seen.at(-1), 'en');
    const first = locales.ensureAntdLocale('ja');
    assert.equal(first, locales.ensureAntdLocale('ja'));
    assert.deepEqual(requests, ['antd/lib/locale/ja_JP']);
    await act(async () => {
      japanese.resolve(require('antd/lib/locale/ja_JP'));
      assert.equal((await first)?.locale, 'ja');
    });
    assert.deepEqual(seen.slice(-2), ['en', 'ja']);
    assert.equal(locales.getAntdLocale('ja').locale, 'ja');

    await render('zh-Hant');
    assert.equal(seen.at(-1), 'zh-cn');
    assert.equal(requests.length, 2);
    await render('en');
    await render('zh-Hant');
    assert.equal(seen.at(-1), 'zh-cn');
    assert.deepEqual(requests, ['antd/lib/locale/ja_JP', 'antd/lib/locale/zh_TW', 'antd/lib/locale/zh_TW']);
    const retry = locales.ensureAntdLocale('zh-Hant');
    await act(async () => {
      traditional.resolve(require('antd/lib/locale/zh_TW'));
      assert.equal((await retry)?.locale, 'zh-tw');
    });
    assert.deepEqual(seen.slice(-2), ['zh-cn', 'zh-tw']);
    await render('ja');
    await render('zh-Hant');
    assert.deepEqual(seen.slice(-2), ['ja', 'zh-tw']);
    assert.equal(requests.length, 3);
  } finally {
    await act(async () => root.unmount());
  }
});

test('实时、锁种子、无参嵌套和显式主题宿主的提交次数', async () => {
  const { Window }: typeof import('happy-dom') = require('happy-dom');
  const browser = new Window();
  const { document } = browser;
  const globals = {
    window: browser, document, MutationObserver: browser.MutationObserver,
    HTMLElement: browser.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previousGlobals = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, globals);
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container as unknown as Parameters<typeof createRoot>[0]);
  const commits = { live: 0, nested: 0, locked: 0, explicit: 0 };
  const seen = new Map<keyof typeof commits, string>();
  const orange = seeds[2]!;
  const green = seeds[3]!;
  const explicit: ThemeConfig = antdTheme(orange);
  let notifications = 0;
  const stop = subscribeThemeSnapshot(() => notifications++);

  function Probe({ name }: { name: keyof typeof commits }) {
    const { token } = theme.useToken();
    useLayoutEffect(() => {
      commits[name]++;
      seen.set(name, token.colorPrimary);
    });
    return null;
  }

  function assertState(expected: typeof commits, mode: ThemeMode, seed: string) {
    assert.deepEqual(commits, expected);
    assert.equal(seen.get('live'), buildThemeVars(seed, mode)['--color-primary']);
    assert.equal(seen.get('nested'), seen.get('live'));
    assert.equal(seen.get('locked'), buildThemeVars(orange, mode)['--color-primary']);
    assert.equal(seen.get('explicit'), orange);
  }

  try {
    await act(async () => root.render(h(Fragment, null,
      h(AntdConfigProvider, null, h(Probe, { name: 'live' }),
        h(AntdConfigProvider, { seed: null }, h(Probe, { name: 'nested' }))),
      h(AntdConfigProvider, { seed: orange }, h(Probe, { name: 'locked' })),
      h(AntdConfigProvider, { seed: green, theme: explicit }, h(Probe, { name: 'explicit' })),
    )));
    assertState({ live: 1, nested: 1, locked: 1, explicit: 1 }, 'light', PLATFORM_PRIMARY);

    await act(async () => applyAppTheme(green));
    assertState({ live: 2, nested: 2, locked: 1, explicit: 1 }, 'light', green);
    const same = getThemeSnapshot();
    await act(async () => applyAppTheme(green));
    assert.equal(getThemeSnapshot(), same);
    assert.equal(notifications, 1);
    assertState({ live: 2, nested: 2, locked: 1, explicit: 1 }, 'light', green);

    await act(async () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      await browser.happyDOM.waitUntilComplete();
    });
    assert.equal(notifications, 2);
    assertState({ live: 3, nested: 3, locked: 2, explicit: 1 }, 'dark', green);

    await act(async () => resetToPlatformTheme());
    assert.equal(notifications, 3);
    assertState({ live: 4, nested: 4, locked: 2, explicit: 1 }, 'dark', PLATFORM_PRIMARY);
  } finally {
    await act(async () => root.unmount());
    stop();
    await browser.happyDOM.close();
    for (const [key, descriptor] of previousGlobals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
