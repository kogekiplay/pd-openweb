import { Component } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Switch as AntdSwitch, ConfigProvider } from 'antd';
import cx from 'classnames';

interface SwitchProps<V> {
  onClick?: ((checked: boolean, value: V | undefined) => void) | undefined;
  disabled?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  checked?: unknown;
  value?: V | undefined;
  name?: string | undefined;
  className?: string | undefined;
  text?: ReactNode;
  style?: CSSProperties | undefined;
  size?: string | undefined;
  primaryColor?: string | undefined;
}

export default class Switch<V = unknown> extends Component<SwitchProps<V>, { checked: boolean }> {
  override state = { checked: Boolean(this.props.checked ?? this.props.defaultChecked) };

  static getDerivedStateFromProps<V>(props: SwitchProps<V>, state: { checked: boolean }) {
    const checked = Boolean(props.checked);
    return props.checked === undefined || checked === state.checked ? null : { checked };
  }

  override render() {
    const { onClick, disabled = false, checked, value, name, className, text, style, size, primaryColor } = this.props;
    const actual = this.state.checked;
    const keyboard = {
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (disabled || event.target !== event.currentTarget || event.defaultPrevented) return;
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) event.currentTarget.click();
      },
    };
    const control = (
      <AntdSwitch
        {...keyboard}
        checked={actual}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        className={cx(
          'ming Switch',
          actual ? 'Switch--on' : 'Switch--off',
          size,
          { hasText: text, 'Switch--disabled': disabled },
          className,
        )}
        {...(name === undefined ? {} : { name })}
        {...(style === undefined ? {} : { style })}
        {...(size === 'small' ? { size: 'small' as const } : {})}
        checkedChildren={text || undefined}
        unCheckedChildren={text || undefined}
        onClick={(next, event) => {
          event.stopPropagation();
          if (disabled) return;
          if (checked === undefined) this.setState({ checked: next });
          // The previous value is forwarded as supplied by legacy controlled callers.
          onClick?.(checked === undefined ? next : (checked as boolean), value);
        }}
      />
    );
    return primaryColor ? (
      <ConfigProvider
        theme={{ components: { Switch: { colorPrimary: primaryColor, colorPrimaryHover: primaryColor } } }}
      >
        {control}
      </ConfigProvider>
    ) : (
      control
    );
  }
}
