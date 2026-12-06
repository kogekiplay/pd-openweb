import { createRoot } from 'react-dom/client';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Dialog } from 'ming-ui';

const VerifyModifyDialogWrap = styled.div`
  p {
    color: var(--color-text-secondary);
    margin: 0;
  }
  .btns {
    margin-top: var(--space-8);
    text-align: right;
    .Button {
      padding: 0 var(--space-5);
    }
    .close {
      margin-right: var(--space-4);
    }
  }
`;

interface VerifyModifyDialogProps {
  desc?: string | undefined;
  cancelText?: string | undefined;
  onClose?: (() => void) | undefined;
  onOk?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
}

interface VerifyModifyOptions extends VerifyModifyDialogProps {
  okText?: string | undefined;
  handleSave: (onSaved: () => void) => void;
  toPage?: (() => void) | undefined;
}

export default function VerifyModifyDialog({
  desc = undefined,
  cancelText = undefined,
  onClose,
  onOk,
  onCancel,
}: VerifyModifyDialogProps) {
  return (
    <Dialog visible footer={null} onCancel={onCancel} title={<span>{_l('您是否保存此次更改')}</span>}>
      <VerifyModifyDialogWrap>
        <p>{desc || _l('当前有尚未保存的更改，您在离开当前页面前是否需要保存这些更改。')}</p>
        <div className="btns">
          <Button type="ghost" className="close" onClick={onClose}>
            {cancelText || _l('否，放弃保存')}
          </Button>
          <Button type="primary" onClick={onOk}>
            {_l('是，保存更改')}
          </Button>
        </div>
      </VerifyModifyDialogWrap>
    </Dialog>
  );
}

export function verifyModifyDialog(props: VerifyModifyOptions) {
  const div = document.createElement('div');

  document.body.appendChild(div);

  const root = createRoot(div);

  function handleClose() {
    root.unmount();
    document.body.removeChild(div);
  }

  root.render(
    <VerifyModifyDialog
      onClose={() => {
        handleClose();
      }}
      onOk={() => {
        props.handleSave(() => {
          handleClose();
          if (_.isFunction(props.toPage)) {
            props.toPage();
          }
        });
      }}
      onCancel={handleClose}
      {...props}
    />,
  );
  return handleClose;
}
