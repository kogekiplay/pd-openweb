import React, { useEffect } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { UNION_TYPE_LIST } from '../config';
import { WrapL } from './style';

const PopupWrap = styled.div`
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  padding: var(--space-4) var(--space-6);
  position: relative;
  .triangle {
    width: 0;
    height: 0;
    border-left: 10px solid transparent;
    border-right: 10px solid transparent;
    border-bottom: 10px solid var(--color-background-card);
    transform: rotate(180deg);
    position: absolute;
    bottom: -6px;
    left: 82px;
  }
`;

type UnionNode = Partial<import('../canvasTypes').CanvasNode>;

interface UnionProps {
  node?: UnionNode | undefined;
  list: UnionNode[];
  renderCard: (node: UnionNode | undefined) => React.ReactNode;
  onUpdate?: ((node: UnionNode) => void) | undefined;
  onChangeCurrentNode?: ((nodeId: string | undefined) => void) | undefined;
}

export default function Union(props: UnionProps) {
  const { renderCard, onUpdate, list } = props;
  const [{ node, leftNode, rightNode, unionType }, setState] = useSetState({
    node: props.node,
    leftNode: {} as UnionNode | undefined,
    rightNode: {} as UnionNode | undefined,
    unionType: 'UNION_ALL',
  });
  useEffect(() => {
    const { node = {} } = props;
    const { leftTableId, rightTableId, unionType = 'UNION_ALL' } = _.get(node, ['nodeConfig', 'config']) || {};
    setState({
      node,
      leftNode: list.find(o => o.nodeId === leftTableId),
      rightNode: list.find(o => o.nodeId === rightTableId),
      unionType,
    });
  }, [props.node]);
  const renderPopup = (o: { type: string; txt: string; tips: string; Er: string; img: string; tipImg: string; h: number }) => {
    return (
      <PopupWrap class="toolTipCon">
        <div className="Bold TxtLeft textPrimary Font13 titleTips">{o.txt}</div>
        <div className="Bold TxtLeft textSecondary Font12 titleTips">{o.tips}</div>
        <div className={cx(`iconImg bgImg${o.tipImg} mTop10`)} style={{ width: 489, height: o.h }}></div>
        <div className="triangle"></div>
      </PopupWrap>
    );
  };

  return (
    <WrapL>
      <div className="title Bold">{_l('数据合并')}</div>
      <div className="desCon">{_l('将两个数据表的行记录合并到一个数据表。')}</div>
      <div className="title mTop20">{_l('数据源')}</div>
      <div className="con flexRow alignItemsCenter">
        {[leftNode, rightNode].map((o, i) => {
          return (
            <React.Fragment key={i}>
              <div
                className="flex"
                onClick={() => {
                  props.onChangeCurrentNode!(o!.nodeId);
                }}
              >
                {renderCard(o)}
              </div>
              {i % 2 === 0 && (
                <div
                  className={cx(
                    `iconImg Block mLeft20 mRight20 ${(UNION_TYPE_LIST.find(it => it.type === unionType) || {}).img}`,
                  )}
                  style={{ width: 24, height: 24 }}
                ></div>
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="title mTop20">{_l('合并方式')}</div>
      <ul className="unionC flexRow alignItemsCenter">
        {UNION_TYPE_LIST.map((o, index) => {
          return (
            <Trigger
              key={index}
              action={['hover']}
              popup={renderPopup(o)}
              mouseLeaveDelay={0.2}
              popupAlign={{
                points: ['bl', 'tl'],
                offset: [0, -10],
                overflow: { adjustX: true, adjustY: true },
              }}
            >
              <li
                key={o.txt}
                className={cx('mTop12 Hand flexCloumn alignItemsCenter TxtCenter justifyContentCenter', {
                  isCur: unionType === o.type,
                })}
                onClick={() => {
                  onUpdate!({
                    ...node,
                    nodeConfig: {
                      ...(node!.nodeConfig || {}),
                      config: {
                        ...((_.get(node, 'nodeConfig.config') || {}) as NonNullable<NonNullable<UnionNode['nodeConfig']>['config']>),
                        unionType: o.type,
                      },
                    },
                  });
                  setState({
                    unionType: o.type,
                  });
                }}
              >
                <div className="Bold">{o.txt}</div>
                <div className="er">{o.Er}</div>
              </li>
            </Trigger>
          );
        })}
      </ul>
    </WrapL>
  );
}
