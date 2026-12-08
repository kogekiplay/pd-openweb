import { useState } from 'react';
import { Icon } from 'ming-ui';
import { RELATION_TYPE } from '../../../enum';
import Member from '../Member';
import SelectUserDropDown from '../SelectUserDropDown';

type UserRangeProps = {
  operationUserRange?: Record<string, React.ComponentProps<typeof Member>['accounts']> | undefined;
  operationType: string | number;
  title?: React.ReactNode;
  btnText?: React.ReactNode;
  updateSource: React.ComponentProps<typeof Member>['updateSource'];
  companyId?: string | undefined;
  relationId?: string | undefined;
  relationType?: number | undefined;
  processId?: string | undefined;
  selectNodeId?: string | undefined;
  [key: string]: unknown;
};

export default (props: UserRangeProps) => {
  const [visible, setVisible] = useState(false);
  const { operationUserRange, operationType, title, btnText, updateSource } = props;
  const accounts = (operationUserRange || {})[operationType] || [];

  return (
    <div className="mLeft25 relative">
      <div className="Font13 mTop10 textSecondary">
        {title}
        {accounts.length ? _l('以下指定成员') : _l('所有成员')}
      </div>
      <Member
        companyId={props.companyId}
        appId={props.relationType === RELATION_TYPE.APP ? props.relationId : ''}
        accounts={accounts}
        updateSource={updateSource}
      />
      <div className="mTop12 flexRow colorPrimary workflowDetailAddBtn" onClick={() => setVisible(true)}>
        <Icon icon="task-add-member-circle" className="Font28 mRight10" />
        {btnText}
        <SelectUserDropDown
          appId={props.relationType === RELATION_TYPE.APP ? props.relationId : ''}
          visible={visible}
          companyId={props.companyId}
          processId={props.processId}
          nodeId={props.selectNodeId}
          accounts={accounts}
          updateSource={updateSource}
          onClose={() => setVisible(false)}
        />
      </div>
    </div>
  );
};
