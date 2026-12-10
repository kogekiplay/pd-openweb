import { Component, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { shallowEqual } from 'react-redux';
import { generatePath, matchPath } from 'react-router';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, MdLink, UpgradeIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { navigateTo } from 'src/router/navigateTo';
import { getPathWithoutSubPath } from 'src/utils/common';
import { VersionProductType } from 'src/utils/enum';
import { getCurrentProject, getFeatureStatus } from 'src/utils/project';
import withRouter from '../../../router/withRouter';
import { getProjectIdFromPath } from '../config';
import './index.less';

const ADMIN_SUBLIST_TRANSITION_MS = 200;

export const stripIconPrefix = (icon?: string): string => (icon ? icon.replace(/^icon-/, '') : '');

export interface AdminSubListElementLike {
  style: {
    height: string;
    transitionProperty: string;
    transitionDuration: string;
  };
  scrollHeight: number;
  offsetHeight: number;
  getBoundingClientRect(): { height: number };
}

export function shouldReduceAdminMenuMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-pd-motion') === 'reduced') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

function settleAdminSubListHeight(element: AdminSubListElementLike, expanded: boolean): void {
  element.style.height = expanded ? 'auto' : '0px';
  element.style.transitionDuration = '';
}

export function animateAdminSubListHeight(
  element: AdminSubListElementLike,
  expanded: boolean,
  reducedMotion: boolean = shouldReduceAdminMenuMotion(),
): (() => void) | undefined {
  const { style } = element;

  if (reducedMotion) {
    const previousTransition = style.transitionProperty;
    style.transitionProperty = 'none';
    settleAdminSubListHeight(element, expanded);
    void element.offsetHeight;
    style.transitionProperty = previousTransition;
    return undefined;
  }

  const startHeight = element.getBoundingClientRect().height;
  const previousTransition = style.transitionProperty;
  style.transitionProperty = 'none';

  // 在 0px 高度下读取内容真实 scrollHeight，避免快速连点反向时当前高度撑大测量值
  style.height = '0px';
  const targetHeight = expanded ? element.scrollHeight : 0;

  if (startHeight === targetHeight) {
    settleAdminSubListHeight(element, expanded);
    style.transitionProperty = previousTransition;
    return undefined;
  }

  style.height = `${startHeight}px`;
  // 提交起点高度后再恢复 CSS height 过渡
  void element.offsetHeight;
  style.transitionProperty = previousTransition;
  style.transitionDuration = `${ADMIN_SUBLIST_TRANSITION_MS}ms`;
  style.height = `${targetHeight}px`;

  const timer = setTimeout(() => {
    settleAdminSubListHeight(element, expanded);
  }, ADMIN_SUBLIST_TRANSITION_MS);

  return () => clearTimeout(timer);
}

interface AdminMenuSubListProps {
  expanded: boolean;
  className?: string;
  children?: ReactNode;
}

export function AdminMenuSubList({ expanded, className, children }: AdminMenuSubListProps) {
  const ref = useRef<HTMLUListElement>(null);
  const previous = useRef<{ element: HTMLUListElement; expanded: boolean } | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const last = previous.current;
    if (!element) {
      previous.current = null;
      return undefined;
    }

    previous.current = { element, expanded };
    if (last?.element === element && last.expanded !== expanded) {
      return animateAdminSubListHeight(element, expanded);
    }

    settleAdminSubListHeight(element, expanded);
    return undefined;
  }, [expanded]);

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}

// 路由迁到 v7 后，router.config.ts 里的 path 已经【相对化】了（'home/:projectId'
// 而不是 '/admin/home/:projectId'）—— 因为 v7 的嵌套 Routes 匹配的是父路由
// '/admin/*' 消费之后剩下的那段。而这里是拿它去比【完整 pathname】做菜单高亮，
// 不补回前缀就一条都匹配不上、菜单再也不会高亮。
const toAbsoluteAdminPath = (path: string) => (!path ? '' : path.startsWith('/') ? path : `/admin/${path}`);

