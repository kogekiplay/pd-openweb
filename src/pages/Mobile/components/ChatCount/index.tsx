import { Component, Fragment } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import discussionAjax from 'src/api/discussion';
import type { FormControl } from 'src/utils/controlTypes';
import { compatibleMDJS } from 'src/utils/project';
import retryableComponent from 'src/utils/retryableComponent';

const DiscussInfo = retryableComponent(() => import('mobile/Discuss'), {
  placeholder: () => <LoadDiv />,
  dismiss: props => props.onClose?.(),
});

const ChartCountWrap = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  width: auto;
  height: var(--control-lg);
  color: var(--color-text-secondary);
  text-align: center;
  line-height: var(--control-lg);
  border-radius: var(--radius-pill);
  background-color: var(--color-background-primary);
  box-shadow: var(--shadow-md);
  position: fixed;
  bottom: calc(60px + env(safe-area-inset-bottom, 0px));
  right: calc(var(--space-5) + env(safe-area-inset-right, 0px));
  z-index: 99;
  &.low {
    bottom: calc(var(--space-5) + env(safe-area-inset-bottom, 0px));
  }
`;

interface ChatCountProps {
  appId?: string | undefined;
  worksheetId?: string | undefined;
  rowId?: string | undefined;
  viewId?: string | undefined;
  projectId?: string | undefined;
  workId?: string | undefined;
  instanceId?: string | undefined;
  className?: string | undefined;
  allowExAccountDiscuss?: boolean | undefined;
  exAccountDiscussEnum?: number | undefined;
  autoOpenDiscuss?: boolean | undefined;
  recordDiscussSwitch?: boolean | undefined;
  recordLogSwitch?: boolean | undefined;
  originalData?: FormControl[] | undefined;
  onClick?: (() => void) | undefined;
  formData?: Array<{ type?: number | undefined }> | undefined;
  [key: string]: unknown;
}

export default class ChatCount extends Component<ChatCountProps, any> {
  private requestVersion = 0;

  constructor(props: ChatCountProps) {
    super(props);
    this.state = {
      discussionCount: 0,
      visible: false,
    };
  }

  override componentDidMount() {
    const { autoOpenDiscuss } = this.props;
    this.getDiscussionsCount();
    if (autoOpenDiscuss) {
      this.setState({ visible: true });
    }
  }

  override componentDidUpdate(previous: ChatCountProps) {
    const { worksheetId, rowId, allowExAccountDiscuss, exAccountDiscussEnum } = this.props;
    if (
      worksheetId !== previous.worksheetId ||
      rowId !== previous.rowId ||
      allowExAccountDiscuss !== previous.allowExAccountDiscuss ||
      exAccountDiscussEnum !== previous.exAccountDiscussEnum
    ) {
      this.getDiscussionsCount();
    }
  }

  override componentWillUnmount() {
    this.requestVersion++;
  }

  getDiscussionsCount = () => {
    const { worksheetId, rowId, allowExAccountDiscuss, exAccountDiscussEnum } = this.props;
    const version = ++this.requestVersion;
    let entityType = 0;

    //外部用户且未开启讨论 不能内部讨论
    if (md.global.Account.isPortal && allowExAccountDiscuss && exAccountDiscussEnum === 1) {
      entityType = 2;
    }

    discussionAjax
      .getDiscussionsCount({
        sourceId: worksheetId + '|' + rowId,
        sourceType: 8,
        entityType,
      })
      .then(
        res => {
          if (version === this.requestVersion) this.setState({ discussionCount: res.data });
        },
        _.noop,
      );
  };

  override render() {
    const {
      appId,
      worksheetId,
      rowId,
      viewId,
      onClick = _.noop,
      autoOpenDiscuss,
      originalData,
      className,
      recordDiscussSwitch,
      recordLogSwitch,
      projectId,
      workId,
      instanceId,
      ...rest
    } = this.props;
    const { discussionCount, visible } = this.state;
    return (
      <Fragment>
        <ChartCountWrap
          className={className}
          onClick={() => {
            compatibleMDJS(
              'showDiscussion',
              {
                projectId, // 网络ID
                appId, // 应用ID
                sheetId: worksheetId, // 工作表ID
                viewId: viewId, // 视图ID
                rowId, // 记录ID, 为空则打开工作表讨论/日志
                showLog: !md.global.Account.isPortal && recordLogSwitch, // 根据应用权限判断是否开启日志显示
                showDiscussion: recordDiscussSwitch, // 根据应用权限判断是否开启讨论显示
                controls: (this.props.formData || []).filter(v => v.type === 26), // 传入所有成员字段, 包含创建人, 最近修改人和拥有者
                workId,
                instanceId,
                success: (res: { count: number }) => {
                  // 给到最终讨论数量, 可能会有多次回调, 每次都更新计数即可
                  let count = res.count;
                  this.setState({ discussionCount: count });
                },
              },
              () => {
                this.setState({ visible: true });
                onClick();
              },
            );
          }}
        >
          <Icon icon={recordDiscussSwitch ? 'chat' : 'assignment'} className="TxtMiddle Font20" />
          {recordDiscussSwitch && <span className="mLeft5">{discussionCount}</span>}
        </ChartCountWrap>
        {visible && (
          <DiscussInfo
            isModal
            className="full"
            visible={visible}
            {...rest}
            appId={appId}
            worksheetId={worksheetId}
            rowId={rowId}
            viewId={viewId}
            originalData={originalData}
            projectId={projectId}
            discussionCount={discussionCount}
            getDiscussionsCount={this.getDiscussionsCount}
            onClose={() => {
              this.setState({
                visible: false,
              });
              if (autoOpenDiscuss) {
                window.mobileNavigateTo(location.pathname, true);
              }
            }}
            onAddCount={() => {
              this.setState({
                discussionCount: discussionCount + 1,
              });
            }}
          />
        )}
      </Fragment>
    );
  }
}
