import React from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/ja';
import 'dayjs/locale/ms';
import 'dayjs/locale/th';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/zh-tw';
import _ from 'lodash';
import moment from 'moment';
import { StyleSheetManager } from 'styled-components';
import { LoadDiv } from 'ming-ui';
import accountSetting from 'src/api/accountSetting';
import global from 'src/api/global';
import { getPortalIdentityRedirect } from 'src/common/portalIdentityRedirect';
import AntdConfigProvider from 'src/common/providers/theme/AntdConfigProvider';
import shouldForwardProp from 'src/common/shouldForwardProp';
import { installPlatformTheme, installStaticHolderTheme, syncThemeFromLocation } from 'src/common/theme';
import { prefetchMyPermissions } from 'src/components/checkPermission';
import { resetPortalUrl } from 'src/pages/AuthService/portalAccount/util.js';
import { initThemeMode } from 'src/router/globalEvents';
import { navigateTo, navigateToLogin, navigateToLogout, redirect } from 'src/router/navigateTo';
import { browserIsMobile, getPathWithoutSubPath, pathCompletion } from 'src/utils/common';
import { prefetchContactInfo } from 'src/utils/project';
import { getPssId, setPssId } from 'src/utils/pssId';
import { decodeBootstrapMetadata, decodeBootstrapReply, metadataRecord } from './bootstrapMetadata';

interface GlobalMetaRequest {
  allowNotLogin?: boolean | undefined;
  requestParams?: Record<string, unknown> | undefined;
  sync?: boolean | undefined;
  skipLanguageReload?: boolean | undefined;
}

// 装平台调色板。放在模块级是因为【72 个入口全都 import 这个文件】，
// 这里是唯一一处「必经、且早于任何渲染」的位置。
//
// 装完之后 theme-default.less / theme-dark.less 里那些主色字面值就只剩
// 「JS 还没执行时那一帧的兜底」这一个作用了 —— inline style 恒压过它们。
installPlatformTheme();
// antd 静态方法（全局 alert 用的 message 等）渲染在 React 树外，也让它们走同一个主题入口
installStaticHolderTheme();
// 首屏按 URL 认领应用色。覆盖的是那批「属于应用、却不在 Application 路由树里」
// 的顶层页面（字段编辑、表单设计、打印…），它们刷新时没有 appPkg 可用。
syncThemeFromLocation();

// 「请求被取消」不该刷控制台。
//
// src/common/global.ts 里 `errorCode: textStatus === 'abort' ? 1 : jqXHR.status` ——
// **errorCode 1 有且只有「被 abort」这一个含义**（HTTP 状态码不可能是 1），
// 所以按 errorCode === 1 来判是精确的，不会误吞真错误。
//
// 整页跳转时浏览器会把在途 XHR 全 abort 掉，这些 rejection 落在一个正在拆掉的
// 页面里、没有任何人接，于是控制台每次硬跳转都留下几条
// "Uncaught (in promise) {errorCode: 1, errorMessage: 请求被取消}"。
//
// 【为什么放全局而不是继续一处处加 .catch】仓库里已经这么修过 6 处
// （integration 三处、worksheet 的 WorkSheet/galleryview/actions），每处一段同样的注释。
// 但 unhandledrejection 只对【没人接的】rejection 触发 —— 组件自己 catch 的照样能拿到，
// 所以放这里既覆盖全部调用点（含以后新写的），又不会改变任何现有行为。
window.addEventListener('unhandledrejection', event => {
  const reason: unknown = event.reason;
  if (reason && typeof reason === 'object' && 'errorCode' in reason && reason.errorCode === 1) {
    event.preventDefault();
  }
});

