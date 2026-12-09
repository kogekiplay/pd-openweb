import React, { Component } from 'react';
import { useKey } from 'react-use';
import { Modal as AntdModal } from 'antd';
import type { ModalProps } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import Icon from 'ming-ui/components/Icon';
import { StandaloneCssVarsContext } from 'src/common/theme/standaloneRootHost';
import DialogFooter from './DialogFooter';
import DialogHeader from './DialogHeader';
import type { DialogProps } from './types';
import '../less/Dialog.less';

function enterHandle(Comp: typeof Dialog) {
  return function UseKey(props: DialogProps) {
    useKey('Enter', () => {
      if (!props.visible || !props.bindEnterTriggerOk) {
        return;
      }

      if (_.isFunction(props.confirmOnOk)) {
        props.confirmOnOk();
        const cancel = props.onCancel;
        if (!cancel) throw new TypeError('Missing dialog cancel callback');
        Reflect.apply(cancel, props, []);
      } else if (_.isFunction(props.onOk)) {
        props.onOk();
      }
    });
    return <Comp {...props} />;
  };
}

const widths = { default: 480, medium: 560, large: 640, huge: 880 };
let dialogSequence = 0;

interface DialogState {
  dislocateOffset: number;
  autoZIndex?: number | undefined;
}

class Dialog extends Component<DialogProps, DialogState> {
  static override get contextType() {
    return StandaloneCssVarsContext;
  }
  declare context: React.ContextType<typeof StandaloneCssVarsContext>;
  override state: DialogState = { dislocateOffset: 0 };
  private closeId?: string | undefined;
  private registeredDislocate = false;
  private hasOpened = false;

  static override propTypes = {
    /**
     * 弹窗叠弹窗错位
     */
    dislocate: PropTypes.bool,

    /**
     * 点击确认成功回调
     */
    okDisabled: PropTypes.bool,

    /**
     * 点击确认成功回调
     */
    onOk: PropTypes.func,

    /**
     * 确认按钮的文本
     */
    okText: PropTypes.oneOfType([PropTypes.string, PropTypes.element]),

    /**
     * 点击关闭图标的回调
     */
    handleClose: PropTypes.func,

    /**
     * 点击取消回调
     */
    onCancel: PropTypes.func,

    /**
     * 取消按钮的文本
     */
    cancelText: PropTypes.oneOfType([PropTypes.string, PropTypes.element]),

    /**
     * dialogBase Container classname
     */
    dialogClasses: PropTypes.string,

    /**
     * 对话框类名
     */
    className: PropTypes.string,

    /**
     * 描述
     */
    description: PropTypes.oneOfType([PropTypes.string, PropTypes.array, PropTypes.element]),

    /**
     * 对话框样式
     */
    style: PropTypes.objectOf(PropTypes.string),

    /**
     * 定位类型（默认居中；fixed：填充高度；scroll：外部滚动）
     */
    type: PropTypes.string,

    /**
     * 确认对话框类型（默认无；success：成功；danger：警告）
     */
    confirm: PropTypes.string,

    /**
     * 头部区域
     */
    title: PropTypes.node,

    /**
     * 头部自定义类名
     */
    headerClass: PropTypes.string,

    /**
     * body自定义类名
     */
    bodyClass: PropTypes.string,

    /**
     * 底部区域
     */
    footer: PropTypes.node,

    /**
     * 内容区域
     */
    children: PropTypes.node,

    /**
     * 在input或textarea中按esc不关闭弹层
     */
    escNotCloseInInput: PropTypes.bool,

    /**
     * 是否添加遮罩层
     */
    overlay: PropTypes.bool,

    /**
     * 遮罩层是否可关闭
     */
    overlayClosable: PropTypes.bool,

    /**
     * 是否显示右上角关闭按钮
     */
    closable: PropTypes.bool,

    /**
     * 是否显示底部按钮
     */
    showFooter: PropTypes.bool,

    /**
     * 是否显示取消按钮
     */
    showCancel: PropTypes.bool,

    /**
     * 对话框的可见性
     */
    visible: PropTypes.bool,

    /**
     * 【已废弃】设置body内容自动根据高度滚动（使用 type="fixed" 替代）
     */
    autoScrollBody: PropTypes.bool,

    /**
     * 【已废弃】是否填充到浏览器最大高度（使用 type="fixed" 替代）
     */
    fill: PropTypes.bool,

    /**
     * 【已废弃】对话框的对齐方式
     */
    align: PropTypes.oneOf(['top', 'center', 'bottom']),

    /**
     * 对话框的宽度
     */
    size: PropTypes.oneOf(['default', 'medium', 'large', 'huge']),

    /**
     * 对话框的宽度
     */
    width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),

