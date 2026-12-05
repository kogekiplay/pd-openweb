import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import isBetween from 'dayjs/plugin/isBetween';
import _ from 'lodash';
import { calcDate, countChar } from 'src/utils/function-library';
import { functionNumeric } from 'src/utils/functionLibraryBoundary';
import { getLang } from './local/runtime';

dayjs.extend(customParseFormat);
dayjs.extend(isBetween);

function newDate(dateStr: dayjs.ConfigType) {
  return new Date(dayjs(dateStr || undefined).valueOf());
}

function isDateStr(str: dayjs.ConfigType) {
  return newDate(str).toString() !== 'Invalid Date';
}

function checkIsTime(str: dayjs.ConfigType): str is string {
  return typeof str === 'string' && /^\w\w:\w\w(:\w\w)?$/.test(str);
}

function completeTime(str: dayjs.ConfigType) {
  return checkIsTime(str) ? dayjs(str, countChar(str, ':') === 2 ? 'HH:mm:ss' : 'HH:mm').format() : str;
}

function endTimeIsBeforeStartTime(start: dayjs.ConfigType, end: dayjs.ConfigType) {
  start = dayjs(start).set('y', 2000).set('M', 1).set('D', 1);
  end = dayjs(end).set('y', 2000).set('M', 1).set('D', 1);
  return end.isBefore(start);
}

/** FIND / FINDA 分隔符按字面量匹配，需转义正则元字符（含 . 否则会被当作“任意字符”） */
function escapeRegExpForFind(str: unknown) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formulaProperty(value: unknown, key: PropertyKey): unknown {
  if (value === null || value === undefined) throw new TypeError('Cannot read a property of an empty formula value');
  return Reflect.get(Object(value), key);
}

