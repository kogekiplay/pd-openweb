import { Fragment } from 'react';
import cx from 'classnames';
import { NODE_TYPE } from '../../enum';
import { getFilterText } from '../../utils';
import { CreateNode, NodeOperate } from '../components';

type ConditionValue = { controlId?: string; nodeName?: string; controlName?: string; value?: unknown };
type Condition = {
  conditionId: string;
  filedTypeId: number;
  enumDefault?: number;
  nodeType?: number;
  nodeName?: string;
  filedValue?: string;
  conditionValues?: ConditionValue[];
};
type Props = {
  item: {
    id: string;
    typeId: number;
    selectNodeId?: string;
    selectNodeName?: string;
    isException?: boolean;
    operateCondition?: Condition[][];
  };
  processId: string;
  selectNodeId?: string;
  openDetail(processId: string, id: string, type: number): void;
  disabled?: boolean;
  isSimple?: boolean;
  [property: string]: unknown;
};

function renderValue(item: ConditionValue) {
  if (item.controlId) {
    return (
      <>
        <span className={item.nodeName ? 'textPrimary' : 'textError'}>{item.nodeName || _l('节点已删除')}</span>-
        <span className={item.controlName ? 'textPrimary' : 'textError'}>{item.controlName || _l('字段已删除')}</span>
      </>
    );
  }
  const { value } = item;
  const text = value && typeof value === 'object' && 'value' in value ? value.value : value;
  return typeof text === 'string' || typeof text === 'number' ? text : '';
}

function renderConditionValues(condition: Condition) {
  const values = (condition.conditionValues || []).filter(item => item && (item.controlId || item.value !== undefined));
  if (['15', '16'].includes(condition.conditionId)) {
    const [start = {}, end = {}] = values;
    return (
      <span>
        {renderValue(start)}
        <span className="mLeft5 mRight5">~</span>
        {renderValue(end)}
      </span>
    );
  }
  const separator = ['1', '3', '5', '6'].includes(condition.conditionId)
    ? _l('或')
    : ['2', '4'].includes(condition.conditionId)
      ? _l('和')
      : '';
  return (
    <span>
      {values.map((value, index) => (
        <Fragment key={index}>
          {index > 0 && separator && <span className="mLeft5 mRight5 textSecondary">{separator}</span>}
          {renderValue(value)}
        </Fragment>
      ))}
    </span>
  );
}

export default function Goto(props: Props) {
  const { processId, item, disabled, selectNodeId, openDetail, isSimple } = props;
  const conditions = item.operateCondition || [];
  return (
    <div className="flexColumn">
      <section className="workflowBox pTop0" data-id={item.id}>
        <div
          className={cx('workflowItem', {
            workflowItemDisabled: disabled,
            active: selectNodeId === item.id,
            errorShadow: item.selectNodeId && item.isException,
          })}
          onMouseDown={() => !disabled && openDetail(processId, item.id, item.typeId)}
        >
          <div className="workflowName workflowBranchItem">
            <div className="flexRow mBottom4 alignItemsCenter">
              <NodeOperate {...props} />
            </div>
            {isSimple ? (
              <span className="pLeft8 pRight8 textSecondary">{_l('加载中...')}</span>
            ) : !item.selectNodeId ? (
              <div className="pLeft6 pRight8 colorPrimary">{_l('设置此节点')}</div>
            ) : (
              <>
                <div className="workflowGotoTarget flexRow alignItemsCenter">
                  <span className="pLeft6 textSecondary">{_l('跳转到：')}</span>
                  <span className={cx('ellipsis', item.selectNodeName ? 'textPrimary' : 'textError')}>
                    {item.selectNodeName || _l('节点已删除')}
                  </span>
                </div>
                {!conditions.length && <div className="workflowBranchItemTag textSecondary">{_l('直接跳转')}</div>}
                {conditions.map((group, groupIndex) => (
                  <Fragment key={groupIndex}>
                    {groupIndex > 0 && (
                      <div className="conditionSplit">
                        <span>{_l('或')}</span>
                      </div>
                    )}
                    {group.map((condition, index) => {
                      const isLegacyDateCondition =
                        ([15, 16].includes(condition.filedTypeId) ||
                          (condition.filedTypeId === 38 && condition.enumDefault === 2)) &&
                        ['15', '16', '17', '18'].includes(condition.conditionId);
                      const name =
                        condition.nodeName &&
                        condition.filedValue &&
                        (condition.nodeType === NODE_TYPE.FORMULA ? condition.nodeName : condition.filedValue);
                      return (
                        <div key={index} className="workflowBranchItemTag">
                          <span className={cx('ellipsis maxWidth mRight5', name ? 'textPrimary' : 'textError')}>
                            {name || _l('字段已删除')}
                          </span>
                          <span className="ellipsis maxWidth">
                            <span className="mRight5 textSecondary">
                              {getFilterText({ ...condition, type: condition.filedTypeId }, condition.conditionId)}
                              {isLegacyDateCondition && '*'}
                            </span>
                            {renderConditionValues(condition)}
                          </span>
                        </div>
                      );
                    })}
                  </Fragment>
                ))}
              </>
            )}
          </div>
        </div>
        <CreateNode {...props} />
      </section>
    </div>
  );
}
