import { getTranslateInfo } from 'src/utils/app';
import type { FormControl } from 'src/utils/controlTypes';

export const getStrBytesLength = (str = '', bytesLength = 16) => {
  const value = String.prototype.valueOf.call(str);
  let length = 0;
  for (let i = 0, char; (char = value[i]); i++) {
    length += /[\u0020-\u007F]/.test(char) ? 1 : 2;
    if (!(length <= bytesLength)) return value.slice(0, i);
  }
  if (length <= bytesLength) return str;
  return undefined;
};

export const translatePortalRoleOptions = (appId: string, controls: FormControl[] = []) => {
  return controls.map(item => {
    if (item.controlId === 'portal_role') {
      return {
        ...item,
        options: (item.options || []).map(option => {
          return {
            ...option,
            value: getTranslateInfo(appId, null, option.key).name || option.value,
          };
        }),
      };
    }

    return item;
  });
};
