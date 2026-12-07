import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Button } from 'ming-ui';
import WorksheetReference from '../../widgetSetting/components/WorksheetReference';
import 'rc-trigger/assets/index.css';

const DeleteConfirmWrap = styled.div`
  width: 320px;
  padding: 22px var(--space-6);
  background: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  .title {
    font-size: 15px;
    color: var(--color-text-title);
  }
  .hint {
    color: var(--color-text-secondary);
    margin: 6px 0 var(--space-5) 0;
  }
  .btnList {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    .cancel {
      color: var(--color-text-tertiary);
      margin-right: var(--space-6);
      cursor: pointer;
    }
  }
`;

export default function DeleteConfirm({
  visible,
  children,
  onVisibleChange,
  onOk,
  onCancel,
  title = <span className="Bold">{_l('确定要删除此字段？')}</span>,
  hint = _l('删除后对应表单数据也会被删除'),
  cancelText = _l('取消'),
  okText = _l('删除'),
  footer,
  content,
  referenceProps,
  ...rest
}: {
  visible?: boolean | undefined;
  children?: any;
  onVisibleChange?: ((visible: boolean) => void) | undefined;
  onOk?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  title?: import('react').ReactNode;
  hint?: import('react').ReactNode;
  footer?: import('react').ReactNode;
  content?: import('react').ReactNode;
  referenceProps?: any;
  [prop: string]: any;
}) {
  return (
    <Trigger
      popupVisible={visible!}
      onPopupVisibleChange={onVisibleChange!}
      action={['click']}
      popupAlign={{
        points: ['tr', 'br'],
        offset: [0, 5],
        overflow: { adjustX: true, adjustY: true },
      }}
      zIndex={1000}
      popup={
        content || (
          <DeleteConfirmWrap>
            <div className="title">{title}</div>
            <div className="hint">{hint}</div>
            {footer || (
              <div className="btnList">
                {referenceProps && <WorksheetReference {...referenceProps} className="TxtLeft flex" />}
                <div
                  className="cancel"
                  onClick={e => {
                    e.stopPropagation();
                    onCancel!();
                  }}
                >
                  {cancelText}
                </div>
                <Button
                  type="danger"
                  size="small"
                  onClick={e => {
                    e.stopPropagation();
                    onOk!();
                  }}
                >
                  {okText}
                </Button>
              </div>
            )}
          </DeleteConfirmWrap>
        )
      }
      // 原来这里还传了 onCancel={onCancel}，Trigger 没有这个属性、一直是死的。
      // 真正生效的是上面弹层内取消按钮里的 onCancel() 调用。
      {...rest}
    >
      {children}
    </Trigger>
  );
}