/**
 * 【这里必须用 react-router 的 matchPath / generatePath，不能再用 path-to-regexp】
 *
 * router.config.ts 里的 path 现在是 v7 语法，而 v7 的通配段 `/*` 在
 * path-to-regexp 6 里是个孤立的 MODIFIER —— compile('structure/*') 和
 * pathToRegexp('/admin/structure/*') 都会当场抛
 * 「Unexpected MODIFIER at 10, expected END」。
 * 这个异常是在渲染期抛的，被 ErrorBoundary 接住后整个后台变成「程序错误」。
 * 迁移时只把「相对路径要补回 /admin 前缀」这一半改了，漏了「路径语法也换了」这一半。
 *
 * 参数键也跟着变：v4 的路径是 '/admin/structure/(.*)'，projectId 落在
 * path-to-regexp 的无名分组上、键名是下标 '0'；v7 的通配段键名是 '*'。
 */
const isRoutePathMatched = (path: ApiPayload, pathname: ApiPayload) => !!matchPath(toAbsoluteAdminPath(path), getPathWithoutSubPath(pathname));

const buildMenuHref = (pattern: string|string[], projectId: string | undefined) =>
  generatePath(pattern as string, pattern.includes(':projectId') ? { projectId: (projectId ?? null) as string | null } : { '*': (projectId ?? null) as string | null });

