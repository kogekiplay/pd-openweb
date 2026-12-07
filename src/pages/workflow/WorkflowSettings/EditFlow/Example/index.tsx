import { Component, Fragment } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { CreateNode, NodeOperate } from '../components';

export default class Example extends Component<any, any> {
  constructor(props: { processId: string; item: { id: string; typeId: number } }) {
    super(props);
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { item } = this.props;

    if (!item.formulaValue) {
      return <div className="pLeft8 pRight8 blue">{_l('设置此节点')}</div>;
    }

    if (item.isException) {
      return (
        <div className="pLeft8 pRight8 yellow">
          <Icon icon="info_outline" className="Font18 mRight5" />
          {_l('异常')}
        </div>
      );
    }

    return (
      <Fragment>
        <div className="pLeft8 pRight8">
          <span className="textSecondary">{_l('运算：')}</span>
        </div>
      </Fragment>
    );
  }

  override render() {
    const { processId, item, disabled, selectNodeId, openDetail, isSimple } = this.props;

    return (
      <div className="flexColumn">
        <section className="workflowBox" data-id={item.id}>
          <div
            className={cx(
              'workflowItem',
              { workflowItemDisabled: disabled },
              { errorShadow: !!item.formulaValue && item.isException }, // 错误条件
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="workflow_function" className={cx('workflowAvatar', item.formulaValue ? 'BGBlueAsh' : 'BGGray')} />
            </div>
            <NodeOperate nodeClassName="BGBlueAsh" {...this.props} />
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
