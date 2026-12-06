import { useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, ScrollView } from 'ming-ui';
import { VerticalMiddle } from 'worksheet/components/Basics';
import { emitter, getRequest, pathCompletion } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';

const ProjectSwitch = styled(VerticalMiddle)`
  cursor: pointer;
  padding: 3px 5px;
  border-radius: var(--radius-sm);
  .companyName {
    display: inline-block;
    max-width: 500px;
    line-height: 1.4em;
    font-size: var(--font-lg);
  }
  .switchIcon {
    margin-left: var(--space-1);
    display: inline-block;
    font-size: var(--font-xl);
    color: var(--color-text-tertiary);
  }
  &:hover {
    background: var(--color-background-disabled);
  }
`;

const ProjectsMenuCon = styled.div`
  width: 300px;
  background: var(--color-background-card);
  border-radius: var(--radius-sm);
  padding-bottom: 5px;
  box-shadow: var(--shadow-lg);
`;

const ProjectsMenu = styled.div`
  padding-top: 5px;
  width: 300px;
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
      background-color: var(--color-background-secondary) !important;
    }
  }
`;

function SwitchProject() {
  const request = getRequest();
  const projectId = (request as { projectId?: string | string[] | null }).projectId;
  const projects = md.global.Account.projects;
  const createRef = useRef<HTMLDivElement>(null);
  const [currentProject, setCurrentProject] = useState<{
    companyName?: string | undefined;
    projectId?: string | undefined;
  }>({});
  // 必须给初值 false：不给的话状态类型被推成 undefined，setX(true/false) 全是 TS2345。
  // 运行时等价——每个传 popupVisible 的站点都把 onPopupVisibleChange 接回了 state
  // （否则 undefined→false 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  // rc-trigger 5 给回调补上准确类型之后才暴露出来。
  const [popupVisible, setPopupVisible] = useState(false);

  useEffect(() => {
    const project = getCurrentProject(projectId || localStorage.getItem('currentProjectId'));

    if (_.isEmpty(project)) {
      if (projects[0] && projects[0].projectId) {
        setCurrentProject(projects[0]);
        safeLocalStorageSetItem('currentProjectId', projects[0].projectId);
      } else {
        setCurrentProject({ companyName: _l('外部协作'), projectId: 'external' });
      }
    } else {
      setCurrentProject(project);
    }
  }, []);

  let menuContent = (
    <ProjectsMenu>
      {projects.map((project, i) => (
        <ProjectItem
          key={i}
          className={cx('ellipsis', { active: currentProject && currentProject.projectId === project.projectId })}
          onClick={() => {
            setPopupVisible(false);
            setCurrentProject(project);
            safeLocalStorageSetItem('currentProjectId', project.projectId);
            emitter.emit('CHANGE_CURRENT_PROJECT', project);
          }}
        >
          {project.companyName}
        </ProjectItem>
      ))}
    </ProjectsMenu>
  );

  if (projects.length > Math.ceil((window.innerHeight - 160) / 40)) {
    menuContent = <ScrollCon height={Math.ceil((window.innerHeight - 160) / 40) * 40}>{menuContent}</ScrollCon>;
  }

  const canCreateProject = md.global.Account.superAdmin || md.global.SysSettings.enableCreateProject;
  return currentProject ? (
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
      <ProjectSwitch className="Font17 Hand">
        <div className="companyName ellipsis">{currentProject.companyName}</div>
        <Icon icon="arrow-down-border" className="switchIcon" />
      </ProjectSwitch>
    </Trigger>
  ) : (
    ''
  );
}

export default SwitchProject;
