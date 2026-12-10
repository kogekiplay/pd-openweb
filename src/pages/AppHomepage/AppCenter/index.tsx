import React, { lazy, Suspense, useEffect, useState } from 'react';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { LoadDiv, WaterMark } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import homeAppAjax from 'src/api/homeApp';
import { setDashboardThemeColor } from 'src/common/theme';
import { getMyPermissions } from 'src/components/checkPermission';
import AppLib from 'src/pages/AppHomepage/AppLib';
import { getTodoCount } from 'src/pages/workflow/MyProcess/Entry';
import { navigateTo } from 'src/router/navigateTo';
import { emitter } from 'src/utils/common';
import { getRgbaByColor } from 'src/utils/controlCommon';
import { getCurrentProject } from 'src/utils/project';
import type { ProjectInfo } from 'src/utils/projectTypes';
import withRouter from '../../../router/withRouter';
import Dashboard from '../Dashboard';
import { getDashboardColor } from '../Dashboard/utils';
import AppGroups from './AppGroups';
import SideNav from './SideNav';
import {
  DASHBOARD_THEME_ASSET_URL_PREFIX,
  formatAdvancedThemes,
  getAdvancedThemeAssetUrls,
  getAdvancedThemeChannel,
} from './utils';

const Con = styled.div`
  display: flex;
  height: 100%;
  position: relative;
  background-repeat: no-repeat;
  background-size: 100%;
  background-position: bottom;
  background-blend-mode: normal;
`;
const AppLibCon = styled.div`
  flex: 1;
  overflow: hidden;
`;
const list = [
  {
    str: '/app/lib',
    key: 'lib',
  },
  {
    str: '/dashboard',
    key: 'dashboard',
  },
  {
    str: '/favorite',
    key: 'favorite',
  },
];
const LoadableRecordFav = lazy(() => import('../RecordFav'));

type PlatformSetting = Partial<HapApi.MD.Web.Ajax.ResultModel.App.HomePlatformSettingDto>;

const getKey = () => {
  let key = 'app';
  list.forEach(o => {
    if (location.pathname.includes(o.str)) {
      key = o.key;
    }
  });
  return key;
};

