import { Component } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Checkbox as AntdCheckbox, ConfigProvider } from 'antd';
import type { CheckboxRef } from 'antd';
import cx from 'classnames';

export const SIZE_LIST = ['small', 'default'] as const;

export interface CheckboxProps<V = unknown> {
  /** 复选框旁的文字 */
  text?: ReactNode;
  /** 去掉方框的右边距 */
  noMargin?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  /** 给了就是受控：只显示它，点击不会自己翻转 */
  checked?: boolean | undefined;
  /**
   * 点击（禁用时不触发）。第一个参数的含义随受控与否不同：
   * 受控（传了 checked）时是【点击前】的 checked，调用方自己取反；不受控时是翻转【之后】的值
   */
  onClick?: ((checked: boolean, value: V | undefined, event: MouseEvent<HTMLLabelElement>) => void) | undefined;
  /** 原样作为 onClick 的第二个参数 */
  value?: V | undefined;
  size?: (typeof SIZE_LIST)[number] | undefined;
  /** 跟在方框和文字后面 */
  children?: ReactNode;
  disabled?: boolean | undefined;
  /** 部分选中：方框里显示横线 */
  indeterminate?: boolean | undefined;
  /** 部分选中：方框里显示横线 */
  clearselected?: boolean | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  title?: string | undefined;
  styleType?: 'light' | 'default' | undefined;
  textPosition?: 'left' | 'right' | undefined;
}

const smallTheme = { components: { Checkbox: { controlInteractiveSize: 14 } } };

export default class Checkbox<V = unknown> extends Component<CheckboxProps<V>, { checked: boolean }> {
  override state = { checked: this.props.checked ?? Boolean(this.props.defaultChecked) };
  private unbindLabel: (() => void) | undefined;

  private bindLabel = (checkbox: CheckboxRef | null) => {
    this.unbindLabel?.();
    this.unbindLabel = undefined;
    const input = checkbox?.input;
    const label = input?.closest('label');
    if (!input || !label) return;

    // Label clicks also generate an input click. Let the browser activate the input
    // while keeping the original label click away from the enclosing row or popup.
    const stopLabelClick = (event: Event) => {
      if (input.disabled || event.target !== input) event.stopImmediatePropagation();
    };

    label.addEventListener('click', stopLabelClick);
    this.unbindLabel = () => label.removeEventListener('click', stopLabelClick);
  };

  static getDerivedStateFromProps<V>(props: CheckboxProps<V>, state: { checked: boolean }) {
    return props.checked === undefined || props.checked === state.checked ? null : { checked: props.checked };
  }

  override render() {
    const {
      text,
      noMargin,
      onClick,
      value,
      size,
      children,
      disabled = false,
      indeterminate,
      clearselected,
      className,
      style,
      title,
      styleType,
      textPosition = 'right',
      checked,
    } = this.props;
    const actual = this.state.checked;
    const mixed = Boolean(indeterminate || clearselected);
    const checkbox = (
      <AntdCheckbox
        ref={this.bindLabel}
        skipGroup
        checked={actual}
        disabled={disabled}
        aria-checked={mixed ? 'mixed' : actual}
        aria-disabled={disabled || undefined}
        indeterminate={mixed}
        tabIndex={disabled ? -1 : 0}
        {...(title === undefined ? {} : { title })}
        {...(style === undefined ? {} : { style })}
        classNames={{
          root: cx('ming Checkbox overflow_ellipsis', className, {
            checked: !mixed && actual,
            indeterminate,
            clearselected,
            'Checkbox--disabled': disabled,
            'Checkbox--light': styleType === 'light',
          }),
          icon: cx('Checkbox-box', size && `Checkbox-box--${size}`),
          label: 'Checkbox-text',
        }}
        styles={{
          label: {
            ...(noMargin ? { paddingInlineStart: 0, paddingInlineEnd: 0 } : {}),
            ...(textPosition === 'left' ? { order: -1, paddingInlineStart: 0 } : {}),
          },
        }}
        onClick={event => {
          // Keep native document listeners out, but let React bubble unless the caller opts out.
          event.nativeEvent.stopImmediatePropagation();
          if (disabled) return;
          // bindLabel already filtered the label click. Antd's useBubbleLock can
          // mistake a second input click in this frame for label activation.
          if (event.isPropagationStopped()) event.isPropagationStopped = () => false;
          const next = !actual;
          if (checked === undefined) this.setState({ checked: next });
          if (!onClick) return;

          // React dispatches the parent click before onChange. Forward cancellation to
          // the live input event while preserving the legacy label currentTarget.
          const label = event.currentTarget.closest('label');
          if (!label) return;
          const labelEvent = Object.assign(Object.create(event) as MouseEvent<HTMLLabelElement>, {
            currentTarget: label,
            stopPropagation: () => event.stopPropagation(),
            isPropagationStopped: () => event.isPropagationStopped(),
            preventDefault: () => event.preventDefault(),
            isDefaultPrevented: () => event.isDefaultPrevented(),
          });
          onClick(checked ?? next, value, labelEvent);
        }}
        onKeyDown={event => {
          if (disabled || event.target !== event.currentTarget || event.defaultPrevented) return;
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          if (!event.repeat) event.currentTarget.click();
        }}
      >
        {text}
        {children}
      </AntdCheckbox>
    );
    return size === 'small' ? <ConfigProvider theme={smallTheme}>{checkbox}</ConfigProvider> : checkbox;
  }
}
