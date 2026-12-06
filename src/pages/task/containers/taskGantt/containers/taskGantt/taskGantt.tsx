import React, { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { DndProvider } from 'react-dnd';
import MouseBackEnd from '@mdfe/react-dnd-mouse-backend';
import _ from 'lodash';
import moment from 'moment';
import { LoadDiv } from 'ming-ui';
import ajaxRequest from 'src/api/taskCenter';
import type { RootState } from 'src/redux/types';
import config from '../../config/config';
import {
  changeTaskStatus,
  getTimeAxisSource,
  moreSubordinateTasks,
  updateDataSource,
  updateFolderSocketSource,
  updateSubordinateSocketSource,
} from '../../redux/actions';
import FolderToolbar from '../folderToolbar/folderToolbar';
import Members from '../members/members';
import SubordinateMembers from '../subordinateMembers/subordinateMembers';
import TimeAxis from '../timeAxis/timeAxis';
import TimeBarContainer from '../timeBarContainer/timeBarContainer';
import './taskGantt.less';

class TaskGantt extends Component<any, any> {
  private subscriptionTimer?: ReturnType<typeof setInterval>;
  private removeSocketListener?: () => void;

  constructor(props) {
    super(props);
    config.projectId = props.taskConfig.projectId;
    config.folderId = props.taskConfig.folderId;
    config.isRequestComplete = false;
  }

  override componentDidMount() {
    this.getSource();
    this.socketMonitor();

    // 项目下的时间视图
    if (config.folderId) {
      this.socketSubscribe();

      // 10分钟重新订阅一下
      this.subscriptionTimer = setInterval(() => {
        this.socketSubscribe();
      }, 600000);
    } else {
      // 10分钟重新订阅我的下属一下
      this.subscriptionTimer = setInterval(() => {
        if (this.props.accountTasksKV) {
          this.subordinateSocketSubscribe(this.props.accountTasksKV.map(item => item.account.accountId));
        }
      }, 600000);
    }
  }

  override componentWillUnmount() {
    clearInterval(this.subscriptionTimer);
    this.removeSocketListener?.();
  }

  /**
   * 获取数据
   */

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(this.props.taskConfig, prevProps.taskConfig)) {
        config.projectId = this.props.taskConfig.projectId;
        config.folderId = this.props.taskConfig.folderId;
        this.getSource();
      }
    }
  }

  /**
   * 获取数据
   */
  getSource() {
    // 项目
    if (config.folderId) {
      this.getFolderTaskGantt();
    } else {
      // 下属
      // 获取网络配置
      ajaxRequest.getSettingDefualtProjectId().then(source => {
        if (source.status) {
          this.getSetting(source.data);
        }
      });
    }
  }

  /**
   * 甘特图socket订阅
   */
  socketSubscribe() {
    IM.socket.emit('subscribe', { type: 'folder2', sourceId: config.folderId + '|' + md.global.Account.accountId });
  }

  /**
   * 甘特图socket监听
   */
  socketMonitor() {
    const { socket } = IM;
    const handleMessage = (data: {
      fid: string;
      id: string;
      data: { eventType: string; startTime?: string; deadline?: string }[];
    }) => {
      // 推回来的项目id就是当前项目并且当前视图还是甘特图  或  推回来的项目id包含当前网络id并且在我的下属时间tab
      if (
        config.folderId === data.fid ||
        (data.id.indexOf(config.projectId) >= 0 && $('.subordinateTabs .active').index() === 0)
      ) {
        let isDateUpdate = false;

        data.data.forEach(item => {
          if (item.eventType === 'U_time' || item.eventType === 'U_parent' || item.eventType === 'A_task') {
            // 开始时间小于最小时间
            if (item.startTime && moment(item.startTime) < moment(config.minStartTime)) {
              isDateUpdate = true;
              config.minStartTime = item.startTime;
            }

            // 截止时间大于最大时间
            if (item.deadline && moment(item.deadline) > moment(config.maxEndTime)) {
              isDateUpdate = true;
              config.maxEndTime = item.deadline;
            }
          }
        });

        // 时间变更
        if (isDateUpdate) {
          this.props.dispatch(getTimeAxisSource());
        }

        // 更新数据
        if (config.folderId === data.fid) {
          this.props.dispatch(updateFolderSocketSource(data));
        } else {
          this.props.dispatch(updateSubordinateSocketSource(data));
        }
      }
    };
    socket.on('subscribe message', handleMessage);
    this.removeSocketListener = () => socket.off('subscribe message', handleMessage);
  }

  /**
   * 我的下属甘特图socket订阅
   * @param {array} members
   */
  subordinateSocketSubscribe(members) {
    members.forEach((accountId: string) => {
      IM.socket.emit('subscribe', {
        type: 'subordinate',
        sourceId: `${config.projectId}|${md.global.Account.accountId}|${accountId}`,
      });
    });
  }

  /**
   * 获取项目下的任务
   */
  getFolderTaskGantt() {
    ajaxRequest.getFolderTaskGantt({ folderId: config.folderId }).then(source => {
      if (source.status) {
        // 服务器时间向上取整 + 1小时
        config.timeStamp = moment(source.data.timeStamp).add(1, 'h').format('YYYY-MM-DD HH:00');
        config.minStartTime = source.data.minTime;
        config.maxEndTime = source.data.maxTime;
        config.isRequestComplete = true;

        this.props.dispatch(getTimeAxisSource());
        this.props.dispatch(updateDataSource(source.data.accountTasksKV));
      } else {
        alert(_l('操作失败，请稍后重试'), 2);
      }
    });
  }

  /**
   * 获取单个网络的成员
   * @param {string} projectId
   */
  getSetting(projectId: string) {
    config.projectId = projectId;

    ajaxRequest.getSetting({ projectId }).then(source => {
      if (source.status) {
        // 默认最小时间
        if (this.props.stateConfig.currentView === config.VIEWTYPE.DAY) {
          config.minStartTime = moment().add(-6, 'w').format('YYYY-MM-DD HH:00');
        } else if (this.props.stateConfig.currentView === config.VIEWTYPE.WEEK) {
          config.minStartTime = moment().add(-12, 'w').format('YYYY-MM-DD HH:00');
        } else if (this.props.stateConfig.currentView === config.VIEWTYPE.MONTH) {
          config.minStartTime = moment().add(-24, 'w').format('YYYY-MM-DD HH:00');
        }

        // 默认最大时间
        config.maxEndTime = '';

        this.getFirstSubordinateTasks(source.data);
        this.subordinateSocketSubscribe(source.data.map(item => item.accountId));
      }
    });
  }

  /**
   * 第一次的下属任务
   * @param {array} members
   */
  getFirstSubordinateTasks(members) {
    const accountIds = [];
    members.forEach(item => {
      if (!item.hidden) {
        accountIds.push(item.accountId);
      }
    });
    const subordinateTasksKV = members.map(item => {
      return {
        account: item,
        tasks: [],
      };
    });

    ajaxRequest
      .getSubordinateTaskGantt({
        projectId: config.projectId,
        accountIds: accountIds,
        startTime: config.minStartTime,
        endTime: config.maxEndTime,
      })
      .then(source => {
        if (source.status) {
          // 加载完成
          config.isRequestComplete = true;
          // 服务器时间
          config.timeStamp = moment(source.data.timeStamp).add(1, 'h').format('YYYY-MM-DD HH:00');

          // 更新最大截止时间
          if (!config.maxEndTime || moment(config.maxEndTime) < moment(source.data.maxTime)) {
            config.maxEndTime = source.data.maxTime;
            this.props.dispatch(getTimeAxisSource());
          }

          // 数据填充
          source.data.accountTasksKV.forEach(item => {
            subordinateTasksKV.forEach(subordinate => {
              if (item.account.accountId === subordinate.account.accountId) {
                subordinate.tasks = item.tasks;
              }
            });
          });

          // 切换筛选任务进行中
          this.props.dispatch(changeTaskStatus(config.TASKSTATUS.NO_COMPLETED));
          // 更新数据
          this.props.dispatch(updateDataSource(subordinateTasksKV));
        }
      });
  }

  /**
   * 获取更多的下属任务
   * @param {array} accountIds
   * @param {string} startTime
   * @param {string} endTime
   * @return {object}
   */
  getMoreSubordinateTasks(accountIds, startTime, endTime) {
    config.isReady = false;

    ajaxRequest
      .getSubordinateTaskGantt({
        projectId: config.projectId,
        accountIds: accountIds,
        startTime,
        endTime,
      })
      .then(source => {
        if (source.status) {
          // 更新最大截止时间
          if (!config.maxEndTime || moment(config.maxEndTime) < moment(source.data.maxTime)) {
            config.maxEndTime = source.data.maxTime;
            this.props.dispatch(getTimeAxisSource());
          }

          // 更新数据
          this.props.dispatch(moreSubordinateTasks(source.data.accountTasksKV));

          // 无数据 或已经靠边了
          if (source.data.length || $('.timeBarContainer').scrollLeft() < 50) {
            $('.timeBarContainer').scrollLeft(50);
          }

          config.isReady = true;
        }
      });
  }

  override render() {
    return (
      <div className="taskGanttContainer flexColumn">
        <FolderToolbar showStaticGantt={!!config.folderId} />

        {config.isRequestComplete && this.props.accountTasksKV.length ? (
          <div className="ganttMain flex flexRow">
            {config.folderId ? (
              <Members />
            ) : (
              <SubordinateMembers
                getSetting={this.getSetting.bind(this)}
                getMoreSubordinateTasks={this.getMoreSubordinateTasks.bind(this)}
                subordinateSocketSubscribe={this.subordinateSocketSubscribe.bind(this)}
              />
            )}
            <div className="flex flexColumn">
              <TimeAxis />
              <TimeBarContainer getMoreSubordinateTasks={this.getMoreSubordinateTasks.bind(this)} />
            </div>
          </div>
        ) : (
          <div id="taskFilterLoading">
            <div className="loadingCenter">
              <LoadDiv />
            </div>
          </div>
        )}
      </div>
    );
  }
}

