import { Component, Fragment } from 'react';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Icon, Radio } from 'ming-ui';
import account from 'src/api/account';
import common from 'src/pages/Personal/common';
import { pathCompletion } from 'src/utils/common';
import { getCurrentProject } from 'src/utils/project';
import Back from '../components/Back';

const EmptyProject = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--color-background-primary);
  padding: var(--space-8) 0 var(--space-6);
  margin: 10px 15px var(--space-5);
  border-radius: var(--radius-md);
  font-weight: 600;
  .joinNetwork,
  .createNetwork {
    padding: 0 var(--space-5);
    height: 36px;
    line-height: 36px;
    box-sizing: border-box;
    border-radius: var(--radius-sm);
    border: none;
    cursor: pointer;
    color: var(--color-white);
    font-size: var(--font-md);
    font-weight: 400;
  }
  .bgColorPrimary {
    background-color: var(--color-primary-solid);
    color: var(--color-on-primary);
  }
  .createNetwork {
    border-width: 1px;
    border-style: solid;
    background-color: var(--color-background-primary);
    &:active {
      background-color: var(--color-primary-solid);
      color: var(--color-on-primary) !important;
    }
    @media (hover: hover) {
      &:hover {
        background-color: var(--color-primary-solid);
        color: var(--color-on-primary) !important;
      }
    }
  }
  .colorPrimary {
    color: var(--color-primary-text);
  }
`;

const BottomSpace = styled.div`
  height: 30px;
