const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { load }: typeof import('cheerio') = require('cheerio');
const { createElement }: typeof import('react') = require('react');
const { renderToStaticMarkup }: typeof import('react-dom/server') = require('react-dom/server');
const {
  transformFileSync,
}: import('../../../../../scripts/spec-harness').SpecHarness = require('../../../../../scripts/spec-harness.ts');

function loadMarkdownComponent(filename: string) {
  const transformed = transformFileSync(filename, { plugins: ['@babel/plugin-transform-modules-commonjs'] });
  assert.ok(transformed && typeof transformed.code === 'string');
  const instance: { exports: { default?: import('react').ComponentType<Record<string, unknown>> } } = { exports: {} };
  const resolveImport = (name: string) => {
    if (name.endsWith('/MarkdownWithCSS')) return { __esModule: true, default: 'div' };
    if (name === 'src/utils/common') return { browserIsMobile: () => false };
    if (name.endsWith('.css')) return {};
    return require(name);
  };
  new Function('module', 'exports', 'require', transformed.code)(instance, instance.exports, resolveImport);
  assert.ok(instance.exports.default);
  return instance.exports.default;
}

const MingoMarkdown = loadMarkdownComponent(path.join(__dirname, 'ReactRemarkable.tsx'));
const WidgetMarkdown = loadMarkdownComponent(
  path.resolve(__dirname, '../../../../pages/widgetConfig/widgetSetting/components/DevelopWithAI/ChatBot/Markdown.tsx'),
);
const {
  renderMarkdown,
}: {
  renderMarkdown: (url: string, done: (error: Error | null, html?: string) => void) => void;
} = require('../../../../pages/kc/common/AttachmentsPreview/codeViewer/core.ts');
const {
  getMarkdownContent,
}: { getMarkdownContent: (text: string) => string } = require('../../../../pages/plugin/util.ts');

const markdownLink = '[Docs](https://example.com/?a=1&b=2 "A &quot;quote&quot; &amp; B")';
const lines = 'first\nsecond\n\nexplicit  \nbreak';
const rawHtml = '<b>source HTML</b>';
const disabledLinks = '[blocked](javascript:alert(1)) ![data](data:image/png;base64,AA)';
const code = '```js\nconst x = 1 < 2;\n```';

function assertNewWindowLink(html: ReturnType<typeof load>) {
  const anchor = html('a');
  assert.equal(anchor.length, 1);
  assert.equal(anchor.attr('href'), 'https://example.com/?a=1&b=2');
  assert.equal(anchor.attr('title'), 'A "quote" & B');
  assert.equal(anchor.attr('target'), '_blank');
}

test('Mingo keeps automatic URLs and mail links, soft breaks, plain HTML and forbidden schemes', () => {
  const markup = renderToStaticMarkup(
    createElement(MingoMarkdown, {
      markdown: [
        '<FINAL_ANSWER>http://example.com/x and www.example.org and me@example.com',
        'example.com',
        markdownLink,
        lines,
        rawHtml,
        disabledLinks,
        '~~deleted~~</FINAL_ANSWER>',
      ].join('\n\n'),
    }),
  );
  const $ = load(markup);
  assert.deepEqual(
    $('a')
      .map((_, node) => $(node).attr('href'))
      .get(),
    ['http://example.com/x', 'http://www.example.org', 'mailto:me@example.com', 'https://example.com/?a=1&b=2'],
  );
  assert.equal($('a').last().attr('title'), 'A "quote" & B');
  assert.equal($('p').eq(1).text(), 'example.com');
  assert.equal($('p').eq(3).html(), 'first\nsecond');
  assert.equal($('p').eq(4).html(), 'explicit<br>\nbreak');
  assert.equal($('p').eq(5).text(), rawHtml);
  assert.equal($('b, img').length, 0);
  assert.equal($('del').text(), 'deleted');
});

test('Mingo renders Prism fences and keeps custom block values and order', () => {
  const customBlocks: unknown[] = [];
  const markup = renderToStaticMarkup(
    createElement(MingoMarkdown, {
      markdown: [code, '```custom_block_chart\n{"x":1}\n```', 'after chart', '```custom_block_record\n["1"]\n```'].join(
        '\n\n',
      ),
      renderCustomBlock: (block: { type: string; content: string }) => {
        customBlocks.push(block);
        return createElement('span', { 'data-custom-type': block.type }, block.content);
      },
    }),
  );
  const $ = load(markup);
  assert.deepEqual(customBlocks, [
    { type: 'chart', content: '{"x":1}\n' },
    { type: 'record', content: '["1"]\n' },
  ]);
  assert.equal($('pre > code.js .token.keyword').text(), 'const');
  assert.equal($('pre > code').text(), 'const x = 1 < 2;\n');
  assert.equal($('[data-custom-block]').length, 0);
  assert.ok(markup.indexOf('data-custom-type="chart"') < markup.indexOf('after chart'));
  assert.ok(markup.indexOf('after chart') < markup.indexOf('data-custom-type="record"'));

  const streamingMarkup = renderToStaticMarkup(
    createElement(MingoMarkdown, {
      markdown: '[record](/md_tag_record/table/partial',
      isStreaming: true,
    }),
  );
  assert.equal(load(streamingMarkup)('a').attr('href'), '');
});

