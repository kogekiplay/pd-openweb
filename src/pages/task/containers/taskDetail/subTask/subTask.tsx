import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ClickAway from 'ming-ui/components/ClickAway';
import Textarea from 'ming-ui/components/Textarea';
import { dialogSelectUser, quickSelectUser } from 'ming-ui/functions';
import { expireDialogAsync } from 'src/components/upgradeVersion';
import type { RootState } from 'src/redux/types';
import config, { OPEN_TYPE } from '../../../config/config';
import { addSubTask, editTaskStatus, taskFoldStatus, updateTaskCharge, updateTaskName } from '../../../redux/actions';
import {
  afterAddTask,
  afterUpdateTaskCharge,
  afterUpdateTaskName,
  afterUpdateTaskStatus,
} from '../../../utils/taskComm';
import { checkIsProject, formatTaskTime, taskStatusDialog } from '../../../utils/utils';
import './subTask.less';

interface SingleItemProps {
  item: ApiPayload;
  clickOp: (arg0: string, arg1: string, arg2: string) => ApiPayload;
  editTaskStatus: (arg0: string, arg1: unknown) => ApiPayload;
  updateTaskName: (arg0: unknown, arg1: string, arg2: string) => ApiPayload;
  clickChargeAvatar: (arg0: unknown, arg1: string, arg2: string) => ApiPayload;
  switchTaskDetail: (arg0: string) => ApiPayload;
}

interface SubtaskProps {
  closeAddSubTask?: () => void;
  addSubTask: ApiPayload;
  taskId: string;
  taskDetails: ApiPayload;
  openType: ApiPayload;
  updateCallback: (arg0: unknown) => void;
  dispatch: (action: ApiPayload) => ApiPayload;
  taskFoldStatus: ApiPayload;
  switchTaskDetail: ApiPayload;
}

interface SubtaskState {
  value: string;
  addSubTask: boolean;
  accountId: string;
  avatar: string;
}

const ClickAwayable = ClickAway;
const statusTip = [
  _l('任务已锁定，无法操作'),
  _l('标记为未完成'),
  _l('任务已锁定，但我是创建者或负责人可以操作'),
  _l('标记完成'),
];

// 单条子任务
class SingleItem extends Component<any, any> {
  declare props: Readonly<SingleItemProps> & Record<string, unknown>;
  override shouldComponentUpdate(nextProps: SingleItemProps) {
    if (_.isEqual(nextProps, this.props)) {
      return false;
    }

    return true;
  }

  /**
   * 回车失去焦点
   */
  updateTaskNameKeyDown = (evt: { keyCode: number; currentTarget: { blur: () => void; }; preventDefault: () => void; }) => {
    if (evt.keyCode === 13) {
      evt.currentTarget.blur();
      evt.preventDefault();
    }
  };

  /**
   * opHtml
   */
  renderOpHtml() {
    const { charge, taskID, projectID } = this.props.item;

    return (
      <span
        className="textTertiary hoverColorPrimary pointer w100 oaButton updateSubTaskCharge"
        onClick={() => this.props.clickOp(projectID, taskID, charge.accountID)}
      >
        {_l('更改负责人')}
      </span>
    );
  }

