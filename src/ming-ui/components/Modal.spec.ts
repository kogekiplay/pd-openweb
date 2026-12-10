const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const React: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const harness: import('../../../scripts/spec-harness').SpecHarness = require('../../../scripts/spec-harness.ts');
const { IconRendererContext }: typeof import('./IconRendererContext') = require('./IconRendererContext');
const {
  renderDesktopLucideIcon,
}: {
  renderDesktopLucideIcon: import('./IconRendererContext').IconRenderer;
} = require('../../desktopModern/lucideIconMap');
type MdModalProps = Record<string, unknown>;
type ObservedModalProps = {
  open?: boolean;
  transitionName?: string;
  maskTransitionName?: string;
  style: import('react').CSSProperties;
  styles: Record<string, unknown>;
  mask: unknown;
  closeIcon: import('react').ReactNode;
  children?: import('react').ReactNode;
};

let observed: ObservedModalProps | undefined;
const Modal = (props: ObservedModalProps) => {
  observed = props;
  return React.createElement('div', null, props.closeIcon, props.children);
};
const BgIconButton = Object.assign(() => null, { Group: 'div' });
const StyledFixture = ({ children }: { children?: import('react').ReactNode }) => children;
const styled = Object.assign(() => () => StyledFixture, { div: () => StyledFixture });
const compiled = harness.transformFileSync(path.join(__dirname, 'Modal.tsx'));
assert.ok(compiled?.code);
const target = { exports: {} as { default?: import('react').ComponentType<MdModalProps> } };
new Function('module', 'exports', 'require', compiled.code)(target, target.exports, (name: string) => {
  if (name === 'antd') return { Modal };
  if (name === 'ming-ui') return { BgIconButton, Button: 'button' };
  if (name === 'styled-components') return styled;
  if (name === './ErrorBoundary') return React.Fragment;
  if (name.endsWith('.less')) return {};
  return require(name);
});
const MdModal = target.exports.default;
assert.ok(MdModal);

const attributes = new Map<string, string>();
let systemReducedMotion = false;
Object.defineProperties(globalThis, {
  document: { value: { documentElement: { getAttribute: (name: string) => attributes.get(name) ?? null } } },
  localStorage: { value: { getItem: () => null } },
  window: {
    configurable: true,
    value: {
      matchMedia: (query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)' && systemReducedMotion,
      }),
    },
  },
});

function render(props: MdModalProps = {}, renderer: import('./IconRendererContext').IconRenderer | null = null) {
  observed = undefined;
  const modal = React.createElement(MdModal!, props);
  const tree =
    renderer
      ? React.createElement(IconRendererContext, { value: renderer }, modal)
      : modal;
  const markup = renderToStaticMarkup(tree);
  assert.ok(observed);
  return { props: observed as ObservedModalProps, markup };
}

const unscoped = render({ visible: true });
assert.equal(unscoped.props.open, true);
assert.equal(Object.hasOwn(unscoped.props, 'visible'), false);
assert.equal(render({ visible: true, open: false }).props.open, false);
assert.equal(render({ visible: false, open: true }).props.open, true);
assert.equal(unscoped.props.transitionName, undefined);
assert.equal(unscoped.props.maskTransitionName, undefined);
assert.deepEqual(unscoped.props.style, { transition: 'width 0.4s ease' });
const callerStyle = Object.freeze({ maxWidth: 960, transform: 'scale(0.98)' });
assert.deepEqual(render({ style: callerStyle }).props.style, { ...callerStyle, transition: 'width 0.4s ease' });
assert.deepEqual(unscoped.props.styles['mask'], { backgroundColor: 'var(--color-background-overlay)' });
const customMask = render({
  mask: false,
  maskStyle: { backgroundColor: 'transparent', opacity: 0.5 },
  maskClosable: true,
});
assert.deepEqual(customMask.props.mask, { enabled: false, closable: true });
assert.deepEqual(customMask.props.styles['mask'], { backgroundColor: 'transparent', opacity: 0.5 });
assert.match(unscoped.markup, /<i [^>]*class="ming Icon icon-default icon icon-close textTertiary Font22"/);
assert.match(unscoped.markup, /display:inline-block;width:40px;height:40px;line-height:40px/);
assert.doesNotMatch(unscoped.markup, /<svg/);

const modern = render({ closeSize: 56, closeStyle: { height: 48 } }, renderDesktopLucideIcon);
assert.equal(modern.props.transitionName, undefined);
assert.equal(modern.props.maskTransitionName, undefined);
assert.match(modern.markup, /pd-lucide-icon[^"]*icon-close/);
assert.match(modern.markup, /<svg[^>]*lucide-x/);
assert.match(modern.markup, /width:56px;height:48px;line-height:56px/);
assert.doesNotMatch(modern.markup, /display:inline-block/);

attributes.set('data-pd-motion', 'reduced');
const reduced = render();
assert.equal(reduced.props.transitionName, '');
assert.equal(reduced.props.maskTransitionName, '');

attributes.clear();
systemReducedMotion = true;
const osReduced = render();
assert.equal(osReduced.props.transitionName, '');
assert.equal(osReduced.props.maskTransitionName, '');

attributes.set('data-pd-motion', 'full');
const osReducedWithFullAttr = render();
assert.equal(osReducedWithFullAttr.props.transitionName, '');
assert.equal(osReducedWithFullAttr.props.maskTransitionName, '');

for (const [mode, osReducedFlag] of [
  ['reduced', false],
  ['full', true],
  [undefined, true],
  ['full', false],
  [undefined, false],
] as const) {
  if (mode) attributes.set('data-pd-motion', mode);
  else attributes.clear();
  systemReducedMotion = osReducedFlag;
  const closeIcon = React.createElement('span', null, 'Custom close');
  const custom = render({ transitionName: 'customZoom', maskTransitionName: 'customFade', closeIcon });
  assert.equal(custom.props.transitionName, 'customZoom');
  assert.equal(custom.props.maskTransitionName, 'customFade');
  assert.equal(custom.props.closeIcon, closeIcon);
}
attributes.clear();
systemReducedMotion = false;
const restoredDefault = render();
assert.equal(restoredDefault.props.transitionName, undefined);
assert.equal(restoredDefault.props.maskTransitionName, undefined);
assert.equal(render({ closeIcon: null }).props.closeIcon, null);
console.log('Modal open/visible, theme mask, default/reduced motion, and icon-font/Lucide close icon passed');
