const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'waterMarkLayout.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const getEstimatedContentWidth = mod.exports['getEstimatedContentWidth'] as (
  content: string | string[],
  fontSize: number,
) => number;
const computeWatermarkLayout = mod.exports['computeWatermarkLayout'] as (input: {
  gapX?: number;
  gapY?: number;
  width?: number;
  height?: number;
  fontSize?: number;
  image?: string;
  content?: string | string[];
}) => { gap: [number, number]; width: number; height: number; offset: [number, number]; fontSize: number };

// 1. Long Chinese custom text expands watermark tile width far beyond the legacy fixed 120px
const longChinese = '上海万企明道软件有限公司机密文档请勿外传-张三/1388';
const estimated = getEstimatedContentWidth(longChinese, 18);
assert.ok(estimated > 360, `Expected long Chinese width > 360, got ${estimated}`);

const longLayout = computeWatermarkLayout({
  content: longChinese,
  fontSize: 18,
  gapX: 200,
  gapY: 200,
  width: 120,
});
assert.equal(longLayout.width, estimated, 'Tile width must dynamically fit long watermark text without clipping');
assert.deepEqual(longLayout.gap, [200, 200]);

// 2. Short text keeps minimum default width 120
const shortLayout = computeWatermarkLayout({
  content: 'ABC',
  fontSize: 16,
  width: 120,
});
assert.equal(shortLayout.width, 120);

// 3. Multi-line content uses widest line
const multiLineWidth = getEstimatedContentWidth(['短', '这是一段非常长的第二行水印文本内容'], 18);
assert.equal(multiLineWidth, getEstimatedContentWidth('这是一段非常长的第二行水印文本内容', 18));

// 4. Image watermark keeps image width
const imageLayout = computeWatermarkLayout({
  image: 'https://example.com/logo.png',
  content: longChinese,
  width: 150,
  fontSize: 18,
});
assert.equal(imageLayout.width, 150);

console.log('WaterMark layout spec passed');
