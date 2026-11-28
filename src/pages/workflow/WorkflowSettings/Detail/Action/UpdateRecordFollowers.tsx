import { Radio } from 'ming-ui/antd-components';
import { followerUpdateTypeName } from '../../enum';
import type { FollowerControl, FollowerField } from '../../recordFollowers';
import { SelectNodeObject, SingleControlValue } from '../components';

type Props = {
  data: {
    fields?: FollowerField[];
    selectNodeId?: string;
    selectNodeObj?: unknown;
    flowNodeList?: unknown[];
    controls?: FollowerControl[];
    formulaMap?: unknown;
  };
  companyId?: string;
  relationId?: string;
  processId: string;
  selectNodeId: string;
  SelectNodeObjectChange(value: string): void;
  updateSource(change: { fields: FollowerField[] }): void;
};

export default function UpdateRecordFollowers(props: Props) {
  const { data, SelectNodeObjectChange, updateSource } = props;
  const fields = data.fields || [];
  const field = fields[0];
  const modes = [
    [1, _l('将指定用户添加为记录关注者，关注者将在记录更新或新增讨论时收到通知')],
    [2, _l('将指定用户从记录关注者中移除，移除后将不再接收该记录的通知')],
    [0, _l('使用指定用户替换当前关注者列表，原有关注者将被移除')],
  ] as const;

  return (
    <>
      <div className="textSecondary workflowDetailDesc pTop15 pBottom15">
        {_l('通过该节点可更新记录的关注用户，包括添加、移除或覆盖关注者。关注者将在新增讨论时收到系统通知。')}
      </div>
      <div className="Font13 bold mTop20">{_l('选择更新对象')}</div>
      <div className="Font13 textSecondary mTop10">{_l('当前流程中的节点对象')}</div>
      <SelectNodeObject
        appList={data.flowNodeList}
        selectNodeId={data.selectNodeId}
        selectNodeObj={data.selectNodeObj}
        onChange={SelectNodeObjectChange}
      />
      {data.selectNodeId && field && (
        <>
          <div className="Font13 bold mTop20">{_l('更新方式')}</div>
          {modes.map(([addType, description]) => (
            <div className="mTop20" key={addType}>
              <Radio
                className="Bold"
                checked={field.addType === addType}
                onChange={() => updateSource({ fields: [{ ...field, addType }, ...fields.slice(1)] })}
              >
                {followerUpdateTypeName(addType)}
              </Radio>
              <div className="textSecondary mLeft26 mTop5">{description}</div>
            </div>
          ))}
          <div className="Font13 bold mTop20">{_l('关注者')}</div>
          <SingleControlValue
            companyId={props.companyId}
            relationId={props.relationId}
            processId={props.processId}
            selectNodeId={props.selectNodeId}
            sourceNodeId={data.selectNodeId}
            controls={data.controls}
            formulaMap={data.formulaMap}
            fields={fields}
            updateSource={updateSource}
            item={field}
            i={0}
          />
        </>
      )}
    </>
  );
}
