import { Button, Popup } from 'antd-mobile';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { FunctionWrap } from 'ming-ui';

const PopupWrap = styled(Popup)`
  .wrapperBody {
    overflow: hidden;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    max-height: calc(100% - 40px);
    display: flex;
    flex-direction: column;
  }
  [data-theme='dark'] & .wrapperBody {
    border-top: 1px solid var(--color-border-secondary);
  }
  .titleBox {
    display: flex;
    padding: var(--space-5) 15px var(--space-5);
    .descIconBox {
      margin-right: 15px;
      .success {
        color: var(--color-success);
        font-size: var(--font-2xl);
      }
      .error {
        color: var(--color-error-text);
      }
      .warning {
        color: var(--color-warning-text);
      }
      .info {
        color: var(--color-primary-text);
      }
    }
    .title {
      font-size: 17px;
      font-weight: bold;
      color: var(--color-text-primary);
    }
    .subDesc {
      margin-top: var(--space-2);
      font-size: var(--font-sm);
      color: var(--color-text-secondary);
    }
  }
  .contentBox {
    padding: 0 15px var(--space-6);
    flex: 1;
    overflow-y: auto;
  }
  .footerBox {
    padding: 10px max(10px, env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px))
      max(10px, env(safe-area-inset-left, 0px));
    display: flex;
    gap: 10px;
    button {
      flex: 1;
      font-size: var(--font-sm);
      font-weight: 500;
    }
    .cancel {
      color: var(--color-text-secondary);
    }
    /* 主按钮要跟应用主题，不能用 --color-info（那是写死的信息蓝，不跟主题）。
       同组的 .delete 用 --color-error-solid 保证白字对比度达标。 */
    .primary {
      background-color: var(--color-primary-solid) !important;
      color: var(--color-on-primary);
    }
    .delete {
      background-color: var(--color-error-solid) !important;
      color: var(--color-white);
    }
  }
`;

type ConfirmPopupProps = {
  visible?: boolean | undefined;
  descIcon?: React.ReactNode;
  title?: React.ReactNode;
  subDesc?: React.ReactNode;
  cancelText?: React.ReactNode;
  confirmText?: React.ReactNode;
  confirmType?: string | undefined;
  removeCancelBtn?: boolean | undefined;
  onCancel?: (() => void) | undefined;
  onConfirm?: (() => void) | undefined;
  children?: React.ReactNode;
  className?: string | undefined;
  [key: string]: unknown;
};

const ConfirmPopup = (props: ConfirmPopupProps) => {
  const {
    visible,
    descIcon,
    title,
    subDesc,
    cancelText = _l('取消'),
    confirmText = _l('确认'),
    confirmType = 'primary',
    removeCancelBtn = false,
    onCancel,
    onConfirm,
    children,
    className,
  } = props;

  return (
    <PopupWrap
      className={`mobileModal topRadius ${className || ''}`}
      bodyClassName="wrapperBody"
      onClose={onCancel}
      visible={visible}
    >
      {/* 标题 */}
      <div className="titleBox">
        {descIcon && <div className="descIconBox">{descIcon}</div>}
        <div className="descBox">
          <div className="title">{title}</div>
          {subDesc && <div className="subDesc">{subDesc}</div>}
        </div>
      </div>
      {/* 自定义内容 */}
      {children && <div className="contentBox">{children}</div>}

      <div className="footerBox">
        {/* 取消 */}
        {cancelText && onCancel && !removeCancelBtn && (
          <Button className="cancel" onClick={onCancel}>
            {cancelText}
          </Button>
        )}
        {/* 确认 */}
        {confirmText && onConfirm && (
          <Button className={confirmType} onClick={onConfirm} data-id="confirmBtn">
            {confirmText}
          </Button>
        )}
      </div>
    </PopupWrap>
  );
};

ConfirmPopup.propTypes = {
  visible: PropTypes.bool.isRequired,
  descIcon: PropTypes.node,
  title: PropTypes.string.isRequired,
  subDesc: PropTypes.node,
  cancelText: PropTypes.string,
  confirmText: PropTypes.string,
  removeCancelBtn: PropTypes.bool,
  onCancel: PropTypes.func,
  onConfirm: PropTypes.func,
};

export const mobileConfirmPopupFunc = (props: ConfirmPopupProps) => FunctionWrap(ConfirmPopup, { ...props });

export default ConfirmPopup;
