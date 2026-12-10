import type { CSSProperties, MouseEvent, MouseEventHandler, ReactNode } from 'react';
import { Popconfirm } from 'antd';
import type { PopconfirmProps } from 'antd';
import PropTypes from 'prop-types';

export interface ConfirmPanelProps {
  visible?: boolean | undefined;
  className?: string | undefined;
  content?: ReactNode;
  showAngle?: boolean | undefined;
  angleLeft?: number | undefined;
  okText?: ReactNode;
  cancelText?: ReactNode;
  style?: CSSProperties | undefined;
  offset?: number[] | undefined;
  children: ReactNode;
  points?: string[] | undefined;
  /** Legacy caller metadata; mapped to Antd Popconfirm placement. */
  placement?: string | undefined;
  onOk: MouseEventHandler<HTMLButtonElement>;
  onPopupVisibleChange: (visible: boolean) => void;
}

export default function ConfirmPanel(props: ConfirmPanelProps) {
  const {
    visible,
    className,
    content,
    showAngle = true,
    okText,
    cancelText,
    style,
    children,
    placement,
    onOk,
    onPopupVisibleChange,
  } = props;

  return (
    <Popconfirm
      {...(visible === undefined ? {} : { open: visible })}
      onOpenChange={onPopupVisibleChange}
      title={content}
      icon={null}
      arrow={showAngle}
      destroyOnHidden
      placement={(placement as PopconfirmProps['placement']) || 'bottomLeft'}
      classNames={className ? { root: className } : undefined}
      styles={style ? { root: style } : undefined}
      okText={okText || _l('确定')}
      cancelText={cancelText || _l('取消')}
      okButtonProps={{ color: 'danger', variant: 'solid', size: 'small' }}
      cancelButtonProps={{ color: 'default', variant: 'text', size: 'small' }}
      onConfirm={e => onOk(e as MouseEvent<HTMLButtonElement>)}
    >
      {children}
    </Popconfirm>
  );
}

ConfirmPanel.propTypes = {
  className: PropTypes.string,
  content: PropTypes.string,
  angleLeft: PropTypes.number,
  offset: PropTypes.arrayOf(PropTypes.number),
  style: PropTypes.shape({}),
  points: PropTypes.arrayOf(PropTypes.string),
  okText: PropTypes.string,
  cancelText: PropTypes.string,
  onOk: PropTypes.func,
  children: PropTypes.node,
};
