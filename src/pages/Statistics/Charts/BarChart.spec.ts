const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'BarChart.tsx'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');

const localRequire = (req: string): unknown => {
  if (req === 'lodash') return require('lodash');
  if (req === 'react' || req === 'react/jsx-runtime') return require(req);
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        if (prop === 'default') return () => null;
        return () => ({});
      },
    },
  );
};

// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, localRequire);

const formatStackedScaleData = mod.exports['formatStackedScaleData'] as (
  data: Array<{ originalId?: string; value?: unknown }>,
) => Array<{ value: number }>;

// 1. Positive and negative values in the same category stack separately
const result = formatStackedScaleData([
  { originalId: 'cat-1', value: 40 },
  { originalId: 'cat-1', value: 60 },
  { originalId: 'cat-1', value: -15 },
  { originalId: 'cat-1', value: -25 },
  { originalId: 'cat-2', value: 30 },
  { originalId: 'cat-2', value: null },
  { originalId: 'cat-2', value: 'not-a-number' },
]);

assert.deepEqual(result, [
  { value: -40 },
  { value: 100 },
  { value: 0 },
  { value: 30 },
]);

// 2. Max/min derived from stacked sums exceed single-series extremes (100 vs 60, -40 vs -25)
const values = result.map(item => item.value);
assert.equal(Math.max(...values), 100);
assert.equal(Math.min(...values), -40);

// 3. Empty data returns empty array
assert.deepEqual(formatStackedScaleData([]), []);

console.log('BarChart formatStackedScaleData spec passed');
