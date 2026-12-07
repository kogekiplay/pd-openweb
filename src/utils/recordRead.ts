import _ from 'lodash';
import { pathCompletion } from './common';
import { objectValue } from './recordValueBoundary';
import type { RuntimeRecordValue } from './recordValueBoundary';

export function filterEmptyChildTableRows<T extends { rowid?: string | undefined }>(rows: T[] = []): T[] {
  try {
    return rows.filter(row => !(row.rowid || '').startsWith('empty'));
  } catch (err) {
    console.error(err);
    return [];
  }
}

export function getNewRecordPageUrl({
  appId,
  worksheetId,
  viewId,
}: {
  appId?: string | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
}) {
  return pathCompletion(`/app/${appId}/newrecord/${worksheetId}/${viewId}/`);
}

export function getRelateRecordCountFromValue(value?: RuntimeRecordValue, propsCount?: number): number {
  let count = 0;

  try {
    let savedCount: unknown;
    const rawParsed: unknown = safeParse(value, 'array');
    const parsedData = Array.isArray(rawParsed) ? rawParsed : [];

    if (objectValue(parsedData[0])?.['count'] !== undefined) {
      savedCount = objectValue(parsedData[0])?.['count'];
    } else if (value === '') {
      savedCount = 0;
    } else if (!_.isUndefined(propsCount)) {
      savedCount = propsCount;
    } else {
      savedCount = objectValue(parsedData[0])?.['count'] || parsedData.length;
    }

    if (!_.isUndefined(savedCount) && !_.isNaN(Number(savedCount))) {
      count = Number(savedCount);
    }
  } catch (err) {
    console.log(err);
  }

  if (String(value).startsWith('deleteRowIds')) {
    return 0;
  }

  return count;
}
