import { useContext } from 'react';
import { Popover } from 'antd';
import cx from 'classnames';
import localForage from 'localforage';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import accountSettingApi from 'src/api/accountSetting';
import loginApi from 'src/api/login';
import { UserDrawerThemeExtraContext } from 'src/common/theme/appearancePanelSlot';
import { dialogKeyboardShortcuts } from 'src/pages/chat/components/KeyboardShortcuts';
import MyStatus from 'src/pages/chat/components/MyStatus';
import Avatar from 'src/pages/PageHeader/components/Avatar';
import { navigateTo } from 'src/router/navigateTo';
import { navigateToLogin } from 'src/router/navigateTo';
import { browserIsMobile, getAppFeaturesVisible, pathCompletion } from 'src/utils/common';
import { isSandboxEnvironment } from 'src/utils/domain/app/sandbox';
import { removePssId } from 'src/utils/pssId';
import { PopoverWrap, Wrap } from '../ChatList/Avatar/styled';
import renderHelpPopover from './Help';
import ThemeMode from './ThemeMode';

export interface UserDrawerProps {
  onClose: () => void;
  onChangeSettingDrawerVisible: (visible: boolean, navType: 'toolbar' | 'base' | 'auth' | 'enterprise') => void;
}

const renderLanguagePopover = () => {
  return (
    <PopoverWrap>
      {window.getAllowLangConfig().map(item => (
        <div
          className={cx('itemWrap pointer', {
            active: (getCookie('i18n_langtag') || window.getDefaultLangKey()) === item.key,
          })}
          key={item.key}
          onClick={() => {
            accountSettingApi
              .editAccountSetting({ settingType: '6', settingValue: getCurrentLangCode(item.key).toString() })
              .then(res => {
                if (res) {
                  setCookie('i18n_langtag', item.key);
                  window.location.reload();
                } else {
                  alert(_l('设置失败，请稍后再试'), 2);
                }
              });
          }}
        >
          <span>{item.value}</span>
        </div>
      ))}
    </PopoverWrap>
  );
};

const renderProjectsPopover = (props: Pick<UserDrawerProps, 'onClose'>) => {
  return (
    <PopoverWrap style={{ maxHeight: 600, overflowY: 'auto' }}>
      {_.map(md.global.Account.projects, project => {
        const isFree = project.licenseType === 0; // 免费版
        const isTrial = project.licenseType === 2; // 试用版
        return (
          <div
            className="itemWrap flexRow alignItemsCenter pointer"
            key={project.projectId}
            onClick={() => {
              navigateTo(`/admin/home/${project.projectId}`);
              props.onClose();
            }}
          >
            <div className="flex ellipsis">{project.companyName}</div>
            <div className={cx('Font12 mLeft10 textTertiary Normal', { trial: isTrial, free: isFree })}>
              {isFree ? _l('免费版') : isTrial ? _l('试用') : _.get(project, 'version.name')}
            </div>
          </div>
        );
      })}
    </PopoverWrap>
  );
};

const CLASSIC_UI_COOKIE_RE = /(?:^|;\s*)pd_classic_ui=1(?:\s*;|$)/;

const canRestoreModernUi = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.isMingDaoApp || browserIsMobile()) return false;
  try {
    if (CLASSIC_UI_COOKIE_RE.test(document.cookie || '')) return true;
  } catch {
    // 忽略 Cookie 访问受限场景
  }
  try {
    const search = window.location.search || '';
    if (search && typeof URLSearchParams === 'function') {
      const q = search.startsWith('?') ? search.slice(1) : search;
      if (new URLSearchParams(q).get('pd_modern') === '0') return true;
    }
  } catch {
    // 忽略异常查询串
  }
  return false;
};

