import { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Icon, SvgIcon } from 'ming-ui';
import { pathCompletion } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';
import ApplicationItem from '../ApplicationItem';
import './index.less';

const GroupIcon = styled(SvgIcon)`
  font-size: 0px;
  margin-right: 10px;
`;

export default class ApplicationList extends Component<any, any> {
  declare state: Readonly<{ width: number } & Record<string, any>>;
  declare props: Readonly<{ myAppData?: any; [key: string]: any }>;

  constructor(props: any) {
    super(props);
    this.state = {
      width: document.documentElement.clientWidth,
    };
  }

  override componentDidMount() {
    const dashboardHideGroup = localStorage.getItem(`dashboardExpandGroup_${md.global.Account.accountId}`);

    if (dashboardHideGroup) {
      this.setState({ dashboardHideGroup: dashboardHideGroup.split(',') });
    }
  }

  declare actionSheetHandler: ReturnType<typeof import('../AddAppActionSheet').default> | undefined;
  private actionSheetRequest = 0;

  override componentWillUnmount() {
    this.actionSheetRequest++;
    this.actionSheetHandler && this.actionSheetHandler.close();
  }

  renderErr() {
    const isApp = window.isWxWork || window.isWeLink || window.isDingTalk;
    const cannotCreateApp = isApp ? _.get(md.global.Account.projects[0], ['cannotCreateApp']) : true;
    const { externalApps } = this.props.myAppData || {};

    const projects = _.get(md, ['global', 'Account', 'projects']);

    if (_.isEmpty(projects)) {
      return (
        <Fragment>
          <div
            className={cx('noNetworkBox flexColumn', {
              flex: _.isEmpty(externalApps),
              'mTop80 mBottom72': !_.isEmpty(externalApps),
            })}
          >
            <div className="noNetworkBoxBG" />
            <div className="Font17 bold mTop40">{_l('创建或申请加入一个组织，开始创建应用')}</div>
            <div className="flexRow mTop28">
              <button
                type="button"
                className="joinNetwork bgColorPrimary hoverBgColorPrimaryDark mRight20"
                onClick={() => window.open(pathCompletion('/enterpriseRegister?type=add'), '__blank')}
              >
                {_l('加入组织')}
              </button>
              <button
                type="button"
                className="createNetwork bgColorPrimary borderColorPrimary colorPrimary"
                onClick={() => window.open(pathCompletion('/enterpriseRegister?type=create'), '__blank')}
              >
                {_l('创建组织')}
              </button>
            </div>
          </div>
          {!_.isEmpty(externalApps) ? (
            <Fragment>
              <div className="spaceBottom"></div>
              {this.renderGroupDetail({
                type: 'externalApps',
                name: _l('外部协作'),
                icon: 'h5_external',
                apps: externalApps,
              })}
            </Fragment>
          ) : (
            ''
          )}
        </Fragment>
      );
    }

    return (
      <div className="flexColumn flex valignWrapper justifyContentCenter">
        <p className="textSecondary mTop25 TxtCenter textPrimary Font17 errPageCon">
          {cannotCreateApp
            ? _l('暂无任何应用，请选择从应用库添加应用开始使用')
            : _l('您暂无权限添加应用，请联系管理员进行添加使用')}
        </p>
        {cannotCreateApp && (
          <Button className="addApp bold Font17" onClick={this.showActionSheet}>
            {_l('添加应用')}
          </Button>
        )}
      </div>
    );
  }

  // 添加应用
  showActionSheet = () => {
    const request = ++this.actionSheetRequest;
    void import('../AddAppActionSheet').then(({ default: show }) => {
      if (request !== this.actionSheetRequest) return;
      this.actionSheetHandler?.close();
      this.actionSheetHandler = show();
    }).catch(() => {
      if (request === this.actionSheetRequest) alert(_l('加载失败，请重试'), 2);
    });
  };

