import _ from 'lodash';
import { match } from 'path-to-regexp';
import styled from 'styled-components';
import { antNotification, Icon } from 'ming-ui';
import { renderBtnList } from 'ming-ui/functions/mdNotification';
import ErrorDialog from 'src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ErrorDialog';
import { navigateTo } from 'src/router/navigateTo';
import { downloadFile, emitter, getPathWithoutSubPath } from 'src/utils/common';
import { sanitizePostMessageHtml, sanitizeWorkflowNoticeHtml } from 'src/utils/core/sanitizeHtml';
import { decodeCustomNotice } from '../socketTypes';
import type { CustomNoticeData } from '../socketTypes';

// path-to-regexp 8 的可选段语法变了：v6 的 `:x?` 要写成 `{/:x}`（斜杠写进花括号里）。
// v6 写法在 v8 会【构造时就抛】，而这行在模块顶层 —— 等于整个模块 import 失败。
//
// decode: false 保持 v6 语义：v8 默认解码参数，遇到畸形百分号会抛 URIError。
// 这一处尤其要紧 —— 它匹配的是【消息内容里的 href】，内容是用户可控的，
// 一条带 `%` 的链接就能把通知处理整条打断。
const integrationParams = match('/integrationConnect{/:id}{/:tab}', { decode: false });
const workflowFormatting = /<(?:figure|table)\b|\bclass\s*=[^>]*\b(?:ql-|image-style-)|\bdata-list\s*=/i;
const WorkflowNotice = styled.div`
  .workflow-ql-align-center,
  .workflow-image-style-align-center {
    text-align: center;
  }
  .workflow-ql-align-right,
  .workflow-image-style-align-right {
    text-align: right;
  }
  .workflow-ql-align-justify {
    text-align: justify;
  }
  .workflow-image-style-align-left {
    text-align: left;
  }
  .workflow-ql-size-small {
    font-size: 0.75em;
  }
  .workflow-ql-size-large {
    font-size: 1.5em;
  }
  .workflow-ql-size-huge {
    font-size: 2.5em;
  }
  .workflow-ql-font-serif {
    font-family: Georgia, serif;
  }
  .workflow-ql-font-monospace {
    font-family: monospace;
  }
  ${Array.from(
    { length: 8 },
    (_, index) => `.workflow-ql-indent-${index + 1} { padding-inline-start: ${(index + 1) * 3}em; }`,
  ).join('\n')}
  li[data-list='bullet'] {
    list-style-type: disc;
  }
  li[data-list='ordered'] {
    list-style-type: decimal;
  }
  figure {
    margin-inline: 0;
    overflow-x: auto;
  }
  img {
    max-width: 100%;
    height: auto;
  }
`;

export function getSafeNoticeLink(link: string | undefined, base: string): string {
  if (!link?.trim()) return '';
  try {
    const url = new URL(link, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function addWebUrlForWorksheetHref(content = '') {
  const webUrl = _.get(md, 'global.Config.WebUrl', '');

  if (!content || !webUrl) return content;

  return content.replace(/href=(['"])(\/worksheet\/[^'"]*?)\1/gi, (matched, quote, href = '') => {
    if (/^https?:\/\//i.test(href)) {
      return matched;
    }

    const baseUrl = webUrl.replace(/\/$/, '');
    return `href=${quote}${baseUrl}${href}${quote}`;
  });
}

export default function customNotice() {
  const { socket } = window.IM || {};

  if (socket) {
    $('body').on('click', 'a', function (evt) {
      if ($(evt.target).closest('.customNotification').length) {
        const href = ($(evt.target).closest('a').attr('href') || '').toLocaleLowerCase();

        const stop = () => {
          evt.preventDefault();
          evt.stopImmediatePropagation();
        };

        if (href.indexOf('worksheetexcel') > -1) {
          const downloadUrl = `${__api_server__.main + href}`;

          const safeDownloadUrl = getSafeNoticeLink(downloadFile(downloadUrl), window.location.href);
          if (safeDownloadUrl) window.open(safeDownloadUrl, '_blank', 'noopener,noreferrer');
          stop();
          return;
        }

        if (href.indexOf('excelerrorpage') > -1) {
          const id = href.slice(href.indexOf('excelerrorpage') + 15).split('/');

          ErrorDialog({ fileKey: id[0], isAttachment: false, isBatch: false });
          stop();
        }

        if (href.indexOf('excelbatcherrorpage') > -1) {
          const id = href.slice(href.indexOf('excelbatcherrorpage') + 15).split('/');

          ErrorDialog({ fileKey: id[1], isAttachment: false, isBatch: true });
          stop();
        }

        if (href.indexOf('applang') > -1) {
          const matchResult = href.match(/applang\/(.*)/);
          if (matchResult?.[1]) navigateTo(`/app/${matchResult[1]}/settings/language`);
          stop();
          return;
        }

        if (href.indexOf('importattachmentserrorpage') > -1) {
          const arr = href.split('/');

          ErrorDialog({ fileKey: arr[arr.length - 1], isAttachment: true, isBatch: false });
          stop();
        }
      }
    });

    (socket as { on(event: 'custom', handler: (data: CustomNoticeData) => void): unknown }).on('custom', rawData => {
      const data = decodeCustomNotice(rawData);
      if (!data) return;
      const { id, status, title, msg, link, linkText, color, type } = data;
      const { params } = integrationParams(getPathWithoutSubPath(location.pathname)) || {};
      let action = '';
      const completedMsg = addWebUrlForWorksheetHref(msg);
      const richWorkflow = workflowFormatting.test(completedMsg);
      const formatMsg = richWorkflow ? sanitizeWorkflowNoticeHtml(completedMsg) : sanitizePostMessageHtml(completedMsg);
      const Description = richWorkflow ? WorkflowNotice : 'div';
      const safeLink = getSafeNoticeLink(link, window.location.href);
      const linkBtn = {
        text: linkText || _l('查看详情'),
        onClick: () => window.open(safeLink, '_blank', 'noopener,noreferrer'),
      };

      if (status === 1) {
        action = 'info';
      } else if (status === 2) {
        action = 'success';
      } else if (status === 3) {
        action = 'warning';
      } else {
        action = 'error';
      }

      // api集成导入升级 type=2 导出，type=101 api导入，type=102 api升级
      if (status === 2 && type === 102 && !_.isEmpty(params) && params?.['id'] === data.id) {
        setTimeout(() => {
          window.location.reload();
        }, 200);
      }

      // 引用关系--工作流模块
      if (status === 2 && type === 201) {
        setTimeout(() => {
          emitter.emit('refreshReference');
        }, 200);
      }

      const notify = action === 'info' ? antNotification.info : action === 'success' ? antNotification.success : action === 'warning' ? antNotification.warning : antNotification.error;
      notify({
        key: id,
        className: 'customNotification',
        closeIcon: <Icon icon="close" className="Font20 textTertiary hoverColorPrimary" />,
        duration: 5,
        message: title,
        description: <Description dangerouslySetInnerHTML={{ __html: formatMsg }} />,
        loading: status === 1,
        btn: safeLink ? renderBtnList([linkBtn]) : undefined,
        color,
        onBtnClick: () => {
          antNotification.close(id);
        },
      });
    });
  }
}
