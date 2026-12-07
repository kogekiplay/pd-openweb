import { useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, ScrollView, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import privateSource from 'src/api/privateSource';
import { hasPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import { navigateTo } from 'src/router/navigateTo';
import { emitter, pathCompletion } from 'src/utils/common';
import { getRgbaByColor } from 'src/utils/controlCommon';
import { getCurrentProject } from 'src/utils/project';
import PopupLinks from './components/PopupLinks';
import ThirdApp from './components/ThirdApp';

const NATIVE_APP_ITEM = [
  { id: 'feed', icon: 'dynamic-empty', text: _l('动态'), color: 'var(--color-post)', href: '/feed', key: 1 },
  { id: 'task', icon: 'task_basic_application', text: _l('任务'), color: 'var(--color-task)', href: '/apps/task', key: 2 },
  { id: 'calendar', icon: 'sidebar_calendar', text: _l('日程'), color: 'var(--color-calendar)', href: '/apps/calendar/home', key: 3 },
  { id: 'knowledge', icon: 'sidebar_knowledge', text: _l('文件'), color: 'var(--color-file)', href: '/apps/kc/my', key: 4 },
  { id: 'hr', icon: 'hr_home', text: _l('人事'), color: 'var(--color-hr)', href: '/hr', key: 5, openInNew: true },
];

const NATIVE_INTERAGION_ITEM = [
  {
    id: 'api',
    icon: 'connect',
    color: 'var(--color-mingo)',
    text: _l('API集成'),
    href: '/integration/connect',
    key: 1,
  },
  {
    id: 'datapipeline',
    icon: 'a-Data_integration1',
    color: 'var(--color-cyan)',
    text: _l('数据集成'),
    href: '/integration/dataConnect',
    key: 2,
  },
];

const Con = styled.div`
  overflow: hidden;
  background-color: ${({ themeBgColor }) => themeBgColor};
  transition: width 0.2s;
  width: 68px;
  position: relative;
  .sideNavMask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  &.isExpanded {
    width: 180px;
    .moduleEntry,
    .resourceEntry:not(.expandBtn) {
      flex-direction: row;
      justify-content: start;
      padding: 0 var(--space-3);
      height: 40px;
      min-height: 40px;
      .name {
        display: none;
      }
      .fullName {
        display: flex;
        align-items: center;
      }
    }
    .resourceEntry:not(.expandBtn) {
      width: 156px;
    }
    .expandBtn {
      margin-right: var(--space-1);
    }
  }
`;
const Content = styled.div`
  padding: var(--space-4) var(--space-2);
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 100%;
`;

const BaseEntry = styled.a`
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-lg);
  .fullName {
    display: none;
    margin-left: var(--space-2);
    font-size: var(--font-md);
  }
  &:hover {
    color: inherit;
    background: var(--color-background-primary);
  }
`;

const ModuleEntries = styled.div``;

const ModuleEntry = styled(BaseEntry)`
  margin: var(--space-2) 0;
  min-height: 48px;
  padding: var(--space-1);
  box-sizing: border-box;
  position: relative;
  .entryIcon {
    font-size: var(--font-3xl);
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }
  .name {
    font-size: var(--font-xs);
    color: var(--color-text-primary);
    opacity: 0.8;
    width: 100%;
    line-height: 18px;
    text-align: center;
    white-space: normal;
    word-break: break-word;
  }
  .fullName {
    font-size: var(--font-md);
    color: var(--color-text-primary);
  }
  &.isExpanded {
    width: 164px;
  }
  &.active {
    /* 【文字用深一档，图标仍用主题色】主题色压在 10% 同色浅底上，粉色只有 3.40，
       12px 要 4.5。图标走 WCAG 非文本那一套（3:1），不必跟着变深。 */
    .fullName,
    .name {
      color: var(--color-primary-text);
    }
    .entryIcon {
      color: ${({ themeColor }) => themeColor};
    }
    background: ${({ activeColor }) => activeColor};
  }
`;

const Spacer = styled.div`
  flex: 1;
`;
const ResourceEntries = styled.div``;
const ResourceEntry = styled(BaseEntry)`
  margin: 6px auto 0;
  width: 40px;
  height: 40px;
  .entryIcon {
    font-size: var(--font-2xl);
  }
`;

const DashboardEntry = styled.div`
  position: relative;
  .count {
    cursor: pointer;
    color: var(--color-white);
    position: absolute;
    right: 0px;
    top: -2px;
    border-radius: var(--radius-pill);
    font-size: var(--font-xs);
    font-weight: bold;
    text-align: center;
    line-height: 20px;
    width: 20px;
    height: 20px;
    /* 徽标底用实心档：白字压 --color-error 只有 3.68，而徽标是 12px 白字、要 4.5；换成 --color-error-solid 后 5.62。
       这一档明暗同值 —— 文字档暗色下是浅粉，当背景用方向正好反了（实测白字只剩 2.15）。 */
    background-color: var(--color-error-solid);
    z-index: 1;
    &.isExpanded {
      right: 12px;
      top: 10px;
    }
    &.outed {
      width: auto;
      padding: 0 var(--space-1);
    }
  }
  .weakCount {
    height: 7px;
    width: 7px;
    border-radius: var(--radius-pill);
    background-color: var(--color-error);
    position: absolute;
    left: 31px;
    top: 5px;
    &.isExpanded {
      left: 82px;
      top: 10px;
    }
  }
`;

const moduleEntries = [
  {
    type: 'dashboard',
    icon: 'home_page',
    name: _l('工作台'),
    href: '/dashboard',
  },
  {
    type: 'app',
    icon: 'widgets',
    name: _l('应用'),
    href: '/app/my',
  },
  {
    type: 'favorite',
    icon: 'star',
    name: _l('收藏'),
    fullName: _l('收藏'),
    href: '/favorite',
  },
  !window.platformENV.isOverseas && !window.platformENV.isLocal
    ? {
        type: 'market',
        icon: 'merchant',
        name: _l('市场'),
        fullName: _l('市场'),
      }
    : {
        type: 'lib',
        icon: 'custom_store',
        name: _l('应用库%01000'),
        fullName: _l('应用库%01012'),
        href: '/app/lib',
      },
  {
    type: 'cooperation',
    icon: 'cooperation',
    name: _l('协作%01001'),
    fullName: _l('协作%01013'),
  },
  {
    type: 'integration',
    icon: 'hub',
    name: _l('集成%01002'),
    fullName: _l('集成%01002'),
  },
  {
    type: 'plugin',
    icon: 'extension_black1',
    name: _l('插件'),
    fullName: _l('插件'),
  },
];

type Resource = { color?: string | undefined; iconUrl?: string | undefined; icon?: string | undefined; name?: string | undefined; id?: string | undefined; href?: string | null | undefined };
interface NavProps {
  active?: string | undefined;
  currentProject?: { projectId?: string | undefined; companyName?: string | undefined } | undefined;
  countData?: { waitingDispose?: number | undefined } | undefined;
  dashboardColor?: { themeColor: string; textColor?: string; activeColor?: string } | undefined;
  hasBgImg?: string | boolean | undefined;
  myPermissions?: Parameters<typeof hasPermission>[0];
}

export default function SideNav(props: NavProps) {
  const { active, currentProject = {}, countData, dashboardColor, hasBgImg, myPermissions = [] } = props;
  const [isExpanded, setIsExpanded] = useState(localStorage.getItem('homeNavIsExpanded') === '1');
  const [thirdPartyAppVisible, setThirdPartyAppVisible] = useState<boolean | undefined>();
  const [sourcesList, setSourcesList] = useState<Resource[]>([]);
  // 侧边栏那层淡色底（.sideNavMask）原来是 Dashboard/index.tsx 用 jQuery 刷上去的：
  //   $('.sideNavMask').css('background', color)
  // 但侧边栏是 AppCenter 这一层的常驻组件，工作台 / 应用 / 收藏 / 应用库 / 协作 / 集成 /
  // 插件 七个路由共用同一个实例，只有工作台会挂 Dashboard。于是：
  //   - 直接刷新在「应用库」等页面 → Dashboard 从没挂载过 → 没人刷这个底色 → 侧边栏纯白，
  //     hover / 选中态那点淡色填充在白底上几乎看不见（就是这个 bug 的现象）；
  //   - 先进工作台再点去别的页面 → Dashboard 卸载时还会把 header 的底色清掉。
  // 颜色本来就来自 AppCenter 算好、并且已经传进来的 dashboardColor，侧边栏完全可以自己画。
  // 这里把它收回组件内部，顺带保留对 CHANGE_THEME_MODE 的响应（深色模式透明度不同）。
  const [themeMode, setThemeMode] = useState(window.themeMode);
  const maskBg = dashboardColor!.themeColor
    ? getRgbaByColor(dashboardColor!.themeColor, themeMode === 'dark' ? '0.1' : '0.08')
    : undefined;
  const { projectId } = currentProject;
  const cooperationItems = NATIVE_APP_ITEM.filter(
    item =>
      md.global.SysSettings.forbidSuites.indexOf(String(item.key)) === -1 &&
      (item.id !== 'hr' || _.get(currentProject, 'isHrVisible')),
  );
  const count = countData ? (countData.waitingDispose! > 99 ? '99+' : countData.waitingDispose) : 0;
  const isExternal = _.isEmpty(getCurrentProject(projectId));
  const hasPluginAuth =
    _.get(
      _.find(md.global.Account.projects, item => item.projectId === projectId),
      'allowPlugin',
    ) || hasPermission(myPermissions, [PERMISSION_ENUM.DEVELOP_PLUGIN, PERMISSION_ENUM.MANAGE_PLUGINS]);
  const hasDataIntegrationAuth =
    !_.get(window, 'md.global.SysSettings.hideDataPipeline') &&
    hasPermission(myPermissions, [
      PERMISSION_ENUM.CREATE_SYNC_TASK,
      PERMISSION_ENUM.MANAGE_SYNC_TASKS,
      PERMISSION_ENUM.MANAGE_DATA_SOURCES,
    ]);

  useEffect(() => {
    const onThemeModeChange = (value: typeof themeMode) => setThemeMode(value);
    emitter.addListener('CHANGE_THEME_MODE', onThemeModeChange);
    return () => {
      emitter.removeListener('CHANGE_THEME_MODE', onThemeModeChange);
    };
  }, []);

  useEffect(() => {
    privateSource.getSources({ status: 1 }).then(result => {
      const list = result.map((item: Resource & { eventParams?: { name?: string }; linkParams?: { url?: string } }) => {
        return {
          color: item.color,
          iconUrl: item.iconUrl,
          name: item.eventParams && item.eventParams.name == 'tpapp' ? _l('第三方应用') : item.name,
          id: item.eventParams ? 'thirdPartyApp' : item.id,
          href: item.linkParams ? item.linkParams.url : null,
        };
      });

      setSourcesList(list);
    });
  }, []);

  const renderModuleItem = (entry: (typeof moduleEntries)[number], index: number) => {
    if (isExternal && ['favorite', 'integration', 'plugin'].includes(entry.type)) {
      return '';
    }

    const isEntryActive = active === entry.type;
    const entryIcon = entry.type === 'favorite' ? (isEntryActive ? 'star' : 'star_outline') : entry.icon;

    const content = (
      <ModuleEntry
        key={index}
        themeColor={dashboardColor!.themeColor}
        textColor={dashboardColor!.textColor}
        activeColor={dashboardColor!.activeColor}
        className={cx('moduleEntry', {
          active: isEntryActive,
          libraryEntry: 'lib' === entry.type,
          isExpanded,
        })}
        href={
          'lib' === entry.type
            ? projectId === 'external'
              ? entry.href
              : pathCompletion(`${entry.href}?projectId=${projectId}`, { hasDomain: false })
            : pathCompletion(entry.href, { hasDomain: false })
        }
        onClick={
          !entry.href
            ? () => {
                if (entry.type === 'integration') {
                  const type = localStorage.getItem('integrationUrl');
                  navigateTo('/integration/' + (type || ''));
                } else if (entry.type === 'plugin') {
                  const type = localStorage.getItem('pluginUrl');
                  navigateTo('/plugin/' + (type || ''));
                } else if (entry.type === 'market') {
                  window.open(`${md.global.Config.MarketUrl}/apps`);
                }
              }
            : _.noop
        }
      >
        <Icon icon={entryIcon} className="entryIcon" />
        <span className="name">{entry.name}</span>
        <span className="fullName ellipsis">{entry.fullName || entry.name}</span>
      </ModuleEntry>
    );

    switch (entry.type) {
      case 'dashboard':
        return (
          <DashboardEntry isExpanded={isExpanded} key={index}>
            {content}
            {!!count && <span className={cx('count', { isExpanded, outed: String(count) === '99+' })}>{count}</span>}
            {!count && !!_.get(countData, 'waitingExamine') && (
              <span className={cx('weakCount', { isExpanded })}></span>
            )}
          </DashboardEntry>
        );
      case 'cooperation':
        return (
          <Trigger
            key={index}
            action={['hover']}
            popupAlign={{
              points: ['tl', 'tr'],
              offset: [12, -4],
            }}
            popup={
              <PopupLinks
                items={NATIVE_APP_ITEM.filter(
                  item =>
                    md.global.SysSettings.forbidSuites.indexOf(String(item.key)) === -1 &&
                    (item.id !== 'hr' || _.get(currentProject, 'isHrVisible')),
                )}
              />
            }
          >
            {content}
          </Trigger>
        );
      case 'integration':
        return hasDataIntegrationAuth ? (
          <Trigger
            key={index}
            action={['hover']}
            popupAlign={{
              points: ['tl', 'tr'],
              offset: [12, -4],
            }}
            popup={<PopupLinks items={NATIVE_INTERAGION_ITEM} />}
          >
            {content}
          </Trigger>
        ) : (
          content
        );
      default:
        return content;
    }
  };

  const renderResourceItem = (entry: Resource, index: number) => {
    const content = (
      <ResourceEntry
        {...(entry.href ? { target: '_blank' } : {})}
        className="resourceEntry"
        key={index}
        href={entry.href as string | undefined}
        onClick={() => {
          if (!entry.href) {
            if (entry.id === 'thirdPartyApp') {
              setThirdPartyAppVisible(true);
            }
          }
        }}
      >
        {entry.icon && <Icon icon={entry.icon} className="entryIcon" style={{ color: entry.color }} />}
        {entry.iconUrl && <SvgIcon size="18" fill={entry.color} url={entry.iconUrl} />}
        <span className="fullName ellipsis">{entry.name}</span>
      </ResourceEntry>
    );

    switch (true) {
      case !isExpanded && _.includes(['recommend', 'thirdPartyApp', 'integration'], entry.id):
        return (
          <Tooltip key={index} placement="right" title={entry.name}>
            {content}
          </Tooltip>
        );
      default:
        return content;
    }
  };

  return (
    <Con
      className={cx('sideNavWrapper', { isExpanded })}
      themeBgColor={hasBgImg ? 'unset' : 'var(--color-background-primary)'}
    >
      <div className="sideNavMask" style={maskBg ? { background: maskBg } : undefined} />
      <ScrollView className="h100">
        <Content>
          {thirdPartyAppVisible && <ThirdApp onCancel={() => setThirdPartyAppVisible(false)} />}
          <ModuleEntries>
            {(!cooperationItems.length ? moduleEntries.filter(m => m.type !== 'cooperation') : moduleEntries)
              .filter(
                o =>
                  !(o.type === 'cooperation' && !NATIVE_APP_ITEM.length) &&
                  !(o.type === 'lib' && md.global.SysSettings.hideTemplateLibrary) &&
                  !(o.type === 'integration' && md.global.SysSettings.hideIntegration) &&
                  !(o.type === 'plugin' && md.global.SysSettings.hidePlugin),
              )
              .map((entry, index) => {
                if (entry.type === 'plugin' && !hasPluginAuth) {
                  return null;
                }

                return renderModuleItem(entry, index);
              })}
          </ModuleEntries>
          <Spacer />
          <ResourceEntries>
            {sourcesList.map((entry, index) => renderResourceItem(entry, index))}

            <div className="flexRow alignItemsCenter">
              {(window.platformENV.isOverseas || window.platformENV.isLocal) && isExpanded && (
                <div className="flex mTop6 Font12 textTertiary" style={{ marginLeft: 44 }}>
                  {'v' + md.global.Config.Version}
                </div>
              )}

              <Tooltip placement="right" title={isExpanded ? _l('收起导航') : _l('展开导航')}>
                <ResourceEntry
                  className="resourceEntry expandBtn"
                  onClick={() => {
                    setIsExpanded(!isExpanded);
                    safeLocalStorageSetItem('homeNavIsExpanded', !isExpanded ? '1' : '');
                  }}
                >
                  <span className="fullName Font12 textSecondary flex" style={{ marginLeft: '25px' }}>
                    {'v' + md.global.Config.Version}
                  </span>
                  <Icon icon={isExpanded ? 'menu_left' : 'menu_right'} className="entryIcon textSecondary" />
                </ResourceEntry>
              </Tooltip>
            </div>
          </ResourceEntries>
        </Content>
      </ScrollView>
    </Con>
  );
}
