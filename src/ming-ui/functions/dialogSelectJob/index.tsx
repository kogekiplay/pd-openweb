import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Checkbox, Dialog, FunctionWrap, Icon, LoadDiv, ScrollView } from 'ming-ui';
import JobController from 'src/api/job';
import './style.less';

type Job = HapApi.MD.Web.Ajax.ResultModel.Project.JobModel & { entityId?: string | undefined };
interface JobDialogProps {
  projectId?: string | undefined;
  unique?: boolean | undefined;
  showCompanyName?: boolean | undefined;
  isAppRole?: boolean | undefined;
  overlayClosable?: boolean | undefined;
  visible?: boolean | undefined;
  onSave?: ((jobs: Job[]) => void) | undefined;
  onClose?: (() => void) | undefined;
}
interface JobDialogState {
  data: Job[] | undefined;
  selectData: Job[];
  loading: boolean;
  keywords: string;
  pageIndex: number;
  isMore: boolean | undefined;
}

class DialogSelectJob extends Component<JobDialogProps, JobDialogState> {
  declare searchRequst: _.DebouncedFuncLeading<() => void> | undefined;

  static defaultProps = {
    projectId: '',
    unique: false,
    onSave: () => {},
    onClose: () => {},
  };

  override state: JobDialogState = {
    data: [],
    selectData: [],
    loading: true,
    keywords: '',
    pageIndex: 1,
    isMore: false,
  };

  promise: ReturnType<typeof JobController.getJobs> | null = null;

  override componentDidMount() {
    this.fetchData();
  }

  fetchData() {
    const { projectId } = this.props;
    const { keywords, data = [], pageIndex = 1 } = this.state;
    this.setState({ isMore: false });
    if (this.promise && this.promise.abort) {
      this.promise.abort();
    }

    this.promise = JobController.getJobs({ keywords, projectId, pageIndex, pageSize: 10 });
    this.promise
      .then(result => {
        const list = pageIndex > 1 ? data.concat(result.list!) : result.list;
        this.setState({ data: list, loading: false, isMore: result.list && result.list.length >= 10 });
      })
      .catch(() => {
        this.setState({ loading: false });
      });
  }

  toggle(item: Job, checked: boolean) {
    const { unique } = this.props;
    let selectData = ([] as Job[]).concat(this.state.selectData);

    if (!checked) {
      _.remove(selectData, o => o.jobId === item.jobId);
    } else {
      if (unique) {
        selectData = [item];
      } else {
        selectData = selectData.concat(item);
      }
    }

    this.setState({ selectData });
  }
  onScrollEnd = () => {
    let { isMore, loading } = this.state;
    if (loading || !isMore) return;
    this.setState({ pageIndex: this.state.pageIndex + 1 }, () => {
      this.fetchData();
    });
  };
  renderContent() {
    const { loading, data = [], keywords, selectData } = this.state;

    if (loading) {
      return <LoadDiv />;
    }

    if (!data.length) {
      return (
        <div className="GSelect-NoData">
          <Icon icon="search" className="GSelect-iconNoData" />
          <p className="GSelect-noDataText">{keywords ? _l('搜索无结果') : _l('无结果')}</p>
        </div>
      );
    }

    return (
      <ScrollView className="h100" onScrollEnd={this.onScrollEnd}>
        {data.map((item, i) => {
          return (
            <Checkbox
              key={i}
              className="GSelect-department-row pointer"
              style={{ padding: '9px 5px' }}
              checked={!!_.find(selectData, o => o.jobId === item.jobId)}
              onClick={(checked: boolean) => this.toggle(item, !checked)}
              text={item.jobName}
            />
          );
        })}
      </ScrollView>
    );
  }

  renderResult() {
    const { selectData } = this.state;
    const { isAppRole } = this.props;

    return selectData.map((item, i) => {
      return (
        <div className="GSelect-result-subItem" key={`subItem-${i}`}>
          <div
            className="GSelect-result-subItem__avatar"
            style={isAppRole ? { background: 'unset', color: 'var(--color-text-tertiary)' } : {}}
          >
            <Icon icon="limit-principal" />
          </div>
          <div className="GSelect-result-subItem__name overflow_ellipsis">{item.jobName}</div>
          <div className="GSelect-result-subItem__remove" onClick={() => this.toggle(item, false)}>
            <Icon icon="close" />
          </div>
        </div>
      );
    });
  }

  override render() {
    const { onClose, projectId, onSave, showCompanyName, overlayClosable, visible } = this.props;
    const { keywords, selectData } = this.state;

    return (
      <Dialog
        visible={visible}
        title={_l('选择职位')}
        width={480}
        type="scroll"
        onCancel={onClose}
        overlayClosable={overlayClosable}
        onOk={() => {
          onSave!(selectData);
          onClose!();
        }}
      >
        <div className="selectJobContainer">
          <div className="selectJobContainer_search">
            <Icon icon="search" className="searchIcon" />
            <input
              name="functionsDialogSelectJob"
              autoComplete="off"
              type="text"
              className="searchInput"
              placeholder={_l('搜索职位')}
              value={keywords}
              onChange={evt => {
                this.setState({ keywords: evt.target.value, loading: true, pageIndex: 1, data: [] }, () => {
                  this.searchRequst = _.throttle(this.fetchData, 200);
                  this.searchRequst();
                });
              }}
            />
            <Icon
              icon="cancel"
              className={cx('searchClose', { Block: !!keywords.trim() })}
              onClick={() => this.setState({ keywords: '' })}
            />
          </div>
          {showCompanyName && (
            <div className="mTop12 Font13 overflow_ellipsis">
              {(_.find(md.global.Account.projects, o => o.projectId === projectId) || {}).companyName}
            </div>
          )}
          <div className="selectJobContent">{this.renderContent()}</div>
          <div className="GSelect-result-box">{this.renderResult()}</div>
        </div>
      </Dialog>
    );
  }
}

export default (props: JobDialogProps) => FunctionWrap(DialogSelectJob, { ...props });
