import { useEffect, useRef, useState } from 'react';
import { LoadDiv, Support } from 'ming-ui';
import { Modal, Select } from 'ming-ui/antd-components';
import flowNode from '../../../api/flowNode';
import { checkConditionsIsNull, getIcons } from '../../utils';
import { TriggerCondition } from '../components';

type ConditionGroups = Record<string, unknown>[][];
type TargetNode = { id: string; name: string; type: number; appType?: number; actionId?: string };
type Detail = {
  name: string;
  jumpNodeId?: string;
  jumpNodeList: TargetNode[];
  flowNodeList: unknown[];
  conditions: ConditionGroups;
};
type Props = {
  processId: string;
  selectNodeId: string;
  selectNodeType: number;
  instanceId?: string;
  relationId?: string;
  companyId?: string;
  isPlugin?: boolean;
  flowInfo: { parentId?: string };
  haveChange(changed: boolean): void;
  updateNodeData(result: unknown): void;
  closeDetail(): void;
};

export function isValidGotoTarget(target: string | undefined, current: string, targets: readonly { id: string }[]) {
  return Boolean(target && target !== current && targets.some(item => item.id === target));
}

export default function Goto(props: Props) {
  const { processId, selectNodeId, selectNodeType, instanceId, closeDetail } = props;
  const [data, setData] = useState<Detail>();
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const pending = useRef<ApiResult | undefined>(undefined);
  const readOnly = Boolean(props.flowInfo.parentId || instanceId);

  useEffect(() => {
    let active = true;
    setData(undefined);
    setLoadFailed(false);
    setBusy(false);
    const request = flowNode.getNodeDetail({
      processId,
      nodeId: selectNodeId,
      flowNodeType: selectNodeType,
      instanceId,
    });
    request
      .then(result => {
        if (!active) return;
        setData({
          ...result,
          jumpNodeList: result.jumpNodeList || [],
          flowNodeList: result.flowNodeList || [],
          conditions: result.conditions || [],
        });
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
      request.abort();
      const saveRequest = pending.current;
      pending.current = undefined;
      saveRequest?.abort();
    };
  }, [processId, selectNodeId, selectNodeType, instanceId]);

  const update = (change: Partial<Detail>) => {
    props.haveChange(true);
    setData(current => current && { ...current, ...change });
  };
  const validTarget = data && isValidGotoTarget(data.jumpNodeId, selectNodeId, data.jumpNodeList);
  const save = () => {
    if (!data || pending.current || readOnly || !validTarget) return;
    if (checkConditionsIsNull(data.conditions)) {
      alert(_l('筛选条件的判断值不能为空'), 2);
      return;
    }
    const request = flowNode.saveNode({
      processId,
      nodeId: selectNodeId,
      flowNodeType: selectNodeType,
      name: data.name,
      jumpNodeId: data.jumpNodeId,
      operateCondition: data.conditions,
    });
    pending.current = request;
    setBusy(true);
    request
      .then(result => {
        if (pending.current !== request) return;
        props.updateNodeData(result);
        closeDetail();
      })
      .catch(() => {})
      .finally(() => {
        if (pending.current === request) {
          pending.current = undefined;
          setBusy(false);
        }
      });
  };

  const options = (data?.jumpNodeList || []).map(item => ({
    label: (
      <div className="flexRow alignItemsCenter">
        <i className={`${getIcons(item.type, item.appType, item.actionId)} Font16 textSecondary`} />
        <span className="mLeft10 ellipsis">{item.name}</span>
        {item.id === selectNodeId && <span className="Font12 colorPrimary mLeft8">{_l('当前节点')}</span>}
      </div>
    ),
    value: item.id,
    searchText: item.name,
    disabled: item.id === selectNodeId,
  }));
  if (data?.jumpNodeId && !options.some(item => item.value === data.jumpNodeId)) {
    options.unshift({
      label: <span className="textError">{_l('节点已删除')}</span>,
      value: data.jumpNodeId,
      searchText: _l('节点已删除'),
      disabled: true,
    });
  }

  return (
    <Modal
      className="workflowDialogBox"
      mask={{ closable: false }}
      open
      footer={readOnly ? null : undefined}
      title={
        <div className="flexColumn">
          <div className="flexRow alignItemsCenter">
            {_l('跳转')}
            <Support
              type={1}
              className="workflowDialogSupport mLeft8"
              href="https://help.mingdao.com/worksheet/field-filter"
            />
          </div>
          <div className="Font12 Normal textSecondary mTop5">
            {_l('仅支持主流程及当前所在分支中的节点，不支持跨分支跳转，最多跳转20次。')}
          </div>
        </div>
      }
      width={560}
      okButtonProps={{ disabled: !validTarget }}
      confirmLoading={busy}
      onCancel={closeDetail}
      onOk={save}
    >
      {loadFailed && <div className="textSecondary">{_l('节点详情加载失败')}</div>}
      {!loadFailed && !data && <LoadDiv className="mTop15" />}
      {data && (
        <div style={readOnly ? { pointerEvents: 'none' } : undefined}>
          <div className="Font13 bold">{_l('跳转到')}</div>
          <Select
            className="w100 mTop10"
            showSearch
            optionFilterProp="searchText"
            placeholder={_l('请选择')}
            value={data.jumpNodeId}
            options={options}
            disabled={readOnly}
            onChange={(jumpNodeId: string) => update({ jumpNodeId })}
          />
          <div className="Font13 bold mTop20">{_l('跳转条件')}</div>
          <div className="Font12 textSecondary mTop5">
            {_l('未设置条件时，流程执行到此节点后将直接跳转到目标节点。')}
          </div>
          {data.conditions.length ? (
            <TriggerCondition
              processId={processId}
              relationId={props.relationId}
              selectNodeId={selectNodeId}
              isNodeHeader
              controls={data.flowNodeList}
              data={data.conditions}
              updateSource={(conditions: ConditionGroups) => update({ conditions })}
              projectId={props.companyId}
              isPlugin={props.isPlugin}
            />
          ) : (
            <div
              className="Font13 addConditionBtn colorPrimary hoverColorPrimaryDark mTop15"
              onClick={() => update({ conditions: [[{}]] })}
            >
              {_l('添加筛选条件')}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
