interface NoticeTemplateProps {
  companyId?: string | undefined; processId?: string | undefined; relationId?: string | undefined;
  selectNodeId?: string | undefined; data: { formulaMap: Record<string, { name?: string }>; name?: string; [key: string]: any }; selectMsgKey: string;
  updateSource(changes: Record<string, unknown>): void; onClose(): void;
}
import { useState } from 'react';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import { CustomTextarea } from '../components';

const Preview = styled.div`
  box-shadow: var(--shadow-md);
  border-radius: var(--radius-sm);
  padding: var(--space-4) 22px;
  .circle {
    width: 32px;
    height: 32px;
  }
`;

export default ({ companyId, processId, relationId, selectNodeId, data, selectMsgKey, updateSource, onClose }: NoticeTemplateProps) => {
  const [selectMsg, setMsg] = useState(data[selectMsgKey]);

  const getNodeText = (value: string) => {
    const arr = value.match(/\$[^ \r\n]+?\$/g);

    if (arr) {
      arr!.forEach(obj => {
        const ids = obj
          .replace(/\$/g, '')
          .split(/([a-zA-Z0-9#]{24,32})-/)
          .filter(item => item);

        value = value.replace(
          obj,
          `{${((data.formulaMap[ids[0]!] || {}) as { name?: string }).name || ''}-${((data.formulaMap[ids.join('-')] || {}) as { name?: string }).name || ''}}`,
        );
      });
    }

    return value;
  };

  return (
    <Dialog
      visible
      width={640}
      className="workflowDialogBox workflowSettings"
      style={{ overflow: 'visible' }}
      overlayClosable={false}
      type="scroll"
      title={_l('通知设置')}
      onOk={() => {
        updateSource({ [selectMsgKey]: selectMsg.trim() });
        onClose();
      }}
      onCancel={onClose}
    >
      <div>{_l('消息内容')}</div>
      <CustomTextarea
        projectId={companyId}
        processId={processId}
        relationId={relationId}
        selectNodeId={selectNodeId}
        type={2}
        height={0}
        showCurrent
        content={selectMsg}
        formulaMap={data.formulaMap}
        onChange={(_err, value) => setMsg(value)}
        updateSource={updateSource}
      />
      <div className="mTop20">{_l('预览')}</div>
      <Preview className="flexRow mTop15">
        <div className="circle chat_workflow" />
        <div className="mLeft15 flex">
          <div className="mTop6">
            <span className="textSecondary">{_l('工作流')}：</span>
            <span>
              【{data.name}】{_l('{记录名称}：{记录标题}，')}
            </span>
            {!selectMsg.trim() && selectMsgKey === 'passMessage' && _l('已通过审批')}
            {!selectMsg.trim() && selectMsgKey === 'overruleMessage' && _l('已否决审批')}
            {selectMsg.trim() && (
              <span style={{ color: 'var(--color-warning-text)', background: 'var(--color-warning-bg)' }}>
                {getNodeText(selectMsg)}
              </span>
            )}
            <span className="colorPrimary mLeft5">{_l('查看详情')}</span>
          </div>
          <div className="mTop15 textSecondary">{moment().format('YYYY-MM-DD HH:mm:ss')}</div>
        </div>
      </Preview>
    </Dialog>
  );
};