  forTitle = ({
    type,
    name,
    icon,
    iconUrl,
    showExpandIcon = true,
  }: {
    name?: string;
    icon?: string;
    [key: string]: any;
  }) => {
    const { dashboardHideGroup = [] } = this.state;

    if (_.includes(['apps', 'externalApps'], type)) {
      return (
        <div
          className="flexRow alignItemsCenter w100"
          onClick={() => {
            const temp = _.includes(dashboardHideGroup, type)
              ? dashboardHideGroup.filter((v: any) => v !== type)
              : dashboardHideGroup.concat(type);
            this.setState({
              dashboardHideGroup: temp,
            });
            safeLocalStorageSetItem(`dashboardExpandGroup_${md.global.Account.accountId}`, temp);
          }}
        >
          <div className="flex">
            <Icon icon={icon} className="mRight10 TxtMiddle textTertiary Font20" />
            <span className={cx('textPrimary Font17 Bold', { TxtMiddle: type !== 'groupApps' })}>{name}</span>
          </div>
          {showExpandIcon && (
            <Icon icon={_.includes(dashboardHideGroup, type) ? 'plus' : 'minus'} className="textTertiary" />
          )}
        </div>
      );
    }

    return (
      <div className="flexRow alignItemsCenter">
        {iconUrl ? (
          <GroupIcon url={iconUrl} fill="var(--color-text-tertiary)" size={20} />
        ) : (
          <Icon icon={icon} className="mRight10 TxtMiddle textTertiary Font20" />
        )}
        <span className={cx('textPrimary Font17 Bold', { TxtMiddle: type !== 'groupApps' })}>{name}</span>
      </div>
    );
  };