`;

interface ProjectCardState {
  loading: boolean;
  visible: boolean;
  userInfo: HapApi.MD.Web.Ajax.ResultModel.User.UserModel | null | undefined;
}

class ProjectCard extends Component<any, ProjectCardState> {
  private cardRequestId = 0;

  constructor(props: ProjectCard['props']) {
    super(props);
    this.state = {
      loading: false,
      visible: false,
      userInfo: null,
    };
  }
  override componentWillUnmount() {
    this.cardRequestId++;
  }

  getUserCard() {
    const { item } = this.props;
    const { projectId } = item;
    const requestId = ++this.cardRequestId;
    this.setState({ loading: true });
    account
      .getUserCard({ projectId })
      .then(data => {
        if (requestId === this.cardRequestId) {
          this.setState({ userInfo: data?.user ?? null, loading: false });
        }
      })
      .catch(() => {
        if (requestId === this.cardRequestId) this.setState({ loading: false });
      });
  }
  handleChangeVisible = () => {
    const newVisible = !this.state.visible;
    this.setState({
      visible: newVisible,
    });
    if (newVisible && _.isEmpty(this.state.userInfo)) {
      this.getUserCard();
    }
  };
  getItems<T>(list: T[], key: keyof T) {
    const listInfo = list.map(item => item[key]);
    return listInfo.join(' ; ');
  }
  renderStatus({ userStatus }: { userStatus?: number }) {
    if (userStatus === common.USER_STATUS.UNAUDITED) {
      return _l('待审核');
    } else {
      return null;
    }
  }
  renderUserCard() {
    const { userInfo } = this.state;
    if (!userInfo) return null;
    const { departmentInfos = [], jobInfos = [] } = userInfo;
    return (
      <div className="mTop20 pTop20" style={{ borderTop: '1px solid var(--color-border-secondary)' }}>
        <div className="flexRow Font13 mBottom10">
          <div className="textSecondary mRight15">{_l('姓名')}</div>
          <div className="textPrimary flex">{userInfo.fullname}</div>
        </div>
        <div className="flexRow Font13 mBottom10">
          <div className="textSecondary mRight15">{_l('组织')}</div>
          <div className="textPrimary flex">{userInfo.companyName}</div>
        </div>
        <div className="flexRow Font13 mBottom10">
          <div className="textSecondary mRight15">{_l('部门')}</div>
          <div className="textPrimary flex">
            {departmentInfos?.length ? this.getItems(departmentInfos, 'departmentName') : _l('未填写')}
          </div>
        </div>
        <div className="flexRow Font13">
          <div className="textSecondary mRight15">{_l('职位')}</div>
          <div className="textPrimary flex">
            {jobInfos?.length ? this.getItems(jobInfos, 'jobName') : _l('未填写')}
          </div>
        </div>
      </div>
    );
  }
  override render() {
    const { item, checkedProjectId } = this.props;
    const { visible, loading } = this.state;
    return (
      <div className="projectWrapper bgPrimary pTop15 pBottom20 pLeft16 pRight16 mBottom10">
        <div className="flexRow">
          <div
            className="flex"
            onClick={() =>
              item.userStatus === common.USER_STATUS.UNAUDITED ? () => {} : this.props['checkCurrentProject'](item)
            }
          >
            <div className="Font18">
              <Radio
                checked={checkedProjectId === item.projectId}
                disabled={item.userStatus === common.USER_STATUS.UNAUDITED}
              >
                {item.companyName}
              </Radio>
            </div>
            <div className="Font12 textSecondary mTop15 mBottom16">
              {_l('组织门牌号 %0', item.projectCode)} {_l('(可用于邀请其他人加入该网络)')}
            </div>
            {item.userStatus !== common.USER_STATUS.UNAUDITED && (
              <div>
                <span className="textTertiary">{common.PROJECT_STATUS_TYPES_LABLE[item.projectStatus]}</span>
                {item.projectStatus === common.PROJECT_STATUS_TYPES.PAID && (
                  <span className="mLeft10" style={{ color: 'var(--color-success-text)' }}>
                    {_l('%0 到期', moment(item.currentLicense.endDate).format('YYYY-MM-DD'))}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flexRow valignWrapper textSecondary mLeft10" onClick={this.handleChangeVisible}>
            <div>{this.renderStatus(item)}</div>
            <Icon className="Font20" icon={visible ? 'expand_more' : 'navigate_next'} />
          </div>
        </div>
        {visible &&
          (loading ? (
            <div className="flexRow justifyContentCenter alignItemsCenter mTop10">
              <SpinLoading color="primary" />
            </div>
          ) : (
            this.renderUserCard()
          ))}
      </div>
    );
  }
}

class Enterprise extends Component<any, any> {
  constructor(props: Enterprise['props']) {
    super(props);

    const projectObj = getCurrentProject(
      localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId,
    );
    const currentProject = !_.isEmpty(projectObj) ? projectObj : { projectId: 'external', companyName: _l('外部协作') };

    this.state = {
      loading: true,
      projectList: [],
      checkedProjectId: currentProject.projectId,
    };
  }
  override componentDidMount() {
    this.getProjectList();
  }

  getProjectList = async () => {
    const result = await account.getProjectList({
      pageIndex: 1,
      pageSize: 500,
    });

    const { list = [] } = result;

    const projectList = list.map(item => {
      return {
        ...item,
        companyName: getCurrentProject(item.projectId).companyName || item.companyName,
      };
    });

    this.setState({ projectList, loading: false });
  };

  checkCurrentProject = (item: { projectId: string }) => {
    safeLocalStorageSetItem('currentProjectId', item.projectId);
    this.setState({ checkedProjectId: item.projectId });
  };
  renderNoProject = () => {
    let { checkedProjectId } = this.state;
    return (
      <Fragment>
        <EmptyProject>
          <div className="textPrimary Font17">{_l('您未拥有任何组织，申请加入组织')}</div>
          <div className="flexRow mTop28">
            <button
              type="button"
              className="joinNetwork bgColorPrimary hoverBgColorPrimaryDark mRight20"
              onClick={() => window.open(pathCompletion('/enterpriseRegister?type=add'), '__blank')}
            >
              {_l('加入组织')}
            </button>
            {/*<button
              type="button"
              className="createNetwork bgColorPrimary borderColorPrimary colorPrimary"
              onClick={() => window.open(pathCompletion('/enterpriseRegister?type=create'), '__blank')}
            >
              {_l('创建组织')}
            </button>*/}
          </div>
        </EmptyProject>
        <div
          className="externalEntry bgPrimary pTop20 pBottom20 pLeft16 pRight16 mBottom20 Font18"
          onClick={() => this.checkCurrentProject({ projectId: 'external' })}
        >
          <Radio checked={checkedProjectId === 'external'}>{_l('外部协作')}</Radio>
        </div>
      </Fragment>
    );
  };
  override render() {
    const { loading, projectList = [], checkedProjectId } = this.state;
    const projectObj = getCurrentProject(
      localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId,
    );
    const currentProject = !_.isEmpty(projectObj) ? projectObj : { projectId: 'external', companyName: _l('外部协作') };

    return (
      <div
        className="h100"
        style={{ background: 'var(--color-background-secondary)', paddingTop: 10, overflowY: 'auto' }}
      >
        {loading ? (
          <div className="flexRow justifyContentCenter alignItemsCenter h100">
            <SpinLoading color="primary" />
          </div>
        ) : currentProject && !_.isEmpty(projectList) ? (
          <Fragment>
            {projectList.map((item: { projectId: string; companyName?: string }, index: number) => (
              <ProjectCard
                key={item.projectId}
                item={item}
                index={index}
                checkedProjectId={checkedProjectId}
                checkCurrentProject={this.checkCurrentProject}
              />
            ))}
            <div
              className="externalEntry bgPrimary pTop20 pBottom20 pLeft16 pRight16 mBottom20 Font18"
              onClick={() => this.checkCurrentProject({ projectId: 'external' })}
            >
              <Radio checked={checkedProjectId === 'external'}>{_l('外部协作')}</Radio>
            </div>
            <BottomSpace />
          </Fragment>
        ) : (
          this.renderNoProject()
        )}
        {!loading && (
          <Back
            className="low"
            onClick={() => {
              history.back();
            }}
          />
        )}
      </div>
    );
  }
}

export default Enterprise;
