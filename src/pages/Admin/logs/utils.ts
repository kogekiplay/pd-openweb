import { pathCompletion } from 'src/utils/common';

export const completeAdminLogLinks = (html: string) => {
  if (!html) return html;

  return html.replace(/(\shref\s*=\s*)(["'])(\/(?!\/)[^"']*)\2/gi, (_match: string, prefix: string, quote: string, url: string) => {
    return `${prefix}${quote}${pathCompletion(url, { hasDomain: false })}${quote}`;
  });
};
