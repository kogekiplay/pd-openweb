import { Parser } from 'hot-formula-parser';
import _ from 'lodash';
import { formatColumnToText } from 'src/pages/widgetConfig/util/data.js';
import { toFixed } from 'src/utils/control';
import type { FormControl } from '../types';
import { handleDotAndRound } from './index';
import { getControlValue } from './helper';

// 处理公式
/**
 * parseNewFormula 的结果。
 * 两个 return 分支只会给出 columnIsUndefined 或 result 之一，
 * 但调用点普遍还会读 .error —— 那个键【从来没有被赋过值】，读到的永远是 undefined。
 * 这里如实列出来，是为了让"它一直是 undefined"这件事可被看见，而不是被类型掩盖。
 */
interface FormulaResult {
  columnIsUndefined?: boolean;
  result?: number | null;
  /** 历史遗留键：没有任何地方给它赋值 */
  error?: undefined;
}

export const parseNewFormula = (data: FormControl[], currentItem: FormControl = {}): FormulaResult => {
  const { dot = 2 } = currentItem;
  const nullzero = _.includes([2, 3, 6], currentItem.enumDefault)
    ? '1'
    : _.get(currentItem, 'advancedSetting.nullzero') || '0';
  const isPercent = _.get(currentItem, 'advancedSetting.numshow') === '1';
  let columnIsUndefined;

  const formulaStr = String(currentItem.dataSource)
    .replace(/cSUM/gi, 'SUM')
    .replace(/cAVG/gi, 'AVERAGE')
    .replace(/cMIN/gi, 'MIN')
    .replace(/cMAX/gi, 'MAX')
    .replace(/cPRODUCT/gi, 'PRODUCT')
    .replace(/cCOUNTA/gi, 'COUNTA')
    .replace(/cABS/gi, 'ABS')
    .replace(/cINT/gi, 'INT')
    .replace(/cMOD/gi, 'MOD')
    .replace(/cROUND/gi, 'ROUND')
    .replace(/cROUNDUP/gi, 'ROUNDUP')
    .replace(/cROUNDDOWN/gi, 'ROUNDDOWN');

  const expression = formulaStr.replace(/\$.+?\$/g, matched => {
    const controlId = matched.slice(1, -1);
    let column = Object.assign(
      {},
      _.find(data, obj => obj.controlId === controlId),
    );

    if (!column) {
      columnIsUndefined = true;
      return 'undefined';
    }

    if (_.includes([9, 10, 11], column.type)) {
      const optionValue = getControlValue(data, { type: 31 }, controlId);

      if (optionValue === '' && nullzero !== '1') {
        columnIsUndefined = true;
      }

      return String(nullzero === '1' && optionValue === '' ? 0 : optionValue);
    }

    // 汇总字段默认按 0 处理
    if (_.isUndefined(column.value) && column.type === 37 && column.enumDefault2 === 6) {
      column.value = 0;
    }

    if ((_.isUndefined(column.value) || column.value === '') && nullzero !== '1') {
      columnIsUndefined = true;
    }

    // 不存在按0处理
    if (nullzero === '1' && !column.value) {
      column.value = '0';
    }

    return String(
      _.find([6, 8, 28, 31, 37], c => c === column.type || c === column.sourceControlType)
        ? column.value
        : formatColumnToText(column, true, true),
    );
  });
  const parser = new Parser();
  parser.setFunction('MOD', function (params) {
    const values: unknown[] = Array.isArray(params) ? params : [];
    return Number(values[0]) % Number(values[1]);
  });
  const result = parser.parse(expression);
  return columnIsUndefined
    ? { columnIsUndefined }
    : {
        result:
          typeof result.result === 'number'
            ? parseFloat(
                handleDotAndRound(
                  {
                    ...currentItem,
                    dot: isPercent ? dot + 2 : dot,
                  },
                  toFixed(result.result, dot + 4),
                  false,
                ),
              )
            : null,
      };
};
