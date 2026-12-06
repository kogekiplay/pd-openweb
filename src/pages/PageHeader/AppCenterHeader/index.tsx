import { Fragment, useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, ScrollView } from 'ming-ui';
import { VerticalMiddle } from 'worksheet/components/Basics';
import { purchaseMethodFunc } from 'src/components/pay/versionUpgrade/PurchaseMethodModal';
import { versionUpgradeModal } from 'src/components/pay/versionUpgrade/VersionUpgradeModal';
import { emitter, pathCompletion } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';
import withRouter from '../../../router/withRouter';
import CommonUserHandle from '../components/CommonUserHandle';
import launchGlobalSearch from '../components/GlobalSearch/launch';

const Mask = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  background: var(--app-center-header-mask-bg, transparent);
`;

const Con = styled.div`
  display: flex;
  align-items: center;
  background: var(--color-background-secondary);
  height: 50px;
  padding-left: var(--space-5);
  box-shadow: var(--shadow-md);
  --dashboard-search-bg: var(--color-overlay-ink-4);
  --dashboard-search-hover-bg: var(--color-overlay-ink-8);
  [data-theme='dark'] & {
    --dashboard-search-bg: var(--color-overlay-ink-8);
    --dashboard-search-hover-bg: var(--color-overlay-ink-12);
  }
`;

const ProjectSwitch = styled(VerticalMiddle)`
  cursor: pointer;
  padding: 3px 5px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  max-width: calc(100% - 172px);
  .companyName {
    display: inline-block;
    line-height: 1.4em;
  }
  .switchIcon {
    margin-left: var(--space-1);
    display: inline-block;
    font-size: var(--font-xl);
    color: var(--color-text-tertiary);
  }
  &:hover {
    background: var(--dashboard-search-hover-bg);
  }
`;

const Flex = styled.div`
  flex: 1;
`;

const ProjectsMenuCon = styled.div`
  width: 400px;
  background: var(--color-background-card);
  border-radius: var(--radius-sm);
  padding-bottom: 5px;
  box-shadow: var(--shadow-lg);
`;

const ProjectsMenu = styled.div`
  padding-top: 5px;
  width: 400px;
`;

const ProjectItem = styled.div`
  cursor: pointer;
  padding: 0 var(--space-5);
  font-size: 15px;
  font-weight: 500;
  height: 40px;
  line-height: 40px;
  &.active {
    color: var(--color-primary-text);
    background: var(--color-primary-8);
  }
  &:not(.active):hover {
    background: var(--color-background-hover);
  }

  .trial {
    color: var(--color-warning-text) !important;
  }
  .free {
    color: var(--color-success-text) !important;
  }
`;

const ScrollCon = styled(ScrollView)`
  height: ${({ height }) => height}px !important;
`;

const Hr = styled.div`
  height: 0px;
  border-top: 1px solid var(--color-border-secondary);
  margin: 5px 0;
`;

const NewMenuItem = styled(MenuItem)`
  &.ming.Item.MenuItem .Item-content {
    &:not(.disabled):hover {
      color: inherit !important;
      background-color: var(--color-background-hover) !important;
    }
  }
`;

const DashboardSearch = styled.div`
  width: 267px;
  background: var(--dashboard-search-bg);
  display: flex;
  align-items: center;
  height: 36px;
  padding: var(--space-3);
  border-radius: var(--radius-pill);
  margin: 0 auto;
  cursor: pointer;
  justify-content: center;
  .icon {
    font-size: var(--font-2xl);
    color: var(--color-text-secondary);
  }
  span {
    color: var(--color-text-secondary);
    margin: 0 2px 1px var(--space-1);
  }
  &:hover {
    background: var(--dashboard-search-hover-bg);
  }
`;

const UpgradeWrap = styled.div`
  .upgrade {
    min-width: 67px;
    height: 26px;
    line-height: 24px;
    background-color: var(--color-background-inverse);
    border-radius: var(--radius-pill);
    padding: 0 var(--space-3) 0 10px;
    .icon {
      color: var(--color-warning-border);
    }
    &:hover {
      background-color: var(--color-background-inverse);
    }
  }
