import { Fragment, useEffect, useState } from 'react';
import styled from 'styled-components';
import { Dialog, FunctionWrap, Icon, LoadDiv } from 'ming-ui';
import flowNode from '../../../api/flowNode';
import { checkConditionsIsNull } from '../../utils';
import { TriggerCondition } from '../components';

const AddActionBtn = styled.div`
  span {
    display: inline-block;
    height: 32px;
    line-height: 32px;
    border-width: 1px;
    border-style: solid;
    border-radius: var(--radius-sm);
    padding: 0 var(--space-5);
    background: var(--color-background-secondary);
    cursor: pointer;
    margin-right: 10px;
    box-sizing: border-box;
    &:not(:hover) {
      border-color: var(--color-border-primary) !important;
    }
  }
`;

type FilterItem = { conditions: Parameters<typeof checkConditionsIsNull>[0]; spliceType: number };
interface Props {
  data?: unknown;
  updateSource?: (...args: never[]) => void;
  filter?: FilterItem[] | undefined;
  onOk: (filters: FilterItem[]) => void;
  onClose: () => void;
  processId?: string | undefined;
  selectNodeId?: string | undefined;
  worksheetId?: string | undefined;
  companyId?: string | undefined;
  relationId?: string | undefined;
  nodeId?: string | undefined;
}

const WorksheetFilter = (props: Props) => {
  const { onOk, onClose } = props;
  const [filters, setFilters] = useState(props.filter || []);
  const [controls, setControls] = useState([]);

  useEffect(() => {
    flowNode
      .getAppTemplateControls({
        processId: props.processId,
        nodeId: props.selectNodeId,
        appId: props.worksheetId,
        appType: 1,
      })
      .then(res => setControls(res));
  }, []);

  return (
    <Dialog
      width={640}
      className="workflowDialogBox"
      visible
      title={_l('设置')}
      onOk={() => {
        if (filters.length) {
          let hasError = false;

          filters.forEach(item => {
            if (checkConditionsIsNull(item.conditions)) {
              hasError = true;
            }
          });

          if (hasError) {
            alert(_l('筛选条件的判断值不能为空'), 2);
            return;
          }

          onOk(filters);
          onClose();
        } else {
          onOk([]);
          onClose();
        }
      }}
      onCancel={onClose}
    >
      <div className="Font13 bold">{_l('查询范围')}</div>
      <div className="Font13 textSecondary mTop5">{_l('定义模型的查询范围，未配置时默认查询工作表的全部数据')}</div>

      {!controls.length ? (
        <LoadDiv className="mTop15" />
      ) : (
        <Fragment>
          {filters.length ? (
            <TriggerCondition
              projectId={props.companyId}
              relationId={props.relationId}
              processId={props.processId}
              selectNodeId={props.nodeId}
              openNewFilter
              controls={controls}
              data={filters}
              updateSource={(filters: FilterItem[]) => setFilters(filters)}
              filterEncryptCondition
            />
          ) : (
            <AddActionBtn className="mTop15">
              <span className="borderColorPrimary" onClick={() => setFilters([{ conditions: [[{}]], spliceType: 2 }])}>
                <Icon icon="add" className="Font16" />
                {_l('筛选条件')}
              </span>
            </AddActionBtn>
          )}
        </Fragment>
      )}
    </Dialog>
  );
};

export default (props: Omit<Props, 'onClose'> & Partial<Pick<Props, 'onClose'>>) => FunctionWrap(WorksheetFilter, { ...props });
