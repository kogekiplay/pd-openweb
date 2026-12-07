import type { ReactNode } from 'react';
import { SpinLoading } from 'antd-mobile';
import { Icon } from 'ming-ui';

export const Loading = () => {
  return (
    <div className="flexRow justifyContentCenter alignItemsCenter h100">
      <SpinLoading color="primary" />
    </div>
  );
};

interface AbnormalProps {
  errorMsg?: ReactNode;
  onClose?: (() => void) | undefined;
}

export const Abnormal = (props: AbnormalProps) => {
  const { errorMsg, onClose } = props;
  return (
    <div className="flexColumn h100 valignWrapper justifyContentCenter">
      {onClose && (
        <Icon
          icon="cancel"
          className="textTertiary Font22 Absolute"
          style={{
            right: 'max(12px, env(safe-area-inset-right, 0px))',
            top: 'calc(12px + env(safe-area-inset-top, 0px))',
            minWidth: 36,
            minHeight: 36,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={onClose}
        />
      )}
      <Icon icon="error1" className="Font56 textPlaceholder" />
      <div className="mTop10">{errorMsg}</div>
    </div>
  );
};