function AppCenter(props: ApiPayload) {
  const projectId = _.get(props, 'match.params.projectId');

  const projects = _.get(md, 'global.Account.projects');

  const [currentProject, setCurrentProject] = useState<ProjectInfo>(() => {
    const project = getCurrentProject(projectId || localStorage.getItem('currentProjectId'));
    return !_.isEmpty(project) ? project : projects[0] || { companyName: _l('外部协作'), projectId: 'external' };
  });
  const currentProjectId = currentProject.projectId || 'external';
  const [countData, setCountData] = useState({});
  const [projectSetting, setProjectSetting] = useState<{ projectId: string; setting: PlatformSetting }>();
  const platformSetting = projectSetting && projectSetting.projectId === currentProjectId ? projectSetting.setting : {};
  const [isLoading, setIsLoading] = useState(true);
  const [myPermissions, setMyPermissions] = useState<number[]>([]);
  const [advancedThemes, setAdvancedThemes] = useState<ReturnType<typeof formatAdvancedThemes>>([]);
  const themeChannel = getAdvancedThemeChannel(location.host);
  const themeAssetUrlPrefix = DASHBOARD_THEME_ASSET_URL_PREFIX;

  const currentThemeKey = _.get(platformSetting, 'advancedSetting.themeKey');

  const currentTheme = currentThemeKey
    ? _.get(platformSetting, 'advancedSetting.appIcon')
      ? platformSetting.advancedSetting
      : {
          themeKey: currentThemeKey,
          ...getAdvancedThemeAssetUrls(currentThemeKey, themeAssetUrlPrefix),
        }
    : {};
  const dashboardColor = getDashboardColor(platformSetting.color);
  // 顶栏与内容分别加载，用继承的变量覆盖整个 AppCenter 生命周期。
  // Dashboard 卸载或顶栏延后挂载，都不应丢失组织主题色。
  useEffect(() => {
    setDashboardThemeColor(dashboardColor.themeColor);
    const updateHeaderTheme = (mode: string | undefined) => {
      document.documentElement.style.setProperty(
        '--app-center-header-mask-bg',
        getRgbaByColor(dashboardColor.themeColor, mode === 'dark' ? '0.1' : '0.08'),
      );
    };
    updateHeaderTheme(window.themeMode);
    emitter.addListener('CHANGE_THEME_MODE', updateHeaderTheme);

    return () => {
      emitter.removeListener('CHANGE_THEME_MODE', updateHeaderTheme);
      document.documentElement.style.removeProperty('--app-center-header-mask-bg');
    };
  }, [currentProjectId, dashboardColor.themeColor]);

  useEffect(() => {
    if (!projectId) return;
    const project = getCurrentProject(projectId);
    if (!_.isEmpty(project)) {
      setCurrentProject(current => (current.projectId === projectId ? current : project));
    }
  }, [projectId]);

  useEffect(() => {
    setProjectSetting(undefined);
    setMyPermissions([]);
    if (currentProjectId === 'external') {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    setIsLoading(true);
    homeAppAjax
      .getHomePlatformSetting({ projectId: currentProjectId })
      .then(res => {
        if (active && res) setProjectSetting({ projectId: currentProjectId, setting: res });
      })
      .catch(_.noop)
      .finally(() => {
        if (active) setIsLoading(false);
      });
    getMyPermissions(currentProjectId, false).then(permissionIds => {
      if (active) setMyPermissions(permissionIds);
    });

    return () => {
      active = false;
    };
  }, [currentProjectId]);

  useEffect(() => {
    emitter.addListener('CHANGE_CURRENT_PROJECT', changeProject);
    getTodoCount().then(data => setCountData(data));
    !window.platformENV.isOverseas &&
      !window.platformENV.isLocal &&
      fetch(`${themeAssetUrlPrefix}/themes.json?${moment().format('YYYY_MM_DD_') + Math.floor(moment().hour() / 24)}`)
        .then(res => res.json())
        .then(res => {
          const themes = formatAdvancedThemes(res, {
            channel: themeChannel,
            assetUrlPrefix: themeAssetUrlPrefix,
          });
          setAdvancedThemes(themes);
        })
        .catch(_.noop);

    return () => {
      emitter.removeListener('CHANGE_CURRENT_PROJECT', changeProject);
    };
  }, []);

  const keyStr = getKey();

  function changeProject(project: ProjectInfo) {
    getKey() === 'app' && navigateTo('/app/my', false, true);
    setCurrentProject(project);
  }

  const updatePlatformSetting = (updateObj: { editingKey: string }, cb: (...args: ApiPayload[]) => ApiPayload) => {
    const newSetting = { ...platformSetting, ...updateObj };
    const nextProjectSetting = { projectId: currentProjectId, setting: newSetting };
    setProjectSetting(nextProjectSetting);

    if (updateObj.editingKey !== 'logo') {
      homeAppAjax
        .editPlatformSetting(newSetting)
        .then(res => {
          if (res) {
            cb && cb();
          }
        })
        .catch(() => {
          alert(_l('更新工作台配置失败！'), 2);
          setProjectSetting(current => (current === nextProjectSetting ? projectSetting : current));
        });
    }
  };

  const renderCon = () => {
    switch (keyStr) {
      case 'lib':
        return (
          <AppLibCon>
            <DocumentTitle title={_l('应用库')} />
            <AppLib />
          </AppLibCon>
        );

      case 'favorite':
        return (
          <React.Fragment>
            <DocumentTitle title={_l('收藏')} />
            <Suspense fallback={<LoadDiv className="mTop10" />}>
              <LoadableRecordFav currentProject={currentProject} projectId={currentProject.projectId} />
            </Suspense>
          </React.Fragment>
        );

      case 'dashboard':
        return (
          <React.Fragment>
            <DocumentTitle title={_l('工作台')} />
            <Dashboard
              currentProject={currentProject}
              projectId={currentProject.projectId}
              countData={countData}
              updateCountData={(data: React.SetStateAction<{}>) => setCountData(data)}
              platformSetting={platformSetting}
              updatePlatformSetting={updatePlatformSetting}
              dashboardColor={dashboardColor}
              hasBgImg={keyStr === 'dashboard' && currentThemeKey}
              myPermissions={myPermissions}
              advancedThemes={advancedThemes}
              currentTheme={currentTheme}
            />
          </React.Fragment>
        );

      default:
        return (
          <React.Fragment>
            <DocumentTitle title={_l('我的应用')} />
            <AppGroups
              currentProject={currentProject}
              projectId={currentProject.projectId}
              dashboardColor={dashboardColor}
              myPermissions={myPermissions}
            />
          </React.Fragment>
        );
    }
  };

  if (isLoading) {
    return <LoadDiv className="mTop10" />;
  }

  return (
    <WaterMark projectId={currentProject.projectId}>
      <Con
        className="containerImage"
        style={{
          backgroundImage: keyStr === 'dashboard' && currentThemeKey ? `url(${(currentTheme! as typeof currentTheme & { bgImg?: string }).bgImg})` : 'unset', // backgroundColor: keyStr === 'dashboard' && currentThemeKey ? dashboardColor.bgColor : 'unset',
        }}
      >
        {!(keyStr === 'lib' && !window.platformENV.isOverseas && !window.platformENV.isLocal) && (
          <SideNav
            active={keyStr}
            currentProject={currentProject}
            countData={countData}
            dashboardColor={dashboardColor}
            hasBgImg={keyStr === 'dashboard' && currentThemeKey}
            myPermissions={myPermissions}
          />
        )}
        {renderCon()}
      </Con>
    </WaterMark>
  );
}

export default withRouter(AppCenter);
