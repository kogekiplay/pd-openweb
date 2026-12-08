const { highlight, languages }: { highlight: (code: string, grammar: object) => string; languages: Record<string, object> } = require('prismjs/components/prism-core');
require('prismjs/components/prism-clike');
require('prismjs/components/prism-javascript');
import _ from 'lodash';
import MarkdownIt from 'markdown-it';
import filterXss from 'xss';

export const SORT_TYPE = {
  ASC: 'ASC',
  DESC: 'DESC',
};

export const getMarkdownContent = (text: string) => {
  const md = new MarkdownIt({
    html: false,
    maxNesting: 20,
    highlight(str) {
      return highlight(str, languages['js']!);
    },
  });
  md.validateLink = url => !/^data:/i.test(url.trim()) && MarkdownIt.prototype.validateLink(url);
  md.renderer.rules['s_open'] = () => '<del>';
  md.renderer.rules['s_close'] = () => '</del>';

  md.renderer.rules['link_open'] = (tokens, idx, options, _env, renderer) => {
    tokens[idx]!.attrSet('target', '_blank');
    return renderer.renderToken(tokens, idx, options);
  };

  return filterXss(md.render(text));
};

// type: 1 提交 / 2 发布 / 3 导入 / …；文案表见函数体
export const getPluginOperateText = (
  recentOperation: { type?: number; time?: string; account?: { fullname?: string } } = {},
) => {
  let operateText = '';

  switch (recentOperation.type) {
    case 1:
      operateText = _l('提交于');
      break;
    case 2:
      operateText = _l('发布于');
      break;
    case 3:
      operateText = _l('导入于');
      break;
    case 4:
      operateText = _l('安装于');
      break;
  }

  return [_.get(recentOperation, 'account.fullname'), operateText, createTimeSpan(recentOperation.time)].join(' ');
};
