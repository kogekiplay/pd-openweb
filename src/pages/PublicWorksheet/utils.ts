import _ from 'lodash';
import moment from 'moment';
import qs from 'query-string';
import { FILLLIMIT_TYPE } from 'src/pages/FormExtend/enum';

interface AfterSubmitFields {
  action?: number | undefined;
  content?: string | undefined;
}

const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

function getBrowserInfo() {
  let browser = _l('未知');
  // [浏览器名, 匹配 UA 的正则]
  const browsers: [string, RegExp][] = [
    ['Android', /Android\s([0-9.]+)/],
    ['iOS', /Version\/([0-9._]+).*Mobile.*Safari.*/],
    ['Firefox', /Firefox\/([0-9.]+)(?:\s|$)/],
    ['Opera', /Opera\/([0-9.]+)(?:\s|$)/],
    ['Opera', /OPR\/([0-9.]+)(:?\s|$)$/],
    ['Edge', /(Edge|Edg)\/([0-9._]+)/],
    ['IE', /Trident\/7\.0.*rv:([0-9.]+)\).*Gecko$/],
    ['IE', /MSIE\s([0-9.]+);.*Trident\/[4-7].0/],
    ['IE', /MSIE\s(7\.0)/],
    ['Safari', /Version\/([0-9._]+).*Safari/],
    ['Chrome', /(?!Chrom.*OPR)Chrom(?:e|ium)\/([0-9.]+)(:?\s|$)/],
  ];

  for (let i = 0; i < browsers.length; i++) {
    if (browsers[i]![1].test(userAgent)) {
      browser = browsers[i]![0];
      break;
    }
  }

  return browser;
}

function getDeviceInfo() {
  var OS = navigator.platform;
  if (userAgent.indexOf('Android') > -1) {
    return 'Android';
  }

  if (userAgent.indexOf('iPhone') > -1) {
    return 'iPhone';
  }

  if (userAgent.indexOf('Mac') > -1) {
    return 'Mac';
  }

  if (OS === 'Win32' || OS === 'Windows') {
    return 'Windows';
  } else {
    return _l('未知');
  }
}

function getSystemInfo() {
  var OS = navigator.platform;
  if (userAgent.indexOf('Android') > -1) {
    return 'Android';
  } else if (userAgent.indexOf('iPhone') > -1) {
    return 'iOS';
  } else if (OS === 'Win32' || OS === 'Windows') {
    return 'Windows';
  } else if (OS === 'Mac68K' || OS === 'MacPPC' || OS === 'Macintosh' || OS === 'MacIntel') {
    return 'Mac OS';
  } else if (OS === 'X11') {
    return 'Unix';
  } else if (String(OS).indexOf('Linux') > -1) {
    return 'Linux';
  } else {
    return _l('未知');
  }
}

function getSource() {
  const queryStart = location.href.indexOf('?');

  if (queryStart < 0) {
    return undefined;
  }

  const query = qs.parse(location.href.slice(location.href.indexOf('?') + 1));
  return decodeURIComponent((query as typeof query & { source?: string }).source!);
}

export function getInfo() {
  return {
    browser: getBrowserInfo(),
    device: getDeviceInfo(),
    system: getSystemInfo(),
    source: getSource(),
  };
}

export const getPublicSubmitStorage = (shareId: string) => {
  const publicSubmit = localStorage.getItem('publicWorksheetSubmit_' + shareId);
  const publicWorksheetSubmit = !publicSubmit
    ? []
    : publicSubmit.indexOf('[') < 0
      ? [publicSubmit]
      : safeParse(publicSubmit);
  return publicWorksheetSubmit;
};

const CONTROL_PLACEHOLDER_REG = /\$([A-Za-z0-9_~-]+)\$/g;
const UNSAFE_CONTROL_CHARS_REG = /[\u0000-\u001f\u007f]/;

/**
 * 仅允许 http: / https: 协议的跳转地址，拦截 javascript:/data:/非法协议与控制字符。
 */
export function sanitizeRedirectUrl(rawUrl?: string | null): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || UNSAFE_CONTROL_CHARS_REG.test(trimmed)) return '';

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

/**
 * 安全解码支付回跳 URL：避免含裸 `%`（如 `50%`）时 `decodeURIComponent` 抛出 URIError，
 * 并始终校验解码前后的协议合法性。
 */
export function safeDecodeReturnUrl(rawUrl?: string | null): string {
  const safe = sanitizeRedirectUrl(rawUrl);
  if (!safe) return '';

  try {
    const decoded = decodeURIComponent(safe);
    return sanitizeRedirectUrl(decoded) || safe;
  } catch {
    return safe;
  }
}

export const getAfterSubmitJumpUrl = (afterSubmit: Record<string, any> & AfterSubmitFields = {}, fillData: any[] = []): string => {
  if (afterSubmit.action !== 2) {
    return '';
  }

  const controlMap = _.keyBy(fillData, 'controlId');

  const getValue = (controlId?: string): string => {
    if (!controlId) return '';
    const value = _.get(controlMap, [controlId, 'value']);

    return _.isUndefined(value) || value === null ? '' : String(value);
  };

  const content = (_.isString(afterSubmit.content) ? safeParse(afterSubmit.content) : afterSubmit.content) || {};

  if (content.isControl) {
    return sanitizeRedirectUrl(getValue(_.get(content, 'value.controlId')));
  }

  const template = typeof content.value === 'string' ? content.value : '';
  if (!template) {
    return '';
  }

  const trimmedTemplate = template.trim();
  const rendered = trimmedTemplate.replace(CONTROL_PLACEHOLDER_REG, (fullMatch: ApiPayload, rawCid: string, offset: number) => {
    const [cid = ''] = rawCid.split('~');
    // 仅替换真实存在于表单控件集合中的占位符；非控件字面量（如 $24$）保持原样不删除。
    if (!Object.prototype.hasOwnProperty.call(controlMap, cid)) {
      return fullMatch;
    }

    const rawValue = getValue(cid);
    if (!rawValue) {
      return '';
    }

    // 整条 URL 或开头由字段提供（含协议/域名）时不做组件级编码，由最终 sanitizeRedirectUrl 严格校验协议；
    // 出现在路径段、查询参数或片段内的字段值统一组件级编码，避免 50%、&、#、/ 等破坏 URL 结构。
    if (offset === 0) {
      return rawValue;
    }

    return encodeURIComponent(rawValue);
  });

  return sanitizeRedirectUrl(rendered);
};

export const canSubmitByLimitFrequency = (shareId: string, limitWriteFrequencySetting: ApiPayload) => {
  const submitStorage = getPublicSubmitStorage(shareId);
  let can = true;
  const limitCount = _.get(limitWriteFrequencySetting, 'limitWriteCount');

  if (submitStorage.length > 0 && !!_.get(limitWriteFrequencySetting, 'isEnable') && !!limitCount) {
    let m: "day" | "month" | "week" | "year" | null = null;

    switch (_.get(limitWriteFrequencySetting, 'limitRangType')) {
      case FILLLIMIT_TYPE.SPECIFIEDTIMES:
        m = null;
        break;
      case FILLLIMIT_TYPE.DAY:
        m = 'day';
        break;
      case FILLLIMIT_TYPE.WEEK:
        m = 'week';
        break;
      case FILLLIMIT_TYPE.MONTH:
        m = 'month';
        break;
      case FILLLIMIT_TYPE.YEAR:
        m = 'year';
        break;
    }

    can =
      limitCount > 0
        ? submitStorage.filter((o: moment.MomentInput) => (!m ? true : moment(o).isSame(moment(), m))).length < limitCount
        : true;
  }

  return can;
};
