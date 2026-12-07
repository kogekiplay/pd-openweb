import { Component } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { APP_TYPE } from '../../enum';
import { CreateNode, NodeOperate } from '../components';

export default class Authentication extends Component<any, any> {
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

    if (item.appId && item.isException) {
      return (
        <div className="pLeft8 pRight8 yellow">
          <Icon icon="info_outline" className="Font18 mRight5" />
          {_l('未获取返回参数')}
        </div>
      );
    }

    return (
      <div className="workflowContentInfo ellipsis">
        {item.appType === APP_TYPE.BASIC_AUTH && _l('Basic Auth 认证')}
        {item.appType === APP_TYPE.OAUTH2 && _l('OAuth 2.0 认证')}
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
              { errorShadow: item.appId && item.isException },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <Icon icon="key1" className={cx('workflowAvatar', item.appId ? 'BGBlueAsh' : 'BGGray')} />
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
