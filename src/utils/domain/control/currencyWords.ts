import { includes } from 'lodash';
import nzh from 'nzh';
import { ToWords } from 'to-words/en-US';
import { getAdvanceSetting } from '../../controlCommon';
import type { FormControl } from '../../controlTypes';
import { toFixed } from '../../numberPrecision';

/**
 * control 当前字段
 * relateControl 被引用的金额字段
 * 金额转中文大写、繁体大写、英文大写
 */
export const formatNumberToWords = (control: FormControl = {}, relateControl: FormControl = {}) => {
  const value = relateControl.value || '';
  if (!value.toString()) return '';
  const { currency, currencynames } = relateControl.advancedSetting || {};
  // 转换最多两位小数，先四舍五入在转
  const dot = Number(relateControl.dot) > 2 ? 2 : relateControl.dot;
  const { currencycode, symbol } = safeParse(currency || '{}');
  const currencytype = getAdvanceSetting(control, 'currencytype');
  // 繁体前缀，主单位单复数、辅助单位单复数
  const { 0: zhTw, 1: pluralCode, 2: code, 3: subPluralCode, 4: subCode } = safeParse(currencynames || '{}') || {};
  const isSpecialArea = includes(['CNY', 'HKD', 'TWD', 'MOP'], currencycode);

  if (currencytype === 3) {
    const tempValue = nzh.hk.toMoney(parseFloat(toFixed(value, dot)), { outSymbol: false });
    return (isSpecialArea ? zhTw || '' : '') + tempValue;
  } else if (currencytype === 1) {
    const toWords = new ToWords({
      converterOptions: {
        currency: true,
        ignoreDecimal: false,
        ignoreZeroCurrency: false,
        doNotAddOnly: false,
        ...(currency
          ? {
              currencyOptions: {
                name: code || '',
                singular: code, // 主货币（单数形式）
                plural: pluralCode, // 主货币（复数形式）
                symbol: symbol,
                fractionalUnit: {
                  name: subCode || '',
                  singular: subCode, // 辅助货币（单数形式）
                  plural: subPluralCode, // 辅助货币（复数形式）
                  symbol: '',
                },
              },
            }
          : {}),
      },
    });
    // to-words 7 在半分位上换了舍入方向（4.5 从 en-US 的 banker rounding 变成常规），
    // 金额大写与旁边的数字差一分是发票/合同事故。先按 2 位小数预舍入再转，
    // 与下面中文分支（nzh 那条本来就有 toFixed）保持一致。
    const tempValue = toWords.convert(parseFloat(toFixed(value, 2)));
    return tempValue ? 'SAY ' + tempValue.toLocaleUpperCase() : '';
  } else {
    return nzh.cn.toMoney(parseFloat(toFixed(value, dot)), { outSymbol: false });
  }
};
