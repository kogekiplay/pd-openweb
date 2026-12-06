import baseAxios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import AES from 'crypto-js/aes';
import CryptoCore from 'crypto-js/core';
import _, { get, isFunction, isObject, replace, some } from 'lodash';
import moment from 'moment';
import qs from 'query-string';
import { v4 as uuidv4 } from 'uuid';
import { antAlert, destroyAlert } from 'ming-ui/functions/alert';
import loginApi from 'src/api/login';
import versionApi from 'src/api/version';
import { browserIsMobile, getPathWithoutSubPath } from 'src/utils/common';
import { PUBLIC_KEY } from 'src/utils/enum';
import { getPssId } from 'src/utils/pssId';
import { translationText } from './globalClientTypes';
import type {
  AbortablePromise,
  HttpFailure,
  LocalizationKey,
  LocalizationParams,
  RequestData,
  RequestHeaders,
  StandardApiEnvelope,
} from './globalRequestTypes';
import {
  fetchRequestHeaders,
  parseCacheEnvelope,
  parseRequestFailure,
  parseStandardEnvelope,
  readErrorEnvelope,
  RequestProtocolError,
} from './globalRequestTypes';
import langConfig from './langConfig';

const axios = baseAxios.create();

function testApiPath(apiPath: string, url: string) {
  const apiPathOfRequest = new URL(/^http/.test(url) ? url : location.origin + url).pathname;
  return new RegExp(apiPath + '$').test(apiPathOfRequest);
}

function changeRequestData(
  config: InternalAxiosRequestConfig<RequestData>,
  apiPath: string | (() => boolean),
  changes: RequestData | ((data: RequestData | undefined) => RequestData) = {},
) {
  const needChange = isFunction(apiPath) ? apiPath() : testApiPath(apiPath, config.url!);

  if (needChange) {
    if (isFunction(changes)) {
      config.data = changes(config.data);
    } else if (isObject(changes)) {
      config.data = {
        ...config.data,
        ...changes,
      };
    }
  }
}

