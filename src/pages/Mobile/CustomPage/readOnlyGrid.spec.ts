import type { Layout, setTransform } from 'react-grid-layout/core';

const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const {
  transformFileSync,
}: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');
const artifact = transformFileSync(`${__dirname}/index.tsx`);
assert.ok(artifact?.code);
type LayoutExports = {
  getReadOnlyGrid: (
    layout: Layout,
    width: number,
  ) => {
    height: number;
    items: Array<{ id: string; isStatic?: boolean; style: ReturnType<typeof setTransform> }>;
  };
  needsInteractiveGrid: (layout: Layout) => boolean;
};
const exports_ = {} as LayoutExports;
const allowed = new Set([
  'react',
  'react/jsx-runtime',
  'react-redux',
  'react-grid-layout/core',
  'lodash',
  'classnames',
]);
new Function('exports', 'require', artifact.code)(exports_, (name: string) => {
  if (allowed.has(name)) return require(name);
  if (name === '../components/AppPermissions') return (component: unknown) => component;
  if (name === 'styled-components') return { div: () => () => null };
  if (name === 'react-grid-layout/legacy' || name === './WidgetDisplay') throw new Error(`eager load: ${name}`);
  return {};
});

const { getReadOnlyGrid, needsInteractiveGrid } = exports_;
const original: Layout = [
  { i: 'first', x: 0, y: 5, w: 1, h: 1 },
  { i: 'image', x: 1, y: 5, w: 1, h: 2 },
  { i: 'wide', x: 3, y: 12, w: 3, h: 1 },
];
const geometry = (width: number) =>
  getReadOnlyGrid(original, width).items.map(({ id, style }) => [id, style.transform, style.width, style.height]);

test('preserves card order and compacts and bounds the two-column layout using grid coordinates', () => {
  const snapshot = structuredClone(original);
  assert.equal(getReadOnlyGrid(original, 390).height, 160);
  assert.deepEqual(geometry(390), [
    ['first', 'translate(10px,10px)', '180px', '40px'],
    ['image', 'translate(200px,10px)', '180px', '90px'],
    ['wide', 'translate(10px,110px)', '370px', '40px'],
  ]);
  assert.deepEqual(original, snapshot);
  assert.equal(getReadOnlyGrid([], 390).height, 10);
});

test('rounds fractional columns without closing the 10px gutter', () => {
  assert.deepEqual(geometry(391), [
    ['first', 'translate(10px,10px)', '181px', '40px'],
    ['image', 'translate(201px,10px)', '180px', '90px'],
    ['wide', 'translate(10px,110px)', '371px', '40px'],
  ]);
});

test('keeps explicitly draggable or resizable legacy per-card options', () => {
  const card = original[0]!;
  assert.equal(needsInteractiveGrid(original), false);
  assert.equal(needsInteractiveGrid([{ ...card, isDraggable: false, isResizable: false }]), false);
  assert.equal(needsInteractiveGrid([{ ...card, static: true, isDraggable: true }]), true);
  assert.equal(needsInteractiveGrid([{ ...card, isResizable: true }]), true);
  assert.equal(getReadOnlyGrid([{ ...card, static: true }], 390).items[0]?.isStatic, true);
});
