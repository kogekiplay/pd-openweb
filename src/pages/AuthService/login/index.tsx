import { useEffect } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import { initIntlTelInput } from 'ming-ui/components/PhoneNumberInput/util';
import appManagementController from 'src/api/appManagement';
import loginController from 'src/api/login';
import privateSysSetting from 'src/api/privateSysSetting';
import projectApi from 'src/api/project';
import ChangeLang from 'src/components/ChangeLang';
import Footer from 'src/pages/AuthService/components/Footer.jsx';
import 'src/pages/AuthService/components/form.less';
import { getRequest } from 'src/utils/sso';
import WrapBg from '../components/Bg';
import Header from '../components/Header';
import { WrapCom } from '../style';
import { isTel, loginSuccessRedirect } from '../util';
import { IntegrationAccountType } from './config';
import Container from './Container';
import { loginCallback, ssoLogin } from './util';

type CachedLogin = {
  accountId?: string;
  encryptPassword?: string;
  account?: string;
  projectId?: string;
  loginType?: number;
  time?: string;
  ua?: string;
};

export default function Login() {
  const request = getRequest();
  const accountWebUrl = _.get(window, 'md.global.Config.AccountUrl');
  const shouldCreatePlatformAdmin = _.get(window, 'md.global.SysSettings.initialized') === false && !!accountWebUrl;
  const integrationProjectId = request.projectId || request.projectid;
  const appscheme = request.appscheme || '';
  const isEntraAppLogin =
    appscheme &&
    String(request.projectIntergrationType || request.projectintergrationtype) ===
      String(IntegrationAccountType.microsoftEntra) &&
    integrationProjectId;

  const initialState = {
    modeType: 1, // 1:手机号邮箱 2:用户名登录 其他:不使用账户登录方式
    verifyType: request.loginModeType === 'verify' ? 'verifyCode' : 'password', //验证方式 'passWord' 密码 'verifyCode' 验证码
    step: '', //verifyCode 验证码 默认账户
    isNetwork: location.href.indexOf('network') >= 0 || window.platformENV.isOverseas || window.platformENV.isLocal,
    hideOther:
      window.isMiniProgram || // 小程序隐藏第三方登录入口
      !!request.unionId || //第三方
      request.loginMode === 'systemLogin' || //  指定进到平台登陆,隐藏其他登陆方式
      window.isMingDaoApp, //  移动端app登录,隐藏其他登陆方式
    checkingAuth: shouldCreatePlatformAdmin || !isEntraAppLogin,
    loading: true,
    warnList: [], //报错信息
    openLDAP: false, //是否开启LDAP
    isOpenSystemLogin: true, //是否允许平台登录
    intergrationScanEnabled: false as boolean | undefined, //开启企业微信扫码登录
    linkInvite: '',
    companyName: '' as string | undefined,
    title: _l('登录'),
    loadProjectName: false,
    projectNameLang: '', // 组织简称多语言翻译
    verifyResult: '',
    googleSsoSet: undefined, // 海外 / 私有部署下取到的 Google SSO 配置（BtnList 用）
    homeImage: undefined as string | undefined, // 登录页背景图，取到组织登录配置后才有
    integrationAccountType: undefined as number | undefined, // 只允许集成账号登录时的账号类型

    projectId: request.projectId || request.projectid || '',
    dialCode: '',
    emailOrTel: '', // 邮箱或手机
    verifyCode: '', // 验证码
    password: '', // 8-20位，需包含字母和数字
    fullName: '', // 姓名
    isCheck: false,
    logo: '',
    hasGetLogo: false,
    isDefaultLogo: false,
    state: request.state || '',
    firstSendVerifyCode: false,
    appscheme, //兼容移动端的登录参数
  };
  type LoginState = Omit<typeof initialState, 'projectId' | 'title' | 'logo' | 'isDefaultLogo'> & {
    projectId: string | undefined;
    title: string | undefined;
    logo: string | undefined;
    isDefaultLogo: boolean | undefined;
    lineLoading?: boolean;
  };
  const [state, setState] = useSetState<LoginState>(initialState);

  useEffect(() => {
    let cancelled = false;
    const { projectId, modeType, isNetwork } = state;

    async function onInit() {
      if (shouldCreatePlatformAdmin) {
        location.href = `${accountWebUrl}createPlatformAdmin`;
        return;
      }

      // 兼容移动端 App 的企业单点登录直连。
      if (isEntraAppLogin) {
        setState({
          checkingAuth: false,
          step: 'integrationLogin',
          integrationAccountType: IntegrationAccountType.microsoftEntra,
          projectId: integrationProjectId,
          loading: false,
          appscheme,
        });
        return;
      }

      let isLoggedIn = false;
      try {
        isLoggedIn = await loginController.checkLogin();
      } catch {
        // 会话检测失败时仍可进入登录流程。
      }
      if (cancelled) return;
      if (isLoggedIn) {
        loginSuccessRedirect();
        return;
      }

      ssoLogin(request.ReturnUrl);

      let cachedLogin: CachedLogin = {};
      try {
        cachedLogin = JSON.parse(window.localStorage.getItem('LoginCheckList') || '{}') || {};
      } catch {
        // 忽略损坏的自动登录缓存。
      }
      const { accountId = '', encryptPassword = '', account = '', loginType = 0, time, ua } = cachedLogin;
      const cachedProjectId = cachedLogin.projectId || '';
      const toAutoLogin =
        !(request.unionId || !accountId || !encryptPassword || (loginType === 1 && (!cachedProjectId || !account))) &&
        (!time || Math.ceil((Date.now() - new Date(time).getTime()) / (1000 * 60 * 60 * 24)) <= 14);

      if (toAutoLogin) {
        const param = {
          loginType,
          accountId,
          encryptPassword,
          ...(loginType === 1 ? { account, projectId: cachedProjectId } : {}),
        };
        let data: Awaited<ReturnType<typeof loginController.mDAccountAutoLogin>> | undefined;
        let error: unknown;
        try {
          data = await loginController.mDAccountAutoLogin({ ...param, regFrom: request.s });
        } catch (reason) {
          error = reason;
        }
        if (cancelled) return;
        if (data?.accountResult === 1) {
          loginCallback({
            data: { ...data, projectId, modeType, isNetwork },
            onChange: (next: Partial<LoginState>) => {
              if (!cancelled) setState({ ...next, checkingAuth: false });
            },
          });
          return;
        }

        console.log(ua, error ?? data);
      }

      // 进入登录流程，回填上次缓存的账号信息。
      const loginName = window.localStorage.getItem('LoginName');
      const loginLDAPName = window.localStorage.getItem('LoginLDAPName');

      if (loginName || loginLDAPName) {
        let dialCode = '';

        if (loginName && isTel(loginName)) {
          const iti = initIntlTelInput();
          dialCode = `+${iti.getSelectedCountryData().dialCode}`;
        }

        setState({ emailOrTel: loginName || '', fullName: loginLDAPName || '', dialCode });
      }

      setState({ checkingAuth: false, loading: isNetwork });
      if (isNetwork) getProjectBaseInfo();
    }

    // 获取登录页面相关配置信息。
    function getProjectBaseInfo() {
      projectApi
        .getProjectSubDomainInfo({ host: location.host, projectId: integrationProjectId || '' })
        .then(async (res: Partial<HapApi.MD.Web.Ajax.ResultModel.Project.ProjectSubDomainModel> = {}) => {
          if (cancelled) return;
          if (request.loginMode === 'systemLogin') {
            res.openLDAP = false;
            res.isOpenSystemLogin = true;
          }

          let googleSsoSet;
          if ((window.platformENV.isOverseas || window.platformENV.isLocal) && !request.projectId) {
            googleSsoSet = await privateSysSetting.getSsonSettingsFroLogin({});
          }
          if (cancelled) return;

          setState({
            ...res,
            googleSsoSet,
            modeType: res.openLDAP ? 2 : 1, // 1:手机号邮箱 2:用户名登录
            linkInvite: res.projectId ? `/linkInvite?projectId=${res.projectId}` : '',
            title: res.companyName,
            homeImage: res.homeImage,
            logo: res.logo,
            isDefaultLogo: res.isDefaultLogo,
            hasGetLogo: true,
          });
          // 只允许企业单点登录。
          if (res.entraOnlyLogin) {
            setState({
              step: 'integrationLogin',
              integrationAccountType: res.projectIntergrationType || IntegrationAccountType.microsoftEntra,
              projectId: res.projectId,
            });
          }

          if (res.projectId) {
            getProjectLang(res.projectId);
          } else {
            setState({ loading: false });
          }
        })
        .catch(() => {
          if (!cancelled) setState({ loading: false });
        });
    }

    // 网络名称多语言。
    function getProjectLang(projectId: string) {
      appManagementController
        .getProjectLang({ projectId })
        .then(res => {
          if (cancelled) return;
          setState({
            loading: false,
            projectNameLang: _.get(
              _.find(res, o => o.langType === getCurrentLangCode()),
              'data[0].value',
            ),
          });
        })
        .catch(() => {
          if (!cancelled) setState({ loading: false });
        });
    }

    void onInit();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.checkingAuth) {
    return <LoadDiv size="big" className="pre" />;
  }

  return (
    <WrapCom>
      <DocumentTitle {...(state.title === undefined ? {} : { title: state.title })} />
      <WrapBg homeImage={state.homeImage} />
      <div className="loginBox">
        <div className="loginContainer">
          <ChangeLang className="authServiceLang" />
          <Header
            lineLoading={state.lineLoading}
            logo={state.logo}
            hasGetLogo={state.hasGetLogo}
            isDefaultLogo={state.isDefaultLogo}
            loading={state.loading}
          />
          <Container {...state} onChange={(next: Partial<LoginState>) => setState(next)} />
        </div>
      </div>
      {_.get(md, 'global.SysSettings.enableFooterInfo') && <Footer />}
    </WrapCom>
  );
}