const restoreModernUi = () => {
  try {
    document.cookie = 'pd_classic_ui=; path=/; max-age=0; SameSite=Lax';
  } catch {
    // 忽略 Cookie 访问受限场景
  }
  try {
    const currentHref = window.location.href;
    const url = new URL(currentHref);
    if (url.searchParams.get('pd_modern') === '0') {
      url.searchParams.delete('pd_modern');
    }
    const nextHref = url.toString();
    if (nextHref && nextHref !== currentHref) {
      window.location.replace(nextHref);
    } else {
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
};

const logout = () => {
  window.currentLeave = true;
  loginApi.loginOut().then(data => {
    if (data) {
      localForage.clear();
      removePssId();
      window.localStorage.removeItem('LoginCheckList'); // accountId 和 encryptPassword 清理掉
      navigateToLogin({ needReturnUrl: false, redirectUrl: _.isObject(data) ? data.redirectUrl : undefined });
    }
  });
};

export default (props: UserDrawerProps) => {
  const { onClose, onChangeSettingDrawerVisible } = props;
  const renderThemeExtra = useContext(UserDrawerThemeExtraContext);

  const { Account } = md.global;
  const projectLength = Account.projects.length;
  const { isLocal, isOverseas, isPlatform } = window.platformENV;
  const { ss } = getAppFeaturesVisible();

  return (
    <Wrap className="flexColumn h100">
      <div className="header flexColumn pBottom20">
        <div className="flexRow alignItemsCenter justifyContentRight horizontalPadding mTop20">
          <Icon icon="close" className="Font20 pointer textSecondary" onClick={() => onClose()} />
        </div>
        <div className="flexColumn alignItemsCenter">
          <Avatar
            src={Account.avatar}
            size={72}
            onClick={() => {
              window.open(pathCompletion('/personal?type=information'));
              onClose();
            }}
          />
          <div className="Font18 bold mTop12">{Account.fullname}</div>
          <div className="Font14 mTop8">{Account.mobilePhone || Account.email}</div>
          <div
            className="colorPrimary Font14 mTop10 pointer bold myAccount"
            onClick={() => {
              if (md.global.Account.isSSO || window.isDingTalk) {
                location.href = pathCompletion('/personal?type=information');
              } else {
                window.open(pathCompletion('/personal?type=information'));
              }

              onClose();
            }}
          >
            {_l('管理我的账户')}
          </div>
          <MyStatus />
        </div>
      </div>
      <div className="content flex">
        <div className="divider" />
        {projectLength ? (
          projectLength === 1 ? (
            <div
              className="flexRow alignItemsCenter pointer itemWrap mTop10"
              onClick={() => {
                navigateTo(`/admin/home/${Account.projects[0].projectId}`);
                onClose();
              }}
            >
              <Icon className="textTertiary Font22" icon="business" />
              <div className="flex mLeft15">{_l('组织管理')}</div>
            </div>
          ) : (
            <Popover
              title={null}
              placement="leftTop"
              classNames={{ root: "userConfigPopover" }}
              styles={{ root: { padding: 0 } }}
              content={renderProjectsPopover(props)}
              getPopupContainer={() => document.querySelector('.userDrawerWrap')}
            >
              <div className="flexRow alignItemsCenter pointer itemWrap mTop10">
                <Icon className="textTertiary Font22" icon="business" />
                <div className="flex mLeft15">{_l('组织管理')}</div>
                <Icon className="textTertiary Font12" icon="arrow-right" />
              </div>
            </Popover>
          )
        ) : null}
        {!isSandboxEnvironment() && (
          <div
            className="flexRow alignItemsCenter pointer itemWrap"
            onClick={() => {
              onChangeSettingDrawerVisible(true, 'enterprise');
              onClose();
            }}
          >
            <Icon className="textTertiary Font22" icon="business" />
            <div className="flex mLeft15">{_l('我的组织')}</div>
          </div>
        )}
        <div
          className="flexRow alignItemsCenter pointer itemWrap"
          onClick={() => {
            onChangeSettingDrawerVisible(true, 'auth');
            onClose();
          }}
        >
          <Icon className="textTertiary Font22" icon="key1" />
          <div className="flex mLeft15">{_l('授权与访问')}</div>
        </div>
        <Popover
          title={null}
          placement="leftTop"
          classNames={{ root: "userConfigPopover" }}
          styles={{ root: { padding: 0 } }}
          content={renderLanguagePopover()}
        >
          <div className="flexRow alignItemsCenter pointer itemWrap">
            <Icon className="textTertiary Font22" icon="language" />
            <div className="flex mLeft15">{_l('语言')}</div>
            <Icon className="textTertiary Font12" icon="arrow-right" />
          </div>
        </Popover>
        {!renderThemeExtra && window.themeModeVisible && (
          <div className="flexRow alignItemsCenter pointer itemWrap notHover Relative">
            <Icon className="textTertiary Font22" icon="dark-mode" />
            <div className="flex mLeft15">{_l('主题')}</div>
            <ThemeMode />
          </div>
        )}
        {renderThemeExtra ? (
          renderThemeExtra({ onClose })
        ) : canRestoreModernUi() ? (
          <div
            role="button"
            tabIndex={0}
            className="flexRow alignItemsCenter pointer itemWrap"
            onClick={() => {
              onClose();
              restoreModernUi();
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClose();
                restoreModernUi();
              }
            }}
          >
            <Icon className="textTertiary Font22" icon="refresh" />
            <div className="flex mLeft15">{_l('切换新版界面')}</div>
          </div>
        ) : null}
        <div
          className="flexRow alignItemsCenter pointer itemWrap"
          onClick={() => {
            onChangeSettingDrawerVisible(true, 'toolbar');
            onClose();
          }}
        >
          <Icon className="textTertiary Font22" icon="sidebar" />
          <div className="flex mLeft15">{_l('右侧栏')}</div>
        </div>
        <div
          className="flexRow alignItemsCenter pointer itemWrap"
          onClick={() => {
            onChangeSettingDrawerVisible(true, 'base');
            onClose();
          }}
        >
          <Icon className="textTertiary Font22" icon="settings" />
          <div className="flex mLeft15">{_l('更多')}</div>
        </div>
        <div className="divider mTop10 mBottom10" />
        {ss &&
          !md.global.SysSettings.hideHelpTip &&
          (isPlatform && !isLocal ? (
            <Popover
              title={null}
              placement="leftTop"
              classNames={{ root: "userConfigPopover" }}
              styles={{ root: { padding: 0 } }}
              content={renderHelpPopover(props)}
            >
              <div className="flexRow alignItemsCenter pointer itemWrap">
                <Icon className="textTertiary Font22" icon="help" />
                <div className="flex mLeft15">{_l('帮助')}</div>
                <Icon className="Gray_9e Font12" icon="arrow-right" />
              </div>
            </Popover>
          ) : (
            <div
              className="flexRow alignItemsCenter pointer itemWrap"
              onClick={() => {
                const url =
                  md.global.Config.HelpUrl || (isOverseas ? 'https://help.nocoly.com' : 'https://help.mingdao.com');

                if (window.isMingDaoApp) {
                  location.href = url;
                } else {
                  window.open(url);
                }
              }}
            >
              <Icon className="textTertiary Font22" icon="help" />
              <div className="flex mLeft15">{_l('帮助')}</div>
            </div>
          ))}
        <div className="flexRow alignItemsCenter pointer itemWrap" onClick={() => dialogKeyboardShortcuts()}>
          <Icon className="textTertiary Font22" icon="keyboard" />
          <div className="flex mLeft15">{_l('快捷键')}</div>
          <Tooltip title={_l('快捷键')} placement="bottom">
            <div className="textSecondary shortcutKey">K</div>
          </Tooltip>
        </div>
        {!md.global.SysSettings.hideDownloadApp && (
          <div
            className="flexRow alignItemsCenter pointer itemWrap"
            onClick={() => {
              window.open(pathCompletion('/appInstallSetting'));
            }}
          >
            <Icon className="textTertiary Font18" icon="phonelink" />
            <div className="flex mLeft15">{_l('下载客户端')}</div>
          </div>
        )}
        {((md.global.Config.HDPUrl && md.global.Config.EnableHDP) || md.global.Account.superAdmin) && (
          <div className="divider mTop10 mBottom10" />
        )}
        {md.global.Config.HDPUrl && md.global.Config.EnableHDP && (
          <div
            className="flexRow alignItemsCenter pointer itemWrap"
            onClick={() => {
              window.open(md.global.Config.HDPUrl);
              onClose();
            }}
          >
            <Icon className="textTertiary Font22" icon="hdp" />
            <div className="flex mLeft15">{_l('HDP 超级数据平台')}</div>
          </div>
        )}
        {md.global.Account.superAdmin && (
          <div
            className="flexRow alignItemsCenter pointer itemWrap"
            onClick={() => {
              window.open(md.global.Config.PlatformUrl);
            }}
          >
            <Icon className="textTertiary Font22" icon="platform_admin" />
            <div className="flex mLeft15">{_l('平台管理')}</div>
          </div>
        )}
      </div>
      <div className="footer flexRow alignItemsCenter justifyContentCenter">
        <div className="flexRow alignItemsCenter pointer textSecondary logout" onClick={logout}>
          <Icon icon="logout" className="Font18" />
          <div className="mLeft2">{_l('安全退出')}</div>
        </div>
      </div>
    </Wrap>
  );
};