  override render() {
    const { item } = this.props;
    const { charge, status, startTime, deadline, actualStartTime, completeTime, taskName, auth, locked, taskID } = item;
    const hasAuth = auth === config.auth.Charger || auth === config.auth.Member;
    let subTaskStatus = '';
    let tipMessage: string | undefined = '';

    if (auth === config.auth.None || auth === config.auth.Look) {
      if (status) {
        subTaskStatus = 'slideCompleteTask';
      } else if (locked) {
        subTaskStatus = 'slideMarkTaskLockedDisable';
        tipMessage = statusTip[0]!;
      } else {
        subTaskStatus = 'slideMarkDisable';
      }
    } else {
      if (status) {
        subTaskStatus = 'slideCompleteTask';
        tipMessage = statusTip[1];
      } else if (locked) {
        subTaskStatus = 'slideMarkTaskLocked';
        tipMessage = statusTip[2];
      } else {
        subTaskStatus = 'slideMarkTask';
        tipMessage = statusTip[3];
      }
    }

    return (
      <li className="flexRow">
        <div className="subTasksStatusWidth">
          <Tooltip title={tipMessage} placement="bottomRight">
            <span
              className={cx('updateTaskStatus', subTaskStatus)}
              onClick={() => hasAuth && this.props.editTaskStatus(taskID, status ? 0 : 1)}
            />
          </Tooltip>
        </div>
        <Textarea
          disabled={!hasAuth}
          className="flex subTaskName"
          minHeight={20}
          maxLength={100}
          defaultValue={taskName}
          spellCheck={false}
          onKeyDown={this.updateTaskNameKeyDown}
          onBlur={evt => this.props.updateTaskName(evt, taskID, taskName)}
        />
        <div className="subTaskOperator">
          <span
            className="subTaskTimer"
            dangerouslySetInnerHTML={{
              __html: formatTaskTime(status, startTime, deadline, actualStartTime, completeTime),
            }}
          />
          <span
            className="subTaskMembers"
            onClick={evt => hasAuth && this.props.clickChargeAvatar(evt, charge.accountID, taskID)}
          >
            <UserHead
              className={cx({ gray: charge.status !== 1 }, { opacity6: status })}
              user={{
                userHead: charge.avatar,
                accountId: charge.accountID,
              }}
              size={26}
              operation={hasAuth ? this.renderOpHtml() : null}
            />
          </span>
          <Tooltip title={_l('查看子任务详情和评论')} placement="bottomLeft">
            <span className="subTaskLink" onClick={() => this.props.switchTaskDetail(taskID)}>
              {item.totalItemCount || item.topicCount || item.subCount ? (
                <Icon icon="abstract" className="Font13" />
              ) : (
                <Icon icon="arrow-right-border" />
              )}
            </span>
          </Tooltip>
        </div>
      </li>
    );
  }
}

class Subtask extends Component<any, any> {
  declare props: Readonly<SubtaskProps> & Record<string, unknown>;
  declare state: Readonly<SubtaskState>;
  constructor(props: ApiPayload) {
    super(props);

    const isMe = props.taskDetails[props.taskId].data.charge.accountID === md.global.Account.accountId;

    this.state = {
      addSubTask: props.addSubTask,
      accountId: isMe ? 'user-undefined' : md.global.Account.accountId,
      avatar: isMe
        ? md.global.FileStoreConfig.pictureHost + '/UserAvatar/undefined.gif?imageView2/1/w/100/h/100/q/90'
        : md.global.Account.avatar,
      value: '',
    };
  }

  /**
   * 更改任务状态
   */

  override componentDidUpdate(prevProps: SubtaskProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.addSubTask) {
        this.setState({
          addSubTask: this.props.addSubTask,
        });
        prevProps.closeAddSubTask!();
      }