let AdminLeftMenu = class AdminLeftMenu extends Component<any, any> {
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      currentCompanyName: '',
      isExtend: this.props['isExtend'],
    };
  }

  override componentDidMount() {
    const {
      location: { pathname },
      menuList,
    } = this.props;
    // 父路由已改成 '/admin/*'，不再提供 projectId 参数，从路径取（同值）
    const projectId = getProjectIdFromPath(pathname);
    const currentProject = getCurrentProject(projectId, true);
    this.setState({
      currentCompanyName: currentProject.companyName,
    });

    const nav = _.find(menuList, item =>
      _.some(item.subMenuList, it => _.some(it.routes, ({ path }) => isRoutePathMatched(path, pathname))),
    );

    if (pathname.indexOf('home') > -1) {
      this.setState({
        userExpand: true,
      });
    }

    if (pathname.indexOf('home') === -1 && !_.isEmpty(nav)) {
      this.setState({
        [`${nav.key}Expand`]: true,
      });
    }
  }

  override componentDidUpdate(prevProps: typeof this.props) {
    if (!shallowEqual(prevProps, this.props)) {
      const {
        location: { pathname },
        menuList,
      } = this.props;
      const nav = _.find(menuList, item =>
        _.some(item.subMenuList, it => _.some(it.routes, ({ path }) => isRoutePathMatched(path, pathname))),
      );

      if (pathname.indexOf('home') === -1 && !_.isEmpty(nav)) {
        this.setState({
          [`${nav.key}Expand`]: true,
        });
      }
    }
  }

  renderLinkItem = ({ icon, name, menuPath, routes, featureId, key, hasBeta = false, featureIds }: { icon?: ApiPayload; name?: ApiPayload; menuPath?: ApiPayload; routes?: ApiPayload; featureId?: ApiPayload; key?: ApiPayload; hasBeta?: ApiPayload; featureIds?: ApiPayload }) => {
    const { subListVisible, isExtend } = this.state;
    const {
      location: { pathname },
    } = this.props;
    // 同上：父路由 '/admin/*' 不再提供 projectId
    const projectId = getProjectIdFromPath(pathname);
    if (
      key === 'billinfo' &&
      (window.platformENV.isLocal || window.platformENV.isOverseas) &&
      !window.platformENV.isPlatform
    )
      return undefined;
    if (
      key === 'weixin' &&
      (window.platformENV.isLocal || window.platformENV.isOverseas) &&
      md.global.SysSettings.hideWeixin
    )
      return undefined;

    if (
      key === 'platformintegration' &&
      (window.platformENV.isLocal || window.platformENV.isOverseas) &&
      md.global.SysSettings.hideWorkWeixin &&
      md.global.SysSettings.hideDingding &&
      md.global.SysSettings.hideWelink &&
      md.global.SysSettings.hideFeishu &&
      md.global.SysSettings.hideLark &&
      md.global.SysSettings.hideMicrosoftEntra
    ) {
      return undefined;
    }

    const isActive = () => _.some(routes, route => isRoutePathMatched(route.path, pathname));

    let routeIndex: number | undefined = undefined;
    let featureType = getFeatureStatus(projectId, featureId);

    if (featureIds) {
      featureIds.forEach((l: ApiPayload, i: number) => {
        let itemFeatureType = getFeatureStatus(projectId, l);

        if (itemFeatureType) {
          routeIndex === undefined && (routeIndex = i);
          featureType = featureType
            ? Math.min(Number(itemFeatureType), Number(featureType)).toString()
            : itemFeatureType;
        }
      });
    }

    const route = routes[routeIndex || 0] || {};
    const path = buildMenuHref(toAbsoluteAdminPath(menuPath || route.path), projectId);
    const isHome = key === 'home';

    const platIntegrationUpgrade = _.every(
      [
        VersionProductType.workwxIntergration,
        VersionProductType.dingIntergration,
        VersionProductType.feishuIntergration,
        VersionProductType.WelinkIntergration,
      ],
      item => getFeatureStatus(projectId, item) === '2',
    );

    const licenseType = (md.global.Account.projects.find(o => o.projectId === projectId) || {}).licenseType;

    const isFreeUpgrade = licenseType === 0 && _.includes(['groups', 'orgothers', 'loginlog', 'orglog'], key);

    return (
      <li
        key={key}
        className={cx('item', {
          active: isActive() && subListVisible,
        })}
      >
        <MdLink
          to={path}
          className={cx('stopPropagation', {
            pLeft12: isHome,
            pLeft42: !isHome,
            'activeItem bold': isActive(),
            activeExtend: isActive() && isExtend,
          })}
          onClick={() =>
            this.setState({
              subListVisible: false,
              menuGroupKey: null,
            })
          }
        >
          {icon && <Icon icon={stripIconPrefix(icon)} className="Font20 textPrimary mRight10 homeIcon" />}
          {!isExtend && key === 'home' ? (
            ''
          ) : (
            <div className="subName">
              {name}
              {hasBeta && <i className="icon-beta1 betaIcon" />}
              {(featureType === '2' || (key === 'platformintegration' && platIntegrationUpgrade) || isFreeUpgrade) && (
                <UpgradeIcon />
              )}
            </div>
          )}
        </MdLink>
      </li>
    );
  };

  handleTransition() {
    this.setState(
      {
        isExtend: !this.state['isExtend'],
      },
      () => {
        safeLocalStorageSetItem('adminList_isUp', this.state['isExtend']);
      },
    );
  }

  override render() {
    const { currentCompanyName, isExtend, subListVisible, menuGroupKey } = this.state;
    const { menuList = [], location } = this.props;
    const { pathname } = location;
    const projectId = getProjectIdFromPath(pathname);
    return (
      <div id="menuList" className={cx(isExtend ? 'extendList' : 'closeList')}>
        <div className="h100 Relative menuContainer">
          <div className="title">
            <div
              className="companyName Hand"
              onClick={() => {
                navigateTo(`/admin/home/${projectId}`);
              }}
            >
              {currentCompanyName}
            </div>
            <Tooltip
              placement="right"
              align={{
                offset: [10, 0],
              }}
              title={isExtend ? _l('隐藏侧边栏') : _l('展开侧边栏')}
            >
              <span
                className="Hand Font12 textSecondary titleIconBox"
                onClick={this.handleTransition.bind(this)}
              >
                <Icon icon={isExtend ? 'back-02' : 'next-02'} className="Font14" />
              </span>
            </Tooltip>
          </div>
          <div className="listContainer pTop8 pBottom30">
            {isExtend
              ? menuList.map((item: ApiPayload, index: number) => {
                  const { key, title, icon } = item;
                  const isExpanded = Boolean(this.state[`${key}Expand`]);
                  let { subMenuList = [] } = item;
                  subMenuList = _.filter(
                    subMenuList,
                    ({ featureId, key }) =>
                      (!featureId || (featureId && getFeatureStatus(projectId, featureId))) &&
                      !(!window.platformENV.isPlatform && key === 'billinfo'),
                  );
                  return (
                    <div
                      key={key || index}
                      className={cx({
                        Hidden: !subMenuList.length,
                      })}
                    >
                      {title ? (
                        <div
                          className="subTitle flexRow alignItemsCenter Hand"
                          onClick={() => {
                            this.setState({
                              [`${key}Expand`]: !this.state[`${key}Expand`],
                            });
                          }}
                        >
                          <Icon icon={stripIconPrefix(icon)} className="Font20 textPrimary mRight10" />
                          <span className="flex">{title}</span>
                          <Icon
                            icon={isExpanded ? 'arrow-down-border' : 'arrow-up-border'}
                            className="expandIcon Font16 textSecondary mRight12"
                          />
                        </div>
                      ) : (
                        _.map(subMenuList, this.renderLinkItem)
                      )}
                      {key === 'home' ? (
                        ''
                      ) : (
                        <AdminMenuSubList expanded={isExpanded} className="manageItems overflowHidden">
                          {_.map(subMenuList, this.renderLinkItem)}
                        </AdminMenuSubList>
                      )}
                    </div>
                  );
                })
              : menuList.map((item: ApiPayload) => {
                  const { key, title, icon, subMenuList = [] } = item;

                  const currentPathNames = _.reduce(
                    subMenuList,
                    (result, { routes = [] }) => {
                      let temp = routes.map((r: { path?: ApiPayload }) => r.path);
                      return result.concat(temp);
                    },
                    [],
                  );

                  return (
                    <div
                      key={key}
                      className={cx({
                        Hidden: !subMenuList.length,
                      })}
                    >
                      {key === 'home' ? (
                        _.map(subMenuList, this.renderLinkItem)
                      ) : (
                        <Trigger
                          action={['click']}
                          popupVisible={subListVisible && menuGroupKey === key}
                          onPopupVisibleChange={visible =>
                            this.setState({
                              subListVisible: visible,
                            })
                          }
                          popup={
                            <div className="hoverMenuWrap">
                              <div className="textTertiary Font12 pLeft20 mBottom10">{title}</div>
                              <ul className="manageItems overflowHidden">
                                {_.map(subMenuList, this.renderLinkItem)}
                              </ul>
                            </div>
                          }
                          popupAlign={{
                            points: ['tr', 'br'],
                            offset: [-40, -40],
                            overflow: {
                              adjustX: true,
                              adjustY: true,
                            },
                          }}
                        >
                          <div
                            className={cx('shrinkNav flexRow alignItemsCenter Hand', {
                              activeSubTitle: _.some(currentPathNames, path => isRoutePathMatched(path, pathname)),
                            })}
                            onMouseEnter={() =>
                              this.setState({
                                subListVisible: true,
                                menuGroupKey: key,
                              })
                            }
                          >
                            <Icon icon={stripIconPrefix(icon)} className="Font20 textPrimary mRight10" />
                          </div>
                        </Trigger>
                      )}
                    </div>
                  );
                })}
          </div>
        </div>
      </div>
    );
  }
};
AdminLeftMenu = withRouter(AdminLeftMenu);
export default AdminLeftMenu;