test('widget Markdown keeps typographer, new-window links and streaming code callbacks', () => {
  const source = '<free_field_name>Field & Label</free_field_name>\n<file_name>field.jsx</file_name>\nconst field = 1;';
  const reportedCode: unknown[][] = [];
  const customBlocks: unknown[] = [];
  const markup = renderToStaticMarkup(
    createElement(WidgetMarkdown, {
      id: 'message-1',
      isStreaming: true,
      codeIsClosed: false,
      content: [
        markdownLink,
        'first\nsecond',
        '"quoted"',
        rawHtml,
        '```jsx\nconst x = 1;\n```',
        `\`\`\`mdy.free_field\n${source}\n\`\`\``,
        '```custom_block_chart\nraw data\n```',
      ].join('\n\n'),
      onAiCodeUpdate: (...args: unknown[]) => reportedCode.push(args),
      renderCustomBlock: (block: unknown) => {
        customBlocks.push(block);
        return '<div class="custom-chart">chart</div>';
      },
    }),
  );
  const $ = load(markup);
  assertNewWindowLink($);
  assert.equal($('a').attr('rel'), 'noopener noreferrer');
  assert.equal($('p').eq(1).html(), 'first<br>\nsecond');
  assert.equal($('p').eq(2).text(), '“quoted”');
  assert.equal($('b').length, 0);
  assert.equal($('code.language-jsx .token.keyword').text(), 'const');
  assert.equal($('.code-card').attr('data-message-id'), 'message-1');
  assert.equal($('.code-card .title').text(), 'Field & Label');
  assert.equal($('.code-card .file-name').text(), 'field.jsx');
  assert.equal($('.code-card .border-beam').length, 1);
  assert.equal($('.custom-chart').text(), 'chart');
  assert.deepEqual(customBlocks, [{ type: 'custom_block_chart', content: 'raw data\n', isStreaming: true }]);
  assert.deepEqual(reportedCode, [
    ['const x = 1;\n'],
    [`${source}\n`, { title: 'Field & Label', fileName: 'field.jsx', isComplete: false, messageId: 'message-1' }],
  ]);
});

test('attachment preview keeps Prism markup, Mermaid source and sanitized links', async t => {
  const diagram = 'graph TD; A["<tag> & text"] --> B\n';
  const source = [markdownLink, lines, rawHtml, disabledLinks, code, `\`\`\`mermaid metadata\n${diagram}\`\`\``].join(
    '\n\n',
  );
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(source));
  const markup = await new Promise<string>((resolve, reject) => {
    renderMarkdown('/preview.md', (error, html) => {
      if (error) reject(error);
      else resolve(html ?? '');
    });
  });
  assert.deepEqual(fetchMock.mock.calls[0]?.arguments, ['/preview.md']);
  const $ = load(markup);
  assertNewWindowLink($);
  assert.equal($('.markdown-body p').eq(1).html(), 'first\nsecond');
  assert.equal($('.markdown-body p').eq(2).html(), 'explicit<br>\nbreak');
  assert.equal($('.markdown-body p').eq(3).text(), rawHtml);
  assert.equal($('.markdown-body b, .markdown-body img').length, 0);
  assert.equal($('pre > code.language-js .mdcode .token.keyword').text(), 'const');
  assert.equal($('.md-mermaid').text(), diagram);
  assert.equal($('.md-mermaid').children().length, 0);
});

test('plugin docs keep sanitized Prism code, new-window links and hard vs soft breaks', () => {
  const $ = load(getMarkdownContent([markdownLink, lines, rawHtml, disabledLinks, code].join('\n\n')));
  assertNewWindowLink($);
  assert.equal($('p').eq(1).html(), 'first\nsecond');
  assert.equal($('p').eq(2).html(), 'explicit<br>\nbreak');
  assert.equal($('p').eq(3).text(), rawHtml);
  assert.equal($('b, img').length, 0);
  assert.equal($('pre > code').text(), 'const x = 1 < 2;\n');
  assert.equal($('code > span').first().text(), 'const');
  assert.equal($('code > span').first().attr('class'), undefined);
});