`;

type AppCenterHeaderProps = { match: ReturnType<typeof import('src/router/routeProps').useRouteProps>['match'] };

function AppCenterHeader(props: AppCenterHeaderProps) {
  const projectId = _.get(props, 'match.params.projectId');
  const projects = md.global.Account.projects;
  const createRef = useRef<HTMLDivElement>(null);
  const [currentProject, setCurrentProject] = useState(
    getCurrentProject(projectId || localStorage.getItem('currentProjectId')),
  );

  useEffect(() => {
    const project = getCurrentProject(projectId || localStorage.getItem('currentProjectId'));

    if (_.isEmpty(project)) {
      if (projects[0] && projects[0].projectId) {
        setCurrentProject(projects[0]);
        safeLocalStorageSetItem('currentProjectId', projects[0].projectId);
      } else {
        setCurrentProject({ companyName: _l('外部协作'), projectId: 'external' });
      }
    }
  }, []);

  // 跟随外部组织切换（右侧 Mingo 等同样 emit CHANGE_CURRENT_PROJECT）：更新头部选中组织，保持两边一致
  useEffect(() => {
    const onChangeProject = (project: ReturnType<typeof getCurrentProject>) => {
      if (project && project.projectId) setCurrentProject(project);
    };

    emitter.addListener('CHANGE_CURRENT_PROJECT', onChangeProject);
    return (() => emitter.removeListener('CHANGE_CURRENT_PROJECT', onChangeProject)) as () => void;
  }, []);
  // 必须给初值 false：不给的话状态类型被推成 undefined，setX(true/false) 全是 TS2345。
  // 运行时等价——每个传 popupVisible 的站点都把 onPopupVisibleChange 接回了 state
  // （否则 undefined→false 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  // rc-trigger 5 给回调补上准确类型之后才暴露出来。
  const [popupVisible, setPopupVisible] = useState(false);
  let menuContent = (
    <ProjectsMenu>
      {[
        ...projects,
        {
          companyName: _l('外部协作'),
          projectId: 'external',
        },
      ].map((project, i) => {
        const isFree = project.licenseType === 0; // 免费版
        const isTrial = project.licenseType === 2; // 试用版

        return (
          <ProjectItem
            key={i}
            className={cx('flexRow', { active: currentProject && currentProject.projectId === project.projectId })}
            onClick={() => {
              setPopupVisible(false);
              setCurrentProject(project);
              if (project.projectId !== 'external') {
                safeLocalStorageSetItem('currentProjectId', project.projectId);
              }

              emitter.emit('CHANGE_CURRENT_PROJECT', project);
            }}
          >
            <div className="flex ellipsis"> {project.companyName}</div>
            <div className={cx('Font12 mLeft10 textTertiary Normal', { trial: isTrial, free: isFree })}>
              {isFree ? _l('免费版') : isTrial ? _l('试用') : _.get(project, 'version.name')}
            </div>
          </ProjectItem>
        );
      })}
    </ProjectsMenu>
  );

  if (projects.length > Math.ceil((window.innerHeight - 160) / 40)) {
    menuContent = <ScrollCon height={Math.ceil((window.innerHeight - 160) / 40) * 40}>{menuContent}</ScrollCon>;
  }

  const canCreateProject = md.global.Account.superAdmin || md.global.SysSettings.enableCreateProject;

  const handleUpgrade = () => {
    const isTrial = currentProject.licenseType == 2;

    if (window.platformENV.isOverseas) {
      versionUpgradeModal({ projectId: currentProject.projectId });
      return;
    }

    purchaseMethodFunc({
      projectId: currentProject.projectId,
      isTrial,
    });
  };

  return (
    <Fragment>
      <Mask className="appCenterHeaderMask" />
      <Con className="appCenterHeader">
        <div className="flex flexRow">
          {currentProject && (
            <Trigger
              popupVisible={popupVisible}
              action={['click']}
              popupAlign={{
                points: ['tl', 'bl'],
                offset: [0, 4],
              }}
              popup={
                <ProjectsMenuCon>
                  {menuContent}
                  <Hr />
                  {canCreateProject ? (
                    <Trigger
                      action={['hover']}
                      popupAlign={{
                        points: ['bl', 'br'],
                        offset: [2, 5],
                      }}
                      popup={
                        <Menu className="Relative">
                          <NewMenuItem onClick={() => window.open(pathCompletion('/enterpriseRegister?type=add'))}>
                            {_l('加入组织')}
                          </NewMenuItem>
                          <NewMenuItem onClick={() => window.open(pathCompletion('/enterpriseRegister?type=create'))}>
                            {_l('创建组织')}
                          </NewMenuItem>
                        </Menu>
                      }
                      getPopupContainer={() => createRef.current!}
                      autoDestroy
                    >
                      <div ref={createRef}>
                        <NewMenuItem className="colorPrimary">
                          <Icon icon="add" className="Static colorPrimary Font16 mRight6" />
                          <span className="Font15">{_l('加入/创建组织')}</span>
                        </NewMenuItem>
                      </div>
                    </Trigger>
                  ) : (
                    <div ref={createRef}>
                      <NewMenuItem
                        className="colorPrimary"
                        onClick={() => window.open(pathCompletion('/enterpriseRegister?type=add'))}
                      >
                        <Icon icon="add" className="Static colorPrimary Font16 mRight6" />
                        <span className="Font15">{_l('加入组织')}</span>
                      </NewMenuItem>
                    </div>
                  )}
                </ProjectsMenuCon>
              }
              onPopupVisibleChange={setPopupVisible}
            >
              <ProjectSwitch className="Font17 bold Hand" title={window.isMDClient ? location.origin : ''}>
                <div className="companyName ellipsis">
                  {(_.find(projects, v => v.projectId === currentProject.projectId) || {}).companyName ||
                    currentProject.companyName}
                </div>
                <Icon icon="arrow-down-border" className="switchIcon" />
              </ProjectSwitch>
            </Trigger>
          )}
          {_.includes([0, 2], currentProject.licenseType) && (
            <UpgradeWrap className="flexCenter mLeft8">
              <div className="textSecondary Font12 mRight6 nowrap">
                {currentProject.licenseType == 0
                  ? _l('免费版')
                  : _.get(currentProject, 'currentLicense.expireDays')
                    ? _l('试用期剩余%0天', String(currentProject.currentLicense?.expireDays))
                    : ''}
              </div>

              {!window.platformENV.isLocal && (
                <div className="upgrade Hand" onClick={handleUpgrade}>
                  <Icon icon="auto_awesome" className="Font16 TxtMiddle mRight5" />
                  <span className="Font12 textWhite TxtMiddle bold">
                    {currentProject.licenseType == 2 ? _l('购买') : _l('升级')}
                  </span>
                </div>
              )}
            </UpgradeWrap>
          )}
        </div>
        <Flex>
          <DashboardSearch
            onClick={() => {
              launchGlobalSearch({
                match: props.match,
              });
            }}
          >
            <Icon icon="search" />
            <span>{_l('超级搜索(F)')}</span>
          </DashboardSearch>
        </Flex>

        <CommonUserHandle type="dashboard" currentProject={currentProject} />
      </Con>
    </Fragment>
  );
}

export default withRouter(AppCenterHeader);