/** 存储分发类入口 状态 和 分享id */
const parseShareId = () => {
  window.shareState = {};
  if (/\/public\/print/.test(location.pathname)) {
    window.shareState.isPublicPrint = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/print\/(\w{24})/) || '')[1];
  }

  if (/\/public\/query/.test(location.pathname)) {
    window.shareState.isPublicQuery = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/query\/(\w{24})/) || '')[1];
  }

  if (/\/public\/form/.test(location.pathname)) {
    window.shareState.isPublicForm = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/form\/(\w{32})/) || '')[1];
  }

  if (/\/worksheet\/form\/preview/.test(location.pathname)) {
    window.shareState.isPublicFormPreview = true;
  }

  if (/\/public\/view/.test(location.pathname)) {
    window.shareState.isPublicView = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/view\/(\w{24})/) || '')[1];
  }

  if (/\/public\/record/.test(location.pathname)) {
    window.shareState.isPublicRecord = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/record\/(\w{24})/) || '')[1];
  }

  if (/\/public\/workflow/.test(location.pathname)) {
    window.shareState.isPublicWorkflowRecord = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/workflow\/(\w{24})/) || '')[1];
  }

  if (/\/public\/page/.test(location.pathname)) {
    window.shareState.isPublicPage = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/page\/(\w{24})/) || '')[1];
  }

  if (/\/public\/chart/.test(location.pathname)) {
    window.shareState.isPublicChart = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/chart\/(\w{24})/) || '')[1];
  }

  if (/\/public\/chatbot/.test(location.pathname)) {
    window.shareState.isPublicChatbot = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/chatbot\/(\w{24})/) || '')[1];
  }

  if (/\/public\/apidoc/.test(location.pathname)) {
    window.shareState.isPublicApidoc = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/apidoc\/(\w{24})/) || '')[1];
  }
};

const isPublicMingoPlan = () => /\/public\/mingo\/plan(?:\/|$)/i.test(location.pathname);

// 官网免登录跳转承接页路由（PC + 移动端 mingo 创建应用）
const isMingoCreateAppRoute = () => {
  const pathname = getPathWithoutSubPath(location.pathname);
  const params = new URLSearchParams(location.search || '');
  const isMarkedMingoChat =
    /\/mingo\/chat\/[^/]+(?:\/|$)/i.test(pathname) && (params.get('anon') === '1' || params.get('entry') === '1');

  return /\/mobile\/mingo\/create-app(?:\/|$)/i.test(pathname) || isMarkedMingoChat;
};

const clearLocalStorage = () => {
  try {
    Object.keys(localStorage)
      .map(key => ({ key, size: Math.floor(new Blob([localStorage[key]]).size / 1024) }))
      .filter(item => item.size > 200 || item.key.startsWith('_AMap_'))
      .forEach(item => {
        localStorage.removeItem(item.key);
      });
  } catch (err) {
    console.log(err);
  }
};

// 格式化url末尾的斜杠
const normalizeUrls = (obj: Record<string, unknown> = {}): Record<string, unknown> => {
  for (const key in obj) {
    const value = obj[key];

    // AppFileServer、WebUrl、PlatformUrl 不处理
    // AjaxApiUrl 应用库引用的library中没有斜杠，所以不处理
    if (['AppFileServer', 'WebUrl', 'PlatformUrl', 'AccountWebUrl', 'AjaxApiUrl'].includes(key)) {
      continue;
    }

    // 是字符串、以http或https开头、斜杠结尾
    if (typeof value === 'string' && /^https?:\/\/.*?\/$/i.test(value)) {
      obj[key] = value.trim().replace(/\/$/, '');
    }
  }

  return obj;
};

