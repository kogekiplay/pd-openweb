import { Component } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Radio as AntdRadio, ConfigProvider } from 'antd';
import type { RadioRef } from 'antd';
import cx from 'classnames';
import { isFunction } from 'lodash';
import PropTypes from 'prop-types';

export const SIZE_LIST = ['small', 'default', 'middle'] as const;
export type RadioSize = (typeof SIZE_LIST)[number];
const smallTheme = { components: { Radio: { radioSize: 14 } } };

// A click on the box or text activates the input as well. Only the enabled
// input click should reach a row that manages selection.
function bindLabel(radio: RadioRef | null) {
  const input = radio?.input;
  const label = input?.closest('label');
  if (!input || !label) return undefined;
  const stopLabelClick = (event: Event) => {
    if (input.disabled || event.target !== input) event.stopPropagation();
  };

  label.addEventListener('click', stopLabelClick);

  return () => label.removeEventListener('click', stopLabelClick);
}

export interface RadioProps<V = unknown> {
  /** 去掉右边距 */
  noMargin?: boolean | undefined;
  /** 显示的名称 */
  text?: ReactNode;
  /** 点击时原样交给 onClick */
  value?: V | undefined;
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  /** 点击（禁用时不触发），参数是 value */
  onClick?: ((value: V | undefined) => void) | undefined;
  disabled?: boolean | undefined;
  /** 跟在 text 后面 */
  children?: ReactNode;
  size?: RadioSize | undefined;
  className?: string | undefined;
  /** 悬停提示，不给就用 text（text 是字符串或数字时） */
  title?: string | undefined;
  /** 不显示悬停提示 */
  disableTitle?: boolean | undefined;
  /** 文字前的图标，写图标类名，如 icon-edit */
  icon?: string | undefined;
}

class Radio<V = unknown> extends Component<RadioProps<V>, { checked: boolean | undefined }> {
  static override propTypes = {
    /**
     * 是否没有margin
     */
    noMargin: PropTypes.bool,
    /**
     * Raio显示的名称
     */
    text: PropTypes.any,
    /**
     * 在回调中作为第二个参数返回
     */
    value: PropTypes.any,
    /**
     * 选中
     */
    checked: PropTypes.bool,
    /**
     * 默认选中
     */
    defaultChecked: PropTypes.bool,
    /**
     * 点击
     */
    onClick: PropTypes.func,
    /**
     * 是否禁用
     */
    disabled: PropTypes.bool,
    /**
     * 子节点
     */
    children: PropTypes.any,
    /**
     * 尺寸大小
     */
    size: PropTypes.oneOf(SIZE_LIST),
    /**
     * 类名
     */
    className: PropTypes.string,
    /**
     * 不显示 title
     */
    disableTitle: PropTypes.bool,
  };

  override state = {
    checked: this.props.checked !== undefined ? this.props.checked : this.props.defaultChecked,
  };

  handleClick = (event?: MouseEvent<HTMLElement>) => {
    const { onClick, value, disabled } = this.props;
    if (disabled) return;
    // bindLabel already filtered the label click. Ignore Antd's useBubbleLock
    // when it catches another input click in the same frame.
    if (event?.isPropagationStopped()) event.isPropagationStopped = () => false;
    if (this.props.checked === undefined) this.setState({ checked: true });
    if (isFunction(onClick)) {
      // value 是可选属性：没传时回调收到 undefined，和原来一样
      onClick(value);
    }
  };

  override render() {
    const { disabled = false, className, size, icon, text, children, title, disableTitle, noMargin } = this.props;
    const checked = Boolean(this.props.checked ?? this.state.checked);
    const hint = title || (typeof text === 'string' || typeof text === 'number' ? String(text) : undefined);
    const radio = (
      <AntdRadio
        ref={bindLabel}
        checked={checked}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        title={disableTitle ? '' : (hint ?? '')}
        classNames={{
          root: cx('ming Radio', { 'Radio--disabled': disabled, checked }, className),
          icon: cx('Radio-box', size && `Radio-box--${size}`),
          label: 'Radio-text',
        }}
        styles={noMargin ? { root: { marginInlineEnd: 0 }, label: { paddingInlineEnd: 0 } } : {}}
        onClick={this.handleClick}
        onKeyDown={event => {
          if (disabled || event.target !== event.currentTarget || event.defaultPrevented) return;
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          if (!event.repeat) event.currentTarget.click();
        }}
      >
        {icon && <i className={cx('icon', icon)} />}
        {text}
        {children}
      </AntdRadio>
    );
    return size === 'small' ? <ConfigProvider theme={smallTheme}>{radio}</ConfigProvider> : radio;
  }
}

export default Radio;
