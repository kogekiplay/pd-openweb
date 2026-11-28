const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync } = require('../../../../../../../scripts/spec-harness.ts');

const mod: { exports: Record<string, unknown> } = { exports: {} };
const transformed = transformFileSync(path.join(__dirname, 'utils.ts'), {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});
assert.ok(transformed && typeof transformed.code === 'string');
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transformed.code)(mod, mod.exports, require);

const getVoteFileUrl = mod.exports['getVoteFileUrl'] as (file: unknown) => unknown;
const getVoteFileExt = mod.exports['getVoteFileExt'] as (file: unknown) => string | undefined;
const getVotePreviewArgs = mod.exports['getVotePreviewArgs'] as (file: string) => { file: string; ext?: string };

// 1. Unauthenticated URL with processing query string strips query (upstream parity)
assert.equal(
  getVoteFileUrl('https://cdn.example.com/vote/pic.jpg?imageView2/1/w/200/h/200'),
  'https://cdn.example.com/vote/pic.jpg',
);
assert.deepEqual(getVotePreviewArgs('https://cdn.example.com/vote/pic.jpg?imageView2/1/w/200'), {
  file: 'https://cdn.example.com/vote/pic.jpg',
  ext: 'jpg',
});

// 2. Signed URL preserves auth query parameters AND extracts extension from pathname
const signedUrl = 'https://cdn.example.com/vote/pic.png?e=1790000000&token=secret123';
assert.equal(getVoteFileUrl(signedUrl), signedUrl);
assert.deepEqual(getVotePreviewArgs(signedUrl), {
  file: signedUrl,
  ext: 'png',
});

// 3. Extension extraction ignores hash & query string
assert.equal(getVoteFileExt('https://cdn.example.com/a.webp?Signature=abc#top'), 'webp');
assert.equal(getVoteFileExt('https://cdn.example.com/no-extension?e=1'), undefined);
assert.equal(getVoteFileUrl(null), null);

console.log('voteContent utils spec passed');