export const functions = {
  // 两个日期间的工作日
  NETWORKDAY: function (
    start: dayjs.ConfigType,
    end: dayjs.ConfigType,
    excludeDate: dayjs.ConfigType[] = [],
    workDays: number[] = [1, 2, 3, 4, 5],
  ) {
    if (!start || !end) {
      return 0;
    }

    excludeDate = excludeDate.filter(_.identity);
    if (!isDateStr(start)) {
      throw new Error(getLang('开始日期不是日期类型'));
    }

    if (!isDateStr(end)) {
      throw new Error(getLang('结束日期不是日期类型'));
    }

    const endIsBeforeStart = dayjs(end).isBefore(dayjs(start));

    if (endIsBeforeStart) {
      [start, end] = [end, start];
    }

    let result = dayjs(end).diff(dayjs(start), 'day') + 1;
    // 处理工作日逻辑
    const startWeekDay = dayjs(start).day();
    let endWeekDay = dayjs(end).day();

    if (endTimeIsBeforeStartTime(start, end)) {
      endWeekDay = dayjs(end).subtract(1, 'd').day();
    }

    if (result > 7) {
      const startWorkDayLength = [...new Array(7 - startWeekDay)]
        .map((_d, i) => startWeekDay + i)
        .filter(d => _.includes(workDays, d)).length;
      const endWorkDayLength = [...new Array(endWeekDay)]
        .map((_d, i) => i + 1)
        .filter(d => _.includes(workDays, d)).length;
      result =
        _.intersection(
          [1, 2, 3, 4, 5, 6, 7].map((_d, i) => i),
          workDays,
        ).length *
          Math.floor((result - (7 - startWeekDay) - endWeekDay) / 7) +
        startWorkDayLength +
        endWorkDayLength;
    } else {
      const days = [...new Array(result)].map((_d, i) => Number((startWeekDay + i).toString(7).slice(-1)));
      result = days.filter(d => _.includes(workDays, d)).length;
    }

    if (excludeDate.length) {
      result =
        result -
        excludeDate.filter(
          d =>
            _.includes(workDays, dayjs(d).day()) &&
            (dayjs(d).isBetween(start, end, 'day') || dayjs(d).isSame(start, 'day') || dayjs(d).isSame(end, 'day')),
        ).length;
    }

    return endIsBeforeStart ? -1 * result : result;
  },
  // 返回分钟数
  MINUTE: function (dateStr: dayjs.ConfigType) {
    if (_.isNil(dateStr) || dateStr === '') return '';
    const minute = newDate(completeTime(dateStr)).getMinutes();
    return _.isNumber(minute) && !_.isNaN(minute) ? minute : undefined;
  },
  // 返回小时数
  HOUR: function (dateStr: dayjs.ConfigType) {
    if (_.isNil(dateStr) || dateStr === '') return '';
    const hour = newDate(completeTime(dateStr)).getHours();
    return _.isNumber(hour) && !_.isNaN(hour) ? hour : undefined;
  },
  // 返回星期数
  WEEKDAY: function (dateStr: dayjs.ConfigType) {
    if (_.isEmpty(dateStr)) return '';
    let weekday = newDate(dateStr).getDay();
    weekday = weekday === 0 ? 7 : weekday;
    return _.isNumber(weekday) && !_.isNaN(weekday) ? weekday : '';
  },
  // 返回天数
  DAY: function (dateStr: dayjs.ConfigType) {
    if (_.isEmpty(dateStr)) return '';
    const date = newDate(dateStr).getDate();
    return _.isNumber(date) && !_.isNaN(date) ? date : undefined;
  },
  // 返回月份
  MONTH: function (dateStr: dayjs.ConfigType) {
    if (_.isEmpty(dateStr)) return '';
    const month = newDate(dateStr).getMonth() + 1;
    return _.isNumber(month) && !_.isNaN(month) ? month : undefined;
  },
  // 返回年份
  YEAR: function (dateStr: dayjs.ConfigType) {
    if (_.isEmpty(dateStr)) return '';
    const year = newDate(dateStr).getFullYear();
    return _.isNumber(year) && !_.isNaN(year) ? year : undefined;
  },
  // 为日期加减时间
  DATEADD: function (date: dayjs.ConfigType, expression: string, format = 1) {
    expression = expression.replace(/\+\(undefined\)/g, '').replace(/\((\d+)\)/, (_$0, $1) => $1);
    expression = expression.replace(/\w\w:\w\w:\w\w/g, timeStr => {
      const [h, m, s] = dayjs(timeStr, 'HH:mm:ss').format('HH:mm:ss').split(':').map(Number);
      return `${h}h+${m}m+${s}s`;
    });
    const isTime = checkIsTime(date);
    date = completeTime(date);
    const { result } = calcDate(date, expression);
    return result && result.format(isTime ? 'HH:mm:ss' : format === 1 ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss');
  },
  // 两个日期间的时长
  DATEIF: function (begin: dayjs.ConfigType, end: dayjs.ConfigType, type = 1, unit = 'd') {
    begin = completeTime(begin);
    end = completeTime(end);
    // 开始/结束为空时返回空、而非抛错（与 WORKDAY / WEEKNUM 等空值提前 return 的约定一致）：
    // 1) 空日期经 newDate 内部 `dayjs('' || undefined)` 会退化成 dayjs(undefined)=当前时间被误判为合法日期，
    //    随后 diff 出 NaN，结果显示 "NaN天"；这里判空返回空可修复该问题。
    // 2) 公式转译为原生 JS 后 IF/IFS 为“及早求值”，所有分支都会实际执行，若此处对空值抛错会打断整条公式，
    //    连本不该走 DATEIF 的分支（如“全天”直接返回 1）也一起报错。故仅对真正非法的非空日期抛错。
    if (_.isNil(begin) || begin === '' || _.isNil(end) || end === '') {
      return undefined;
    }

    if (!isDateStr(begin)) {
      throw new Error(getLang('开始日期不是日期类型'));
    }

    if (!isDateStr(end)) {
      throw new Error(getLang('结束日期不是日期类型'));
    }

    if (unit !== 'Y' && unit !== 'y' && unit !== 'M' && unit !== 'd' && unit !== 'h' && unit !== 'm') {
      throw new Error(getLang('单位不合法'));
    }

    const diffUnit = unit === 'Y' ? 'y' : unit;

    if (String(type) === '1') {
      if (/^\d{4}(-\d{2}){2}$/.test(String(begin))) {
        begin = dayjs(begin).startOf('day');
      }

      if (/^\d{4}(-\d{2}){2}$/.test(String(end))) {
        end = dayjs(end).startOf('day');
      }
    } else {
      if (/^\d{4}(-\d{2}){2}$/.test(String(begin))) {
        begin = dayjs(begin).startOf('day');
      }

      if (/^\d{4}(-\d{2}){2}$/.test(String(end))) {
        end = dayjs(end).add(1, 'day').startOf('day');
      }
    }

    const result = dayjs(end).diff(begin, diffUnit);
    return (
      result +
      ({
        y: getLang('年%04019'),
        M: getLang('月%04020'),
        d: getLang('天%04021'),
        h: getLang('时%04022'),
        m: getLang('分%04023'),
      }[diffUnit] || '')
    );
  },
  DATENOW: function () {
    return dayjs().format('YYYY-MM-DD HH:mm:ss');
  },
  // 计对象数量
  COUNTARRAY: function (values: unknown) {
    if (typeof values === 'string' && _.isNumber(+values) && !_.isNaN(+values)) {
      return values;
    }

    return values ? formulaProperty(values, 'length') : 0;
  },
  // 计算赋分值
  // SCORE: function (values) {
  //   return _.sum(
  //     values.map(item => {
  //       let value = 0;
  //       const num = Number(item.score || 0);
  //       if (!_.isNaN(num)) {
  //         value = num;
  //       }
  //       return value;
  //     }),
  //   );
  // },
  // 条件求和
  // SUMIF: function () {},
  // // 条件计数
  // COUNTIF: function () {},
  // 返回随机数
  RANDBETWEEN: function (beginInput: unknown, endInput: unknown) {
    const begin = Math.round(Number(beginInput));
    const end = Math.round(Number(endInput));
    if (!_.isNumber(begin) || _.isNaN(end)) {
      throw new Error(getLang('开始位置不是数字'));
    }

    if (!_.isNumber(end) || _.isNaN(end)) {
      throw new Error(getLang('结束位置不是数字'));
    }

    return begin + Math.floor(Math.random() * (end - begin + 1));
  },
  // 向下舍入
  ROUNDDOWN: function (numberInput: unknown, precision = 0) {
    const number = Number(numberInput);
    precision = Number(precision);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (!_.isNumber(precision) || _.isNaN(precision)) {
      throw new Error(getLang('参数不是数字'));
    }

    return _.floor(parseFloat(number.toPrecision(15)), precision);
  },
  // 向上舍入
  ROUNDUP: function (numberInput: unknown, precision = 0) {
    const number = Number(numberInput);
    precision = Number(precision);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (!_.isNumber(precision) || _.isNaN(precision)) {
      throw new Error(getLang('参数不是数字'));
    }

    return _.ceil(parseFloat(number.toPrecision(15)), precision);
  },
  // 四舍五入
  ROUND: function (numberInput: unknown, precision = 0) {
    const number = Number(numberInput);
    precision = Number(precision);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (!_.isNumber(precision) || _.isNaN(precision)) {
      throw new Error(getLang('参数不是数字'));
    }

    const factor = Math.pow(10, precision);
    return Math.round(number * factor) / factor;
  },
  // 按指定倍数向上舍入
  CEILING: function (numberInput: unknown, significanceInput: unknown) {
    const number = Number(numberInput);
    const significance = Number(significanceInput);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (!_.isNumber(significance) || _.isNaN(significance)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (number > 0 && significance < 0) {
      throw new Error('#NUM!');
    }

    return Math.ceil(number / significance) * significance;
  },
  // 按指定倍数向下舍入
  FLOOR: function (numberInput: unknown, significanceInput: unknown) {
    const number = Number(numberInput);
    const significance = Number(significanceInput);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (!_.isNumber(significance) || _.isNaN(significance)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (number > 0 && significance < 0) {
      throw new Error('#NUM!');
    }

    return Math.floor(number / significance) * significance;
  },
  // 求余
  MOD: function (numberInput: unknown, divisorInput: unknown) {
    if (typeof numberInput === 'undefined') {
      return undefined;
    }

    const number = Number(numberInput);
    const divisor = Number(divisorInput);
    if (!_.isNumber(number) || _.isNaN(number)) {
      throw new Error(getLang('被除数不是数字'));
    }

    if (!_.isNumber(divisor) || _.isNaN(divisor)) {
      throw new Error(getLang('除数不是数字'));
    }

    if (divisor === 0) {
      throw new Error(getLang('除数不能为0'));
    }

    // 处理小数情况下的精度问题
    if (Math.floor(number) !== number || Math.floor(divisor) !== divisor) {
      // 获取小数位数
      const decimalPlaces = Math.max(
        (number.toString().split('.')[1] || '').length,
        (divisor.toString().split('.')[1] || '').length,
      );

      if (decimalPlaces > 0) {
        // 将小数转换为整数进行计算，然后再转回小数
        const factor = Math.pow(10, decimalPlaces);
        const n = Math.round(number * factor);
        const d = Math.round(divisor * factor);
        return (n % d) / factor;
      }
    }

    return number % divisor;
  },
  // 求整
  INT: function (input: unknown) {
    const value = Number(input);
    if (!_.isNumber(value) || _.isNaN(value)) {
      throw new Error(getLang('参数不是数字'));
    }

    return Math.floor(value);
  },
  // 绝对值
  ABS: function (input: unknown) {
    const value = Number(input);
    if (!_.isNumber(value) || _.isNaN(value)) {
      throw new Error(getLang('参数不是数字'));
    }

    return Math.abs(value);
  },
  // 计数
  COUNTA: function (...array: unknown[]) {
    return array.filter(
      item =>
        typeof item !== 'undefined' && String(item).trim() !== '' && item !== null && !_.isNaN(item) && item !== false,
    ).length;
  },
  // 计空值数
  COUNTBLANK: function (...array: unknown[]) {
    return array.filter(
      item =>
        !(
          typeof item !== 'undefined' &&
          String(item).trim() !== '' &&
          item !== null &&
          !_.isNaN(item) &&
          item !== false
        ),
    ).length;
  },
  // 乘积
  PRODUCT: function (...input: unknown[]) {
    const args = input.map(d => Number(d));
    if (_.some(args, d => !_.isNumber(d) || _.isNaN(d))) {
      return undefined;
    }

    return args.reduce((a, b) => a * b);
  },
  // 最大值
  MAX: function (...args: unknown[]) {
    args = args.filter(a => !(_.isUndefined(a) || String(a).trim() === ''));
    if (!args.length) {
      return 0;
    }

    return Math.max(...args.map(functionNumeric));
  },
  // 最小值
  MIN: function (...args: unknown[]) {
    args = args.filter(a => !(_.isUndefined(a) || String(a).trim() === ''));
    if (!args.length) {
      return 0;
    }

    return Math.min(...args.map(functionNumeric));
  },
  // 平均值
  AVERAGE: function (...args: unknown[]) {
    args = args.filter(a => !(_.isUndefined(a) || String(a).trim() === ''));
    if (!args.length) {
      return 0;
    }

    return _.sum(args.map(Number)) / args.length;
  },
  // 求和
  SUM: function (...args: unknown[]) {
    args = args.map(item => (_.isUndefined(item) ? 0 : item));
    if (!args.length) {
      throw new Error(getLang('没有参数'));
    }

    return _.sum(args.map(Number));
  },
  // 转为数值
  NUMBER: function (value: unknown) {
    return Number(Number(value).toFixed(14));
  },
  // 求幂
  POWER: function (base: unknown, exponent: unknown) {
    return Math.pow(functionNumeric(base), functionNumeric(exponent));
  },
  // 求对数
  LOG: function (logarithm: unknown, base: unknown) {
    return Math.log(functionNumeric(logarithm)) / Math.log(functionNumeric(base));
  },
  // 替换文本
  REPLACE: function (text: string | undefined, begin = 1, length = 0, newText = '') {
    if (typeof text === 'undefined') {
      throw new Error('REPLACE: text is undefined');
    }

    begin = Number(begin);
    length = Number(length);
    return (
      text.slice(0, begin - 1 > 0 ? begin - 1 : 0) + newText + text.slice((begin - 1 > 0 ? begin - 1 : 0) + length)
    );
  },
  // 生成重复字符
  REPT: function (char = '*', length = 0) {
    if (length > 10000) {
      throw new Error(getLang('长度太大'));
    }

    if (char === '') {
      throw new Error(getLang('重复字符不能为空'));
    }

    let result = '';
    let count = 0;

    while (count < length) {
      result += char;
      count++;
    }

    return result;
  },
  // 从中间提取
  MID: function (text = '', begin = 1, length = 0) {
    begin = Number(begin);
    length = Number(length);
    return text.substr(begin - 1 > 0 ? begin - 1 : 0, length);
  },
  // 从右提取
  RIGHT: function (text = '', length = 1) {
    length = Number(length);
    return String(text).slice(-1 * Math.abs(length));
  },
  // 从左提取
  LEFT: function (text = '', length = 1) {
    length = Number(length);
    return String(text).slice(0, length);
  },
  // 转大写
  UPPER: function (str = '') {
    return String(str).toUpperCase();
  },
  // 转小写
  LOWER: function (str = '') {
    return String(str).toLowerCase();
  },
  // 合并文本
  CONCAT: function (...args: unknown[]) {
    let result = '';
    args = args.filter(a => !_.isUndefined(a) && !_.isNull(a)).map(String);
    while (args.length) {
      result += args.shift() || '';
    }

    return result;
  },
  // 强制转文本
  STRING: function (value: unknown) {
    if (_.isArray(value)) {
      return value
        .map((item: unknown) => {
          let str: unknown = '';

          try {
            if (typeof item === 'string') {
              str = item;
            } else if (typeof item === 'object') {
              str = formulaProperty(item, 'text') || '';
            }
          } catch (err) {
            console.log(err);
          }

          return str;
        })
        .join(',');
    }

    return String(typeof value === 'undefined' ? '' : value);
  },
  // 删除空格
  TRIM: function (value: unknown) {
    return String(value || '').trim();
  },
  // 删除所有空格
  CLEAN: function (value: unknown) {
    return String(value || '').replace(/ /g, '');
  },
  // 条件语句
  IF: function (expression: unknown, trueResult: unknown, falseResult: unknown) {
    return expression ? trueResult : falseResult;
  },
  // 求或
  OR: function (...args: unknown[]) {
    return _.some(args.map(e => (typeof e === 'string' ? eval(e) : e)));
  },
  // 求同
  AND: function (...args: unknown[]) {
    return _.every(args.map(e => (typeof e === 'string' ? eval(e) : e)));
  },
  // 求反
  NOT: function (expression: unknown) {
    return !(typeof expression === 'string' ? eval(expression) : expression);
  },
  // 返回false
  FALSE: function () {
    return false;
  },
  // 返回true
  TRUE: function () {
    return true;
  },
  // 是否为空
  ISBLANK: function (value: unknown) {
    return typeof value === 'undefined' || value === null || value === '' || value === '[]' || _.isEqual(value, []);
  },
  // 高级函数
  ENCODEURI: function (value: unknown) {
    return encodeURI(String(value || ''));
  },
  DECODEURI: function (value: unknown) {
    return decodeURI(String(value || ''));
  },
  ENCODEURICOMPONENT: function (value: unknown) {
    return encodeURIComponent(String(value || ''));
  },
  DECODEURICOMPONENT: function (value: unknown) {
    return decodeURIComponent(String(value || ''));
  },
  // 计算经纬度坐标距离
  DISTANCE: function (location1: unknown, location2: unknown) {
    let lon1: unknown, lat1: unknown, lon2: unknown, lat2: unknown;

    if (_.isObject(location1)) {
      lon1 = Reflect.get(location1, 'x');
      lat1 = Reflect.get(location1, 'y');
    } else if (typeof location1 === 'string' && /^\d+(\.\d+)?,\d+(\.\d+)?$/.test(location1)) {
      lon1 = parseFloat(location1.split(',')[0] ?? '');
      lat1 = parseFloat(location1.split(',')[1] ?? '');
    }

    if (_.isObject(location2)) {
      lon2 = Reflect.get(location2, 'x');
      lat2 = Reflect.get(location2, 'y');
    } else if (typeof location2 === 'string' && /^\d+(\.\d+)?,\d+(\.\d+)?$/.test(location2)) {
      lon2 = parseFloat(location2.split(',')[0] ?? '');
      lat2 = parseFloat(location2.split(',')[1] ?? '');
    }

    if (!(lon1 && lat1 && lon2 && lat2)) {
      return undefined;
    }

    if (lat1 === lat2 && lon1 === lon2) {
      return 0;
    } else {
      var radlat1 = (Math.PI * functionNumeric(lat1)) / 180;
      var radlat2 = (Math.PI * functionNumeric(lat2)) / 180;
      var theta = functionNumeric(lon1) - functionNumeric(lon2);
      var radtheta = (Math.PI * theta) / 180;
      var dist = Math.sin(radlat1) * Math.sin(radlat2) + Math.cos(radlat1) * Math.cos(radlat2) * Math.cos(radtheta);
      if (dist > 1) {
        dist = 1;
      }

      dist = Math.acos(dist);
      dist = (dist * 180) / Math.PI;
      dist = dist * 60 * 1.1515 * 1.609344;
      return dist;
    }
  },
  // 查找单个文本
  FIND: function (text = '', start: unknown, end: unknown) {
    if (start) {
      start = escapeRegExpForFind(start);
    }

    if (end) {
      end = escapeRegExpForFind(end);
    }

    if (!text || (!start && !end)) {
      return text;
    } else if (!start) {
      return (text.match(new RegExp(`^(.+?)${end}`)) || [])[1] || '';
    } else if (!end) {
      return (text.match(new RegExp(`${start}(.+?)$`)) || [])[1] || '';
    } else {
      return (text.match(new RegExp(`${start}(.+?)${end}`)) || [])[1] || '';
    }
  },
  // 查找多个文本
  FINDA: function (text = '', start: unknown, end: unknown) {
    if (!start || !end) {
      return [];
    }

    if (start) {
      start = escapeRegExpForFind(start);
    }

    if (end) {
      end = escapeRegExpForFind(end);
    }

    const regexp = new RegExp(`${start}(.+?)${end}`, 'g');
    const result = [];
    var match = regexp.exec(text);
    while (match != null) {
      result.push(match[1]);
      match = regexp.exec(text);
    }

    return result;
  },
  SPLIT: function (text = '', splitter = '') {
    return text.split(splitter);
  },
  JOIN: function (list: unknown[] = [], splitter = '') {
    return list.join(splitter);
  },
  INCLUDE: function (value: unknown, matchStr: string) {
    if (!value || !matchStr) {
      return undefined;
    }

    return String(value).indexOf(matchStr) > -1;
  },
  GETPOSITION: function (value: Record<string, unknown> = {}, key: string) {
    if (key === 'x,y') {
      return value['x'] && value['y'] ? `${value['x']},${value['y']}` : '';
    }

    return value[key] || '';
  },
  COUNTCHAR: function (value: unknown) {
    return String(value ?? '').replace(/(\r\n|\n)/g, '').length;
  },
  // 圆周率
  PI: function () {
    return Math.PI;
  },
  // 角度转弧度
  RADIANS: function (input: unknown) {
    const value = Number(input);
    return (value * Math.PI) / 180;
  },
  // 弧度转角度
  DEGREES: function (input: unknown) {
    const value = Number(input);
    return (value * 180) / Math.PI;
  },
  // 正弦
  SIN: function (input: unknown) {
    const value = Number(input);
    return Math.sin(value);
  },
  // 余弦
  COS: function (input: unknown) {
    const value = Number(input);
    return Math.cos(value);
  },
  // 正切
  TAN: function (input: unknown) {
    const value = Number(input);
    return Math.tan(value);
  },
  // 反正切
  COT: function (input: unknown) {
    const value = Number(input);
    return 1 / Math.tan(value);
  },
  // 反正弦
  ASIN: function (input: unknown) {
    const value = Number(input);
    return Math.asin(value);
  },
  // 反余弦
  ACOS: function (input: unknown) {
    const value = Number(input);
    return Math.acos(value);
  },
  // 反正切
  ATAN: function (input: unknown) {
    const value = Number(input);
    return Math.atan(value);
  },
  // 反余切
  ACOT: function (input: unknown) {
    const value = Number(input);
    return Math.atan(1 / value);
  },
  // 内容替换函数
  SUBSTITUTE: function (valueInput: unknown, matchInput: unknown, replacementInput: unknown, position: unknown) {
    const value = String(valueInput);
    const matchStr = String(matchInput);
    const replaceStr = String(replacementInput);

    // 转义正则表达式特殊字符
    const escapeRegExp = (str: string) => {
      return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    const escapedMatchStr = escapeRegExp(matchStr);

    // 如果未指定替换位置，则替换所有匹配项
    if (typeof position === 'undefined') {
      return value.replace(new RegExp(escapedMatchStr, 'g'), replaceStr);
    }

    const positionIndex = Number(position);

    // 如果位置不是有效数字，直接返回原字符串
    if (isNaN(positionIndex) || positionIndex <= 0) {
      return value;
    }

    let occurrencesFound = 0;
    const result = value.replace(new RegExp(escapedMatchStr, 'g'), match => {
      occurrencesFound++;
      return occurrencesFound === positionIndex ? replaceStr : match;
    });

    return result;
  },
  IFS: function (...conditions: unknown[]) {
    for (let i = 0; i < conditions.length; i += 2) {
      const condition = conditions[i];
      const value = conditions[i + 1];

      if (condition) {
        return value;
      }
    }

    return null;
  },
  // 工作日计算函数
  WORKDAY: function (start_date: dayjs.ConfigType, daysInput: unknown, holidays: dayjs.ConfigType[] = []) {
    if (!start_date) {
      return undefined;
    }

    if (!isDateStr(start_date)) {
      throw new Error(getLang('开始日期不是日期类型'));
    }

    const days = Number(daysInput);
    if (isNaN(days)) {
      throw new Error(getLang('天数必须是数字'));
    }

    const start = dayjs(start_date);
    let result = start;
    let count = 0;
    const holidaysSet = new Set(holidays.filter(d => d).map(d => dayjs(d).format('YYYY-MM-DD')));

    while (count < Math.abs(days)) {
      result = days > 0 ? result.add(1, 'day') : result.subtract(1, 'day');
      const dayOfWeek = result.day();

      // 如果不是周末(0是周日，6是周六)且不是假期，则计数加1
      if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidaysSet.has(result.format('YYYY-MM-DD'))) {
        count++;
      }
    }

    return result.format('YYYY-MM-DD');
  },
  // 工作日计算函数（支持自定义周末）
  WORKDAY_INTL: function (
    start_date: dayjs.ConfigType,
    daysInput: unknown,
    weekend = 1,
    holidays: dayjs.ConfigType[] = [],
  ) {
    if (!start_date) {
      return undefined;
    }

    if (!isDateStr(start_date)) {
      throw new Error(getLang('开始日期不是日期类型'));
    }

    const days = Number(daysInput);
    if (isNaN(days)) {
      throw new Error(getLang('天数必须是数字'));
    }

    // 定义周末设置
    let weekendDays: number[] = [];

    if (weekend === 1 || weekend === undefined) {
      weekendDays = [0, 6]; // 周六、周日
    } else if (weekend === 2) {
      weekendDays = [0, 1]; // 周日、周一
    } else if (weekend === 3) {
      weekendDays = [1, 2]; // 周一、周二
    } else if (weekend === 4) {
      weekendDays = [2, 3]; // 周二、周三
    } else if (weekend === 5) {
      weekendDays = [3, 4]; // 周三、周四
    } else if (weekend === 6) {
      weekendDays = [4, 5]; // 周四、周五
    } else if (weekend === 7) {
      weekendDays = [5, 6]; // 周五、周六
    } else if (weekend === 11) {
      weekendDays = [0]; // 仅周日
    } else if (weekend === 12) {
      weekendDays = [1]; // 仅周一
    } else if (weekend === 13) {
      weekendDays = [2]; // 仅周二
    } else if (weekend === 14) {
      weekendDays = [3]; // 仅周三
    } else if (weekend === 15) {
      weekendDays = [4]; // 仅周四
    } else if (weekend === 16) {
      weekendDays = [5]; // 仅周五
    } else if (weekend === 17) {
      weekendDays = [6]; // 仅周六
    }

    const start = dayjs(start_date);
    let result = start;
    let count = 0;
    const holidaysSet = new Set(holidays.filter(d => d).map(d => dayjs(d).format('YYYY-MM-DD')));

    while (count < Math.abs(days)) {
      result = days > 0 ? result.add(1, 'day') : result.subtract(1, 'day');
      const dayOfWeek = result.day();

      // 如果不是周末且不是假期，则计数加1
      if (!weekendDays.includes(dayOfWeek) && !holidaysSet.has(result.format('YYYY-MM-DD'))) {
        count++;
      }
    }

    return result.format('YYYY-MM-DD');
  },

  // 周数计算函数
  WEEKNUM: function (date: dayjs.ConfigType, return_type = 1) {
    if (!date) {
      return undefined;
    }

    if (!isDateStr(date)) {
      throw new Error(getLang('日期不是日期类型'));
    }

    const d = dayjs(date);
    let firstDayOfWeek = 0; // 默认周日为一周的第一天

    // 设置一周的第一天
    if (return_type === 2 || return_type === 11 || return_type === 21) {
      firstDayOfWeek = 1; // 周一为一周的第一天
    } else if (return_type === 12) {
      firstDayOfWeek = 2; // 周二为一周的第一天
    } else if (return_type === 13) {
      firstDayOfWeek = 3; // 周三为一周的第一天
    } else if (return_type === 14) {
      firstDayOfWeek = 4; // 周四为一周的第一天
    } else if (return_type === 15) {
      firstDayOfWeek = 5; // 周五为一周的第一天
    } else if (return_type === 16) {
      firstDayOfWeek = 6; // 周六为一周的第一天
    }

    // 计算年份的第一天
    const firstDayOfYear = dayjs(d.format('YYYY-01-01'));

    // 计算年份第一天是星期几
    const firstDayWeekday = firstDayOfYear.day();

    // 计算第一周的偏移量
    let offset = 0;

    if (return_type === 21) {
      // ISO 周数计算方式
      offset = firstDayWeekday > 0 && firstDayWeekday <= 4 ? 1 : 0;
    }

    // 计算从年初到当前日期的天数
    const dayOfYear = d.diff(firstDayOfYear, 'day');

    // 计算周数
    let weekNum = Math.floor((dayOfYear + ((firstDayWeekday - firstDayOfWeek + 7) % 7)) / 7) + 1 + offset;

    return weekNum;
  },

  // 字符串反转函数
  STRREVERSE: function (text: unknown) {
    const value = typeof text === 'string' ? text : String(text || '');
    return value.split('').reverse().join('');
  },

  // 标准正态分布累积函数
  NORM_S_DIST: function (input: unknown, cumulative = true) {
    const z = Number(input);
    if (!_.isNumber(z) || _.isNaN(z)) {
      throw new Error(getLang('参数不是数字'));
    }

    if (cumulative) {
      // 计算累积分布函数 (CDF)
      // 使用近似公式计算标准正态分布的累积概率
      const a1 = 0.254829592;
      const a2 = -0.284496736;
      const a3 = 1.421413741;
      const a4 = -1.453152027;
      const a5 = 1.061405429;
      const p = 0.3275911;

      const sign = z < 0 ? -1 : 1;
      const x = Math.abs(z) / Math.sqrt(2);
      const t = 1.0 / (1.0 + p * x);
      const erf = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

      return 0.5 * (1.0 + sign * erf);
    } else {
      // 计算概率密度函数 (PDF)
      return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * z * z);
    }
  },

  // 排列组合函数
  PERMUT: function (totalInput: unknown, chosenInput: unknown) {
    const number = Number(totalInput);
    const number_chosen = Number(chosenInput);

    if (!_.isNumber(number) || _.isNaN(number) || number < 0 || !Number.isInteger(number)) {
      throw new Error(getLang('总对象数必须是非负整数'));
    }

    if (!_.isNumber(number_chosen) || _.isNaN(number_chosen) || number_chosen < 0 || !Number.isInteger(number_chosen)) {
      throw new Error(getLang('选择对象数必须是非负整数'));
    }

    if (number_chosen > number) {
      throw new Error(getLang('选择对象数不能大于总对象数'));
    }

    // 计算排列数 P(n,k) = n! / (n-k)!
    let result = 1;

    for (let i = number - number_chosen + 1; i <= number; i++) {
      result *= i;
    }

    return result;
  },

  // 组合数计算函数
  COMBIN: function (totalInput: unknown, chosenInput: unknown) {
    const number = Number(totalInput);
    let number_chosen = Number(chosenInput);

    if (!_.isNumber(number) || _.isNaN(number) || number < 0 || !Number.isInteger(number)) {
      throw new Error(getLang('总对象数必须是非负整数'));
    }

    if (!_.isNumber(number_chosen) || _.isNaN(number_chosen) || number_chosen < 0 || !Number.isInteger(number_chosen)) {
      throw new Error(getLang('选择对象数必须是非负整数'));
    }

    if (number_chosen > number) {
      throw new Error(getLang('选择对象数不能大于总对象数'));
    }

    // 优化计算组合数 C(n,k) = n! / (k! * (n-k)!)
    // 为避免大数计算溢出，使用更高效的算法
    number_chosen = Math.min(number_chosen, number - number_chosen);
    let result = 1;

    for (let i = 1; i <= number_chosen; i++) {
      result = (result * (number - (i - 1))) / i;
    }

    return Math.round(result);
  },
};