      if (this.props.taskId !== prevProps.taskId) {
        const isMe = this.props.taskDetails[this.props.taskId].data.charge.accountID === md.global.Account.accountId;
        this.setState({
          accountId: isMe ? 'user-undefined' : md.global.Account.accountId,
          avatar: isMe
            ? md.global.FileStoreConfig.pictureHost + '/UserAvatar/undefined.gif?imageView2/1/w/100/h/100/q/90'
            : md.global.Account.avatar,
        });
      }
    }
  }

  /**
   * 更改任务状态
   */
  editTaskStatus = (taskId: string, status: number) => {
    const callback = (source: ApiPayload) => {
      if (this.props.openType === OPEN_TYPE.slide) {
        afterUpdateTaskStatus(source, status, false);
      } else {
        this.props.updateCallback({ type: 'UPDATE_TASK_STATUS', tasks: source.tasks });
      }
    };

    taskStatusDialog(status, () => {
      this.props.dispatch(editTaskStatus(this.props.taskId, status, false, taskId, callback as () => void));
    });
  };

  /**
   * 更改任务名称
   */
  updateTaskName = (evt: { currentTarget: { value: string|undefined; }; }, taskID: string, oldTaskName: string) => {
    const taskName = _.trim(evt.currentTarget.value);

    const callback = () => {
      if (this.props.openType === OPEN_TYPE.slide) {
        afterUpdateTaskName(taskID, taskName);
      } else {
        this.props.updateCallback({ type: 'UPDATE_NAME', taskName });
      }
    };

    if (taskName === oldTaskName) {
      return;
    }

    if (taskName) {
      this.props.dispatch(updateTaskName(this.props.taskId, taskName, taskID, callback));
    } else {
      evt.currentTarget.value = oldTaskName;
    }
  };

  /**
   * 渲染添加任务
   */
  renderAddTask() {
    const { accountId, avatar, value } = this.state;

    return (
      <ClickAwayable
        component="li"
        className="flexRow bgColorPrimaryTransparent addSubTask"
        onClickAwayExceptions={['.selectUserBox', '#dialogBoxSelectUser_container']}
        onClickAway={this.addTask as unknown as (target: Node) => void}
      >
        <div className="subTasksStatusWidth">
          <span className="slideAddMarkTask cursorDefault" />
        </div>
        <Textarea
          className="flex subTaskName"
          minHeight={20}
          maxLength={100}
          value={value}
          isSelect
          spellCheck={false}
          onKeyDown={evt => this.addTask(evt)}
          onChange={value => this.setState({ value: value.replace(/[\r\n]/, '') })}
        />
        <div className="subTaskOperator">
          <span className="subTaskMembers">
            <img className="subChargeAvatar" src={avatar} onClick={evt => this.clickChargeAvatar(evt, accountId)} />
          </span>
          <span className="subTaskLink" />
        </div>
      </ClickAwayable>
    );
  }

  /**
   * 显示添加子任务块
   */
  showAddSubTaskModule = () => {
    const { data } = this.props.taskDetails[this.props.taskId];

    expireDialogAsync(data.projectID).then(() => {
      this.setState({ addSubTask: true });
    });
  };

  /**
   * 点击切换负责人
   */
  clickChargeAvatar = (evt: React.SyntheticEvent<HTMLElement>, accountId: string, taskId = '') => {
    const { data } = this.props.taskDetails[this.props.taskId];

    const updateChargeCallback = (user: { avatar?: string | undefined; accountId: string }) => {
      if (this.props.openType === OPEN_TYPE.slide) {
        afterUpdateTaskCharge(taskId, user.avatar, user.accountId);
      } else {
        this.props.updateCallback({ type: 'UPDATE_CHARGE', user });
      }
    };

    const callback = (users: ApiPayload) => {
      const user = users[0];

      if (taskId) {
        this.props.dispatch(updateTaskCharge(this.props.taskId, user, taskId, () => updateChargeCallback(user)));
      } else {
        this.setState({ accountId: user.accountId, avatar: user.avatar });
      }
    };

    quickSelectUser(evt.target, {
      sourceId: data.taskID,
      projectId: data.projectID,
      fromType: 2,
      selectedAccountIds: [accountId],
      showMoreInvite: false,
      includeUndefinedAndMySelf: true,
      SelectUserSettings: {
        selectedAccountIds: [accountId],
        projectId: checkIsProject(data.projectID) ? data.projectID : '',
        callback,
      },
      selectCb: callback,
    });
  };

  /**
   * 新建任务
   */
  addTask = (evt: { keyCode: number; preventDefault: () => void; target: ApiPayload }) => {
    const { accountId } = this.state;
    const { taskId, openType } = this.props;
    const { data } = this.props.taskDetails[taskId];
    const value = _.trim(this.state.value);

    const callback = (source: { stageID: string; taskName: string; name: string; parentID: string }) => {
      if (openType === OPEN_TYPE.slide) {
        source.stageID = data.stageID;
        source.taskName = source.name;
        source.parentID = taskId;
        afterAddTask(source);
      }
    };

    if (evt && evt.keyCode === 13) {
      evt.preventDefault();
    }

    // 点击外部全部关闭创建
    if (
      !$(evt || {})
        .add(evt.target)
        .closest('.addSubTask').length
    ) {
      this.setState({ addSubTask: false });
    }

    // 回车内容为空的时候
    if (!value && evt && evt.keyCode === 13) {
      alert(_l('任务名称不能为空'), 3);
      return;
    }

    if (
      (!$(evt || {})
        .add(evt.target)
        .closest('.addSubTask').length ||
        evt.keyCode === 13) &&
      value
    ) {
      this.props.dispatch(addSubTask(data.taskID, value, accountId, data.projectID, callback as () => void));
      this.setState({ value: '' });
    }
  };

  /**
   * 获取操作权限
   */
  getOperatorAuth() {
    const { data } = this.props.taskDetails[this.props.taskId];

    return data.auth === config.auth.Charger || data.auth === config.auth.Member;
  }

  callback = (user: { avatar?: string | undefined; accountId: string }, taskId: string) => {
    if (this.props.openType === OPEN_TYPE.slide) {
      afterUpdateTaskCharge(taskId, user.avatar, user.accountId);
    } else {
      this.props.updateCallback({ type: 'UPDATE_CHARGE', user });
    }
  };

  clickOp = (projectId: string, taskId: string, accountId: string) => {
    dialogSelectUser({
      sourceId: taskId,
      title: _l('选择负责人'),
      showMoreInvite: false,
      fromType: 2,
      SelectUserSettings: {
        includeUndefinedAndMySelf: true,
        selectedAccountIds: [accountId],
        projectId: checkIsProject(projectId) ? projectId : '',
        unique: true,
        callback: users => {
          const user = users[0];
          this.props.dispatch(updateTaskCharge(this.props.taskId, user, taskId, () => this.callback(user, taskId)));
        },
      },
    });
  };

  /**
   * 更改任务详情的收起展开
   */
  updateTaskFoldStatus = () => {
    this.props.dispatch(taskFoldStatus(this.props.taskId, 'subTask'));
  };

  override render() {
    const { addSubTask } = this.state;
    const { data } = this.props.taskDetails[this.props.taskId];
    const subTask = data.subTask || [];
    const isHidden = _.includes(this.props.taskFoldStatus[this.props.taskId] || [], 'subTask');

    if (!subTask.length && !addSubTask) {
      return null;
    }

    return (
      <div className="taskContentBox">
        <div className="subTaskBox">
          <Tooltip title={_l('子任务')}>
            <span className="subTaskIcon">
              <Icon icon="task-card" />
            </span>
          </Tooltip>
          <div className="subTaskHeader Font14">
            {_l('子任务')}
            <span className="subTaskComplete mLeft5">{_.filter(subTask, item => item.status === 1).length}</span>/
            <span className="subTaskSum">{subTask.length}</span>
            <Tooltip
              title={_l(
                '如果分解后的任务比较复杂、需要分别指派负责人，或需要在每条任务中分别记录跟进情况的，建议使用子任务。其他情况下，建议使用检查清单来做关键结果追踪，支持将重要检查项一键转为任务',
              )}
            >
              <span className="subTaskMessage mLeft5">
                <Icon icon="info" className="Font16" />
              </span>
            </Tooltip>
            <Tooltip title={isHidden ? _l('展开') : _l('收起')}>
              <span className="Right">
                <Icon
                  icon={isHidden ? 'arrow-down-border' : 'arrow-up-border'}
                  className="pointer colorPrimary"
                  onClick={this.updateTaskFoldStatus}
                />
              </span>
            </Tooltip>
          </div>
          {!isHidden ? (
            <Fragment>
              <ul className="subTaskList">
                {subTask.map((item: { taskID: string }) => (
                  <SingleItem
                    key={item.taskID}
                    item={item}
                    editTaskStatus={this.editTaskStatus as (id: string, status: unknown) => void}
                    updateTaskName={this.updateTaskName as (event: unknown, id: string, name: string) => void}
                    clickChargeAvatar={this.clickChargeAvatar as (event: unknown, id: string, task: string) => void}
                    switchTaskDetail={this.props.switchTaskDetail}
                    clickOp={this.clickOp}
                  />
                ))}
                {addSubTask && this.renderAddTask()}
              </ul>
              {!addSubTask && this.getOperatorAuth() && (
                <span className="addSubTaskBtn pointer colorPrimary" onClick={this.showAddSubTaskModule}>
                  <Icon icon="plus" />
                  {_l('添加子任务')}
                </span>
              )}
            </Fragment>
          ) : null}
        </div>
      </div>
    );
  }
}

export default connect((state: RootState) => state.task)(Subtask);
