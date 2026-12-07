import { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { AGENT_TOOLS, APP_TYPE } from '../../enum';
import { getToolName } from '../../utils';
import { CreateNode, NodeOperate } from '../components';

const TOOLS_ITEM = styled.span`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--color-mingo);
  background: var(--color-mingo-transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-lg);
  margin-right: var(--space-1);
  margin-top: 5px;
  position: relative;
  &.executing {
    border: 5px solid var(--color-background-card);
    font-size: var(--font-xs);
    & ~ span:not(.executing) {
      color: var(--color-text-secondary);
      background: var(--color-background-disabled) !important;
    }
  }
  .icon-agent_loading {
    position: absolute;
    color: var(--color-link-hover);
    display: inline-block;
    animation: rotate 1.2s linear infinite;
    font-size: 32px;
  }
`;

type WorkflowAgentTool = { type: keyof typeof AGENT_TOOLS; configs: Array<{ nodeId: string }> };

export default class Agent extends Component<any, any> {
  constructor(props: Readonly<object>) {
    super(props);
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { item, processId, workflowTestRunning } = this.props;

    if (!item.appId) {
      return <div className="pLeft8 pRight8 blue">{_l('设置此节点')}</div>;
    }

    if (item.isException) {
      return (
        <div className="pLeft8 pRight8 yellow">
          <Icon icon="info_outline" className="Font18 mRight5" />
          {_l('节点存在异常')}
        </div>
      );
    }

    return (
      <Fragment>
        <div className={cx('pLeft8 pRight8', { 'pTop3 pBottom3': item.tools.length })}>
          <span className="textSecondary">
            {getToolName(workflowTestRunning[`${processId}_${item.id}`]?.toolName) ||
              (item.appId === 'auto'
                ? _l('自动选择模型')
                : _.includes(['O3', 'O4-mini'], item.appId)
                  ? _.lowerFirst(item.appId)
                  : item.appId)}
          </span>
          <div className="flexRow mTop2" style={{ flexWrap: 'wrap' }}>
            {item.tools.map((o: WorkflowAgentTool, index: number) => {
              const tool = AGENT_TOOLS[o.type];
              const { status } =
                workflowTestRunning[
                  `${processId}_${item.id}_${_.includes([5, 6], o.type) ? o.configs[0]!.nodeId : tool.name}`
                ] || {};

              return (
                <TOOLS_ITEM key={index} className={cx({ executing: status === 0 })}>
                  <Icon icon={tool.icon?.replace(/^icon-/, '')} />
                  {status === 0 && <Icon icon="agent_loading" />}
                </TOOLS_ITEM>
              );
            })}
          </div>
        </div>
      </Fragment>
    );
  }

  override render() {
    const { processId, item, disabled, selectNodeId, openDetail, isSimple, data, startEventId, moduleType } =
      this.props;

    return (
      <div className="flexColumn">
        <section className="workflowBox" data-id={item.id}>
          <div
            className={cx(
              'workflowItem',
              { workflowItemDisabled: disabled },
              { errorShadow: item.appId && item.isException },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="AI_Agent" className={cx('workflowAvatar', item.appId ? 'BGDarkViolet' : 'BGGray')} />
            </div>
            <NodeOperate
              nodeClassName="BGDarkViolet"
              {...this.props}
              noDelete={
                (data[startEventId]?.appType === APP_TYPE.CHATBOT && data[startEventId].nextId === item.id) ||
                moduleType === 1
              }
            />
            <div className="workflowContent Font13">
              {isSimple ? (
                <span className="pLeft8 pRight8 textSecondary">{_l('加载中...')}</span>
              ) : (
                this.renderContent()
              )}
            </div>
          </div>
          <CreateNode {...this.props} disabled={moduleType === 1} />
        </section>
      </div>
    );
  }
}
