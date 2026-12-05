const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { test }: typeof import('node:test') = require('node:test');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { transformFileSync } = require('../../../scripts/spec-harness.ts');

process.env['NODE_ENV'] = 'development';
const { act, createElement }: typeof import('react') = require('react');

test('CKEditor recovers from an initial shared chunk failure and caches the successful load', async () => {
  const browser = new Window();
  const { document } = browser;
  Object.assign(globalThis, {
    window: browser,
    document,
    IS_REACT_ACT_ENVIRONMENT: true,
    getCookie: () => 'zh-Hans',
    _l: (text: string) => text,
  });
  const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
  const { code } = transformFileSync(path.join(__dirname, 'RichText.tsx'), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  const componentModule: { exports: { default?: import('react').ComponentType<Record<string, unknown>> } } = {
    exports: {},
  };
  const CKEditor = () => createElement('div', { 'data-editor-ready': 'true' });
  const Wrapper = ({ className, onClick, ref, children }: import('react').ComponentPropsWithRef<'div'>) =>
    createElement('div', { className, onClick, ref }, children);
  const stubs: Record<string, unknown> = {
    '@ckeditor/ckeditor5-react': { CKEditor },
    'styled-components': { div: () => Wrapper },
    'ming-ui/components/AutoSize': (component: unknown) => component,
    'src/utils/common': {},
    'src/utils/commonRequestBoundary': {},
    'src/utils/expression': {},
    'src/utils/services/file/uploadError': {},
    './richTextUtils': {},
    './less/RichText.less': {},
  };
  let attempts = 0;
  function localRequire(request: string) {
    if (request === 'ckeditor5/ckeditor5.css') {
      if (++attempts === 1) throw new Error('ChunkLoadError');
      return {};
    }
    if (request.startsWith('ckeditor5/')) return {};
    return Object.hasOwn(stubs, request) ? stubs[request] : require(request);
  }
  new Function('module', 'exports', 'require', code)(componentModule, componentModule.exports, localRequire);
  const RichText = componentModule.exports.default;
  assert.ok(RichText);
  const root = createRoot(global.document.body);
  const editor = (key: string) => createElement(RichText, { key, data: '<p>原有内容</p>' });
  const retries = () => document.querySelectorAll<import('happy-dom').HTMLButtonElement>('button');
  const loaded = () => document.querySelectorAll('[data-editor-ready]').length;

  try {
    await act(() => root.render([editor('first'), editor('second')]));
    assert.equal(attempts, 1);
    assert.equal(loaded(), 0);
    assert.equal(document.querySelectorAll('.ck-read-only p').length, 2);
    assert.equal(retries().length, 2);
    assert.equal(retries()[0]?.textContent, '加载失败，请重试');

    await act(() => retries().forEach(button => button.click()));
    assert.equal(attempts, 2);
    assert.equal(loaded(), 2);
    assert.equal(retries().length, 0);

    await act(() => root.render(editor('reopened')));
    assert.equal(attempts, 2);
    assert.equal(loaded(), 1);
  } finally {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  }
});
