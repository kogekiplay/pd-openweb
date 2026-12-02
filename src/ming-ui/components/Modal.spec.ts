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
Object.defineProperties(globalThis, {
  document: { value: { documentElement: { getAttribute: (name: string) => attributes.get(name) ?? null } } },
  localStorage: { value: { getItem: () => null } },
});

function render(props: MdModalProps = {}) {
  observed = undefined;
  const modal = React.createElement(MdModal!, props);
  const tree =
    attributes.get('data-pd-desktop') === '1'
      ? React.createElement(IconRendererContext, { value: renderDesktopLucideIcon }, modal)
      : modal;
  const markup = renderToStaticMarkup(tree);
  assert.ok(observed);
  return { props: observed as ObservedModalProps, markup };
}

const classic = render({ visible: true });
assert.equal(classic.props.open, true);
assert.equal(Object.hasOwn(classic.props, 'visible'), false);
assert.equal(render({ visible: true, open: false }).props.open, false);
assert.equal(render({ visible: false, open: true }).props.open, true);
assert.equal(classic.props.transitionName, 'none');
assert.equal(classic.props.maskTransitionName, 'none');
assert.deepEqual(classic.props.styles['mask'], { backgroundColor: 'var(--color-background-overlay)' });
const customMask = render({
  mask: false,
  maskStyle: { backgroundColor: 'transparent', opacity: 0.5 },
  maskClosable: true,
});
assert.deepEqual(customMask.props.mask, { enabled: false, closable: true });
assert.deepEqual(customMask.props.styles['mask'], { backgroundColor: 'transparent', opacity: 0.5 });
assert.match(classic.markup, /<i [^>]*class="ming Icon icon-default icon icon-close textTertiary Font22"/);
assert.match(classic.markup, /display:inline-block;width:40px;height:40px;line-height:40px/);
assert.doesNotMatch(classic.markup, /<svg/);

attributes.set('data-pd-desktop', '1');
const modern = render({ closeSize: 56, closeStyle: { height: 48 } });
assert.equal(modern.props.transitionName, undefined);
assert.equal(modern.props.maskTransitionName, undefined);
assert.match(modern.markup, /pd-lucide-icon[^"]*icon-close/);
assert.match(modern.markup, /<svg[^>]*lucide-x/);
assert.match(modern.markup, /width:56px;height:48px;line-height:56px/);
assert.doesNotMatch(modern.markup, /display:inline-block/);

attributes.set('data-pd-motion', 'reduced');
const reduced = render();
assert.equal(reduced.props.transitionName, 'none');
assert.equal(reduced.props.maskTransitionName, 'none');
for (const mode of ['reduced', 'full', 'classic']) {
  attributes.set('data-pd-motion', mode);
  if (mode === 'classic') attributes.delete('data-pd-desktop');
  const closeIcon = React.createElement('span', null, 'Custom close');
  const custom = render({ transitionName: 'customZoom', maskTransitionName: 'customFade', closeIcon });
  assert.equal(custom.props.transitionName, 'customZoom');
  assert.equal(custom.props.maskTransitionName, 'customFade');
  assert.equal(custom.props.closeIcon, closeIcon);
}
assert.equal(render({ closeIcon: null }).props.closeIcon, null);
console.log('Modal open/visible, theme mask, classic/modern/reduced motion, and classic/Lucide close icon passed');
