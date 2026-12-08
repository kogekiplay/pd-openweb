type Job = { jobId?: string | undefined; jobName?: string | undefined; name?: string | undefined };
type SelectJobProps = { projectId?: string | undefined; visible?: boolean | undefined; onSave: (jobs: Job[] | undefined) => void; onClose: () => void; [key: string]: unknown };
type SelectJobState = {
  jobList: Job[];
  selectJobs?: Job[] | undefined;
  keywords?: string | undefined;
  pageIndex?: number | undefined;
  isLoading: boolean;
  isMore: boolean;
};

import { Component } from 'react';
import { Button, Checkbox, Popup } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, ScrollView } from 'ming-ui';
import jobAjax from 'src/api/job.js';
import './index.less';

export default class SelectJob extends Component<SelectJobProps, SelectJobState> {
  private searchId = 0;
  private inFlight = new Set<string>();

  constructor(props: SelectJobProps) {
    super(props);
    this.state = {
      jobList: [],
      isLoading: false,
      isMore: false,
    };
  }
  override componentDidMount() {
    this.getData();
  }
  override componentWillUnmount() {
    this.searchId++;
    this.inFlight.clear();
  }

  getData = () => {
    const { projectId } = this.props;
    const { keywords, pageIndex = 1, jobList = [] } = this.state;
    const searchId = this.searchId;
    const requestKey = JSON.stringify([projectId, keywords, pageIndex]);
    if (this.inFlight.has(requestKey)) return;
    this.inFlight.add(requestKey);
    this.setState({ isLoading: true });
    jobAjax
      .getJobs({ projectId, keywords, pageIndex, pageSize: 20 })
      .then(res => {
        if (searchId !== this.searchId) return;
        this.setState({
          jobList: pageIndex === 1 ? res.list! : jobList.concat(res.list!),
          pageIndex: pageIndex + 1,
          isMore: res.list!.length >= 20,
          isLoading: false,
        });
      })
      .catch(() => {
        if (searchId === this.searchId) this.setState({ isLoading: false });
      })
      .finally(() => {
        if (searchId === this.searchId) this.inFlight.delete(requestKey);
      });
  };
  handleSearch = () => {
    this.searchId++;
    this.inFlight.clear();
    this.setState(
      {
        pageIndex: 1,
      },
      () => {
        this.getData();
      },
    );
  };
  handleSave = () => {
    const { selectJobs } = this.state;
    this.props['onSave'](selectJobs);
    this.props['onClose']();
  };
  renderSearch() {
    const { keywords } = this.state;
    return (
      <div className="searchWrapper">
        <Icon icon="h5_search" />
        <form
          action="#"
          className="flex"
          onSubmit={e => {
            e.preventDefault();
          }}
        >
          <input
            name="selectJob"
            autoComplete="off"
            type="search"
            placeholder={_l('搜索职位')}
            className="Font14"
            value={keywords}
            onChange={e => {
              this.setState({ keywords: e.target.value });
            }}
            onKeyDown={event => {
              event.which === 13 && this.handleSearch();
            }}
            onBlur={this.handleSearch}
          />
        </form>
        {keywords ? (
          <Icon
            icon="workflow_cancel"
            onClick={() => {
              this.setState(
                {
                  keywords: '',
                },
                this.handleSearch,
              );
            }}
          />
        ) : null}
      </div>
    );
  }
  onScrollEnd = () => {
    let { isMore, isLoading } = this.state;
    if (!isMore || isLoading) return;
    this.getData();
  };
  renderSelected() {
    const { selectJobs = [] } = this.state;
    return (
      <div className={cx('selectedWrapper', { hide: _.isEmpty(selectJobs) })}>
        <ScrollView style={{ maxHeight: 92, minHeight: 46 }}>
          {selectJobs.map(item => (
            <span className="selectedItem" key={item.jobId}>
              <span>{item.jobName}</span>
              <Icon
                icon="close"
                className="textTertiary Font15"
                style={{
                  minWidth: 36,
                  minHeight: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '-6px -10px -6px 0',
                }}
                onClick={() => {
                  const { selectJobs } = this.state;
                  this.setState({
                    selectJobs: selectJobs!.filter(it => it.jobId !== item.jobId),
                  });
                }}
              />
            </span>
          ))}
        </ScrollView>
      </div>
    );
  }
  checkJobs = (item: Job) => {
    const { unique } = this.props;
    const { selectJobs = [] } = this.state;
    const selectJobsIds = selectJobs.map(item => item.jobId);
    let isSelected = _.includes(selectJobsIds, item.jobId);
    let copySelectJobs = [...selectJobs];

    if (!isSelected) {
      !unique && copySelectJobs.push(item);
      this.setState({ selectJobs: !unique ? copySelectJobs : [item] });
    } else {
      this.setState({ selectJobs: selectJobs.filter(it => it.jobId !== item.jobId) });
    }
  };
  renderList = () => {
    const { jobList = [], selectJobs = [] } = this.state;
    const selectJobsIds = selectJobs.map(item => item.jobId);
    return (
      <ScrollView className="flex jobList" onScrollEnd={this.onScrollEnd}>
        {jobList.map(item => (
          <div key={item.jobId} className="flexRow jobItem" onClick={() => this.checkJobs(item)}>
            <Checkbox
              className="mLeft10 mRight10"
              checked={_.includes(selectJobsIds, item.jobId)}
              onClick={() => this.checkJobs(item)}
            ></Checkbox>
            <div className="flex jobName ellipsis textPrimary">{item.jobName}</div>
          </div>
        ))}
      </ScrollView>
    );
  };
  renderContent = () => {
    return (
      <div className="flex flexColumn overflowHidden">
        {this.renderSearch()}
        {this.renderSelected()}
        {this.renderList()}
      </div>
    );
  };
  override render() {
    const { visible, onClose } = this.props;
    return (
      <Popup visible={visible!} onClose={onClose} className="mobileModal full">
        <div className="selectUserModal flexColumn h100">
          {this.renderContent()}
          <div className="flexRow bgPrimary pAll10">
            <Button className="flex mLeft6 mRight6 textSecondary bold Font14" onClick={onClose}>
              {_l('取消')}
            </Button>
            <Button className="flex mLeft6 mRight6 bold Font14" onClick={this.handleSave} color="primary">
              {_l('确定')}
            </Button>
          </div>
        </div>
      </Popup>
    );
  }
}
