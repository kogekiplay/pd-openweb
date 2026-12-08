import { Component, createRef } from 'react';
import cx from 'classnames';
import { compareProps } from '../../../PageHeader/util';
import './index.less';

/**
 * 多行文字超出隐藏
 */
export default class lineClampTextBox extends Component<any, any> {
  declare $textBox: ReturnType<typeof createRef<HTMLDivElement>>;
  declare $textContent: ReturnType<typeof createRef<HTMLDivElement>>;

  constructor(props: any) {
    super(props);
    this.$textBox = createRef<HTMLDivElement>();
    this.$textContent = createRef<HTMLDivElement>();
  }

  override componentDidMount() {
    setTimeout(() => {
      this.renderLineClampText();
    }, 0);
  }

  override shouldComponentUpdate(nextProps: any) {
    return compareProps(nextProps, this.props, ['text']);
  }

  override componentDidUpdate() {
    setTimeout(() => {
      this.renderLineClampText();
    }, 0);
  }

  renderLineClampText() {
    /**
     * 兼容firefox浏览器不支持 line-clamp
     */
    const $textBox = $(this.$textBox.current!);
    const $textContent = $(this.$textContent.current!);
    if (!$textBox.length || !$textContent.length) return;
    if ('webkitLineClamp' in $textContent.prop('style')) return;
    while ($textContent.height()! > $textBox.height()!) {
      $textContent.text($textContent.text().replace(/(\s)*(\S|\W)(\.\.\.)?$/, '...'));
    }

    return;
  }
  override render() {
    const { className, style, text, line = 2, ...props } = this.props;
    return (
      <div
        ref={this.$textBox}
        style={{ ...style, WebkitLineClamp: line }}
        className={cx('lineClampTextBox', className)}
        {...props}
      >
        <div ref={this.$textContent} className="contentText" style={{ WebkitBoxOrient: 'vertical' }}>
          {text}
        </div>
      </div>
    );
  }
}
