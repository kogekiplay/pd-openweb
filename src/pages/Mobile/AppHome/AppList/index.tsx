import { Component } from 'react';
import _ from 'lodash';
import { Icon, LoadDiv, SvgIcon } from 'ming-ui';
import homeAppAjax from 'src/api/homeApp';
import DocumentTitle from 'mobile/components/DocumentTitle';
import AppStatus from 'src/pages/AppHomepage/AppCenter/components/AppStatus';
import { generateRandomPassword } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';
import Back from '../../components/Back';
import showAddAppActionSheet from '../components/AddAppActionSheet';
import './index.less';

type AppListItem = {
  id: string;
  name: string;
  appDisplay?: boolean;
  webMobileDisplay?: boolean;
  onClick?: () => void;
  icon?: string | undefined;
  iconColor?: string | undefined;
  iconUrl?: string | undefined;
  fixed?: boolean | undefined;
  isUpgrade?: boolean | undefined;
  isNew?: boolean | undefined;
  isGoodsStatus?: number | undefined;
};

class AppList extends Component<any, any> {
  declare actionSheetHandler: ReturnType<typeof showAddAppActionSheet> | undefined;
  private groupRequestId = 0;

  constructor(props: Record<string, ApiPayload>) {
    super(props);
    this.state = {
      currentGroupList: [],
      groupInfo: {},
      loading: true,
    };
  }
  override componentDidMount() {
    this.getAppListInfo();
  }
  override componentWillUnmount() {
    this.groupRequestId++;
    this.actionSheetHandler && this.actionSheetHandler.close();
  }
  getAppListInfo = () => {
    const { params = {} } = (this.props as { match: { params?: { groupId?: string; groupType?: number } } }).match;
    const { groupId, groupType } = params;
    const projectObj = getCurrentProject(
      localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId,
    );
    const currentProject = !_.isEmpty(projectObj) ? projectObj : { projectId: 'external', companyName: _l('外部协作') };
    const { projectId } = currentProject;
    const requestId = ++this.groupRequestId;
    homeAppAjax.getGroup({ projectId, id: groupId, groupType })
      .then(res => {
        if (requestId !== this.groupRequestId) return;
        const groupInfo = res && typeof res === 'object' && !Array.isArray(res) ? res : {};
        const apps = Array.isArray(res?.apps) ? res.apps : [];
        this.setState({ currentGroupList: apps, loading: false, groupInfo: { ...groupInfo, apps } });
      })
      .catch(() => {
        if (requestId === this.groupRequestId) this.setState({ loading: false });
      });
  };
  renderItem(data: AppListItem) {
    return (
      <div className="myAppItemWrap InlineBlock" key={`${data.id}-${generateRandomPassword(10)}`}>
        <div
          className="myAppItem mTop24"
          onClick={() => {
            localStorage.removeItem('currentNavWorksheetId');
            data.onClick ? data.onClick() : window.mobileNavigateTo(`/mobile/app/${data.id}`);
          }}
        >
          <div className="myAppItemDetail TxtCenter Relative" style={{ backgroundColor: data.iconColor }}>
            {data.iconUrl ? (
              <SvgIcon url={data.iconUrl} fill="var(--color-white)" size={32} addClassName="mTop12" />
            ) : (
              <Icon icon={data.icon} className="Font30" />
            )}
            {data.id === 'add' || (!data.fixed && !data.isUpgrade && !data.isNew && data.isGoodsStatus) ? null : (
              <AppStatus isGoodsStatus={data.isGoodsStatus} isNew={data.isNew} fixed={data.fixed} />
            )}
          </div>
          <span className="breakAll LineHeight16 Font13 mTop10 contentText" style={{ WebkitBoxOrient: 'vertical' }}>
            {data.name}
          </span>
        </div>
      </div>
    );
  }
  showActionSheet = () => {
    this.actionSheetHandler = showAddAppActionSheet();
  };
  override render() {
    let { currentGroupList, loading, groupInfo = {} } = this.state;
    currentGroupList = currentGroupList.filter(
      (it: AppListItem) => !(window.isMingDaoApp ? it.appDisplay : it.webMobileDisplay),
    );
    const currentProject = getCurrentProject(
      localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId,
    );
    const { projectId } = currentProject;

    if (loading) return <LoadDiv className="h100 flexColumn justifyCenter" />;

    return (
      <div className="appList">
        <DocumentTitle title={groupInfo.name} />
        <div className="appCon flexRow alignItemsCenter">
          {_.map(currentGroupList || [], item => {
            return this.renderItem(item);
          })}
          {!(_.find(md.global.Account.projects, item => item.projectId === projectId) || {}).cannotCreateApp &&
            this.renderItem({
              id: 'add',
              iconColor: 'var(--color-background-secondary)',
              icon: 'plus',
              name: _l('添加应用'),
              onClick: this.showActionSheet,
            })}
        </div>
        <Back
          onClick={() => {
            window.mobileNavigateTo('/mobile/appGroupList');
          }}
        />
      </div>
    );
  }
}
export default AppList;
