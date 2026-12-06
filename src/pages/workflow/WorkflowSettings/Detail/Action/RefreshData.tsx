import { Fragment } from 'react';
import { RefreshFieldData, SelectNodeObject } from '../components';
import type { FormControl } from 'src/utils/controlTypes';

interface RefreshDataProps {
  data: {
    flowNodeList?: readonly unknown[] | undefined;
    selectNodeId?: string | undefined;
    selectNodeObj?: object | undefined;
    controls?: FormControl[] | undefined;
    fields?: { fieldId: string }[] | undefined;
  };
  SelectNodeObjectChange: (nodeId: string, node: object) => void;
  updateSource: (change: { fields: { fieldId: string }[] }) => void;
}

export default ({ data, SelectNodeObjectChange, updateSource }: RefreshDataProps) => {
  return (
    <Fragment>
      <div className="textSecondary workflowDetailDesc pTop15 pBottom15">
        {_l('即时校准刷新工作表单条记录中的公式计算、他表字段和汇总等延迟同步结果，后续节点可使用校准后的值')}
      </div>

      <div className="Font13 bold mTop20">{_l('选择校准对象')}</div>
      <div className="Font13 textSecondary mTop10">{_l('当前流程中的节点对象')}</div>

      <SelectNodeObject
        appList={data.flowNodeList}
        selectNodeId={data.selectNodeId}
        selectNodeObj={data.selectNodeObj}
        onChange={SelectNodeObjectChange}
      />

      {data.controls && !!data.controls.length && (
        <RefreshFieldData isSingle controls={data.controls} fields={data.fields} updateSource={updateSource} />
      )}
    </Fragment>
  );
};