const getGlobalMeta = ({
  allowNotLogin,
  requestParams,
  sync = false,
  skipLanguageReload = false,
}: GlobalMetaRequest = {}) => {
  // 处理location.href方法异步的问题
  window.isWaiting = false;

  // 处理各类分享id
  parseShareId();

  // 清除 AMap 和 体积大于200k的 localStorage
  clearLocalStorage();

  const defaultGlobal = window.md ? _.cloneDeep(metadataRecord(window.md.global)) : {};
  const urlObj = new URL(location.href);
  const args = { ...(requestParams || {}), lang: getCurrentLangCode() };

  if (/^#publicapp/.test(urlObj.hash)) {
    window.isPublicApp = true;
    window.publicAppAuthorization = urlObj.hash.slice(10).replace('#isPrivateBuild', '');
  }

  args.lang = getCurrentLangCode();

  // 获取global数据
  /**
   * 拿到 meta 之后的全部处理。抽出来只是为了让取数那一步能异步。
   * 里面的 return 原本是从 getGlobalMeta 返回，现在是从 finish 返回 —— 语义一样，
   * 都是「到此为止，后面的处理不做了」。
   */
  const finish = (response: unknown) => {
    const data = decodeBootstrapReply(response);
    window.config = data.config || {};
    const formatUrlEnum: Array<'Config' | 'FileStoreConfig'> = ['Config', 'FileStoreConfig'];
    const globalData = _.merge(defaultGlobal, data['md.global']);
    const formatGlobalData = {
      ...globalData,
      ...formatUrlEnum.reduce<Record<string, Record<string, unknown>>>((acc, key) => {
        const config = globalData[key];
        acc[key] = normalizeUrls(config === undefined ? {} : metadataRecord(config));
        return acc;
      }, {}),
    };
    const metadata = decodeBootstrapMetadata(formatGlobalData);
    window.md.global = formatGlobalData;

    window.platformENV.isOverseas = /^nocoly/.test(metadata.Config.ProductCode);
    window.platformENV.isLocal = /(server|server-platform)$/.test(metadata.Config.ProductCode);
    window.platformENV.isPlatform = /(saas|platform)$/.test(metadata.Config.ProductCode);
    window.platformENV.isHap = !window.platformENV.isOverseas && !window.platformENV.isLocal;

    // 海外用户默认语言为英文，默认国家为香港
    if (window.platformENV.isOverseas) {
      metadata.Config.DefaultLang = 'en';
      metadata.Config.DefaultConfig = metadata.Config.DefaultConfig || {};
      metadata.Config.DefaultConfig.initialCountry = 'hk';
      metadata.Config.DefaultConfig.preferredCountries = ['hk'];
    }

    const lang = getCurrentLang();

    // 设置默认语言
    if (!lang) {
      const sysDefaultLang = window.getDefaultLangKey();

      // SSO 回调由调用方跳转目标页，使语言生效，避免刷新后重复登录。（上游 7.4.5）
      if (skipLanguageReload) {
        setCookie('i18n_langtag', sysDefaultLang);
        return undefined;
      }

      window.isWaiting = true;
      if (
        (location.pathname.includes('/public/') && !isPublicMingoPlan()) ||
        location.pathname.includes('/recordfileupload')
      ) {
        const url = new URL(location.href);
        url.searchParams.set('sys_lang', sysDefaultLang);
        // 7.5.3（upstream entries/preall.js）: 语言初始化替换中转地址，避免返回后再次补语言并跳回当前页面。
        location.replace(pathCompletion(`${url.pathname}${url.search}`));
      } else {
        setCookie('i18n_langtag', sysDefaultLang);
        window.location.reload();
      }

      return undefined;
    }

    // 设置日期库语言。moment 和 dayjs 的 locale id 完全一致，所以共用一个取值。
    //
    // 【为什么 dayjs 也要设，而且语言包必须在文件顶部显式 import】
    // dayjs 的语言包【不会】随 antd 的 locale 一起生效：antd 的 zh_CN 只管
    //「今天」「YYYY年」这些它自己的文案，月份缩写和星期缩写取自底层日期库的
    // localeData（generateConfig 的 getShortMonths / getShortWeekDays）。
    // 语言包没 import 进来时 dayjs【静默】退回 en，日历头会是「2026年 Sep」、
    // 星期是 Su Mo Tu —— 中英混杂，且不报任何错。
    //
    // moment 这边的语言包由 webpack 的 MomentLocalesPlugin 保留（localesToKeep），
    // dayjs 没有对应机制，只能静态 import（各 1~2KB；动态 import 会和首屏渲染抢时序）。
    // 两边保留的语言集保持一致。
    //
    // 注：ming-ui 的 MdAnt* 系列已改用 moment 底层（见 ming-ui/components/mdAntPickers.ts），
    // 不依赖 dayjs 这一支；但仍有一批文件直接 `import { DatePicker } from 'antd'`，
    // 用的是 antd 默认的 dayjs 版本，对它们这行是实打实生效的。
    const dateLocale = _.includes(['en', 'ja', 'th', 'ms'], lang) ? lang : lang === 'zh-Hant' ? 'zh-tw' : 'zh-cn';

    moment.locale(dateLocale);
    dayjs.locale(dateLocale);

    // 设置语言
    $('body').attr('id', lang);

    if (window.shareState.shareId) {
      initThemeMode();
    }

    // H5系统打印
    const isMobilePrintForm =
      /^\/printForm(?:\/|$)/.test(getPathWithoutSubPath(location.pathname)) && browserIsMobile();

    if (allowNotLogin) window.allowNotLogin = true;

    if (allowNotLogin || window.isPublicApp || (isMobilePrintForm && !metadata.Account.accountId)) return undefined;

    if (!metadata.Account.accountId) {
      navigateToLogin();
      return undefined;
    }

    initThemeMode();

    const identityRedirect = getPortalIdentityRedirect({
      href: location.href,
      account: metadata.Account,
      mainSiteUrl: metadata.Config.WebUrl,
      customSubPath: window.__customSubPath__,
    });
    if (identityRedirect) {
      window.isWaiting = true;
      if (window.isWeiXin) {
        navigateToLogout();
      } else {
        location.href = identityRedirect;
      }

      return undefined;
    }

    // 第一次进入
    if (!metadata.Account.langModified) {
      accountSetting.autoEditAccountLangSetting({ langType: getCurrentLangCode(lang) });

      if (!metadata.Account.isPortal && !urlObj.href.includes('oauth/authorize') && !isMingoCreateAppRoute()) {
        navigateTo('/app/my');
      }
    } else if (
      metadata.Account.lang !== lang &&
      !window.shareState.isPublicFormPreview &&
      !urlObj.hash.includes('i18n_reload') &&
      !localStorage.getItem('i18n_reload')
    ) {
      if (metadata.Account.lang) setCookie('i18n_langtag', metadata.Account.lang);

      if (skipLanguageReload) return undefined;

      if (window.top !== window.self) {
        localStorage.setItem('i18n_reload', 'true');
      } else {
        urlObj.hash = 'i18n_reload';
      }

      window.location.reload();
      window.isWaiting = true;
      return undefined;
    }

    // 设置网络多语言
    const projectLanguageNames = metadata.ProjectLangs || [];
    const currentLangCode = getCurrentLangCode(lang);
    if (projectLanguageNames.length) {
      const projects = metadata.Account.projects || [];
      const projectLangs = projectLanguageNames
        .filter(o => o.langType === currentLangCode)
        .map(o => ({
          projectId: o.projectId,
          companyName: o.data?.[0]?.value || (_.find(projects, v => v.projectId === o.projectId) || {}).companyName,
        }));
      const mergedProjects = _.merge(_.keyBy(projects, 'projectId'), _.keyBy(projectLangs, 'projectId'));

      metadata.Account.projects = _.values(mergedProjects);
    }

    // HAP显示人事
    if (!window.platformENV.isOverseas && !window.platformENV.isLocal) {
      metadata.SysSettings.forbidSuites = (metadata.SysSettings.forbidSuites || '').replace('5', '');
    }

    // 加载云客服
    !metadata.Account.isPortal && window.mdCustomerService && window.mdCustomerService();

    // 设置md_pss_id
    setPssId(getPssId());

    metadata.Account.isPortal && resetPortalUrl();

    redirect(location.pathname);

    /* 【启动时把几个「同步取值」的缓存一次焐热】
       这些取值函数的签名是同步的（调用方在 render 里或算默认值时直接要结果），
       所以它们以前在缓存未命中时发【同步 XHR】—— 主线程同步请求是被废弃的用法。
       改法统一是：签名不动，这里先异步取好填进缓存，真正用到时一定命中。
       返回这个 promise，外面的 Pre 组件会等它完成后才收起 loading。
         · getMyPermissions：20 个调用点，多数在 render 里当条件用
         · getContactInfo：表单默认值要的手机号/邮箱（formUtils 4 处） */
    return Promise.all([
      ...(metadata.Account.projects || []).flatMap(p => (p.projectId ? [prefetchMyPermissions(p.projectId)] : [])),
      prefetchContactInfo(),
    ]);
  };

  // 【只有 4 个 share 页走 sync】它们用 preall({ type: 'function' }) 这个哨兵值，
  // 调完紧接着就 new 出页面对象读 md.global，没法改成异步（见本文件末尾那个分支）。
  // 其余 47 个入口一律走异步：Pre 组件本来就有 loading 态，正好用上，
  // 从此不再有 "Synchronous XMLHttpRequest on the main thread is deprecated"。
  if (sync) {
    finish(global.getGlobalMeta(args, { ajaxOptions: { sync: true } }));
    return Promise.resolve();
  }

  return global.getGlobalMeta(args).then(finish);
};