axios.interceptors.request.use(
  config => {
    try {
      changeRequestData(
        config,
        () =>
          some(
            [
              'Worksheet/AddWorksheetRow',
              'Worksheet/UpdateWorksheetRow',
              'Worksheet/UpdateWorksheetRows',
              'Worksheet/DeleteWorksheetRows',
              'process/startProcessByPBC',
              'process/startProcess',
            ].map(apiPath => testApiPath(apiPath, config.url!)),
          ),
        {
          pushUniqueId: testApiPath('process/startProcess', config.url!)
            ? get(md, 'global.Config.pushUniqueId')
            : replace(get(md, 'global.Config.pushUniqueId', ''), /__.*/, ''),
        },
      );
    } catch (err) {
      console.error(err);
    }

    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

/**
 * 获取当前语言
 */
window.getCurrentLang = () => {
  const defaultLang = new URL(location.href).searchParams.get('sys_lang');
  return defaultLang || getCookie('i18n_langtag');
};

/**
 * 获取当前语言code
 */
window.getCurrentLangCode = lang => {
  return (_.find(langConfig, o => o.key === (lang || getCurrentLang())) || {}).code;
};

//获取默认语言
window.getDefaultLangKey = () => {
  return (_.find(langConfig, item => item.code === get(md, 'global.SysSettings.defaultLang')) || {}).key || 'zh-Hans';
};

//获取可设置的语言列表
window.getAllowLangConfig = () => {
  const defaultAllowLangs = get(md, 'global.SysSettings.defaultAllowLangs') || '';
  const allowLangCodes = defaultAllowLangs
    .split('|')
    .filter(lang => lang !== '')
    .map(Number);

  return allowLangCodes.length ? langConfig.filter(item => allowLangCodes.includes(item.code)) : langConfig;
};

/**
 * 多语言翻译
 * @param {string} key - 翻译的键值
 * @param {...string} args - 替换内容的参数
 * @returns {string} - 翻译后的结果
 */
window._l = function (key, ...args) {
  let content = key;

  // 翻译文件内存在这个key
  if (typeof translations !== 'undefined' && translations[key]) {
    content = translationText(translations[key]);
  }

  // 含有0%、1%等内容参数替换
  if (args.length > 0) {
    for (let i = 0; i < args.length; i++) {
      // 参数可能是数字：replace 本来就会把替换值 String() 化，这里显式写出来
      content = content.replace(new RegExp(`%${i}`, 'g'), String(args[i]));
    }
  } else if (/.*%\d{5}/.test(content)) {
    // 处理特殊多语境单词问题
    content = content.replace(/%\d{5}$/, '');
  }

  return content.replace(/\\/g, '');
};

/**
 * 加载多语言文件。
 *
 * 【这里必须是同步的，不要改成 fetch / 异步 script】
 * `_l` 是【调用时】读全局 translations 的，但全仓有大量 `_l()` 在【模块顶层】就执行
 *（`const TITLE = _l('xxx')`、配置数组里的文案…），它们在业务 bundle 求值那一刻就
 * 把字符串定死了。2026-09-16 实测：把这里改成异步 <script src> 之后，
 * 【仅工作台一页】就有 3055 次 _l() 发生在翻译到达之前，涉及 2102 个不同的 key，
 * 连页面标题都变成了「【　　　】工作台」。
 * 靠"取不到就回落到 key"也救不了：zh-Hans 有 98.4% 的条目是键=值所以看着没事，
 * 但 en / ja / th 这些只有 0.2%~1.6%，等于整页不翻译。
 *
 * 【那为什么不用同步 XHR】原先写的是 `xhrObj.open(..., false)` + `script.text = 响应体`：
 *   · 同步 XHR 在主线程上已被废弃，控制台每次加载都报
 *     "Synchronous XMLHttpRequest on the main thread is deprecated"；
 *   · 它会把主线程整个卡在这 1.5~2.6MB 的下载上（不是"阻塞解析"，是真的冻住）；
 *   · `script.text = ...` 这种注入方式拿不到 V8 的 code cache，每次都要重新编译整包。
 * 换成解析器插入的 <script src> 之后，语义完全一样（同步、有序、早于后面所有 bundle），
 * 但下载由浏览器的资源加载器负责、可被预扫描器提前发现、且能吃到 HTTP 缓存与 code cache。
 *
 * 【document.write 在这里是合法用法】它只在文档解析期间可用，而 globals.js 正是被
 * HTML 里的 <script src> 解析器插入的（见 CI/generate.ts）。Chrome 只对
 * 【跨源】的 parser-blocking 脚本做干预并打印提示，本部署的语言包是同源的。
 */
(function () {
  const pages = [
    '/auth/workwx',
    '/auth/chatTools',
    '/auth/welink',
    '/auth/feishu',
    '/auth/microsoft',
    '/sso/dingding',
    '/sso/sso',
    '/sso/workweixin',
  ];

  if (pages.includes(getPathWithoutSubPath(location.pathname))) {
    return;
  }

  const currentLang = langConfig.find(item => item.key === getCurrentLang());

  if (currentLang) {
    const path =
      (!location.href.match(/mingdao\.com|share\.mingdao\.net|theportal\.cn/)
        ? currentLang.path
        : currentLang.path.replace('/staticfiles/lang', 'https://alifile.mingdaocloud.com/lang/HAP')) +
      `?${moment().format('YYYY_MM_DD_') + Math.floor(moment().hour() / 6)}`;

    if (document.readyState === 'loading') {
      // 解析器插入的 <script src>：同步、按顺序，且【不冻结主线程】。
      document.write(`<script src="${path}"><\/script>`);
    } else {
      // 兜底：globals.js 被动态加载时（正常启动流程走不到这里）document.write 会清空文档，
      // 只能退回同步 XHR。留着是为了不改变任何既有路径的行为。
      const xhrObj = new XMLHttpRequest();
      const script = document.createElement('script');

      xhrObj.open('GET', path, false);
      xhrObj.send('');
      script.type = 'text/javascript';
      script.text = xhrObj.responseText;
      document.head.appendChild(script);
    }
  }
})();

const ua = window.navigator.userAgent.toLowerCase();

window.isDingTalk = ua.includes('dingtalk'); // 是否是钉钉环境下
window.isMacOs = ua.includes('mac os') || ua.includes('mdclient_mac'); // 是否是mac os环境下
window.isMingDaoApp = ua.includes('mingdao application'); //是否是明道app环境下
window.isMiniProgram = ua.includes('miniprogram'); //是否是小程序环境下
window.isWxWork = ua.includes('wxwork'); // 是否是企业微信环境下
window.isWeLink = ua.includes('huawei-anyoffice'); // 是否是WeLink环境下
window.isFeiShu = ua.includes('feishu'); // 是否是飞书环境下
window.isWeiXin = ua.includes('micromessenger'); // 是否是微信环境下
window.isIphone = ua.includes('iphone'); // 是否是iphone环境下
window.isAndroid = ua.includes('android'); // 是否是android环境下
window.isChrome = ua.includes('chrome'); // 是否chrome环境下
window.isFirefox = ua.includes('firefox'); // 是否firefox环境下
window.isEdge = ua.includes('edge'); // 是否edge环境下
window.isSafari = /^((?!chrome|android).)*safari/i.test(ua); // 是否safari环境下
window.isMDClient = ua.includes('mdclient'); // 是否是明道云客户端
window.isWindows = ua.includes('windows'); // 是否是windows环境下
window.isIPad = ua.includes('ipad'); // 是否是ipad环境下

/**
 * 全局变量
 */
window.md = {
  global: {
    Account: {
      accountId: '',
      hrVisible: true,
      guideSettings: {},
    },
    Config: {
      DefaultLang: 'zh-Hans',
      ServiceTel: '400-665-6655',
      DefaultConfig: {
        initialCountry: 'cn',
        preferredCountries: ['cn', 'hk', 'mo', 'tw'],
        onlyCountries: [],
      },
    },
    PriceConfig: {
      SmsPrice: _l('0.05信用点'),
      EmailPrice: _l('0.03信用点'),
      PdfPrice: _l('0.15信用点'),
      DataPipelinePrice: _l('0.15信用点'),
    },
    getCaptchaType: () => {
      return ua.match(/miniprogram|wechatdevtools|wxwork/) ? 1 : md.global.Config.CaptchaType || 0;
    },
    SysSettings: {
      passwordRegex: /^(?=.*\d)(?=.*[a-zA-Z]).{8,20}$/,
      passwordRegexTip: '',
      hideHelpTip: true,
      enableMobilePhoneRegister: true,
      enableEmailRegister: false,
      hideRegister: false,
      hideBrandLogo: false,
      brandLogoHeight: 40,
      brandLogoUrl: '',
      hideBrandName: false,
      forbidSuites: '',
      enableFooterInfo: false, //登录页底部信息
      footerThemeColor: '', //登录页底部颜色
    },
  },
};

/**
 * 平台环境
 */
window.platformENV = {
  isOverseas: false, // 是否海外
  isLocal: false, // 是否私有部署
  isPlatform: false, // 是否平台
  isHap: false, // 是否 SaaS
};

/**
 * 自定义alert
 */
function customAlert() {
  window.nativeAlert = window.alert;
  window.alert = antAlert;
  window.destroyAlert = destroyAlert;
}

customAlert();

if (window.isWeiXin) {
  document.addEventListener('WeixinJSBridgeReady', () => {
    customAlert();
  });
}

/**
 * 兼容parse报错
 * @param {string} str - 要解析的字符串
 * @param {string} type - 返回值类型 ('array' 或 'object')
 * @returns {Array|Object} - 解析结果或空数组/空对象
 */
window.safeParse = (str: unknown, type?: 'array' | 'object'): unknown => {
  if (!str) {
    return type === 'array' ? [] : {};
  }

  if (typeof str === 'object') {
    return str;
  }

  try {
    return JSON.parse(String(str)) as unknown;
  } catch (err) {
    if (str && !(typeof str === 'string' && str.startsWith('deleteRowIds'))) {
      console.error(err);
    }

    return type === 'array' ? [] : {};
  }
};

/**
 * 格式化时间
 * @param {string} dateStr 具体的日期字符串，格式为 yyyy-MM-dd HH:mm:ss
 * @param {string} showType 输出类型 1:精简模式 2:极简模式 3:完整显示 4:完整显示（不带时分秒）
 * @returns {string} 相对的时间，如15分钟前
 */
window.createTimeSpan = (dateStr: moment.MomentInput, showType = 1) => {
  const dateTime = moment(dateStr);
  const now = moment();
  const diff = now.diff(dateTime);
  const milliseconds = diff;
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const year = dateTime.format('YYYY');
  const month = dateTime.format('MM');
  const simpleMonth = dateTime.format('M');
  const day = dateTime.format('DD');
  const simpleDay = dateTime.format('D');
  const hour = dateTime.format('HH');
  const minute = dateTime.format('mm');
  const second = dateTime.format('ss');

  if (showType === 3) return `${_l('%0年%1月%2日', year, month, day)} ${hour}:${minute}:${second}`;
  if (showType === 4) return `${_l('%0年%1月%2日', year, month, day)}`;

  // 处理未来时间的情况
  if (diff < 0) return `${hour}:${minute}`;

  const isShowSort = showType === 2;

  if (seconds < 60) {
    return _l('刚刚');
  } else if (minutes < 60) {
    return isShowSort ? `${hour}:${minute}` : `${minutes}${_l('分钟前')}`;
  } else if (dateTime.isSame(now, 'd')) {
    return `${isShowSort ? '' : _l('今天')} ${hour}:${minute}`;
  } else if (dateTime.isSame(now.subtract(1, 'd'), 'd')) {
    return _l('昨天') + (isShowSort || showType === 5 ? '' : ` ${hour}:${minute}`);
  } else if (dateTime.format('YYYY') === now.format('YYYY')) {
    if (showType === 5) {
      return _l('%0月%1日', simpleMonth, simpleDay);
    }

    return `${_l('%0月%1日', simpleMonth, simpleDay)}` + (isShowSort ? '' : ` ${hour}:${minute}`);
  }

  return isShowSort || showType === 5
    ? `${_l('%0年', year)}`
    : `${_l('%0年%1月%2日', year, simpleMonth, simpleDay)} ${hour}:${minute}`;
};

const tabId = Date.now().toString();

/**
 * 添加tabId
 */
localStorage.setItem('tabIds', JSON.stringify(safeParse(localStorage.getItem('tabIds'), 'array').concat(tabId)));

/**
 * 判断是否是最新窗口
 * @returns {boolean}
 */
window.isNewTab = () => {
  const tabIds = safeParse(localStorage.getItem('tabIds'), 'array');

  return _.max(tabIds) === tabId;
};

/**
 * 移除tabId
 */
window.addEventListener('beforeunload', () => {
  const tabIds = safeParse(localStorage.getItem('tabIds'), 'array');
  const newTabIds = (tabIds as string[]).filter(id => id !== tabId);

  localStorage.setItem('tabIds', JSON.stringify(newTabIds));
});

/**
 * 获取错误信息
 * @returns {Object}
 */
// HTTP 错误只读取状态；响应体由 readErrorEnvelope 单独验证后传入。
const getErrorMessage = (
  jqXHR: HttpFailure = {},
  textStatus: string,
  exception: string | null | undefined,
  silent = false,
) => {
  let errorMessage;

  switch (jqXHR.status) {
    case 0:
      errorMessage = _l('网络异常，请检查您的网络');
      break;
    case 401:
      errorMessage = _l('账号已退出，请重新登录');
      break;
    case 403:
      errorMessage = _l('403 权限不足');
      break;
    case 404:
      errorMessage = _l('404 页面不存在');
      break;
    case 405:
      errorMessage = _l('405 请求方法错误');
      break;
    case 413:
      errorMessage = _l('413 请求数据量过大');
      break;
    case 414:
      errorMessage = _l('414 请求URL过长');
      break;
    case 421:
      errorMessage = _l('421 请求过于频繁');
      break;
    case 501:
      errorMessage = _l('501 请求方法不存在');
      break;
    case 502:
      errorMessage = _l('502 上游服务器发生异常，请稍候再试');
      break;
    case 503:
      errorMessage = _l('503 服务临时不可用，请稍后重试');
      break;
    case 504:
      errorMessage = _l('504 服务超时，请稍后重试');
      break;
    case 505:
      errorMessage = _l('505 服务器不支持您的HTTP版本');
      break;
  }

  if (!errorMessage && jqXHR.status! >= 400 && jqXHR.status! < 500) {
    errorMessage = exception || _l('请求失败，请稍后重试');
  } else if (!errorMessage && jqXHR.status! >= 500) {
    errorMessage = _l('服务异常，请稍后重试');
  }

  // 火狐在用户跳走时会弹 "请求服务器失败"
  if (errorMessage && !silent && textStatus !== 'abort' && jqXHR.status !== 0 && !window.isFirefox) {
    alert({ msg: errorMessage, type: 2, key: _.includes([401, 412], jqXHR.status) ? 'failure' : '' });
  }

  return {
    errorCode: textStatus === 'abort' ? 1 : jqXHR.status,
    errorMessage: textStatus === 'abort' ? _l('请求被取消') : errorMessage,
  };
};

/**
 * 处理请求参数
 */
const disposeRequestParams = (
  controllerName: string | null,
  actionName: string | null,
  data: RequestData | string,
  ajaxOptions: Omit<NonNullable<ApiOptions['ajaxOptions']>, 'agent' | 'noAccountIdHeader'> & {
    agent?: boolean | undefined;
    noAccountIdHeader?: boolean | undefined;
  },
) => {
  let serverPath = __api_server__.main;
  let headers: RequestHeaders = {
    Authorization: getPssId() ? `md_pss_id ${getPssId()}` : '',
    AccountId: !ajaxOptions.url && _.get(md.global.Account, 'accountId') ? md.global.Account.accountId : undefined,
    'X-Requested-With': 'XMLHttpRequest',
    ...(ajaxOptions.header || {}),
  };

  if (ajaxOptions.noAccountIdHeader) {
    delete headers.AccountId;
  }

  const clientId = window.clientId || sessionStorage.getItem('clientId');
  const needClientIdControllerNames = [
    'AppManagement',
    'Worksheet',
    'PublicWorksheet',
    'report_api',
    'HomeApp',
    'Attachment',
    'Kc',
    'Workflow',
    'Payment',
    'Integration',
    'WorksheetSetting',
    'MerchantInvoice',
    'Mingo',
    'Qiniu',
  ];

  if (
    (/^\/printForm(?:\/|$)/.test(getPathWithoutSubPath(location.pathname)) && browserIsMobile() && !getPssId()) ||
    (location.href.indexOf('/public/') > -1 && clientId && _.includes(needClientIdControllerNames, controllerName)) ||
    ((location.href.indexOf('/portal/network') > -1 ||
      location.href.indexOf('/portal/login') > -1 ||
      location.href.indexOf('theportal.cn/network') > -1 ||
      location.href.indexOf('theportal.cn/login') > -1) &&
      clientId)
  ) {
    headers.clientId = clientId;
  }

  if (window.apireply_forbid) {
    // AES-256-CBC 加密函数
    const encryptAES256CBC = (plainText: string) => {
      // 将密钥和 IV 转换为 CryptoJS 的 WordArray
      const keyWordArray = CryptoCore.enc.Hex.parse(window.apireply_hex_key!);
      const ivWordArray = CryptoCore.enc.Hex.parse(window.apireply_hex_iv!);

      // 加密
      const encrypted = AES.encrypt(plainText, keyWordArray, {
        iv: ivWordArray,
        mode: CryptoCore.mode.CBC,
        padding: CryptoCore.pad.Pkcs7, // 默认是 Pkcs7
      });

      return encrypted.toString(); // 返回加密后的字符串
    };

    headers['x-nonce'] = encryptAES256CBC(uuidv4() + '_' + moment().unix());
  }

  if (window.isMingDaoApp && window.access_token && !getPssId()) {
    headers.Authorization = ajaxOptions.agent ? window.access_token : `access_token ${window.access_token}`;
  }

  // 应用库
  if (window.publicAppAuthorization) {
    if (
      (window.platformENV.isOverseas || window.platformENV.isLocal) &&
      !/#isPrivateBuild/.test(location.hash) &&
      _.get(md.global.SysSettings, 'templateLibraryTypes') !== '2'
    ) {
      serverPath = window.platformENV.isOverseas ? 'https://pd.nocoly.com/wwwapi/' : 'https://www.mingdao.com/api/';
    }

    headers.shareAuthor = window.publicAppAuthorization;
    headers.clientId = undefined;
  }

  if ((ajaxOptions.type || '').toUpperCase() === 'GET') {
    const getData: RequestData =
      typeof data === 'string' ? Object.fromEntries(Object.entries(data)) : Object.assign({}, data);
    Object.keys(getData).forEach(key => {
      const value = getData[key];
      getData[key] = value && typeof value === 'object' ? JSON.stringify(value) : value;
    });
    data = getData;
  }

  if (typeof data === 'string') {
    data = JSON.parse(data) as RequestData;
  }

  //工作表信息
  if (controllerName === 'Worksheet' && ['GetWorksheetInfo', 'GetWorksheetById'].includes(actionName!)) {
    data = { ...data, getTemplate: true, getViews: true, getSwitchPermit: true, getRules: true };
  }

  return {
    url: ajaxOptions.url || serverPath + controllerName + '/' + encodeURIComponent(actionName!),
    headers,
    data,
  };
};

/**
 * 生成本地化存储参数
 */
// 按接口名给出「本地缓存的 key 与失效条件」；requestData 里这几个 id 参与拼 sourceId
const generateLocalizationParams = (requestData: RequestData = {}): Record<string, LocalizationParams> => {
  const lang = _.get(md, 'global.Account.lang');
  const worksheetInfoParams = {
    sourceId: `${requestData.worksheetId}_${lang}`,
    clearInterface: [
      'Worksheet_SaveWorksheetView',
      'Worksheet_DeleteWorksheetView',
      'Worksheet_SaveWorksheetControls',
      'AppManagement_EditWorkSheetInfoForApp',
      'Worksheet_SortWorksheetViews',
      'Worksheet_EditWorksheetControls',
      'WorksheetSetting_SavPaymentSetting',
      'Worksheet_UpdateEntityName',
      'Login_LoginOut',
      'Worksheet_UpdateWorksheetRow',
      'Worksheet_AddWorksheetRow',
      'Worksheet_RestoreWorksheetView',
    ],
  };

  return {
    AppManagement_GetAppLangDetail: {
      moduleType: 1,
      sourceId: `${requestData.appId}_${requestData.appLangId}`,
      clearInterface: ['AppManagement_EditAppLang', 'AppManagement_MachineTranslation'],
    },
    HomeApp_GetHomePlatformSetting: {
      moduleType: 2,
      sourceId: `${requestData.projectId}_${lang}`,
      clearInterface: ['HomeApp_EditPlatformSetting', 'ProjectSetting_SetLogo', 'ProjectSetting_ClearLogo'],
    },
    Worksheet_GetWorksheetInfo: {
      moduleType: 3,
      ...worksheetInfoParams,
    },
    Worksheet_GetQueryBySheetId: {
      moduleType: 4,
      sourceId: `${requestData.worksheetId}_${lang}`,
      clearInterface: [],
    },
    Worksheet_GetWorksheetById: {
      moduleType: 5,
      ...worksheetInfoParams,
    },
    AppManagement_GetProjectLangs: {
      moduleType: 20,
      sourceId:
        requestData.correlationIds || requestData.type !== 20 ? '' : `${requestData.projectId}_${requestData.type}`,
      clearInterface: ['AppManagement_EditProjectLangs'],
    },
  };
};

/**
 * 获取本地化存储Key
 * @param {String} controllerName 模块名称
 * @param {String} actionName     操作名称
 * @param {Object} requestData    请求参数
 * @returns
 */
const getLocalizationKey = (
  controllerName: string | null | undefined,
  actionName: string | null | undefined,
  requestData: RequestData = {},
): LocalizationKey => {
  const key = `${controllerName}_${actionName}`;
  const CACHE_PARAMS = generateLocalizationParams(requestData);

  return CACHE_PARAMS[key] ? { key, ...CACHE_PARAMS[key] } : {};
};

/**
 * 插入本地化存储数据
 */
const loadLocalizationCache = () => import('localforage').then(module => module.default);

const canUseLocalizationCache = () => !_.get(window, 'shareState.shareId') && !window.isWeiXin && !window.isWxWork;

const insertLocalData = ({
  key,
  moduleType,
  sourceId,
  version,
  data,
}: LocalizationKey & { version?: string | undefined; data: unknown }) => {
  if (!canUseLocalizationCache() || !key || !sourceId) return;

  if (['Worksheet_GetWorksheetInfo', 'Worksheet_GetWorksheetById'].includes(key) && !_.get(data, 'views.length'))
    return;

  const write = (version: string | undefined) => {
    const time = moment().format('YYYY-MM-DD HH:mm:ss');
    return loadLocalizationCache().then(cache => cache.setItem(`${key}_${sourceId}`, { version, data, time }));
  };
  if (version) {
    void write(version);
  } else {
    versionApi.getVersion({ moduleType, sourceId }).then(({ version }) => {
      void write(version);
    });
  }
};

/**
 * 指定接口编辑后，需清理缓存时间
 */
window.clearLocalDataTime = ({
  controllerName,
  actionName,
  requestData = {},
  clearSpecificKeys = [],
}: {
  controllerName?: string | null | undefined;
  actionName?: string | null | undefined;
  requestData?: RequestData | undefined;
  clearSpecificKeys?: string[] | undefined;
}) => {
  if (!canUseLocalizationCache()) return;
  const key = `${controllerName}_${actionName}`;
  const CACHE_PARAMS = generateLocalizationParams({
    ...requestData,
    appLangId: requestData.langId || requestData.targetLangId,
    worksheetId: requestData.worksheetId || requestData.workSheetId || requestData.sourceId,
  });
  const localKeys: string[] = [];

  Object.keys(CACHE_PARAMS).forEach(currentKey => {
    if (CACHE_PARAMS[currentKey]!.clearInterface.includes(key) || _.includes(clearSpecificKeys, currentKey)) {
      localKeys.push(`${currentKey}_${CACHE_PARAMS[currentKey]!.sourceId}`);
    }
  });

  if (!localKeys.length) return;

  localKeys.forEach(async localKey => {
    const localForage = await loadLocalizationCache();
    await localForage.getItem<unknown>(localKey).then<unknown>(rawCache => {
      let localSource;
      try {
        localSource = parseCacheEnvelope(rawCache);
      } catch (error) {
        if (error instanceof RequestProtocolError) return localForage.removeItem(localKey);
        throw error;
      }
      return (
        localSource &&
        localForage.setItem(localKey, { version: localSource.version, data: localSource.data, time: null })
      );
    });
  });
};

function JSONParseForEncryption(jsonString = ''): unknown {
  try {
    return JSON.parse(jsonString.replace(/\t/g, '\\t'));
  } catch (error) {
    console.error(error);
    return {};
  }
}

/**
 * 接口数据解密
 */
const interfaceDataDecryption = (response: StandardApiEnvelope, actionName = '') => {
  const { data, key, encrypted } = response || {};

  const getDecryptedValue = (decryptKey: string, encryptedValue: string) => {
    const decrypted = AES.decrypt(encryptedValue, CryptoCore.enc.Utf8.parse(decryptKey), {
      iv: CryptoCore.enc.Utf8.parse(PUBLIC_KEY.replace(/\r|\n/, '').slice(26, 42)),
    });

    return decrypted.toString(CryptoCore.enc.Utf8);
  };

  // 返回解密后的数据
  if (encrypted) {
    return { data: JSONParseForEncryption(getDecryptedValue(key, data)) };
  } else if (
    _.includes(
      ['GetRowByID', 'GetRowDetail', 'GetFilterRows', 'GetRowRelationRows', 'ChooseRelationRows'],
      actionName,
    ) &&
    !['meihua.mingdao.com', 'www.mingdao.com'].includes(location.host)
  ) {
    let dataStr = JSON.stringify(data)!;
    // 标注成 string[]：match 失败时的 `|| []` 是 never[]，与 RegExpMatchArray 组成联合后
    // TS 会把 forEach 的形参解析成 never，下面的 item.split 报 TS2339。
    // 升级前被 @types/react 18 的宽松推断盖住了，这里写清楚实际类型。
    const encryptedArray: string[] = dataStr.match(/\$\$encryptedStart\$\$.*?\$\$.*?\$\$encryptedEnd/g) || [];

    encryptedArray.forEach(item => {
      const [decryptKey, encryptedValue] = item
        .split(/\$\$encryptedStart\$\$(.*?)\$\$(.*?)\$\$encryptedEnd/)
        .filter(o => o);

      dataStr = dataStr.replace(item, getDecryptedValue(decryptKey!, encryptedValue!));
    });

    return {
      data: JSONParseForEncryption(dataStr),
    };
  }

  return response;
};

/**
 * 5分钟自动延期登录状态
 */
const throttledCheckLogin = _.throttle(() => loginApi.checkLogin({}, { silent: true }), 5 * 60 * 1000, {
  leading: false,
  trailing: true,
});

/**
 * 请求 API 接口
 * @param  {String} controllerName 模块名称
 * @param  {String} actionName     操作名称
 * @param  {Object} requestData    请求参数
 * @param  {Object} options        额外配置
 * @param  {Boolean} options.silent 发生错误时不弹出提示
 * @return {Promise}               返回结果的 promise
 */
export function requestApi(
  controllerName: string | null,
  actionName: string | null,
  requestData: RequestData | undefined,
  options: ApiOptions & { ajaxOptions: NonNullable<ApiOptions['ajaxOptions']> & { sync: true } },
): unknown;
export function requestApi(
  controllerName: string | null,
  actionName: string | null,
  requestData: RequestData | undefined,
  options: ApiOptions & { isReadableStream: true },
): Promise<Response>;
export function requestApi(
  controllerName: string | null,
  actionName: string | null,
  requestData: RequestData | undefined,
  options?: ApiOptions & { isReadableStream?: false | undefined },
): AbortablePromise<unknown>;
export function requestApi(
  controllerName: string | null,
  actionName: string | null,
  requestData: RequestData | undefined,
  options: ApiOptions,
): unknown;
export function requestApi(
  controllerName: string | null,
  actionName: string | null,
  requestData: RequestData | undefined,
  options: ApiOptions = {},
): unknown {
  const controller = options.abortController || new AbortController();
  const ajaxOptions = options.ajaxOptions || {};
  const method = ajaxOptions.type || 'POST';
  const responseType = ajaxOptions.responseType || 'json';
  const isSync = ajaxOptions.sync;
  const customParseResponse = options.customParseResponse; // 自定义解析返回内容
  const isReadableStream = options.isReadableStream; // 流式响应
  // Agent 服务：不走 {state,data,exception} 契约，鉴权头为裸 pss_id，限流(429)单独提示（详见 window.agentAPI）
  const isAgent = options.agent;
  const { url, headers, data } = disposeRequestParams(controllerName, actionName, requestData || {}, {
    ...ajaxOptions,
    noAccountIdHeader: options.noAccountIdHeader,
    agent: isAgent,
  });

  // 私有部署 非主站接口 5分钟自动延期登录状态（Agent 服务不参与）
  if (
    !isAgent &&
    (window.platformENV.isOverseas || window.platformENV.isLocal) &&
    url.indexOf('wwwapi') === -1 &&
    _.get(md, 'global.Account.accountId')
  ) {
    throttledCheckLogin();
  }

  if (isSync) {
    const xhr = new XMLHttpRequest();

    xhr.open(method, url + (method === 'GET' ? `?${qs.stringify(data)}` : ''), false);
    xhr.setRequestHeader('Content-Type', 'application/json; charset=UTF-8');

    Object.keys(headers).forEach(key => {
      xhr.setRequestHeader(key, String(headers[key]));
    });

    xhr.withCredentials = !ajaxOptions.url;
    xhr.send(method === 'GET' ? '' : JSON.stringify(data));

    const responseData = parseStandardEnvelope(JSON.parse(xhr.responseText));

    if (xhr.status === 200) {
      if (responseData.exception) {
        !options.silent && alert(responseData.exception, 2);
      } else {
        return interfaceDataDecryption(responseData).data;
      }
    } else {
      !options.silent && alert(responseData.exception, 2);
    }
  }

  // 流式接口
  if (isReadableStream) {
    const streamResponse = fetch(url, {
      signal: controller.signal,
      method,
      headers: fetchRequestHeaders({ ...headers, 'Content-Type': 'application/json' }),
      ...(method === 'GET' ? {} : { body: JSON.stringify(data) }),
    });

    // Agent 限流必须告知用户，不受 silent 控制
    if (isAgent) {
      return streamResponse.then(async response => {
        if (response.status === 429) {
          const rawLimitData: unknown = await response
            .clone()
            .json()
            .catch(() => null);
          const limitData =
            rawLimitData && typeof rawLimitData === 'object' && 'errorMessage' in rawLimitData
              ? rawLimitData.errorMessage
              : undefined;
          typeof limitData === 'string' && limitData && alert(limitData, 2);
        }

        return response;
      });
    }

    return streamResponse;
  }

  const promise = new Promise<unknown>((resolve, reject) => {
    const executeRequest = async () => {
      const { key, moduleType, sourceId } = getLocalizationKey(controllerName, actionName, requestData);
      let version: string | undefined;

      try {
        if (canUseLocalizationCache() && key && sourceId) {
          const localForage = await loadLocalizationCache();
          const localSource = parseCacheEnvelope(await localForage.getItem<unknown>(`${key}_${sourceId}`));

          if (localSource && !localStorage.getItem('IS_DEV_MODE')) {
            if (!localSource.time || moment().diff(moment(localSource.time), 's') > 30) {
              const versionData = await versionApi.getVersion({ moduleType, sourceId: sourceId.split('_')[0] });

              version = versionData.version;

              if (version === localSource.version) {
                insertLocalData({ key, moduleType, sourceId, version, data: _.cloneDeep(localSource.data) }); // 更新时间
                resolve(localSource.data);
                return;
              }
            } else {
              resolve(localSource.data);
              return;
            }
          }
        }
      } catch (cacheError) {
        console.error(cacheError);
      }

      if (!isAgent) {
        window.clearLocalDataTime({ controllerName: controllerName!, actionName: actionName!, requestData });
      }

      return axios({
        method,
        url,
        headers,
        params: method === 'GET' ? data : {},
        data: ['POST', 'PUT'].includes(method) ? data : {},
        withCredentials: !ajaxOptions.url,
        signal: controller.signal,
        responseType,
      })
        .then(response => {
          // Agent 服务不走标准契约，直接返回后端响应体（与 customParseResponse 一致）
          if (customParseResponse || isAgent) {
            resolve(response.data);
            return;
          }

          const responseData = parseStandardEnvelope(response.data || { state: -1, exception: _l('解析返回结果错误') });

          if (responseData.exception) {
            responseData?.state !== 300016 && !options.silent && alert(responseData.exception, 2);
            reject({ errorCode: responseData.state, errorMessage: responseData.exception, errorData: responseData });
          } else {
            const { data } = interfaceDataDecryption(responseData, actionName || '');

            !_.get(window, 'shareState.shareId') &&
              insertLocalData({ key, moduleType, sourceId, version, data: _.cloneDeep(data) });
            resolve(data);
          }
        })
        .catch((caught: unknown) => {
          if (caught instanceof RequestProtocolError) {
            reject(caught);
            return;
          }
          const error = parseRequestFailure(caught);
          const errorEnvelope = readErrorEnvelope(error.response?.data);
          if (customParseResponse) {
            reject(error.response);
            return;
          }

          if (get(error, 'response.status') === 401 && !/^localhost:/.test(location.host) && !window.isPublicApp) {
            import('src/router/navigateTo').then(({ navigateToLogin }) => {
              navigateToLogin({ needSecondCheck: true });
            });
            reject(error.response);
            return;
          }

          if (isAgent) {
            const status = get(error, 'response.status');
            const respData = errorEnvelope;

            if (status === 429 && respData?.errorMessage) {
              alert(respData.errorMessage, 2);
            } else {
              getErrorMessage(
                error.response,
                baseAxios.isCancel(caught) ? 'abort' : '',
                respData?.exception,
                options.silent,
              );
            }

            reject(error.response || caught);
            return;
          }

          if (
            error.response &&
            error.response.status === 402 &&
            error.response.data &&
            errorEnvelope.state === 13 &&
            errorEnvelope.data
          ) {
            if (_.get(md, 'global.Account.accountId') && location.href.indexOf('mobile') === -1) {
              import('../pages/PageHeader/components/NetState').then(netState => {
                netState.default(interfaceDataDecryption(parseStandardEnvelope(error.response!.data)).data);
              });
            }
          }

          reject({
            ...getErrorMessage(
              error.response,
              baseAxios.isCancel(caught) ? 'abort' : '',
              errorEnvelope.exception,
              options.silent,
            ),
            errorData: baseAxios.isCancel(caught) ? {} : get(error, 'response.data'),
          });
        });
    };
    executeRequest().catch(reject);
  });

  return Object.assign(promise, {
    abort: () => {
      controller.abort();
    },
  });
}
window.mdyAPI = requestApi;

/**
 * Agent 服务薄客户端
 * @param  {Object}  args                请求参数（POST body 或 GET query）
 * @param  {Object}  options
 * @param  {String}  options.url         接口路径，如 /api/agent/execute
 * @param  {String}  options.method      'GET' | 'POST'，默认 'POST'
 * @param  {Boolean} options.isStream    SSE 流式：直接返回 fetch Response
 * @param  {Boolean} options.silent      错误不弹层
 * @param  {Object}  options.header      额外请求头
 * @param  {AbortController} options.abortController
 * @return {Promise}                     非流式 resolve 后端响应体（axios response.data）
 */
window.agentAPI = (
  args: Record<string, unknown> & { projectId?: unknown; context?: { projectId?: unknown } | undefined } = {},
  options: AgentApiOptions = {},
) => {
  const { url, method = 'POST', isStream, silent, header, abortController } = options;

  const agentHost = (_.get(md, 'global.Config.AgentUrl') || '').replace(/\/$/, '');
  const fullUrl = window.isProduction && agentHost && url && url.startsWith('/') ? agentHost + url : url;

  // 所有 agent execute / execute-stream 统一在接口层补当前组织 projectId 到「顶层」（非 context）：
  // 后端口径 query ?projectId= → 顶层 projectId → context.projectId，顶层即可解析组织/计费。
  // 优先取调用方已给的顶层 projectId，其次 context.projectId，最后回落 currentProjectId / 首个组织。
  let requestArgs = args;

  if (/\/agent\/execute/.test(url || '')) {
    const currentProjectId =
      localStorage.getItem('currentProjectId') || _.get(md, 'global.Account.projects[0].projectId');
    const projectId = args.projectId || _.get(args, 'context.projectId') || currentProjectId;

    if (projectId) {
      requestArgs = { ...args, projectId: String(projectId) };
    }
  }

  return window.mdyAPI(null, null, requestArgs, {
    agent: true,
    silent,
    abortController,
    isReadableStream: isStream,
    ajaxOptions: { url: fullUrl, type: method, header },
  });
};

/**
 * 兼容企业微信windows客户端低版本没有prepend方法报错的问题
 */
(function (arr) {
  arr.forEach(function (item) {
    item.prepend =
      item.prepend ||
      function (this: Element | Document | DocumentFragment) {
        const argArr = Array.prototype.slice.call(arguments),
          docFrag = document.createDocumentFragment();

        argArr.forEach(function (argItem: unknown) {
          const isNode = argItem instanceof Node;
          docFrag.appendChild(isNode ? argItem : document.createTextNode(String(argItem)));
        });

        this.insertBefore(docFrag, this.firstChild);
      };
  });
})([Element.prototype, Document.prototype, DocumentFragment.prototype]);

/**
 * 兼容钉钉内核63 问题
 */
if (!Object.fromEntries) {
  Object.fromEntries = function (entries: Iterable<readonly [PropertyKey, unknown]>) {
    let entriesObj: Record<PropertyKey, unknown> = {};

    if (Array.isArray(entries)) {
      (entries || []).forEach(element => {
        entriesObj[element[0]] = element[1];
      });
    }

    return entriesObj;
  };
}
