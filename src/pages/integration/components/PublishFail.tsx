import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';

const EditShowNameCon = styled.div`
  .title {
    font-size: var(--font-2xl);
    font-weight: bold;
    margin-bottom: 10px;
  }
`;

export default function PublishFail(props: {
  name: string;
  onCancel: () => void;
  toNode: (id: unknown) => void;
  errorMsgList?: React.ReactNode[];
}) {
  const { name, onCancel, toNode, errorMsgList = [] } = props;
  return (
    <Dialog
      visible
      title={<span className="Red">{_l('数据同步“%0”发布失败', name)}</span>}
      onCancel={onCancel}
      okText={_l('前往修改')}
      buttonType="danger"
      onOk={id => {
        toNode(id);
      }}
    >
      <EditShowNameCon>
        {errorMsgList.map((o, index) => {
          return (
            <div key={index} className="mTop16">
              <Icon icon="report" className="Font18 Red TxtMiddle" />{' '}
              <span className="TxtMiddle textSecondary mLeft8 Font14">{o}</span>
            </div>
          );
        })}
      </EditShowNameCon>
    </Dialog>
  );
}