export interface PreState {
  loading: boolean;
  failed: boolean;
}

const wrapComponent = function <Props extends object>(
  Comp: React.ComponentType<Props>,
  { allowNotLogin, requestParams }: GlobalMetaRequest = {},
) {
  class Pre extends React.Component<Props, PreState> {
    constructor(props: Props) {
      super(props);
      this.state = {
        loading: true,
        failed: false,
      };
    }
    override componentDidMount() {
      // 【等取完再放行】getGlobalMeta 以前是同步 XHR，所以下面这句 setState 紧跟着写也没事；
      // 现在改成异步，正好用上这个组件本来就有的 loading 态 —— 期间显示 <LoadDiv>，
      // 被包的 Comp 在 md.global 填好之前不会渲染。
      const fail = () => this.setState({ loading: false, failed: true });
      try {
        getGlobalMeta({ allowNotLogin, requestParams }).then(() => this.setState({ loading: false }), fail);
      } catch {
        fail();
      }
    }

    override render() {
      const { loading, failed } = this.state;

      if (window.isDingTalk) {
        document.title = _l('应用');
      }

      return (
        <StyleSheetManager shouldForwardProp={shouldForwardProp}>
          {failed ? (
            <div className="pre" role="alert">
              <p>{_l('页面加载失败，请刷新后重试')}</p>
              <button type="button" onClick={() => window.location.reload()}>
                {_l('刷新')}
              </button>
            </div>
          ) : loading || window.isWaiting ? (
            <LoadDiv size="big" className="pre" />
          ) : (
            <AntdConfigProvider>
              <Comp {...this.props} />
            </AntdConfigProvider>
          )}
        </StyleSheetManager>
      );
    }
  }

  return Pre;
};

