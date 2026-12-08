import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Dialog, Popup } from 'antd-mobile';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';

const ModalWrap = styled(Popup)`
  overflow: hidden;
  .adm-popup-body {
    padding: var(--space-4) max(var(--space-4), env(safe-area-inset-right, 0px))
      calc(var(--space-4) + env(safe-area-inset-bottom, 0px)) max(var(--space-4), env(safe-area-inset-left, 0px));
    box-sizing: border-box;
    color: var(--color-text-title);
    font-size: var(--font-sm);
    display: flex;
    flex-direction: column;
  }
  .success {
    color: var(--color-success-text);
    font-size: var(--font-2xl);
  }
  .error {
    color: var(--color-error-text);
  }
  .warning {
    color: var(--color-warning);
  }
  .info {
    color: var(--color-primary-focus);
  }
  .overflowAuto {
    overflow: auto;
  }
  .btnsWrap {
    .btnItem {
      background-color: var(--color-primary-solid);
      height: 36px;
      border-radius: var(--radius-pill);
      margin-right: 15px;
      text-align: center;
      color: var(--color-white);
      line-height: 36px;
      padding: 0 var(--space-3);
      &:last-child {
        margin-right: 0px;
      }
    }
  }
  .closeIcon {
    position: relative;
    display: inline-block;
    width: 24px;
    height: 24px;
    line-height: 24px;
    border-radius: var(--radius-circle);
    background-color: var(--color-border-secondary);
    &::after {
      content: '';
      position: absolute;
      top: -6px;
      right: -6px;
      bottom: -6px;
      left: -6px;
    }
  }
`;

const BatchModalWrap = styled.div`
  padding: 0 var(--space-2);
  box-sizing: border-box;
  .success {
    color: var(--color-success-text);
    font-size: var(--font-2xl);
  }
  .error {
    color: var(--color-error-text);
  }
  .warning {
    color: var(--color-warning);
  }
  .info {
    color: var(--color-primary-focus);
  }
  .closeWrap {
    height: 50px;
    line-height: 50px;
    text-align: center;
    border-top: 1px solid var(--color-border-secondary);
    border-top: 1px solid var(--color-border-secondary);
    margin: var(--space-5) -20px -19px;
    color: var(--color-primary-focus);
  }
`;

const DialogWrap = styled(Dialog)`
  .adm-dialog-body {
    padding-top: 36px;
  }
  .adm-dialog-content {
    padding: 0 var(--space-5) var(--space-5);
  }
  .adm-dialog-footer {
    height: 50px;
  }
  .adm-button {
    height: unset !important;
  }
`;

function getIconName(type = 'success') {
  return (
    {
      success: 'succeed-circle',
      error: 'cancel',
      warning: 'error1',
      info: 'info',
    }[type] || ''
  );
}

let modal: ReturnType<typeof DialogWrap.show> | null = null;

type BatchInfo = { finished?: number; total?: number; failed?: number };
type Props = {
  loading?: boolean | undefined;
  type?: string | undefined;
  visible?: boolean | undefined;
  title?: ReactNode;
  btnList?: { text: string; onClick: () => void }[] | undefined;
  description?: ReactNode;
  duration?: number | undefined;
  batchInfo?: BatchInfo | undefined;
  position?: string | undefined;
  modalKey?: string | undefined;
  hideModalMessage?: (() => void) | undefined;
};

function MessageComp(props: Props) {
  const {
    loading,
    type,
    visible,
    title,
    btnList = [],
    description,
    duration,
    batchInfo = {},
    position = 'bottom',
    hideModalMessage = () => {},
  } = props;

  useEffect(() => {
    if (position === 'center') {
      return showModal();
    }

    aotoClose();
  }, []);

  const aotoClose = () => {
    if (!duration) return;
    setTimeout(() => {
      hideModalMessage();
    }, duration * 1000);
  };

  const getIcon = () => {
    if (loading) {
      return (
        <div className="notificationIconWrap">
          <Icon icon="loading_button" />
        </div>
      );
    }

    return <Icon icon={getIconName(type)} className={`Font26 TxtMiddle ${type}`} />;
  };

  const getBatchNoticeDescription = ({ finished, total, failed }: BatchInfo) => {
    if (finished === total) {
      return `${_l('执行完成!')}\n${failed! > 0 ? _l('%0条失败', failed) : ''}`;
    } else {
      return _l('正在执行... %0/%1', finished, total);
    }
  };

  const showModal = () => {
    if (modal) {
      modal.close();
    }

    modal = DialogWrap.show({
      bodyStyle: { paddingTop: 36 },
      content: (
        <BatchModalWrap>
          <div className="flexRow">
            <div className="flex mBottom16 ellipsis">
              {getIcon()}
              <span className="bold Font18 TxtMiddle mLeft10">{title}</span>
            </div>
          </div>
          <div className="TxtCenter">{getBatchNoticeDescription(batchInfo)}</div>
          <div className="closeWrap Font17 Hand" onClick={() => modal!.close()}>
            {_l('关闭')}
          </div>
        </BatchModalWrap>
      ),
    });
  };

  if (position === 'center') {
    return null;
  }

  return (
    <ModalWrap onClose={hideModalMessage} visible={visible} className="mobileNoticeWrap mobileModal topRadius">
      <div className="flex overflowAuto">
        <div className="flexRow">
          <div className="flex mBottom16 ellipsis">
            {getIcon()}
            <span className="bold Font18 TxtBottom mLeft10">{title}</span>
          </div>
          {!duration && (
            <div>
              <span className="closeIcon TxtCenter" onClick={hideModalMessage}>
                <Icon icon="close" className="textTertiary" />
              </span>
            </div>
          )}
        </div>
        <div className="mobileNoticeContent">{description}</div>
      </div>
      <div className={cx('btnsWrap flexRow mTop20', { mBottom20: btnList.length })}>
        {btnList.reverse().map((item, index: number) => (
          <div key={`${item.text}-${index}`} className="flex ellipsis btnItem" onClick={item.onClick}>
            {item.text}
          </div>
        ))}
      </div>
    </ModalWrap>
  );
}

const modalMessage = (props: Props) => functionWrap(MessageComp, { ...props, closeFnName: 'hideModalMessage' });

export default modalMessage;
