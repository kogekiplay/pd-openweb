import { memo } from 'react';
import styled, { keyframes } from 'styled-components';
import { Button, Icon } from 'ming-ui';

const iconRotate = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;

const DialogFooterWrap = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  .icon-agent_loading {
    display: inline-block;
    animation: ${iconRotate} 0.8s linear infinite;
    font-size: var(--font-lg);
    color: var(--color-text-inverse);
  }
`;

const DialogFooter = (props: {
  okLoading?: boolean | undefined;
  okDisabled?: boolean | undefined;
  okType?: string | undefined;
  onCancel?: () => void;
  onOk?: () => void;
  cancelText?: string;
  okText?: string;
}) => {
  const {
    okLoading = false,
    okDisabled = false,
    onCancel = () => {},
    onOk = () => {},
    cancelText = _l('取消'),
    okText = _l('确认'),
    okType = 'primary',
  } = props;

  return (
    <DialogFooterWrap>
      <Button type="link" onClick={onCancel}>
        {cancelText}
      </Button>
      <Button disabled={okDisabled || okLoading} type={okType} onClick={onOk}>
        {okLoading ? <Icon icon="agent_loading" /> : okText}
      </Button>
    </DialogFooterWrap>
  );
};

export default memo(DialogFooter);
