import { find, head } from 'lodash';

export function getBoardItemKey(data: string) {
  try {
    const parseData = JSON.parse(data);

    if (Array.isArray(parseData)) {
      const firstItem = head(parseData);

      if (typeof firstItem === 'object') {
        return firstItem.sid || firstItem.accountId || '-1';
      }

      return firstItem;
    }

    return parseData || '-1';
  } catch (error) {
    console.log(error);
    return '-1';
  }
}

type SheetWithViews<T> = { base: { viewId?: string | undefined }; views: T[] };

export const getCurrentView = <T extends { viewId?: string | undefined }>(sheet: SheetWithViews<T> | Record<string, unknown>) => {
  const { base, views } = sheet as SheetWithViews<T>;
  return find(views, item => item.viewId === base.viewId) || ({} as T);
};