  renderGroupDetail = ({ canCreateApp, apps = [], type, name, icon, iconUrl, showExpandIcon }: any) => {
    const { myPlatformLang } = this.props;
    let appList = apps.filter((o: { appDisplay?: boolean; webMobileDisplay?: boolean }) => o && !(window.isMingDaoApp ? o.appDisplay : o.webMobileDisplay));
    const distance = ((this.state.width - 12) / 4 - 56) / 2;
    const { dashboardHideGroup = [] } = this.state;

    return (
      /* 原先这里是 key={`${type}-${generateRandomPassword(16)}`} —— 每次 render 都是个新 key，
         React 会把整组应用【卸载再重挂】，而不是复用。renderGroupDetail 的四个调用点全是
         单独调用（分组那两处外面已经套了 <Fragment key={item.id}>），根本不在数组里，
         所以这个 key 唯一需要区分的就是「全部应用」和「外协应用」这对兄弟，type 足够了。 */
      <div className="groupDetail" key={type}>
        <div
          className={cx('flexRow pTop16', {
            pBottom16: type === 'apps' && _.includes(dashboardHideGroup, 'apps'),
          })}
          style={{ paddingLeft: `${distance}px`, paddingRight: `${distance}px` }}
        >
          {this.forTitle({ type, name, icon, iconUrl, showExpandIcon })}
        </div>
        {type === 'externalApps' && _.isEmpty(apps) ? (
          <div className="textTertiary bold mLeft30 mTop20" style={{ paddingLeft: `${distance}px` }}>
            {_l('暂无外部协作者的应用')}
          </div>
        ) : _.includes(dashboardHideGroup, type) ? null : (
          <div className="appCon flexRow alignItemsCenter">
            {_.map(appList, item => {
              // 缺 key：控制台常驻「Each child in a list should have a unique "key" prop.
              // Check the render method of `div`. It was passed a child from ApplicationList」。
              return <ApplicationItem key={item.id} data={item} myPlatformLang={myPlatformLang} />;
            })}
            {canCreateApp && (
              <ApplicationItem
                data={{
                  id: 'add',
                  iconColor: 'var(--color-background-secondary)',
                  icon: 'plus',
                  name: _l('添加应用'),
                  onClick: this.showActionSheet,
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  override render() {
    const { myAppData = {}, projectId, projectGroupsNameLang } = this.props;
    const {
      markedGroup = [],
      projectGroups = [],
      personalGroups = [],
      apps = [],
      externalApps = [],
      aloneApps = [],
      homeSetting = {},
      markedGroupIds = [],
    } = myAppData;
    const { isAllAndProject, exDisplay } = homeSetting;
    const projectObj = getCurrentProject(
      localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId,
    );
    const currentProject = !_.isEmpty(projectObj) ? projectObj : { projectId: 'external', companyName: _l('外部协作') };
    const distance = ((this.state.width - 12) / 4 - 56) / 2;
    const canCreateApp =
      projectId !== 'external' &&
      !(_.find(md.global.Account.projects, item => item.projectId === projectId) || {}).cannotCreateApp;

    // 无网络 &&（ 无任何应用 || 有外协）
    if (
      _.isEmpty(md.global.Account.projects) &&
      ((_.isEmpty(markedGroup) && _.isEmpty(apps) && _.isEmpty(externalApps) && _.isEmpty(aloneApps)) ||
        !_.isEmpty(externalApps))
    ) {
      return this.renderErr();
    }

    // 外协
    if (currentProject.projectId === 'external') {
      return (
        <Fragment>
          {this.renderGroupDetail({
            type: 'externalApps',
            name: _l('外部协作'),
            icon: 'h5_external',
            apps: externalApps,
            showExpandIcon: _.isEmpty(externalApps) ? false : true,
          })}
        </Fragment>
      );
    }

    const groups = isAllAndProject ? [...projectGroups, ...markedGroup] : markedGroup;
    const hasGroupApps =
      _.some(groups, item =>
        _.some(item.appIds, v =>
          _.includes(
            apps.map((v: any) => v.id),
            v,
          ),
        ),
      ) ||
      (!_.isEmpty(groups) && canCreateApp);

    return (
      <Fragment>
        {/* 标星分组 */}
        {markedGroup.map((item: any) => {
          if ((!item || !item.apps || _.isEmpty(item.apps)) && !canCreateApp) return undefined;
          return (
            <Fragment key={item.id}>
              {this.renderGroupDetail({
                data: item,
                type: 'markedGroup',
                name: _.get(projectGroupsNameLang, `${item.id}.data[0].value`) || item.name,
                icon: item.icon,
                iconUrl: item.iconUrl,
                apps: item.apps,
                canCreateApp,
              })}
            </Fragment>
          );
        })}
        {/* 组织分组 */}
        {isAllAndProject &&
          projectGroups
            .filter((v: any) => !_.includes(markedGroupIds, v.id))
            .map((item: any) => {
              const currentApps = _.filter(apps, v => _.includes(item.appIds || [], v.id));
              // if (_.isEmpty(currentApps)) return;

              return (
                <Fragment key={item.id}>
                  {this.renderGroupDetail({
                    type: 'groupApps',
                    name: _.get(projectGroupsNameLang, `${item.id}.data[0].value`) || item.name,
                    icon: item.icon,
                    iconUrl: item.iconUrl,
                    apps: currentApps,
                    canCreateApp,
                  })}
                </Fragment>
              );
            })}

        {/* 应用分组入口（个人分组、组织分组） */}
        {(!_.isEmpty(markedGroup) || !_.isEmpty(personalGroups) || !_.isEmpty(projectGroups)) && (
          <Fragment>
            {isAllAndProject && hasGroupApps && <div className="spaceBottom" />}
            <div
              className="appGroupEntry flexRow"
              style={{ paddingLeft: `${distance}px` }}
              onClick={() => {
                window.mobileNavigateTo('/mobile/appGroupList');
              }}
            >
              <span>
                <Icon icon="table_rows" className="mRight10 TxtMiddle textTertiary Font20" />
                <span className="textPrimary Font17 Bold TxtMiddle">{_l('应用分组')}</span>
              </span>
              <Icon icon="navigate_next" className="textTertiary Font18" />
            </div>
            <div className="spaceBottom"></div>
          </Fragment>
        )}

        {/* 全部应用 */}
        {currentProject &&
          this.renderGroupDetail({
            type: 'apps',
            name: _l('全部应用'),
            icon: 'workbench',
            apps,
            canCreateApp,
          })}
        {exDisplay && !_.isEmpty(externalApps) && <div className="spaceBottom"></div>}
        {/* 外协应用 */}
        {exDisplay &&
          !_.isEmpty(externalApps) &&
          this.renderGroupDetail({
            type: 'externalApps',
            name: _l('外部协作'),
            icon: 'h5_external',
            apps: externalApps,
          })}
      </Fragment>
    );
  }
}
