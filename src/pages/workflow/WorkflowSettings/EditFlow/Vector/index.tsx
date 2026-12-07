import { Component, Fragment } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { SEARCH_MODE_MAP } from '../../enum';
import { CreateNode, NodeOperate } from '../components';

export default class Vector extends Component<any, any> {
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
        <div className="pLeft8 pRight8 pTop5 pBottom5">
          <div>{SEARCH_MODE_MAP[item.searchMode]}</div>
          <div className="textSecondary mTop3">{_l('检索%0个知识库', JSON.parse(item.appId).length)}</div>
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
              <Icon icon="a-knowledge_search" className={cx('workflowAvatar', item.appId ? 'BGDarkViolet' : 'BGGray')} />
            </div>
            <NodeOperate nodeClassName="BGDarkViolet" {...this.props} />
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
