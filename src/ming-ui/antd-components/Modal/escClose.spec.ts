const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'escClose.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const registerModalEscClose = mod.exports['registerModalEscClose'] as (opts: {
  open?: boolean;
  className?: string;
  fn: (e: unknown) => void;
}) => (() => void) | undefined;

interface CloseEntry {
  id: number;
  className?: string;
  index: number;
  fn: (e: unknown) => void;
}

const closeFns: Record<string, CloseEntry> = {};
(globalThis as Record<string, unknown>)['window'] = {
  closeindex: 0,
  closeFns,
};

// 1. Closed modal does not register
const noopUnreg = registerModalEscClose({ open: false, className: 'm0', fn: () => {} });
assert.equal(noopUnreg, undefined);
assert.equal(Object.keys(closeFns).length, 0);

// 2. Stacked open modals increment closeindex so topmost closes first
const closed: string[] = [];
const unreg1 = registerModalEscClose({
  open: true,
  className: 'outerModal',
  fn: () => closed.push('outer'),
});
const unreg2 = registerModalEscClose({
  open: true,
  className: 'innerModal',
  fn: () => closed.push('inner'),
});
assert.ok(unreg1 && unreg2);
const entries = Object.values(closeFns).sort((a, b) => b.index - a.index);
assert.equal(entries.length, 2);
assert.equal(entries[0]?.className, 'innerModal');
entries[0]?.fn({});
assert.deepEqual(closed, ['inner']);

// 3. Unregistering inner restores outer as topmost
unreg2();
const remaining = Object.values(closeFns).sort((a, b) => b.index - a.index);
assert.equal(remaining.length, 1);
assert.equal(remaining[0]?.className, 'outerModal');
remaining[0]?.fn({});
assert.deepEqual(closed, ['inner', 'outer']);

unreg1();
assert.equal(Object.keys(closeFns).length, 0);

console.log('Modal escClose spec passed');
