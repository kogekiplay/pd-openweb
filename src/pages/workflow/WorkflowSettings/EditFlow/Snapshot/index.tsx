import { Component, Fragment } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { CreateNode, NodeOperate } from '../components';

export default class Snapshot extends Component<any, any> {
  constructor(props: { processId: string; item: { id: string; typeId: number } }) {
    super(props);
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { item } = this.props;

    if (!item.appId) {
      return <div className="pLeft8 pRight8 blue">{_l('设置此节点')}</div>;
    }

    return (
      <Fragment>
        <div className="pLeft8 pRight8">
          <span className="textSecondary">{_l('获取：')}</span>
          {item.actionId === '1' ? _l('自定义页面') : item.actionId === '2' ? _l('统计图表') : _l('链接地址')}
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
              { errorShadow: !!item.appId && item.isException },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="camera_alt" className={cx('workflowAvatar', item.appId ? 'BGBlueAsh' : 'BGGray')} />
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
