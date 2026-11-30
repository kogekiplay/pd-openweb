const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'resolveCanvasBackground.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const resolveCanvasBackgroundColor = mod.exports['resolveCanvasBackgroundColor'] as (
  el: unknown,
  fallback?: string,
  env?: {
    getComputedStyle?: (el: unknown) => { backgroundColor?: string; getPropertyValue: (p: string) => string };
    documentElement?: unknown;
  },
) => string;

const rootEl = { id: 'root' };
const wrapEl = { id: 'wrap' };

// 1. Resolves CSS variable token from documentElement computed style
const resolvedToken = resolveCanvasBackgroundColor(wrapEl, '#ffffff', {
  documentElement: rootEl,
  getComputedStyle: el =>
    el === rootEl
      ? { getPropertyValue: prop => (prop === '--color-background-primary' ? ' rgb(255, 255, 255) ' : '') }
      : { backgroundColor: 'rgba(0, 0, 0, 0)', getPropertyValue: () => '' },
});
assert.equal(resolvedToken, 'rgb(255, 255, 255)');

// 2. Ignores unresolved var(...) and falls back to element background color
const fallbackToEl = resolveCanvasBackgroundColor(wrapEl, '#ffffff', {
  documentElement: rootEl,
  getComputedStyle: el =>
    el === rootEl
      ? { getPropertyValue: () => 'var(--color-background-primary)' }
      : { backgroundColor: '#fafafa', getPropertyValue: () => '' },
});
assert.equal(fallbackToEl, '#fafafa');

// 3. Ignores transparent / rgba(0, 0, 0, 0) and falls back to concrete #ffffff or default 'white'
const fallbackToWhite = resolveCanvasBackgroundColor(wrapEl, '#ffffff', {
  documentElement: rootEl,
  getComputedStyle: () => ({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    getPropertyValue: () => '',
  }),
});
assert.equal(fallbackToWhite, '#ffffff');

const fallbackToDefault = resolveCanvasBackgroundColor(wrapEl, undefined, {
  documentElement: rootEl,
  getComputedStyle: () => ({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    getPropertyValue: () => '',
  }),
});
assert.equal(fallbackToDefault, 'white');

// 4. Verify real html2canvas 1.4.1 color parser accepts resolved color & default 'white' (and rejects raw var())
const html2canvasColor = require('html2canvas/dist/lib/css/types/color') as {
  color: { parse: (ctx: unknown, token: unknown) => number };
};
const html2canvasTokenizer = require('html2canvas/dist/lib/css/syntax/tokenizer') as {
  Tokenizer: new () => { write: (s: string) => void; read: () => unknown[] };
};
const html2canvasParser = require('html2canvas/dist/lib/css/syntax/parser') as {
  Parser: { create: (s: string) => { parseComponentValue: () => unknown } };
};
assert.ok(html2canvasTokenizer);
const parsedGood = html2canvasColor.color.parse({}, html2canvasParser.Parser.create(resolvedToken).parseComponentValue());
assert.equal(typeof parsedGood, 'number');
const parsedDefault = html2canvasColor.color.parse(
  {},
  html2canvasParser.Parser.create(fallbackToDefault).parseComponentValue(),
);
const parsedHexWhite = html2canvasColor.color.parse({}, html2canvasParser.Parser.create('#ffffff').parseComponentValue());
assert.equal(parsedDefault, 4294967295);
assert.equal(parsedDefault, parsedHexWhite);

assert.throws(() => {
  html2canvasColor.color.parse(
    {},
    html2canvasParser.Parser.create('var(--color-background-primary)').parseComponentValue(),
  );
}, /unsupported color function/i);

console.log('contract resolveCanvasBackground spec passed');
