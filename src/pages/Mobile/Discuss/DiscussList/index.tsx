import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { ActionSheet, List, SpinLoading } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import { MobilePersonalInfo, PullToRefreshWrapper } from 'ming-ui';
import { Icon } from 'ming-ui';
import AttachmentFiles from 'mobile/components/AttachmentFiles';
import type { RootState } from 'src/redux/types';
import { dateConvertToUserZone } from 'src/utils/project';
import Message from '../Message';
import * as actions from '../redux/actions';
import withoutDisussion from './assets/withoutDisussion.svg';
import './index.less';

class DiscussList extends Component<Record<string, any> & { dispatch?: any; onReply?: any }, Record<string, any> & { pageIndex?: any }> {
  declare actionSheetHandler: { close: () => void } | undefined;

  constructor(props: any) {
    super(props);
    this.state = {
      loading: true,
      isMore: true,
      pageIndex: 1,
      personalInfoVisible: false,
      accountId: null,
    };
  }
  override componentDidMount() {
    this.getSheetDiscussion(this.state.pageIndex);
  }
  override componentDidUpdate(prevProps: typeof this.props) {
    const { worksheetId, rowId, entityType, dispatch } = this.props;
    if (worksheetId === prevProps['worksheetId'] && rowId === prevProps['rowId'] && entityType === prevProps['entityType']) return;
    dispatch(actions.emptySheetDiscussion());
    this.setState({ pageIndex: 1, isMore: true });
    this.getSheetDiscussion(1);
  }
  override componentWillUnmount() {
    this.actionSheetHandler && this.actionSheetHandler!.close();
    this.props.dispatch(actions.emptySheetDiscussion());
  }
  getSheetDiscussion(pageIndex: number, isPullRefreshing = false) {
    const { worksheetId, rowId, entityType } = this.props;

    if (!isPullRefreshing) {
      this.setState({ loading: true });
    }

    this.props.dispatch(
      actions.getSheetDiscussion(
        {
          pageIndex,
          worksheetId,
          rowId,
          entityType,
        },
        (isMore, succeeded) => {
          if (!succeeded) {
            this.setState({ loading: false });
            return;
          }
          this.setState({
            pageIndex,
            loading: false,
            isMore,
          });
        },
      ),
    );
  }
  openActionSheet(discussionId: any) {
    const { rowId } = this.props;
    const BUTTONS = [{ name: _l('删除评论'), class: 'Red', icon: 'trash', iconClass: 'Font18' }];
    this.actionSheetHandler = ActionSheet.show({
      actions: BUTTONS.map(item => {
        return {
          key: item.icon,
          text: (
            <div className={item.class}>
              <Icon className={cx('mRight10', item.iconClass)} icon={item.icon} />
              <span className="Bold">{item.name}</span>
            </div>
          ),
        };
      }),
      extra: (
        <div className="flexRow header">
          <span className="Font13">{_l('讨论')}</span>
          <div className="closeIcon" onClick={() => this.actionSheetHandler!.close()}>
            <Icon icon="close" />
          </div>
        </div>
      ),
      onAction: (_action, index) => {
        if (index === 0) {
          this.props.dispatch(actions.removeSheetDiscussion(discussionId, rowId));
        }

        this.actionSheetHandler!.close();
      },
    });
  }
  handleEndReached = (event: any) => {
    const { target } = event;
    const { loading, isMore } = this.state;
    const isEnd = target.scrollHeight - target.scrollTop <= target.clientHeight;

    if (isEnd && !loading && isMore) {
      this.getSheetDiscussion(this.state.pageIndex + 1);
    }
  };
  handlePullToRefresh = () => {
    const { refreshDiscussCount } = this.props;
    this.getSheetDiscussion(1, true);
    if (refreshDiscussCount) refreshDiscussCount();
  };
  openPersonalInfoPopup = ({ accountId }: { accountId?: string; [key: string]: any }) => {
    this.setState({
      personalInfoVisible: true,
      accountId,
    });
  };
  renderItem(item: any) {
    return (
      <List.Item
        key={item.discussionId}
        prefix={<img src={item.createAccount.avatar} onClick={() => this.openPersonalInfoPopup(item.createAccount)} />}
      >
        <div className="flexRow alignItemsCenter">
          <div className="flex Font14 textPrimary bold breakAll">
            <span>{item.createAccount.fullname}</span>
            {!!item.replyId && (
              <Fragment>
                <span className="textSecondary mLeft5 mRight5">{_l('回复')}</span>
                <span>{item.replyAccount.fullname}</span>
              </Fragment>
            )}
          </div>
          <div className="valignWrapper Font14 textTertiary">
            {item.createAccount.accountId === md.global.Account.accountId && (
              <Icon
                className="mLeft5 Font22"
                icon="more_horiz"
                style={{
                  minWidth: 36,
                  minHeight: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onClick={this.openActionSheet.bind(this, item.discussionId)}
              />
            )}
          </div>
        </div>
        <div className="content Font14 textPrimary mTop6 mBottom6">
          <Message item={item} openPersonalInfoPopup={this.openPersonalInfoPopup} />
        </div>
        {!!item.attachments.length && <AttachmentFiles attachments={item.attachments} width="49%" />}
        <div className="textTertiary Font12">{createTimeSpan(dateConvertToUserZone(item.createTime))}</div>
        <div
          className="Absolute replyBtn pRight15 pTop20 TxtRight"
          onClick={() => {
            this.props.onReply(item.discussionId, item.createAccount.fullname);
          }}
        >
          <Icon icon="chat" className="Font20 textDisabled" />
        </div>
      </List.Item>
    );
  }
  override render() {
    const { loading, isMore, personalInfoVisible, accountId } = this.state;
    const { sheetDiscussions, appId, projectId } = this.props;

    return (
      <Fragment>
        {_.isEmpty(sheetDiscussions) ? (
          <div className={cx('sheetDiscussionEmptyBox h100', { 'valignWrapper justifyContentCenter': loading })}>
            {loading ? (
              <SpinLoading color="primary" />
            ) : (
              <PullToRefreshWrapper onRefresh={this.handlePullToRefresh}>
                <div className="flexRow alignItemsCenter justifyContentCenter h100">
                  <div className="withoutData flexColumn alignItemsCenter">
                    <img src={withoutDisussion} className="mBottom15" />
                    <span className="text">{_l('暂无讨论')}</span>
                  </div>
                </div>
              </PullToRefreshWrapper>
            )}
          </div>
        ) : (
          <div className="sheetDiscussList h100" onScroll={this.handleEndReached}>
            <PullToRefreshWrapper onRefresh={this.handlePullToRefresh}>
              <List>{sheetDiscussions.map((item: any) => this.renderItem(item))}</List>
              {isMore && (
                <div className="flexRow justifyContentCenter">{loading ? <SpinLoading color="primary" /> : null}</div>
              )}
            </PullToRefreshWrapper>
          </div>
        )}
        {sheetDiscussions?.length > 0 && (
          <MobilePersonalInfo
            visible={personalInfoVisible}
            accountId={accountId}
            appId={appId}
            projectId={projectId}
            onClose={() =>
              this.setState({
                personalInfoVisible: false,
              })
            }
          />
        )}
      </Fragment>
    );
  }
}

export default connect((state: RootState) => {
  const { sheetDiscussions } = state.mobile;
  return {
    sheetDiscussions,
  };
})(DiscussList);