// react-dnd v11 把 DndProvider 声明为 React.FC<DndProviderProps>，而 @types/react 18
// 起 React.FC 不再隐含 children，于是传 children 会报 TS2322。这是 v11 类型定义早于
// React 18 改动导致的，不是用法错误。断言把 children 补回来。
// （同一处错误在 ViewConfig/customBtn/actionSet/index.tsx 已存在并已记入门禁基线，
//   那处按范围留给后续统一处理。）
const DndRoot = DndProvider as React.FC<React.PropsWithChildren<{ backend: any; context?: any }>>;

// react-dnd v9 起 DragDropContext(backend)(Comp) 被 <DndProvider> 取代。
// 保持原来的组合顺序：DnD 在外、connect 在内（与迁移前一致）。
// 写法照抄本仓库已在生产验证过的 ViewConfig/customBtn/actionSet/index.tsx:256。
const ConnectedTaskGantt = connect((state: RootState) => {
  const { accountTasksKV, stateConfig, taskConfig } = state.task;

  return {
    accountTasksKV,
    stateConfig,
    taskConfig,
  };
})(TaskGantt);

const DragTaskGantt = props => (
  <DndRoot context={window} backend={MouseBackEnd}>
    <ConnectedTaskGantt {...props} />
  </DndRoot>
);

export default DragTaskGantt;
