import { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Dialog, Icon, Radio } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { CreateNode } from '../components';
import BranchItem from './BranchItem';
import './index.less';

interface BranchProps {
  [key: string]: unknown;
  processId: string;
  item: { id: string; gatewayType: number; resultTypeId?: number; flowIds: string[] };
  data: Record<string, object>;
  isCopy?: boolean | undefined;
  disabled?: boolean | undefined;
  hideNodes: string[];
  addFlowNode: (id: string, node: { prveId: string; name: string; typeId: number }) => void;
  updateHideNodes: (nodes: string[]) => void;
  updateRefreshThumbnail: () => void;
  updateBranchGatewayType: (processId: string, nodeId: string, gatewayType: number) => void;
}

export default class Branch extends Component<BranchProps, { showTips: boolean; showBranchTypeDialog: boolean; gatewayType: number }> {
  constructor(props: BranchProps) {
    super(props);
  }

  override state = {
    showTips: true,
    showBranchTypeDialog: false,
    gatewayType: 1,
  };

  renderTips = () => {
    const { processId, item, isCopy } = this.props;

    if (isCopy) return null;

    return (
      <div className="flexRow alignItemsCenter">
        <Tooltip title={_l('收起')}>
          <span className="workflowBranchBtnSmall textSecondary hoverColorPrimary" onClick={this.changeShrink}>
            <Icon icon="arrow-up-border" />
          </span>
        </Tooltip>

        <Tooltip title={item.gatewayType === 1 ? _l('并行分支') : _l('唯一分支')}>
          <span
            className="workflowBranchBtnBig mLeft8 mRight8"
            onClick={() => {
              this.handleTipsPosition();
              this.setState({ showBranchTypeDialog: true, gatewayType: item.gatewayType });
            }}
          />
        </Tooltip>

        <Tooltip title={_l('添加分支')}>
          <span
            className="workflowBranchBtnSmall textSecondary hoverColorPrimary"
            onClick={() => {
              this.props.addFlowNode(processId, { prveId: item.id, name: '', typeId: 2 });
              this.handleTipsPosition();
            }}
          >
            <Icon icon="add" />
          </span>
        </Tooltip>
      </div>
    );
  };

  /**
   * 展开收起
   */
  changeShrink = () => {
    const { item, hideNodes, updateHideNodes, updateRefreshThumbnail } = this.props;
    const workflowHideNodes = hideNodes.slice();

    if (_.includes(hideNodes, item.id)) {
      _.remove(workflowHideNodes, o => o === item.id);
    } else {
      workflowHideNodes.push(item.id);
    }

    updateHideNodes(workflowHideNodes);
    safeLocalStorageSetItem('workflowHideNodes', JSON.stringify(workflowHideNodes));
    updateRefreshThumbnail();
    this.handleTipsPosition();
  };

  /**
   * 切换网关类型
   */
  switchBranchType = (gatewayType: number) => {
    const { processId, item, updateBranchGatewayType } = this.props;

    updateBranchGatewayType(processId, item.id, gatewayType);
  };

  /**
   * 处理tips位置问题
   */
  handleTipsPosition() {
    this.setState({ showTips: false });

    setTimeout(() => {
      this.setState({ showTips: true });
    }, 50);
  }

  override render() {
    const { data, item, hideNodes, disabled } = this.props;
    const { showTips, showBranchTypeDialog, gatewayType } = this.state;
    const showAddBtn = !item.resultTypeId && !disabled;
    const isHide = _.includes(hideNodes, item.id);
    const BRANCH_TYPE = [
      {
        text: _l('唯一分支'),
        value: 2,
        desc: _l('按照从左到右的顺序，只执行第一个符合条件的分支。其他分支即使符合条件也不再执行'),
      },
      {
        text: _l('并行分支'),
        value: 1,
        desc: _l('执行所有符合条件的分支。等待网关内所有分支全部执行完成后，再继续执行网关外的节点'),
      },
    ];

    return (
      <div className={cx('flexColumn', { workflowBranchHide: isHide })}>
        <div className={cx('workflowBranch', { pTop0: !showAddBtn })} data-id={item.id}>
          {showAddBtn && showTips && (
            <Fragment>
              {isHide ? (
                <Tooltip title={_l('展开')}>
                  <span className={cx('workflowBranchBtn', { colorPrimary: isHide })}>
                    <Icon icon="milestone1" />
                    <span className="Font16 workflowBranchNumber bold pointer" onClick={this.changeShrink}>
                      {item.flowIds.length}
                    </span>
                  </span>
                </Tooltip>
              ) : (
                <Tooltip title={this.renderTips} overlayClassName="workflowBranchTips" align={{ offset: [0, 34] }}>
                  <span className="workflowBranchBtn">
                    <Icon icon="milestone1" />
                    <Icon icon={item.gatewayType === 1 ? 'all_run2' : 'clear_bold'} className="Font16" />
                  </span>
                </Tooltip>
              )}
            </Fragment>
          )}
          {!isHide &&
            item.flowIds.map((id, i) => {
              if (!data[id]) return null;
              return (
                <BranchItem
                  key={id}
                  {...this.props}
                  index={i}
                  prveId={item.id}
                  item={data[id]}
                  clearBorderType={i === 0 ? -1 : i === item.flowIds.length - 1 ? 1 : 0}
                  flowIds={item.flowIds}
                />
              );
            })}
        </div>
        <CreateNode {...this.props} />

        {showBranchTypeDialog && (
          <Dialog
            visible
            width={560}
            title={_l('分支类型')}
            onOk={() => {
              this.switchBranchType(gatewayType);
              this.setState({ showBranchTypeDialog: false });
            }}
            onCancel={() => this.setState({ showBranchTypeDialog: false })}
          >
            {BRANCH_TYPE.map((o, index) => (
              <div className={cx('flexColumn', { mTop15: index > 0 })} key={index}>
                <Radio
                  className="Font15 bold"
                  text={o.text}
                  checked={o.value === gatewayType}
                  onClick={() => this.setState({ gatewayType: o.value })}
                />
                <div className="mTop5 mLeft30 textSecondary">{o.desc}</div>
              </div>
            ))}
          </Dialog>
        )}
      </div>
    );
  }
}
