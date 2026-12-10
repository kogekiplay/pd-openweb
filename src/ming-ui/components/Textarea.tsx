import { Component } from 'react';
import type { ChangeEvent, CSSProperties, FocusEvent, TextareaHTMLAttributes } from 'react';
import { Input as AntdInput } from 'antd';
import cx from 'classnames';
import PropTypes from 'prop-types';

// 其余属性原样落到 <textarea> 上
interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  /** 自动撑高的上下限，原样写进 style，默认 100 / 10000（px） */
  minHeight?: CSSProperties['minHeight'] | undefined;
  maxHeight?: CSSProperties['maxHeight'] | undefined;
  /** 挂载后全选文字 */
  isSelect?: boolean | undefined;
  /** 挂载时、以及由 false 变成 true 时聚焦并把光标放到末尾 */
  isFocus?: boolean | undefined;
  /** 参数是输入后的文字 */
  onChange?: ((value: string, event: ChangeEvent<HTMLTextAreaElement>) => void) | undefined;
  /** 兼容旧调用方，原生 autoSize 接管高度调整 */
  resizeAfterBlur?: boolean | undefined;
  manualRef?: ((textarea: HTMLTextAreaElement | null) => void) | undefined;
  /** 兼容聊天输入框调用方 */
  chat?: boolean | undefined;
}

class Textarea extends Component<TextareaProps, { uncontrolledValue: NonNullable<TextareaProps['defaultValue']> }> {
  declare textarea: HTMLTextAreaElement | null;

  override state = { uncontrolledValue: this.props.defaultValue ?? '' };

  static override propTypes = {
    minHeight: PropTypes.number,
    maxHeight: PropTypes.number,
    maxLength: PropTypes.number,
    className: PropTypes.string,
    defaultValue: PropTypes.string,
    placeholder: PropTypes.string,
    isSelect: PropTypes.bool,
    isFocus: PropTypes.bool,
    onChange: PropTypes.func,
    onKeyDown: PropTypes.func,
    onBlur: PropTypes.func,
    resizeAfterBlur: PropTypes.bool,
    name: PropTypes.string, // 表单item名字
    manualRef: PropTypes.func,
    chat: PropTypes.bool,
  };

  static defaultProps = {
    minHeight: 100,
    maxHeight: 10000,
    defaultValue: '',
    resizeAfterBlur: false,
    chat: false,
    manualRef: () => {},
  };

  override componentDidMount() {
    if (this.props.isSelect) this.textarea?.select();
    if (this.props.isFocus) this.focusTextarea();
  }

  override componentDidUpdate(prevProps: TextareaProps) {
    if (this.props.value === undefined && prevProps.defaultValue !== this.props.defaultValue) {
      this.setState({ uncontrolledValue: this.props.defaultValue ?? '' });
    }
    if (this.props.isSelect && !prevProps.isSelect) this.textarea?.select();
    if (this.props.isFocus && !prevProps.isFocus) this.focusTextarea();
  }

  private focusTextarea() {
    if (!this.textarea) return;
    this.textarea.focus({ preventScroll: true });
    this.moveCaretToEnd(this.textarea);
  }

  // 原来还有 IE 的 createTextRange 分支：textarea 的 selectionStart 在所有支持的浏览器里都是数字，那一支走不到
  moveCaretToEnd(el: HTMLTextAreaElement) {
    el.selectionStart = el.selectionEnd = el.value.length;
  }

  onChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value;
    if (this.props.value === undefined) {
      this.setState({ uncontrolledValue: value });
    }
    this.props.onChange?.(value, event);
  }

  onFocus(event: FocusEvent<HTMLTextAreaElement>) {
    const value = event.currentTarget.value;
    if (this.props.value === undefined && value !== this.state.uncontrolledValue) {
      this.setState({ uncontrolledValue: value });
    }
    this.props.onFocus?.(event);
  }

  override render() {
    // 【isSelect / isFocus / resizeAfterBlur / chat 也要解构掉】它们都在上面的 propTypes 里，
    // 是本组件自己消费的（见 componentDidMount / onBlur / 样式分支），
    // 漏掉就会随 ...rest 落到真实 <textarea> 上，React 逐个报
    //   Received `true` for a non-boolean attribute `chat`.
    //   React does not recognize the `isFocus` prop on a DOM element
    const {
      minHeight,
      maxHeight,
      className,
      style,
      value,
      defaultValue,
      manualRef,
      isSelect,
      isFocus,
      resizeAfterBlur,
      chat,
      onChange,
      onFocus,
      ...rest
    } = this.props;

    return (
      <AntdInput.TextArea
        autoSize
        name="textarea"
        autoComplete="off"
        {...rest}
        value={value === undefined ? this.state.uncontrolledValue : value}
        className={cx('ming Textarea', className)}
        ref={ref => {
          const textarea = ref?.resizableTextArea?.textArea ?? null;
          this.textarea = textarea;
          // 运行时一定有（defaultProps 给了空函数），?. 只是因为类型上它是可选属性
          manualRef?.(textarea);
        }}
        onChange={event => this.onChange(event)}
        onFocus={event => this.onFocus(event)}
        style={{
          minHeight: minHeight ?? 100,
          maxHeight: maxHeight ?? 10000,
          ...style,
        }}
      />
    );
  }
}

export default Textarea;
