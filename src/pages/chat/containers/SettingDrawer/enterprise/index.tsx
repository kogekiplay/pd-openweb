import { Button } from 'ming-ui';
import account from 'src/api/account';
import common from 'src/pages/Personal/common';
import AccountChart from 'src/pages/Personal/enterprise';
import EnterpriseCard from 'src/pages/Personal/enterprise/modules/EnterpriseCard';
import { getCurrentProject } from 'src/utils/project';

type ProjectPage = Awaited<ReturnType<typeof account.getProjectList>>;
type Project = NonNullable<ProjectPage['list']>[number];

const withDisplayName = (project: Project) => ({
  ...project,
  companyName: getCurrentProject(project.projectId).companyName || project.companyName,
});

// The standalone Personal page selects its organization view from the URL. The drawer supplies that selection locally.
export default class OrganizationSection extends AccountChart {
  private loadId = 0;

  override getData() {
    const id = ++this.loadId;
    const { pageIndex, pageSize } = this.state;
    this.setState({ loading: true });
    Promise.all([
      this.getList({ userStatus: common['USER_STATUS']['UNAUDITED'] }),
      this.getList(),
      this.getUntreatAuthList(),
      account.getProjectList({ pageIndex, pageSize, projectStatus: 2 }),
    ])
      .then(([pending, current, auth, closed]) => {
        if (id !== this.loadId) return;
        this.setState({
          unAuthList: (pending.list || []).map(withDisplayName),
          list: (current.list || []).map(withDisplayName),
          count: current.allCount,
          isEnterprise: Boolean(current.allCount || pending.allCount || closed.allCount),
          authCount: auth.count,
          closeProject: closed,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (id === this.loadId) this.setState({ loading: false });
      });
  }

  override componentWillUnmount() {
    this.loadId += 1;
  }

  override renderContent() {
    const { authCount, unAuthList, closeProject, expandCloseProject } = this.state as {
      authCount: number;
      unAuthList: Project[];
      closeProject: ProjectPage;
      expandCloseProject: boolean;
    };
    const canCreate = md.global.Account.superAdmin || md.global.SysSettings.enableCreateProject;
    return (
      <div className="enterpriceContainer">
        <div className="flexRow alignItemsCenter flexWrap mBottom20">
          <div className="Font17 bold flex">{_l('我的组织')}</div>
          <Button type="link" onClick={() => this.handleInvitation()}>
            {_l('我的受邀信息')}
            {authCount ? ` (${authCount})` : ''}
          </Button>
          {canCreate && (
            <Button type="link" onClick={() => this.handleCreate()}>
              {_l('创建组织')}
            </Button>
          )}
          <Button type="primary" onClick={() => this.handleAdd()}>
            {_l('加入组织')}
          </Button>
        </div>
        <div className="flex minHeight0 overflowAuto">
          {unAuthList.length > 0 && <div className="bold mBottom10">{_l('待审核')}</div>}
          {unAuthList.map(item => (
            <EnterpriseCard key={item.projectId} card={item} getData={() => this.getData()} />
          ))}
          {this.renderSortableList()}
          {(closeProject?.allCount ?? 0) > 0 && (
            <button
              type="button"
              className="textSecondary mTop10"
              aria-expanded={expandCloseProject}
              onClick={() => this.setState({ expandCloseProject: !expandCloseProject })}
            >
              {_l('已关闭 %0', closeProject.allCount)}
            </button>
          )}
          {expandCloseProject &&
            (closeProject?.list || []).map(item => (
              <EnterpriseCard key={item.projectId} card={item} isClose getData={() => this.getData()} />
            ))}
        </div>
      </div>
    );
  }
}
