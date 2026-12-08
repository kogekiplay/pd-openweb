import { Component } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { replaceField } from '../../utils';
import { CreateNode, MembersName, NodeOperate } from '../components';

export default class Email extends Component<any, any> {
  /**
   * 渲染内容
   */
  renderContent() {
    const { item } = this.props;

    if (!item.accounts.length) {
      return <div className="pLeft8 pRight8 blue">{_l('设置此节点')}</div>;
    }

    if (item.isException) {
      return (
        <div className="pLeft8 pRight8 red">
          <Icon icon="report" className="Font18 mRight5" />
          {_l('未完成邮件设置')}
        </div>
      );
    }

    return (
      <div className="pLeft8 pRight8">
        <div className="pTop5">
          <span className="textSecondary">{_l('收件人：')}</span>
          <MembersName {...this.props} accounts={item.accounts} />
        </div>
        <div className="pBottom5 mTop4">
          <span className="textSecondary">{_l('主题：')}</span>
          <span>{replaceField(item.emailSubject, item.formulaMap) || _l('无主题')}</span>
        </div>
      </div>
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
              { errorShadow: !!item.accounts.length && item.isException },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="workflow_email" className={cx('workflowAvatar', item.accounts.length ? 'BGBlue' : 'BGGray')} />
            </div>
            <NodeOperate nodeClassName="BGBlue" {...this.props} />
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