interface FunctionSentinel {
  type: 'function';
}
function isFunctionSentinel(value: object): value is FunctionSentinel {
  return 'type' in value && value.type === 'function';
}
export default function preall(Comp: FunctionSentinel, options?: GlobalMetaRequest): undefined;
export default function preall<Props extends object>(
  Comp: React.ComponentType<Props>,
  options?: GlobalMetaRequest,
): React.ComponentClass<Props, PreState>;
export default function preall<Props extends object>(
  Comp: React.ComponentType<Props> | FunctionSentinel,
  { allowNotLogin, requestParams, skipLanguageReload = false }: GlobalMetaRequest = {},
): React.ComponentClass<Props, PreState> | undefined {
  if (isFunctionSentinel(Comp)) {
    // 【这条分支只能同步】4 个 share 页用 preall({ type: 'function' }) 当哨兵，
    // 调完紧接着就 new 出页面对象去读 md.global（见 kc/folderShare、kc/shareMobile、
    // Statistics/PublicShare、Chatbot/PublicShare），改异步要连它们一起动。
    // 这 4 个页面需要真实分享链接才能验证，单独一批做。
    getGlobalMeta({ allowNotLogin, requestParams, sync: true, skipLanguageReload });
    // 哨兵用法：调用方不要返回值（它们拿到的一直是 undefined）
    return undefined;
  }
  return wrapComponent(Comp, { allowNotLogin, requestParams });
}

if (location.href.indexOf('?debug') > -1) {
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/vconsole/dist/vconsole.min.js';
  document.head.appendChild(script);
  script.onload = () => {
    new VConsole();
  };
}
