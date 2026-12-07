import { useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Checkbox, Icon, Radio } from 'ming-ui';

type ViewRangeItem = { worksheetId?: string; viewId: string; name: string; viewType?: number };

const Wrap = styled.div`
  height: 36px;
  align-items: center;
  border: 1px solid var(--color-border-secondary);
  padding: 0 10px;
  &.current {
    border: 1px solid var(--color-primary) !important;
  }
`;

const RangeBox = styled.div`
  background: var(--color-background-card) 0% 0% no-repeat padding-box;
  box-shadow: var(--shadow-lg);
  box-sizing: border-box;
  line-height: 1;
  font-size: var(--font-md);
  font-weight: bold;
  .con {
    padding: var(--space-6);
    max-height: 350px;
    overflow: auto;
    .Radio-text {
      font-weight: initial;
      color: var(--color-text-title);
    }
  }
  .inputTxt {
    font-weight: normal;
  }
`;

export default function FilterViewRange(props: { worksheetInfo?: { views?: ViewRangeItem[] }; viewIds?: string[]; [prop: string]: any }) {
  const { className, worksheetInfo = {}, type, viewIds = [], changeViewRange = () => {} } = props;
  const { views = [] } = worksheetInfo;
  // 必须给初值 false：不给的话状态类型被推成 undefined，setX(true/false) 全是 TS2345。
  // 运行时等价——每个传 popupVisible 的站点都把 onPopupVisibleChange 接回了 state
  // （否则 undefined→false 会把 Trigger 从非受控切成受控、弹层再也打不开）。
  // rc-trigger 5 给回调补上准确类型之后才暴露出来。
  const [showRange, setShowRange] = useState(false);
  const [isAllView, setIsAllView] = useState(_.isEmpty(viewIds));
  const ref = useRef<HTMLDivElement>(null);

  const filterViewCon = () => {
    return (
      <RangeBox>
        <div className="con flexColumn">
          {[
            { key: 'all', text: _l('所有记录'), isAllView: true },
            { key: 'assign', text: _l('应用于指定的视图下的记录'), isAllView: false },
          ].map(item => (
            <Radio
              className={cx({ mBottom15: item.key === 'all' })}
              key={(item as typeof item & { index?: number }).index}
              text={item.text}
              checked={item.key === 'all' ? isAllView : !isAllView}
              onClick={() => {
                changeViewRange({ type, viewIds: [] });
                setIsAllView(item.isAllView);
              }}
            />
          ))}
          {!isAllView &&
            views
              .filter(l => l.worksheetId !== l.viewId)
              .map((it, index) => {
                return (
                  <Checkbox
                    key={index}
                    className="mTop15 mLeft25 Normal"
                    text={it.name}
                    checked={viewIds.includes(it.viewId)}
                    onClick={(checked: boolean) => {
                      changeViewRange({
                        type,
                        viewIds: checked ? _.pull(viewIds, it.viewId) : (viewIds || []).concat(it.viewId),
                      });
                    }}
                  />
                );
              })}
        </div>
      </RangeBox>
    );
  };

  return (
    <Trigger
      popup={filterViewCon}
      action={['click']}
      popupVisible={showRange}
      onPopupVisibleChange={showRange => {
        if (!showRange && !isAllView && _.isEmpty(viewIds)) {
          alert(_l('至少选中一个视图！'), 3);
          return;
        }

        setShowRange(showRange);
      }}
      popupStyle={{ width: ref && ref.current ? ref.current.clientWidth : 'auto' }}
      popupAlign={{
        points: ['tl', 'bl'],
        offset: [0, 1],
        overflow: { adjustX: true, adjustY: true },
      }}
    >
      <Wrap className={cx(`flexRow Hand ${className}`, { current: showRange })} ref={ref}>
        <span className="Font14 flex">
          {_.isEmpty(viewIds) ? _l('所有记录') : _l('%0个视图下的记录', viewIds.length)}
        </span>
        <Icon icon="arrow-down-border" className="textTertiary Hand Font20" />
      </Wrap>
    </Trigger>
  );
}
