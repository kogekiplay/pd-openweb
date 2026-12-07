import { Component } from 'react';
import _ from 'lodash';
import { Dialog, Icon, LoadDiv, ScrollView } from 'ming-ui';
import Checkbox from 'ming-ui/components/Checkbox';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import departmentController from 'src/api/department';
import './index.less';

type DepartmentUser = { accountId?: string | undefined; avatar?: string | undefined; fullname?: string | undefined; job?: string | undefined };
interface Props {
  projectId?: string | undefined;
  departmentId?: string | undefined;
  selectedUsersIds: (string | undefined)[];
  visible?: boolean | undefined;
  isUnique?: boolean | undefined;
  maxCount?: number | undefined;
  callback?: ((accounts: DepartmentUser[]) => void) | undefined;
  onCancel?: (() => void) | undefined;
}
interface State {
  pageIndex: number;
  pageSize: number;
  keywords: string;
  selectedUsersIds: Props['selectedUsersIds'];
  dataList: DepartmentUser[];
  loading: boolean;
  isMore?: boolean;
}

export default class SelectDeptUser extends Component<Props, State> {
  private requestId = 0;
  private searchUsers = _.debounce(() => this.getData(), 500);

  constructor(props: Props) {
    super(props);
    this.state = {
      pageIndex: 1,
      pageSize: 20,
      keywords: '',
      selectedUsersIds: props.selectedUsersIds,
      dataList: [],
      loading: true,
    };
  }
  override componentDidMount() {
    this.getData();
  }

  override componentWillUnmount() {
    this.searchUsers.cancel();
    this.requestId++;
  }

  getData = () => {
    const requestId = ++this.requestId;
    const { projectId, departmentId } = this.props;
    const { keywords = '', pageIndex, pageSize, dataList } = this.state;
    this.setState({ loading: true });
    departmentController
      .pagedDeptAccountShrotInfos({
        projectId,
        departmentId,
        keywords: _.trim(keywords),
        pageIndex,
        pageSize,
      })
      .then(res => {
        if (requestId !== this.requestId) return;
        const { list = [], pageIndex } = res;
        this.setState({
          isMore: list.length >= pageSize,
          dataList: pageIndex === 1 ? list : dataList.concat(list),
          loading: false,
        });
      })
      .catch(() => {
        if (requestId === this.requestId) this.setState({ loading: false });
      });
  };

  checkedCurrentUser = (checked: boolean, user: DepartmentUser) => {
    const { isUnique, maxCount } = this.props;
    const { selectedUsersIds } = this.state;
    const copySelectedUsersIds = !checked
      ? selectedUsersIds.concat(user.accountId)
      : selectedUsersIds.filter(v => v !== user.accountId);

    if (!isUnique && maxCount && maxCount < copySelectedUsersIds.length) {
      alert(_l('最多选择%0人', maxCount), 2);
      return;
    }

    this.setState({
      selectedUsersIds: copySelectedUsersIds,
    });
  };

  onScrollEnd = () => {
    const { isMore, loading, pageIndex } = this.state;
    if (!isMore || loading) return;
    this.setState({ pageIndex: pageIndex + 1 }, this.getData);
  };

  onOk = () => {
    const { callback = () => {}, onCancel } = this.props;
    const { dataList, selectedUsersIds } = this.state;

    const accounts = dataList.filter(item => _.includes(selectedUsersIds, item.accountId));
    callback(accounts);
    onCancel!();
  };

  override render() {
    const { visible, onCancel = () => {} } = this.props;
    const { dataList, loading, selectedUsersIds, keywords = '' } = this.state;

    return (
      <Dialog title={_l('设置部门负责人')} visible={visible} onCancel={onCancel} onOk={this.onOk}>
        <div className="selectDepartmentUserContainer overflowHidden">
          <div className="selectDepartmentUserContainer_search">
            <span className="searchIcon icon-search"></span>
            <input
              name="dialogSelectDeptUser"
              autoComplete="off"
              type="text"
              className="searchInput"
              placeholder={_l('搜索成员')}
              onChange={e => {
                this.requestId++;
                this.setState({ keywords: e.target.value, pageIndex: 1, loading: true }, this.searchUsers);
              }}
            />
            <span className="searchClose icon-cancel"></span>
          </div>
          {!loading && _.isEmpty(dataList) ? (
            <div className="selectDepartmentUserContent emptyUserWrap flexColumn justifyContentCenter alignItemsCenter">
              <div className="iconWrap">
                <Icon icon="Empty_data" />
              </div>
              <div className="mTop10 textSecondary">{_.trim(keywords) ? _l('无搜索结果') : _l('暂无成员')}</div>
            </div>
          ) : (
            <div className="selectDepartmentUserContent">
              <ScrollView className="h100" onScrollEnd={this.onScrollEnd}>
                {dataList.map(item => {
                  const { accountId, avatar, fullname, job } = item;
                  return (
                    <div key={accountId} className="userItem">
                      <Checkbox
                        checked={_.includes(selectedUsersIds, accountId)}
                        onClick={(checked: boolean) => this.checkedCurrentUser(checked, item)}
                      />
                      <img className="circle userAvatar InlineBlock" src={avatar} alt={fullname} />
                      <span className="userName overflow_ellipsis">{fullname}</span>
                      <span className="profession overflow_ellipsis">{job}</span>
                    </div>
                  );
                })}
              </ScrollView>
              {loading && <LoadDiv />}
            </div>
          )}
        </div>
      </Dialog>
    );
  }
}

export const dialogSelectDeptUser = (props: Props) => FunctionWrap(SelectDeptUser, { ...props });
