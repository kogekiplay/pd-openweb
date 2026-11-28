const parseArrayValue = (value: unknown): unknown[] | undefined => {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmedValue = value.trim();

  if (!trimmedValue.startsWith('[')) {
    return undefined;
  }

  const parsedValue: unknown = safeParse(trimmedValue);
  return Array.isArray(parsedValue) ? parsedValue : undefined;
};

export const isEmptyArrayValue = (value: unknown): boolean => {
  const parsedValue = parseArrayValue(value);

  return Array.isArray(parsedValue) && parsedValue.length === 0;
};

export const getSheetFieldPersonnelNames = (value: unknown): string | undefined => {
  const items = parseArrayValue(value);

  if (!Array.isArray(items)) return undefined;

  const isPersonnelValue = items.some(
    item =>
      item !== null &&
      typeof item === 'object' &&
      ['fullname', 'departmentName', 'organizeName'].some(key => Object.prototype.hasOwnProperty.call(item, key)),
  );

  return isPersonnelValue
    ? items
        .map(item => {
          if (!item || typeof item !== 'object') return undefined;
          const record = item as Record<string, unknown>;
          return record['fullname'] || record['departmentName'] || record['organizeName'];
        })
        .filter((name): name is string => Boolean(name))
        .join('、')
    : undefined;
};

export const formatLocationValue = (value: unknown): string => {
  const location: unknown = typeof value === 'string' ? safeParse(value || '{}') : value;

  if (!location || typeof location !== 'object' || Array.isArray(location)) {
    return '';
  }

  const record = location as Record<string, unknown>;
  const locationText = [record['title'], record['address']].filter(Boolean).join(' ');

  if (locationText) {
    return locationText;
  }

  const x = record['x'];
  const y = record['y'];

  return x === null || typeof x === 'undefined' || y === null || typeof y === 'undefined'
    ? ''
    : `${_l('经度：%0', String(x))} ${_l('纬度：%0', String(y))}`;
};

export const getRelationLocationTitles = (value: unknown): string | undefined => {
  const records = parseArrayValue(value);

  if (!Array.isArray(records)) return undefined;

  const titles = records
    .map(record => {
      if (!record || typeof record !== 'object') return '';
      return formatLocationValue((record as Record<string, unknown>)['name']);
    })
    .filter(Boolean);

  return titles.length ? titles.join('、') : undefined;
};
