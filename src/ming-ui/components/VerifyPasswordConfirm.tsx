import { useCallback, useRef, useState } from 'react';
import { bool, func, number, string } from 'prop-types';
import { Dialog, VerifyPasswordInput } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import verifyPassword, { type VerifyInfo } from 'src/components/verifyPassword';
import { getVerifyValueError } from 'src/utils/domain/security/verification';

export default function VerifyPasswordConfirm(props: {
  confirmType?: 'primary' | 'danger';
  width?: number;
  title?: string;
  description?: string;
  isRequired?: boolean | undefined;
  showVerifyType?: boolean;
  allowNoVerify?: boolean;
  closeImageValidation?: boolean | undefined;
  projectId?: string | undefined;
  checkNeedAuth?: boolean | undefined;
  customActionName?: string | undefined;
  ignoreAlert?: boolean | undefined;
  okText?: string;
  cancelText?: string;
  onOk?: (password: string) => void;
  onCancel?: () => void;
}) {
  const {
    confirmType = 'primary',
    width = 480,
    title,
    description,
    isRequired,
    showVerifyType = false,
    allowNoVerify = false,
    closeImageValidation,
    projectId,
    checkNeedAuth,
    customActionName,
    ignoreAlert,
    okText,
    cancelText,
    onOk = () => {},
    onCancel,
  } = props;
  const [verifyInfo, setVerifyInfo] = useState<VerifyInfo>({});
  const submitting = useRef(false);

  const handleConfirm = useCallback(() => {
    if (submitting.current) return;
    const error = showVerifyType || isRequired ? getVerifyValueError(verifyInfo) : '';
    if (error) {
      alert(error, 3);
      return;
    }

    submitting.current = true;
    verifyPassword({
      ...verifyInfo,
      projectId,
      showVerifyType,
      closeImageValidation,
      checkNeedAuth,
      customActionName,
      ignoreAlert,
      fail: () => {
        submitting.current = false;
      },
      success: () => {
        submitting.current = false;
        onCancel?.();
        onOk(verifyInfo.password || '');
      },
    });
  }, [
    isRequired,
    showVerifyType,
    verifyInfo,
    projectId,
    closeImageValidation,
    checkNeedAuth,
    customActionName,
    ignoreAlert,
    onCancel,
    onOk,
  ]);

  return (
    <Dialog
      visible
      className="verifyPasswordConfirm"
      width={width}
      overlayClosable={false}
      bindEnterTriggerOk={false}
      title={title || _l('安全验证')}
      description={description}
      okText={okText}
      cancelText={cancelText}
      onOk={handleConfirm}
      onCancel={onCancel}
      confirm={confirmType}
    >
      <div
        onKeyDown={event => {
          if (
            event.key !== 'Enter' ||
            event.repeat ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            !(event.target instanceof HTMLInputElement) ||
            event.target.getAttribute('role') === 'combobox' ||
            !event.currentTarget.contains(event.target)
          )
            return;

          event.preventDefault();
          event.stopPropagation();
          handleConfirm();
        }}
      >
        <VerifyPasswordInput
          showSubTitle={false}
          autoFocus={true}
          isRequired={isRequired}
          showVerifyType={showVerifyType}
          allowNoVerify={allowNoVerify}
          onChange={setVerifyInfo}
        />
      </div>
    </Dialog>
  );
}

VerifyPasswordConfirm.propTypes = {
  width: number,
  title: string,
  description: string,
  isRequired: bool,
  showVerifyType: bool,
  allowNoVerify: bool,
  projectId: string,
  checkNeedAuth: bool,
  customActionName: string,
  ignoreAlert: bool,
  closeImageValidation: bool,
  onOk: func,
  onCancel: func,
};

VerifyPasswordConfirm.confirm = (props = {}) =>
  functionWrap(VerifyPasswordConfirm, { ...props, closeFnName: 'onCancel' });
