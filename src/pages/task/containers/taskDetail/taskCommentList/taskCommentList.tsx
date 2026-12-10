import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import Commenter from 'src/components/comment/commenter';
import CommentList from 'src/components/comment/commentList';
import { getTaskAtData } from 'src/components/comment/mentionCandidates';
import type { RootState } from 'src/redux/types';
import { htmlDecodeReg } from 'src/utils/common';
import {
  addTaskDiscussions,
  discussionsAddMembers,
  removeTaskDiscussions,
  updateCommentList,
} from '../../../redux/actions';
import './taskCommentList.less';

export interface TaskCommentListState {
  onlyLookMe: boolean;
}

class TaskCommentList extends Component<any, TaskCommentListState> {
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      onlyLookMe: false,
    };
  }

  static defaultProps = {
    taskId: '',
    addPostSuccessCount: () => {},
    scrollToComment: () => {},
    manualRef: () => {},
  };

  /**
   * 更新讨论列表
   */
  updateCommentList = (data: ApiPayload) => {
    const { taskId, addPostSuccessCount } = this.props;

    addPostSuccessCount();
    this.props['dispatch'](updateCommentList(taskId, data));
  };

  /**
   * 回复讨论
   */
  onSubmit = (data: { newAccounts: string | ApiPayload[]; }) => {
    const { taskId } = this.props;

    this.props['dispatch'](addTaskDiscussions(taskId, data));
    if (data.newAccounts.length) {
      this.props['dispatch'](discussionsAddMembers(taskId, data.newAccounts));
    }

    this.props['scrollToComment']();
  };

  /**
   * 删除讨论回调
   */
  removeDiscussionsCallback = (discussionId: string) => {
    this.props['dispatch'](removeTaskDiscussions(this.props['taskId'], discussionId));
  };

  override render() {
    const { onlyLookMe } = this.state;
    const { taskId, taskDetails, manualRef } = this.props;
    const { data } = taskDetails[taskId];
    const discussions = this.props['taskDiscussions'][taskId] || [];
    const commenterProps = {
      sourceId: taskId,
      sourceType: (Commenter as typeof Commenter & { TYPES: { TASK: number } }).TYPES.TASK,
      appId: 'ab99d0bb-3249-46f9-8a60-6952cb76cac2',
      remark: taskId + '|' + htmlDecodeReg(data.taskName) + '|' + _l('任务'),
      storageId: taskId,
      forReacordDiscussion: true,
      atData: getTaskAtData(data, md.global.Account.accountId),
      projectId: data.projectID,
      selectGroupOptions: { projectId: data.projectID },
      onSubmit: this.onSubmit,
    };

    return (
      <Fragment>
        <div className="isOnlyLookBox">
          <span
            className={cx('isOnlyLook', { checked: onlyLookMe })}
            onClick={() => this.setState({ onlyLookMe: !onlyLookMe })}
          >
            <i className="operationCheckbox icon-ok bgColorPrimary borderColorPrimary" />
            {_l('只显示与我有关')}
          </span>
        </div>
        <CommentList
          isFocus={onlyLookMe}
          sourceId={taskId}
          sourceType={(CommentList as typeof CommentList & { TYPES: { TASK: number } }).TYPES.TASK}
          commentList={discussions}
          updateCommentList={this.updateCommentList}
          removeComment={this.removeDiscussionsCallback}
          manualRef={manualRef}
        >
          <Commenter {...commenterProps} />
        </CommentList>
      </Fragment>
    );
  }
}

export default connect((state: RootState) => state.task)(TaskCommentList);
