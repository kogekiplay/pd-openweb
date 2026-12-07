const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { readFileSync }: typeof import('node:fs') = require('node:fs');
const { join }: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const less: { render: (input: string) => Promise<{ css: string }> } = require('less');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { TinyColor }: typeof import('@ctrl/tinycolor') = require('@ctrl/tinycolor');
const React: typeof import('react') = require('react');
const { createElement: h } = React;
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { flushSync }: typeof import('react-dom') = require('react-dom');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');
const {
  resolveAppIconVisual,
}: typeof import('../../utils/domain/app/appIconPalette') = require('../../utils/domain/app/appIconPalette.ts');

interface TileFixtureProps {
  icon?: string;
  iconUrl?: string;
  iconColor?: string;
  size?: number;
  iconSize?: number;
  variant?: 'app' | 'item';
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

const { code } = transformFileSync(join(__dirname, 'index.tsx'));
const moduleStub = { exports: {} };
new Function('require', 'module', 'exports', code)(
  (request: string) => {
    if (request === './index.less') return {};
    if (request === 'ming-ui') {
      return {
        Icon: (props: { icon: string; style: React.CSSProperties }) =>
          h('i', { 'data-icon': props.icon, style: props.style }),
        SvgIcon: (props: { url: string; size: number; fill?: string }) =>
          h('svg', { 'data-url': props.url, 'data-size': props.size, 'data-fill': props.fill }),
      };
    }
    return require(request);
  },
  moduleStub,
  moduleStub.exports,
);
const {
  default: AppIconTile,
  AppIconTile: named,
} = moduleStub.exports as {
  default: React.ComponentType<TileFixtureProps>;
  AppIconTile: React.ComponentType<TileFixtureProps>;
};
assert.equal(AppIconTile, named);

const placeholder = renderToStaticMarkup(h(AppIconTile, { icon: 'sys_table' }));
assert.match(placeholder, /data-icon="widgets"/);
assert.match(placeholder, /width:64px;height:64px/);
assert.match(placeholder, /font-size:33px/);
assert.match(placeholder, /border-radius:var\(--radius-xl\)/);

const browser = new Window();
const overrides = {
  window: browser,
  document: browser.document,
  md: { global: { FileStoreConfig: { pubHost: '/custom-assets/' } } },
};
const before = new Map<string, PropertyDescriptor | undefined>();
function override(name: string, value: unknown) {
  before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}
let created = 0;
let disconnected = 0;
let notify: (() => void) | undefined;

test('app icon tile sizing, fallback rendering, theme updates, and shared observer cleanup', async () => {
  try {
    for (const [name, value] of Object.entries(overrides)) override(name, value);
    override(
      'MutationObserver',
      class {
        constructor(callback: () => void) {
          created++;
          notify = callback;
        }
        observe(target: unknown, options: { attributes: boolean; attributeFilter: string[] }) {
          assert.equal(target, browser.document.documentElement);
          assert.deepEqual(options, { attributes: true, attributeFilter: ['data-theme', 'data-pd-skin'] });
        }
        disconnect() {
          disconnected++;
          notify = undefined;
        }
      },
    );

    const container = browser.document.createElement('div');
    const rootContainer = container as unknown as Parameters<typeof createRoot>[0];
    const root = createRoot(rootContainer);
    const iconColor = new TinyColor({ r: 38, g: 101, b: 248 }).toHexString();
    const tile = h(AppIconTile, { icon: 'sys_table', iconColor, className: 'custom-tile', style: { margin: 2 } });
    const preserved = h(AppIconTile, {
      iconUrl: '/customIcon/logo_preserve.svg?v=1',
      size: 42,
      iconSize: 18,
      children: h('b', { id: 'overlay' }),
    });
    const alternateUrl = h(AppIconTile, {
      icon: 'logo_preserve',
      iconUrl: '/customIcon/logo.svg',
      size: 24,
      variant: 'item',
    });
    flushSync(() => root.render(h(React.Fragment, null, tile, preserved, alternateUrl)));
    assert.equal(created, 1);
    assert.equal(container.querySelector('.custom-tile')?.getAttribute('style')?.includes('margin: 2px'), true);
    let svg = container.querySelector('.custom-tile svg');
    assert.equal(svg?.getAttribute('data-url'), '/custom-assets/customIcon/sys_table.svg');
    assert.equal(svg?.getAttribute('data-fill'), resolveAppIconVisual({ iconColor }).iconFill);
    svg = container.querySelector('svg[data-url*="_preserve"]');
    assert.equal(svg?.getAttribute('data-fill'), null);
    assert.equal(svg?.getAttribute('data-size'), '18');
    const overlay = container.querySelector('#overlay');
    const croppedSurface = overlay?.previousElementSibling;
    assert.ok(croppedSurface);
    assert.ok(croppedSurface.classList.contains('pd-app-icon-tile-surface'));
    assert.equal(croppedSurface.getAttribute('aria-hidden'), 'true');
    assert.match(croppedSurface.getAttribute('style') ?? '', /var\(--radius-md\)/);
    assert.equal(container.querySelector('img')?.getAttribute('src'), '/customIcon/logo.svg');
    assert.match(container.querySelector('img')?.parentElement?.getAttribute('style') ?? '', /var\(--radius-sm\)/);

    flushSync(() => {
      browser.document.documentElement.setAttribute('data-theme', 'dark');
      notify?.();
    });
    assert.equal(
      container.querySelector('.custom-tile svg')?.getAttribute('data-fill'),
      resolveAppIconVisual({ iconColor, mode: 'dark' }).iconFill,
    );
    flushSync(() => {
      browser.document.documentElement.removeAttribute('data-theme');
      notify?.();
    });
    const originalSurface = container.querySelector('.custom-tile .pd-app-icon-tile-surface')?.getAttribute('style');
    flushSync(() => {
      browser.document.documentElement.setAttribute('data-pd-skin', 'warm-paper');
      notify?.();
    });
    assert.notEqual(
      container.querySelector('.custom-tile .pd-app-icon-tile-surface')?.getAttribute('style'),
      originalSurface,
    );
    assert.equal(created, 1);
    flushSync(() => root.render(tile));
    assert.equal(disconnected, 0);
    root.unmount();
    assert.equal(disconnected, 1);

    const remount = createRoot(rootContainer);
    flushSync(() => remount.render(tile));
    assert.equal(created, 2);
    remount.unmount();
    assert.equal(disconnected, 2);
  } finally {
    await new Promise<void>(resolve => setImmediate(resolve));
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

test('app icon tile stylesheet centers react-svg wrapper divs and inline svg/img vertically', async () => {
  const source = readFileSync(join(__dirname, 'index.less'), 'utf8');
  const { css } = await less.render(source);
  assert.match(
    css,
    /\.pd-app-icon-tile\s*>\s*\.pd-app-icon-tile-surface\s*\{[^}]*line-height:\s*1\s*;/,
    'surface 必须设置 line-height: 1 以保证回退 iconfont 垂直居中',
  );
  assert.match(
    css,
    /\.pd-app-icon-tile\s*>\s*\.pd-app-icon-tile-surface\s*>\s*div,\s*\.pd-app-icon-tile\s*>\s*\.pd-app-icon-tile-surface\s*>\s*div\s*>\s*div\s*\{[^}]*display:\s*flex\s*;[^}]*align-items:\s*center\s*;[^}]*justify-content:\s*center\s*;[^}]*line-height:\s*0\s*;/,
    'react-svg 两层包装 div 必须使用 flex 居中并清零行高',
  );
  assert.match(
    css,
    /\.pd-app-icon-tile\s*>\s*\.pd-app-icon-tile-surface\s+svg,\s*\.pd-app-icon-tile\s*>\s*\.pd-app-icon-tile-surface\s+img\s*\{[^}]*display:\s*block\s*;/,
    'svg 与 img 必须设为 display: block 以消除 inline 基线偏上间隙',
  );
});
