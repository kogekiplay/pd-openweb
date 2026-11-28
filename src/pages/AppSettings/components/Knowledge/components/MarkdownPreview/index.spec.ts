const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const {
  transformFileSync,
}: import('../../../../../../../scripts/spec-harness.ts').SpecHarness = require('../../../../../../../scripts/spec-harness.ts');

const moduleLike = { exports: {} };
const code = transformFileSync(path.join(__dirname, 'index.tsx'))?.code;
assert.ok(code);
new Function('module', 'exports', 'require', code)(moduleLike, moduleLike.exports, (name: string): unknown =>
  name.endsWith('.less') ? undefined : require(name),
);
const { renderMarkdown } = moduleLike.exports as { renderMarkdown(content: string): string };

const formatted = renderMarkdown(
  '# Heading\n\n**Bold** and _italic_\n\n- one\n- two\n\n```ts\nconst x = 1;\n```\n\nwww.example.org',
);
assert.match(formatted, /<h1>Heading<\/h1>/);
assert.match(formatted, /<strong>Bold<\/strong> and <em>italic<\/em>/);
assert.match(formatted, /<li>two<\/li>/);
assert.match(formatted, /<code class="language-ts">/);
assert.match(formatted, /href="http:\/\/www\.example\.org"/);

const cleaned = renderMarkdown(
  '<p><img src="/image.png" onerror="marker"> <a href="javascript:marker">link</a> <script>marker</script></p>',
);
assert.match(cleaned, /<img src="\/image\.png">/);
assert.match(cleaned, />link<\/a>/);
assert.doesNotMatch(cleaned, /onerror|javascript:|<script\b|marker/i);
