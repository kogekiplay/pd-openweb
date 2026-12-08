import { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import { navigateTo } from 'router/navigateTo';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import appManagementApi from 'src/api/appManagement';
import homeApp from 'src/api/homeApp';
import AppIconTile from 'src/components/AppIconTile';
import { routerConfigs } from 'src/pages/AppSettings/routerConfig.js';
import { syncAppDetail } from 'src/pages/PageHeader/redux/action';
import { getTranslateInfo } from 'src/utils/app';

const HeaderWrap = styled.div`
  height: 50px;
  box-shadow: var(--shadow-md);
  z-index: 15;
  background-color: var(--color-background-primary);
  padding: 0 var(--space-6) 0 var(--space-4);
  .applicationIcon {
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    display: flex;
    justify-content: center;
    align-items: center;
    line-height: normal;
    margin-left: 10px;
  }
  .simpleHeaderBackIcon {
    line-height: 1;
    cursor: pointer;
  }
`;

const titleInfo = {
  logs: _l('日志'),
  analytics: _l('使用分析'),
  settings: _l('应用管理'),
};

interface AppPkgSimpleHeaderProps {
  path: string;
  match?: { params?: { appId?: string | undefined; navTab?: string | undefined } } | undefined;
  syncAppDetail: typeof syncAppDetail;
}

function AppPkgSimpleHeader(props: AppPkgSimpleHeaderProps) {
  const { appId, navTab } = (_.get(props, 'match.params') || '') as { appId: string; navTab?: string };
  const [appDetail, setAppDetail] = useState<
    Pick<Awaited<ReturnType<typeof homeApp.getApp>>, 'name' | 'icon' | 'iconUrl' | 'iconColor'>
  >({});
  const routerInfo = _.find(['logs', 'analytics', 'settings'], it => props.path.indexOf(it) > -1);
  const text = titleInfo[routerInfo as keyof typeof titleInfo] || '';
  const currentSettingMenu = (_.find(routerConfigs, v => v.type === navTab) || { text: _l('选项集') }).text;

  const getAppDetail = () => {
    homeApp.getApp({ appId, getLang: true }).then(appDetail => {
      const { langInfo } = appDetail;

      if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
        appManagementApi
          .getAppLangDetail({
            projectId: appDetail.projectId,
            appId,
            appLangId: langInfo.appLangId,
          })
          .then(lang => {
            window[`langData-${appId}`] = lang.items;
            window[`langVersion-${appId}`] = langInfo.version;
            setAppDetail(appDetail);
            props.syncAppDetail(appDetail);
          });
      } else {
        setAppDetail(appDetail);
        props.syncAppDetail(appDetail);
      }
    });
  };

  useEffect(() => {
    getAppDetail();
  }, []);

  const name = getTranslateInfo(appId, null, appId).name || appDetail.name;

  const handleBackToApp = () => {
    window.disabledSideButton = true;

    const storage = safeParse(localStorage.getItem(`mdAppCache_${md.global.Account.accountId}_${appId}`)) || {};

    if (storage) {
      const { lastGroupId, lastWorksheetId, lastViewId } = storage;
      navigateTo(
        `/app/${appId}/${[lastGroupId, lastWorksheetId, lastViewId]
          .filter(o => o && !_.includes(['undefined', 'null'], o))
          .join('/')}?from=insite`,
      );
    } else {
      navigateTo(`/app/${appId}`);
    }
  };

  return (
    <HeaderWrap className="flexRow alignItemsCenter">
      <DocumentTitle
        title={`${name ? name + ' - ' : ''}${text}${routerInfo === 'settings' ? ' - ' + currentSettingMenu : ''}`}
      />

      <Icon
        icon="backspace"
        className="simpleHeaderBackIcon Font20 textTertiary hoverColorPrimary"
        onClick={handleBackToApp}
      />

      <Tooltip placement="bottomLeft" title={_l('应用：%0', name)}>
        <span className="applicationIcon">
          <AppIconTile
            icon={appDetail.icon}
            iconUrl={appDetail.iconUrl}
            iconColor={appDetail.iconColor}
            size={28}
            iconSize={16}
            radiusToken="sm"
          />
        </span>
      </Tooltip>

      <div className="flex nativeTitle Font17 bold mLeft10">{text}</div>
    </HeaderWrap>
  );
}

export default connect(
  () => ({}),
  dispatch => bindActionCreators({ syncAppDetail }, dispatch),
)(AppPkgSimpleHeader);