    /**
     * 对话框的最大高度
     */
    maxHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),

    /**
     * 【已废弃】触发刷新（当值发生变化时，重新渲染 Dialog）
     */
    updateTrigger: PropTypes.any,

    /**
     * 是否启用动画
     */
    anim: PropTypes.bool,

    /**
     * 滚动事件
     */
    onScroll: PropTypes.func,

    /**
     * 底部左侧内容自定义
     */
    footerLeftElement: PropTypes.element,
  };
  static defaultProps = {
    onOk: () => {},
    onCancel: () => {},
    okText: _l('确定'),
    cancelText: _l('取消'),
    escNotCloseInInput: false,
    overlay: true,
    visible: false,
    closable: true,
    align: 'center',
    autoScrollBody: false,
    fill: false,
    overlayClosable: true,
    maxHeight: 1000,
    updateTrigger: null,
    anim: false,
    showCancel: true,
    showFooter: true,
  };

  override componentDidMount() {
    if (this.props.visible) this.registerOpenDialog();
  }

  override componentDidUpdate(prevProps: DialogProps) {
    if (!prevProps.visible && this.props.visible) this.registerOpenDialog();
    if (prevProps.visible && !this.props.visible) this.unregisterOpenDialog();
  }

  override componentWillUnmount() {
    this.unregisterOpenDialog();
  }

  private registerOpenDialog() {
    this.hasOpened = true;
    if (window.closeFns) {
      const id = `dialog-${++dialogSequence}`;
      this.closeId = id;
      window.closeindex = (window.closeindex || 0) + 1;
      window.closeFns[id] = { id, index: window.closeindex, fn: this.handleEscape };
    }

    const dislocateOffset = this.props.dislocate ? (window.dislocateCount || 0) * 10 : 0;
    if (this.props.dislocate) {
      window.dislocateCount = (window.dislocateCount || 0) + 1;
      this.registeredDislocate = true;
    }

    let autoZIndex: number | undefined;
    if (this.props.autoZIndex) {
      const top = [...document.querySelectorAll<HTMLElement>('.mui-dialog-container, .mdModalWrap')]
        .map(node => Number.parseInt(window.getComputedStyle(node).zIndex, 10))
        .filter(Number.isFinite);
      autoZIndex = Math.max(1000, ...top) + 100;
    }
    if (dislocateOffset !== this.state.dislocateOffset || autoZIndex !== this.state.autoZIndex) {
      this.setState({ dislocateOffset, autoZIndex });
    }
  }

  private unregisterOpenDialog() {
    if (this.closeId) {
      if (window.closeFns) delete window.closeFns[this.closeId];
      this.closeId = undefined;
    }
    if (this.registeredDislocate) {
      window.dislocateCount = Math.max(0, (window.dislocateCount || 0) - 1);
      this.registeredDislocate = false;
    }
  }

  private handleEscape = (event: KeyboardEvent) => {
    const target = event.target;
    if (
      this.props.escNotCloseInInput &&
      target instanceof Element &&
      target.matches('input, textarea, [contenteditable="true"]')
    ) {
      return;
    }
    this.handleCancel();
  };

  handleCancel = () => {
    const props = this.props;
    const cancel = props.onCancel;
    if (!cancel) throw new TypeError('Missing dialog cancel callback');
    Reflect.apply(cancel, props, []);
  };

  handleOk = (event?: React.MouseEvent<HTMLButtonElement>) => {
    const props = this.props;
    const confirm = props.onOk;
    if (!confirm) throw new TypeError('Missing dialog confirm callback');
    Reflect.apply(confirm, props, [event]);
  };

  private handleModalCancel: NonNullable<ModalProps['onCancel']> = event => {
    if (event.type === 'click' && 'button' in event) {
      if (event.currentTarget.classList.contains('mui-dialog-close-btn')) {
        const close = this.props.handleClose || this.handleCancel;
        close(event);
      } else if (this.props.overlayClosable && !window.getSelection()?.toString().trim()) {
        this.handleCancel();
      }
    }
  };

  private renderModal = ({ children: [content, footer] }: { children: [React.ReactNode, React.ReactNode] }) => {
    const {
      align,
      anim,
      bodyClass,
      bodyStyle,
      className,
      closable,
      confirm,
      containerClassName,
      description,
      dialogClasses,
      headerClass,
      maxHeight,
      onScroll,
      overlay,
      overlayClosable,
      size,
      style,
      title,
      type,
      visible,
      width,
    } = this.props;
    const { dislocateOffset, autoZIndex } = this.state;
    const disableMotion =
      anim === false ||
      (typeof document !== 'undefined' && document.documentElement.getAttribute('data-pd-motion') === 'reduced') ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const heightLimit = typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;
    const contentStyle: React.CSSProperties = {
      ...style,
      padding: 0,
      ...(heightLimit && type !== 'fixed' && type !== 'scroll'
        ? { maxHeight: `min(${heightLimit}, calc(100vh - var(--space-8) * 2))` }
        : {}),
    };

    return (
      <AntdModal
        {...(autoZIndex !== undefined && { zIndex: autoZIndex })}
        {...(onScroll && { bodyProps: { onScroll } })}
        {...(dislocateOffset > 0 && { style: { left: `min(${dislocateOffset}px, var(--space-8))` } })}
        {...(disableMotion && { transitionName: '', maskTransitionName: '' })}
        open={Boolean(visible)}
        destroyOnHidden
        rootClassName={cx('mui-dialog-container', dialogClasses)}
        wrapClassName={cx(
          'mui-dialog-scroll-container',
          containerClassName,
          type === 'fixed' && 'mui-dialog-fixed',
          type === 'scroll' && 'mui-dialog-scroll',
        )}
        classNames={{
          mask: 'mui-dialog-mask',
          container: cx(
            'mui-dialog-dialog',
            size && `mui-dialog-${size}`,
            confirm && 'mui-dialog-confirm',
            (confirm === 'success' || confirm === 'danger') && `mui-dialog-${confirm}`,
            className,
          ),
          close: 'mui-dialog-close-btn',
          header: cx('mui-dialog-header', headerClass),
          body: cx('mui-dialog-body', bodyClass),
          footer: 'mui-dialog-footer',
        }}
        className="mui-dialog-panel"
        width={width ?? style?.width ?? widths[size ?? 'default']}
        centered={align !== 'top'}
        keyboard={false}
        mask={overlay === false ? false : { closable: Boolean(overlayClosable) }}
        closable={Boolean(closable)}
        closeIcon={<Icon icon="close" />}
        onCancel={this.handleModalCancel}
        title={
          title || description ? (
            <>
              <DialogHeader title={title} />
              {description && <div className="mui-dialog-desc">{description}</div>}
            </>
          ) : null
        }
        footer={footer}
        styles={{
          root: { ...this.context, ...(autoZIndex !== undefined && { zIndex: autoZIndex }) },
          container: contentStyle,
          ...(bodyStyle && { body: bodyStyle }),
          mask: {
            backgroundColor: dislocateOffset
              ? 'var(--color-background-overlay-light)'
              : 'var(--color-background-overlay)',
          },
        }}
      >
        {content}
      </AntdModal>
    );
  };

  override render() {
    const {
      visible,
      children,
      footer,
      showFooter,
      okText,
      cancelText,
      okDisabled,
      action,
      confirm,
      showCancel,
      buttonType,
      footerLeftElement,
    } = this.props;
    if (!visible && !this.hasOpened) return null;

    const footerContent =
      showFooter === false ? null : (
        <DialogFooter
          footer={footer}
          okText={okText}
          cancelText={cancelText}
          okDisabled={okDisabled}
          onOk={this.handleOk}
          action={action}
          onCancel={this.handleCancel}
          confirm={confirm}
          showCancel={showCancel}
          buttonType={buttonType}
          footerLeftElement={footerLeftElement}
        />
      );
    const hideFooter = footer === null || footer === false;
    // DialogFooter still evaluates footerLeftElement for an explicit empty footer.
    const content =
      hideFooter && footerLeftElement && visible ? (
        <>
          {children}
          {footerContent}
        </>
      ) : (
        children
      );

    return (
      <this.renderModal>
        {content}
        {hideFooter ? null : footerContent}
      </this.renderModal>
    );
  }
}

export type DialogInstance = Dialog;
export default enterHandle(Dialog);
