interface VariableField {
  fieldId?: string | undefined;
  fieldName?: string | undefined;
  type?: number | undefined;
  addType?: number | undefined;
  sourceControlType?: number | undefined;
  [key: string]: unknown;
}
interface UpdateVariableProps {
  companyId?: string | undefined;
  relationId?: string | undefined;
  processId?: string | undefined;
  selectNodeId?: string | undefined;
  data: { fields: VariableField[]; formulaMap?: unknown };
  updateSource: (value: { fields: VariableField[] }) => void;
}

import { Fragment } from 'react';
import _ from 'lodash';
import { Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import SelectGlobalVar from 'src/pages/Admin/app/globalVariable/components/SelectGlobalVarDialog';
import { APP_TYPE, GLOBAL_VARIABLE, NODE_TYPE } from '../../enum';
import { handleGlobalVariableName } from '../../utils';
import { SingleControlValue, Tag } from '../components';

export default (props: UpdateVariableProps) => {
  const { relationId, data, updateSource } = props;

  // 渲染操作类型
  const renderOperatorType = (item: VariableField, i: number) => {
    const TYPES = [
      { text: _l('设为'), value: 0 },
      { text: _l('增加'), value: 1 },
      { text: _l('减少'), value: 2 },
    ];

    // 数值
    if (item.fieldId && item.type === 6) {
      return (
        <Dropdown
          className="flowAddTypeDropdown"
          data={TYPES}
          value={item.addType}
          onChange={addType => updateOperatorType(addType, i)}
        />
      );
    }

    return (
      <div className="textSecondary" style={{ lineHeight: '22px' }}>
        {_l('设为')}
      </div>
    );
  };

  // 修改操作类型
  const updateOperatorType = (addType: number | undefined, i: number) => {
    const fields = _.cloneDeep(data.fields);

    fields[i]!.addType = addType;
    updateSource({ fields });
  };

  return (
    <Fragment>
      <div className="Font13 bold">{_l('更新变量')}</div>
      <div className="mTop20 textSecondary">{_l('将变量')}</div>

      {!data.fields.length && (
        <div
          className="inlineFlexRow mTop12 colorPrimary workflowDetailAddBtn"
          onClick={() =>
            SelectGlobalVar({
              projectId: props.companyId,
              appId: relationId,
              filterNoEdit: true,
              onOk: ({ id, controlType, name, sourceType }: { name?: string; [key: string]: any }) => {
                updateSource({
                  fields: [
                    {
                      addType: 0,
                      fieldId: id,
                      fieldName: name,
                      type: controlType,
                      enumDefault: 0,
                      fieldValue: _.includes([26, 27], controlType) ? '[]' : '',
                      fieldValueId: '',
                      nodeId: '',
                      sourceControlType: sourceType,
                    },
                  ],
                });
              },
            })
          }
        >
          <Icon icon="task-add-member-circle" className="Font28 mRight10" />
          {_l('选择全局变量')}
        </div>
      )}

      {data.fields.map((item, i) => {
        return (
          <Fragment key={i}>
            <ul className="flowDetailMembers">
              <li className="flexRow">
                <Tag
                  flowNodeType={NODE_TYPE.ACTION}
                  appType={APP_TYPE.GLOBAL_VARIABLE}
                  nodeName={handleGlobalVariableName(GLOBAL_VARIABLE, item.sourceControlType)}
                  controlId={item.fieldId}
                  controlName={item.fieldName}
                />
                <Tooltip title={_l('刪除')}>
                  <span className="mLeft5 flowDetailMemberDel" onClick={() => updateSource({ fields: [] })}>
                    <Icon icon="delete" className="Font18" />
                  </span>
                </Tooltip>
              </li>
            </ul>

            <div className="mTop10 flexRow alignItemsCenter">
              <div className="flex">{renderOperatorType(item, i)}</div>
            </div>

            <SingleControlValue
              companyId={props.companyId}
              relationId={props.relationId}
              processId={props.processId}
              selectNodeId={props.selectNodeId}
              controls={[]}
              formulaMap={data.formulaMap}
              fields={data.fields}
              updateSource={updateSource}
              item={item}
              i={i}
            />
          </Fragment>
        );
      })}
    </Fragment>
  );
};
