import { useRef, useState } from 'react';
import { Popup } from 'antd-mobile';
import cx from 'classnames';
import styled from 'styled-components';
import { Button, VerifyPasswordInput } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import verifyPassword, { type VerifyInfo } from 'src/components/verifyPassword';
import { getVerifyValueError } from 'src/utils/domain/security/verification';

const VertifyPasswordDialogWrap = styled(Popup)`
  .adm-popup-body {
    overflow: auto;
    max-height: calc(100dvh - 30px);
    padding: var(--space-5) max(var(--space-5), env(safe-area-inset-right, 0px)) env(safe-area-inset-bottom, 0px)
      max(var(--space-5), env(safe-area-inset-left, 0px));
  }
  .ming.Textarea {
    border: 1px solid var(--color-border-secondary);
  }
  .ming.Textarea:hover:not(:disabled),
  .ming.Textarea:focus,
  .ant-input-affix-wrapper:focus,
  .ant-input-affix-wrapper-focused,
  .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover {
    border: 1px solid var(--color-primary);
    box-shadow: none !important;
  }
  .ant-input-password-icon,
  .ant-input-password-icon:hover {
    color: var(--color-text-tertiary) !important;
  }
  .actionsWrap {
    margin-bottom: 10px;
    .ming.Button {
      height: 36px;
      line-height: 36px;
      flex: 1;
      border-radius: var(--radius-pill);
    }
    .ming.Button--link {
      border: 1px solid var(--color-border-primary);
    }
    .ming.Button--primary {
      background: var(--color-primary);
    }
    .ming.Button--primary:hover {
      background: var(--color-primary);
    }
  }
`;

interface MobileVerifyPasswordProps {
  okText?: string | undefined;
  cancelText?: string | undefined;
  onOk: () => void;
  onClose: () => void;
  className?: string | undefined;
  visible?: boolean | undefined;
  removeNoneVerification?: boolean | undefined;
  allowNoVerify?: boolean | undefined;
  projectId?: string | undefined;
  showVerifyType?: boolean | undefined;
  showSubTitle?: boolean | undefined;
  autoFocus?: boolean | undefined;
  isRequired?: boolean | undefined;
}

export default function MobileVertifyPassword(props: MobileVerifyPasswordProps) {
  const {
    okText,
    cancelText,
    onOk,
    onClose,
    className,
    visible,
    removeNoneVerification,
    allowNoVerify = !removeNoneVerification,
    projectId,
    showVerifyType = false,
    showSubTitle = true,
    autoFocus = true,
    isRequired = true,
  } = props;
  const [verifyInfo, setVerifyInfo] = useState<VerifyInfo>({});
  const submitting = useRef(false);

  return (
    <VertifyPasswordDialogWrap className={cx('mobileModal topRadius', className)} onClose={onClose} visible={visible}>
      <VerifyPasswordInput
        className="mBottom25"
        showSubTitle={showSubTitle}
        autoFocus={autoFocus}
        isRequired={isRequired}
        allowNoVerify={allowNoVerify}
        showVerifyType={showVerifyType}
        onChange={setVerifyInfo}
      />
      <div className="actionsWrap flexRow">
        <Button type="link" onClick={onClose} className="textSecondary Font14 mRight10">
          {cancelText || _l('取消')}
        </Button>
        <Button
          type="primary"
          onClick={() => {
            if (submitting.current) return;
            const error = isRequired || showVerifyType ? getVerifyValueError(verifyInfo) : '';
            if (error) {
              alert(error, 3);
              return;
            }

            submitting.current = true;
            verifyPassword({
              ...verifyInfo,
              projectId,
              showVerifyType,
              fail: () => {
                submitting.current = false;
              },
              success: () => {
                submitting.current = false;
                onOk();
                onClose();
              },
            });
          }}
          className="Font14"
        >
          {okText || _l('确认')}
        </Button>
      </div>
    </VertifyPasswordDialogWrap>
  );
}

MobileVertifyPassword.confirm = (props: Omit<MobileVerifyPasswordProps, 'onClose'> & Partial<Pick<MobileVerifyPasswordProps, 'onClose'>>) => functionWrap(MobileVertifyPassword, props);
