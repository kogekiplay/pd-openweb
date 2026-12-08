import React, { Component, createRef } from 'react';
import { shallowEqual } from 'react-redux';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import SVG from 'svg.js';
import { Icon, Menu, MenuItem, UpgradeIcon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import TaskFlow from 'src/pages/integration/api/taskFlow.js';
import { Circle } from 'worksheet/styled';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import ChangeName from 'src/pages/integration/components/ChangeName';
import Avator from 'src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/Avator';
import Des from 'src/pages/integration/dataIntegration/TaskCon/TaskCanvas/components/Des';
import { getNodeName } from 'src/pages/integration/dataIntegration/TaskCon/TaskCanvas/util.js';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import { ACTION_LIST, NODE_TYPE_LIST, tBottom, tH, tLine, tW } from './config';

const ClickAwayable = ClickAway;
const Wrap = styled.div`
  position: absolute;
  height: auto;
  width: auto;
  min-width: ${tW + tLine / 2}px; //220px 右padding 30
  .delNodeBox {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }
  .nodeTask {
    width: ${tW}px;
    // 线60
    height: ${tH}px;
    border-radius: var(--radius-sm);
    background: var(--color-background-primary);
    box-shadow: var(--shadow-sm);
    transition: box-shadow 0.2s ease-out;
    overflow: hidden;
    padding: 0 var(--space-3) 0 0;
    &.isCurrent {
      box-shadow:
        0 1px 2px var(--color-primary-16),
        0 2px 6px var(--color-primary-50);
    }
    &.isErr {
      border: 1px solid var(--color-error);
    }
    .moreOperate {
      opacity: 0;
    }
    &:hover {
      .moreOperate {
        opacity: 1;
      }
    }
  }
  .svgCon {
    position: absolute;
    min-width: ${tLine}px;
    min-height: ${tH}px;
    z-index: 0;
  }
`;

export const AddNode = styled(Circle)`
  background-color: var(--color-background-primary);
  justify-content: center;
  box-shadow: var(--shadow-md);
  cursor: pointer;
  margin-left: var(--space-1);
  z-index: 1;
  .icon {
    font-size: var(--font-xl);
    color: var(--color-text-tertiary);
    transition: transform 0.25s;
    &:hover {
      color: var(--color-primary);
      transform: rotate(90deg);
    }
  }
`;
const WrapAct = styled.div`
  min-width: 160px;
  background: var(--color-background-card);
  border: 1px solid var(--color-border-secondary);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  padding: 6px 0;
  li {
    padding: 0 var(--space-4);
    height: 36px;
    i {
      width: 24px;
    }
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .line {
    margin: 6px 0;
    width: 100%;
    border-top: 1px solid var(--color-border-primary);
  }
`;
const MoreOperate = styled.span`
  cursor: pointer;
  text-align: center;
  border-radius: var(--radius-sm);
  line-height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: var(--color-text-tertiary);
  font-size: var(--font-xl);
  &:hover {
    background-color: var(--color-background-hover);
    color: var(--color-primary-text);
  }
`;
const MenuWrap = styled(Menu)`
  position: relative !important;
  overflow: auto;
  padding: 6px 0 !important;
  width: 200px !important;
`;
const MenuItemWrap = styled(MenuItem)`
  .Item-content {
    padding-left: 47px !important;
  }
`;

const RedMenuItemWrap = styled(MenuItemWrap)`
  .Item-content {
    color: var(--color-error-text) !important;
    .Icon {
      color: var(--color-error) !important;
    }
  }
`;
const DelNode = styled.div`
  font-weight: 400;
  width: 320px;
  background: var(--color-background-card);
  border: 1px solid var(--color-border-secondary);
  box-shadow: var(--shadow-lg);
  position: absolute;
  padding: var(--space-6) var(--space-5) var(--space-4);
  left: 0;
  top: 64px;
  z-index: 10;
  box-sizing: border-box;
  margin-left: -50px;
  border-radius: var(--radius-sm);
  .trangle {
    position: absolute;
    left: 50%;
    top: -11px;
    transform: translate(-50%, 0);
    width: 0px;
    height: 0px;
    border: 6px solid transparent;
    border-bottom-color: var(--color-background-card);
  }
  .cancel,
  .onDel {
    margin-top: var(--space-5);
    padding: var(--space-2) var(--space-5);
    display: inline-block;
    border-radius: var(--radius-sm);
    &.onDel {
      background: var(--color-error);
      color: var(--color-white);
    }
  }
  .cover {
    position: fixed;
    left: 0;
    top: 0;
    background: var(--color-text-placeholder);
  }
`;

export interface TaskNodeState {
  visible: boolean;
  popupVisible: boolean;
  showChangeName: boolean;
  showDel: boolean;
}

class TaskNode extends Component<any, TaskNodeState> {
  declare $itemWrap: React.RefObject<HTMLDivElement | null>;

  constructor(props: TaskNode['props']) {
    super(props);
    this.state = {
      visible: false,
      popupVisible: false,
      showChangeName: false,
      showDel: false,
    };
    this.$itemWrap = (createRef as (initial: null) => React.RefObject<HTMLDivElement | null>)(null);
  }
  override componentDidMount() {
    this.drawConnector();
  }
  //新增节点

  override componentDidUpdate(prevProps: TaskNode['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      if (
        !_.isEqual(_.get(this.props, 'nodeData.pathIds'), _.get(prevProps, 'nodeData.pathIds')) &&
        _.isEqual(_.get(this.props, 'nodeData.nodeId'), _.get(prevProps, 'nodeData.nodeId'))
      ) {
        this.drawConnector(this.props);
      }
    }
  }

  //新增节点
  onAddNode = (info: { name: string; upstreamId: string; isOnTrunk: boolean; nodeType: string }) => {
    const { currentProjectId: projectId, flowId, onAddNodes } = this.props;
    const { name, upstreamId, isOnTrunk, nodeType } = info;
    TaskFlow.addNode({
      projectId,
      flowId,
      upstreamId, //上游节点id
      name,
      nodeType, //节点类型(See: 节点类型)
      isOnTrunk, //新增的是否是主干上的节点
    }).then(res => {
      if (res.failed) {
        alert(res.errorMsg, 2);
        this.setState({ visible: false });
        return;
      }

      onAddNodes(res);
      this.setState({ visible: false });
    });
  };

  renderPopup = () => {
    const { nodeData, currentProjectId } = this.props;
    const { pathIds = [], nodeId, y } = nodeData;

    if (pathIds.length <= 0) {
      return undefined;
    }

    const featureType = getFeatureStatus(currentProjectId, VersionProductType.dataIntegrationETL);

    return (
      <WrapAct className="integrationTaskNodeAct">
        <ul>
          {ACTION_LIST.map((o, index) => {
            return (
              <React.Fragment key={index}>
                <li
                  className={'flexRow alignItemsCenter Hand'}
                  onClick={() => {
                    //公有云的旗舰版可用
                    if (featureType === '2') {
                      buriedUpgradeVersionDialog(currentProjectId, VersionProductType.dataIntegrationETL);
                      return;
                    }

                    this.onAddNode({
                      name: NODE_TYPE_LIST.find(a => a.nodeType === o.type)!.name,
                      nodeType: o.type,
                      upstreamId: nodeId,
                      isOnTrunk: y <= 0,
                    });
                  }}
                >
                  <Icon type={o.icon} style={{ color: o.color }} className="Font17" />
                  <span className="Font14">{o.txt}</span>
                  {featureType === '2' && <UpgradeIcon />}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      </WrapAct>
    );
  };

  // 绘制连接线
  drawConnector = (nextProps?: TaskNode['props']) => {
    const { nodeData } = nextProps || this.props;
    const { pathIds } = nodeData;
    let yN = 0;

    if (pathIds.length > 0) {
      yN = pathIds[0].fromDt.y - pathIds[0].toDt.y;
      const id = `svg-${pathIds[0].fromDt.nodeId}-${pathIds[0].toDt.nodeId}`;
      const $svgWrap = document.getElementById(id);

      if (!$svgWrap) {
        return;
      }

      if ($svgWrap.childElementCount > 0) {
        $svgWrap.childNodes.forEach(child => $svgWrap.removeChild(child));
      }

      const draw = SVG(id).size('100%', '100%');
      let linePath: string | number[] = [];

      if (yN === 0) {
        linePath = ['M', 0, tH / 2, 'L', $($svgWrap).width(), tH / 2].join(' ');
      } else {
        //目前就两种情况的线，向上和平行
        let fL = 0;
        let fT = yN > 0 ? $($svgWrap).height()! - tH / 2 : tH / 2;
        let tT = yN < 0 ? $($svgWrap).height()! - tH / 2 : tH / 2;
        let tL = $($svgWrap).width();
        let mL = yN > 0 ? $($svgWrap).width() : 0;
        let mT = yN > 0 ? $($svgWrap).height()! - tH / 2 : 0;
        linePath = ['M', fL, fT, 'S', mL, mT, tL, tT].join(' ');
      }

      draw.path(linePath).attr({ stroke: 'var(--color-border-tertiary)', 'stroke-width': 2 }).fill('none');
    }
  };
  renderDel = () => {
    const { onDelete } = this.props;
    return (
      <ClickAwayable
        className="delNodeBox"
        onClickAway={() => this.setState({ showDel: false })}
        onClick={e => e.stopPropagation()}
      >
        <DelNode className="integrationTaskNodeDel">
          <div class="trangle"></div>
          <span className="Red Font14">{_l('同时删除分支下所有节点')}</span>
          <div className="TxtRight">
            <span
              className="cancel Hand"
              onClick={() => {
                this.setState({
                  showDel: false,
                });
              }}
            >
              {_l('取消')}
            </span>
            <span
              className="onDel Hand mLeft20"
              onClick={() => {
                onDelete();
                this.setState({
                  showDel: false,
                });
              }}
            >
              {_l('确定')}
            </span>
          </div>
        </DelNode>
      </ClickAwayable>
    );
  };

  override render() {
    const { scale, nodeData = {}, currentId, onChangeCurrentNode, onUpdate, flowData, currentProjectId } = this.props;
    const { visible, popupVisible, showChangeName, showDel } = this.state;
    let yN = 0;
    let svgH = 0;
    let svgW = 0;

    if (nodeData.pathIds.length > 0) {
      yN = nodeData.pathIds[0].fromDt.y - nodeData.pathIds[0].toDt.y;
      svgH = Math.abs(yN) * (tBottom + tH) + tH;
      svgW =
        Math.abs(nodeData.pathIds[0].fromDt.x - nodeData.pathIds[0].toDt.x) * tLine +
        (Math.abs(nodeData.pathIds[0].fromDt.x - nodeData.pathIds[0].toDt.x) - 1) * tW;
    }

    const isAct = ACTION_LIST.map(o => o.type).includes(nodeData.nodeType);
    const featureType = getFeatureStatus(currentProjectId, VersionProductType.dataIntegrationETL);

    return (
      <Wrap
        className="flexRow alignItemsCenter"
        scale={scale}
        id={nodeData.nodeId}
        style={{ left: nodeData.x * (tW + tLine), top: nodeData.y * (tH + tBottom) }}
        ref={this.$itemWrap}
      >
        <div
          className={cx('nodeTask Hand flexRow alignItemsCenter', {
            isCurrent: currentId === nodeData.nodeId,
            isErr: nodeData.status !== 'NORMAL',
          })}
          id={nodeData.nodeId}
          onClick={(e: React.MouseEvent) => {
            onChangeCurrentNode(nodeData.nodeId);
            e.stopPropagation();
          }}
        >
          <Avator nodeData={nodeData} />
          <div className="flex flexColumn justifyContentCenter mLeft8 overflowHidden">
            {nodeData.isDel && <div className="name Font13 Bold overflow_ellipsis WordBreak Red">{_l('源已删除')}</div>}
            {/* 错误提示 */}
            <div className="name Font13 Bold overflow_ellipsis WordBreak">{getNodeName(flowData, nodeData)}</div>
            {isAct ? (
              <Des nodeData={nodeData} className="Font12 textTertiary" showEdit />
            ) : (
              <Des nodeData={nodeData} className="Font12 textTertiary" />
            )}
          </div>

          {!['DEST_TABLE', 'SOURCE_TABLE'].includes(nodeData.nodeType) && (
            <Trigger
              action={['click']}
              popupClassName="moOption"
              getPopupContainer={() => document.body}
              popupVisible={popupVisible}
              onPopupVisibleChange={popupVisible => {
                this.setState({ popupVisible });
              }}
              popupAlign={{
                points: ['tr', 'br'],
                offset: [0, 10],
                overflow: { adjustX: true, adjustY: true },
              }}
              popup={
                <MenuWrap>
                  <MenuItemWrap
                    icon={<Icon icon="edit" className="Font17 mLeft5" />}
                    onClick={(e: React.MouseEvent) => {
                      this.setState({ popupVisible: false, showChangeName: true });
                      e.stopPropagation();
                    }}
                  >
                    {_l('重命名')}
                  </MenuItemWrap>
                  {/* 除了目的地和源，都可删除 */}
                  {!['DEST_TABLE', 'SOURCE_TABLE'].includes(nodeData.nodeType) && (
                    <RedMenuItemWrap
                      icon={<Icon icon="trash" className="Font17 mLeft5" />}
                      onClick={(e: React.MouseEvent) => {
                        this.setState({ popupVisible: false, showDel: true });
                        e.stopPropagation();
                      }}
                    >
                      {_l('删除')}
                    </RedMenuItemWrap>
                  )}
                </MenuWrap>
              }
            >
              <MoreOperate
                className="moreOperate mTop3"
                style={popupVisible ? { display: 'inline-block' } : {}}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                }}
              >
                <Icon icon="more_horiz" />
              </MoreOperate>
            </Trigger>
          )}
        </div>
        {/*目的地后不能添加操作 */}
        {nodeData.nodeType !== 'DEST_TABLE' && !!featureType && (
          <Trigger
            popupVisible={visible}
            action={['click']}
            popup={this.renderPopup()}
            getPopupContainer={() => document.body}
            onPopupVisibleChange={visible => {
              this.setState({ visible });
            }}
            popupAlign={{
              points: ['tl', 'bl'],
              offset: [0, 10],
              overflow: { adjustX: true, adjustY: true },
            }}
            zIndex={1000}
          >
            <AddNode size={24} className="addNode">
              <Icon icon="add" />
            </AddNode>
          </Trigger>
        )}
        {nodeData.pathIds.length > 0 && (
          <div
            className="svgCon"
            id={`svg-${nodeData.pathIds[0].fromDt.nodeId}-${nodeData.pathIds[0].toDt.nodeId}`}
            style={{
              left: tW,
              width: svgW,
              height: svgH,
              top: yN === 0 ? 0 : 'initial',
              bottom: yN >= 0 ? 0 : 'initial',
            }}
          ></div>
        )}
        {showChangeName && (
          <ChangeName
            name={nodeData.name}
            onCancel={() => {
              this.setState({
                showChangeName: false,
              });
            }}
            onChange={(name: string) => {
              onUpdate({ ...nodeData, name }, true);
              this.setState({
                showChangeName: false,
              });
            }}
          />
        )}
        {showDel && this.renderDel()}
      </Wrap>
    );
  }
}

export default TaskNode;
