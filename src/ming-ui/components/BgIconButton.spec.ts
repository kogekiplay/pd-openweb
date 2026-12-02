const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { transformSync } = require('../../../scripts/spec-harness.ts') as {
  transformSync: (source: string, options: { filename: string }) => { code: string };
};

const bgPath = path.resolve(__dirname, 'BgIconButton.tsx');
const bgSource = fs.readFileSync(bgPath, 'utf8');
const { installRequireHook } = require('../../../scripts/spec-harness.ts') as { installRequireHook: () => void };

installRequireHook();

const { IconRendererContext } = require('./IconRendererContext.ts') as {
  IconRendererContext: React.Context<((params: Record<string, unknown>) => React.ReactNode) | null>;
};
const Icon = (require('./Icon.tsx') as { default: React.ComponentType<Record<string, unknown>> }).default;
const { renderDesktopLucideIcon } = require('../../desktopModern/lucideIconMap.tsx') as {
  renderDesktopLucideIcon: (params: Record<string, unknown>) => React.ReactNode;
};

const styledStub = new Proxy(
  () => () => (props: Record<string, unknown>) => React.createElement('div', props),
  {
    get(_target, tag: string) {
      return () => (props: Record<string, unknown>) => {
        const { disabled: _disabled, ...rest } = props;
        return React.createElement(tag, rest);
      };
    },
  },
);

const TooltipStub = ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children);

const mod = { exports: {} as Record<string, unknown> };
new Function('module', 'exports', 'require', transformSync(bgSource, { filename: bgPath }).code)(
  mod,
  mod.exports,
  (specifier: string): unknown => {
    switch (specifier) {
      case 'react':
        return React;
      case 'react/jsx-runtime':
        return require('react/jsx-runtime');
      case 'classnames':
        return require('classnames');
      case 'prop-types':
        return require('prop-types');
      case 'ming-ui/antd-components':
        return { Tooltip: TooltipStub };
      case 'src/utils/common':
        return { browserIsMobile: () => false };
      case 'src/utils/typedStyled':
        return { __esModule: true, default: styledStub };
      case './Icon':
        return { __esModule: true, default: Icon };
      default:
        throw new Error(`Unexpected import: ${specifier}`);
    }
  },
);

const BgIconButton = mod.exports['default'] as React.ComponentType<Record<string, unknown>>;

// 1. 桌面现代上下文下，字符串 icon 走 <Icon> -> Lucide SVG，保留 btnIcon 与 icon-<name> 类名
{
  const html = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(BgIconButton, {
        icon: 'set_top',
        iconClassName: 'extraPin',
        text: '固定',
        onClick: () => {},
      }),
    ),
  );
  assert.match(html, /pd-lucide-icon/);
  assert.match(html, /icon-set_top/);
  assert.match(html, /btnIcon/);
  assert.match(html, /extraPin/);
  assert.match(html, /<svg\b/);
  assert.match(html, /固定/);
}

// 2. 传入 iconComponent 时优先渲染自定义节点，不渲染 Icon
{
  const html = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(BgIconButton, {
        icon: 'set_top',
        iconComponent: React.createElement('span', { 'data-custom': '1' }, 'custom'),
        onClick: () => {},
      }),
    ),
  );
  assert.match(html, /data-custom="1"/);
  assert.equal(html.includes('<svg'), false);
}

// 3. 未命中映射表时自动回退经典 iconfont <i>（无 SVG）
{
  const html = renderToStaticMarkup(
    React.createElement(
      IconRendererContext.Provider,
      { value: renderDesktopLucideIcon },
      React.createElement(BgIconButton, {
        icon: 'legacy_unmapped_glyph_xyz',
        onClick: () => {},
      }),
    ),
  );
  assert.match(html, /icon-legacy_unmapped_glyph_xyz/);
  assert.match(html, /btnIcon/);
  assert.equal(html.includes('<svg'), false);
}

console.log('ming-ui/BgIconButton.spec: Lucide IconRendererContext 桥接与回退契约全部通过');
