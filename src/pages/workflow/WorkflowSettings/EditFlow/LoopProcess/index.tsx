import { Component, Fragment } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { pathCompletion } from 'src/utils/common';
import { ACTION_ID } from '../../enum';
import { CreateNode, NodeOperate } from '../components';

export default class LoopProcess extends Component<any, any> {
  constructor(props: LoopProcess['props']) {
    super(props);
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { item } = this.props;

    return (
      <div className="pLeft8 pRight8 flexRow alignItemsCenter">
        <div className="ellipsis">
          {item.subProcessId ? (
            <Fragment>
              <span className="textSecondary">
                {item.actionId === ACTION_ID.CONDITION_LOOP ? _l('满足条件时循环：') : _l('循环指定次数：')}
              </span>
              {item.subProcessName || <span style={{ color: 'var(--color-error-text)' }}>{_l('流程已删除')}</span>}
            </Fragment>
          ) : (
            _l('设置此节点')
          )}
        </div>
        {item.subProcessId && item.subProcessName && (
          <Icon
            icon="task-new-detail"
            className="mLeft5 Font12 colorPrimary hoverColorPrimaryDark"
            onMouseDown={this.openSubProcess}
          />
        )}
        <div className="flex" />
      </div>
    );
  }

  openSubProcess = (evt: React.MouseEvent<HTMLElement>) => {
    const { item } = this.props;

    evt.stopPropagation();
    window.open(pathCompletion(`/workflowedit/${item.subProcessId}`));
  };

  override render() {
    const { processId, item, disabled, selectNodeId, openDetail, isSimple } = this.props;

    return (
      <div className="flexColumn">
        <section className="workflowBox" data-id={item.id}>
          <div
            className={cx(
              'workflowItem',
              { workflowItemDisabled: disabled },
              { errorShadow: item.subProcessId && item.isException },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="arrow_loop" className="workflowAvatar BGBlueAsh" />
            </div>
            <NodeOperate nodeClassName="BGBlueAsh" {...this.props} noCopy={true} />
            <div className="workflowContent Font13">
              {isSimple ? (
                <span className="pLeft8 pRight8 textSecondary">{_l('加载中...')}</span>
              ) : (
                this.renderContent()
              )}
            </div>
          </div>
          <CreateNode {...this.props} />
        </section>
      </div>
    );
  }
}
