import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import MarkdownIt from 'markdown-it';
import xss from 'xss';

function warpCode(content) {
  return filerXss(`<pre class="mdcode"><code class="language-">${content}</code></pre>`);
}

function filerXss(str) {
  return xss(str, {
    whiteList: Object.assign({}, xss.whiteList, {
      span: ['class'],
      div: ['class'],
      code: ['class'],
      pre: ['class'],
    }),
  });
}

export function renderCode(src, cb = () => {}) {
  fetch(src)
    .then(res => res.text())
    .then(text => {
      cb(null, warpCode(highlight(text, languages.js)));
    })
    .catch(cb);
}

export function renderMarkdown(src, cb = () => {}) {
  fetch(src)
    .then(res => res.text())
    .then(text => {
      if (new Blob([text]).size < 5 * 1024 * 1024) {
        const md = new MarkdownIt({
          html: false,
          maxNesting: 20,
          highlight(str) {
            return `<div class="mdcode"><code class="language-">${highlight(str, languages.js)}</code></div>`;
          },
        });
        md.validateLink = url => !/^data:/i.test(url.trim()) && MarkdownIt.prototype.validateLink(url);
        md.renderer.rules.s_open = () => '<del>';
        md.renderer.rules.s_close = () => '</del>';

        // mermaid 围栏：不做代码高亮，输出占位 div（内含原始源码），由预览层注入 DOM 后异步渲染成图
        const defaultFence = md.renderer.rules.fence;

        md.renderer.rules.fence = (tokens, idx, options, env, renderer) => {
          const token = tokens[idx];
          const lang = token.info.trim().split(/\s+/)[0];

          if (lang === 'mermaid') {
            return `<div class="md-mermaid">${md.utils.escapeHtml(token.content)}</div>`;
          }

          return defaultFence(tokens, idx, options, env, renderer);
        };

        md.renderer.rules.link_open = (tokens, idx, options, _env, renderer) => {
          tokens[idx].attrSet('target', '_blank');
          return renderer.renderToken(tokens, idx, options);
        };

        cb(null, `<div class="markdown-body">${filerXss(md.render(text))}</div>`);
      } else {
        cb(null, filerXss(text));
      }
    })
    .catch(cb);
}

function decode(arrayBuffer: ArrayBuffer) {
  const encodings = ['utf-8', 'gbk', 'iso-8859-1']; // 常见的编码列表

  for (let encoding of encodings) {
    try {
      const decoder = new TextDecoder(encoding, { fatal: true });
      const text = decoder.decode(arrayBuffer);
      return { encoding, text };
    } catch (e) {
      console.log(e);
    }
  }

  return null;
}

export function renderTxt(src, cb = () => {}) {
  fetch(src)
    .then(res => res.arrayBuffer())
    .then(arrayBuffer => {
      const result = decode(arrayBuffer);
      cb(null, result.text);
    })
    .catch(cb);
}
