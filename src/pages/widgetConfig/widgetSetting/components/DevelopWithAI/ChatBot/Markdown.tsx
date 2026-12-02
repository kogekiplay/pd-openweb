import React, { useMemo } from 'react';
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import MarkdownIt from 'markdown-it';
import MarkdownWithCSS from './MarkdownWithCSS';

function genContentFromWithImage(content) {
  const imageUrl = content.filter(item => item.type === 'image_url').map(item => item.image_url.url);
  const text = content
    .filter(item => item.type === 'text')
    .map(item => item.text)
    .join('\n');
  return `${imageUrl.length ? `![image](${imageUrl})\n` : ''}${text}`;
}

// 使用 React.memo 包装组件，只在 content 发生变化时重新渲染
const Markdown = React.memo(
  function Markdown(props) {
    const {
      id,
      content,
      isStreaming,
      codeIsClosed,
      onAiCodeUpdate = () => {},
      renderCustomBlock = () => null,
      flag,
    } = props;
    const markdown = useMemo(() => {
      const md = new MarkdownIt({
        html: false,
        maxNesting: 20,
        breaks: true,
        typographer: true,
        highlight(str, lang) {
          if (isStreaming && lang === 'jsx') {
            onAiCodeUpdate(str);
            return highlight(str, languages.js);
          }

          return highlight(str, languages.js);
        },
      });
      md.validateLink = url => !/^data:/i.test(url.trim()) && MarkdownIt.prototype.validateLink(url);
      md.renderer.rules.s_open = () => '<del>';
      md.renderer.rules.s_close = () => '</del>';

      // 自定义链接渲染规则，让链接在新页面打开
      md.renderer.rules.link_open = (tokens, idx, options, _env, renderer) => {
        const token = tokens[idx];
        token.attrSet('target', '_blank');
        token.attrSet('rel', 'noopener noreferrer');
        return renderer.renderToken(tokens, idx, options);
      };

      // 如果是流式传输，只对 jsx 代码块特殊处理
      const defaultFence = md.renderer.rules.fence;
      const { escapeHtml } = md.utils;

      md.renderer.rules.fence = (tokens, idx, options, env, renderer) => {
        const token = tokens[idx];
        const lang = token.info.trim().split(/\s+/)[0];

        if (lang === 'mdy.free_field') {
          // 提取 title 和 filename
          let title = '';
          let fileName = '';

          // 使用正则表达式匹配注释中的信息
          const titleMatch = token.content.match(/<free_field_name>(.*?)<\/free_field_name>/);
          const fileNameMatch = token.content.match(/<file_name>(.*?)<\/file_name>/);

          if (titleMatch) title = titleMatch[1];
          if (fileNameMatch) fileName = fileNameMatch[1];

          if (isStreaming) {
            onAiCodeUpdate(token.content, {
              title,
              fileName,
              isComplete: codeIsClosed,
              messageId: id,
            });
          }

          return `<div class="code-card" data-message-id="${escapeHtml(String(id))}">
  <div class="title">${escapeHtml(title || '字段控件')}</div>
  <div class="file-name">${escapeHtml(fileName || 'Free_field.jsx')}</div>
  ${codeIsClosed === false ? '<div class="border-beam"></div>' : ''}
</div>`;
        }

        if (lang.startsWith('custom_block_')) {
          return renderCustomBlock({
            type: lang,
            content: token.content,
            isStreaming,
          }) ?? '';
        }

        // 其他语言的代码块使用默认的fence处理器
        return defaultFence(tokens, idx, options, env, renderer);
      };

      return md;
    }, [isStreaming, codeIsClosed, id, flag, renderCustomBlock]);
    return (
      <MarkdownWithCSS
        dangerouslySetInnerHTML={{
          __html: markdown.render(typeof content === 'string' ? content : genContentFromWithImage(content)),
        }}
      />
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.content === nextProps.content &&
      prevProps.isStreaming === nextProps.isStreaming &&
      prevProps.flag === nextProps.flag
    );
  },
);

export default Markdown;
