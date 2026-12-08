import { Component } from 'react';
import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEventHandler } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import './index.less';

interface TagInputProps {
  tags: string[];
  defaultValue?: string | undefined;
  className?: string | undefined;
  createTag: (tag: string) => void;
  delTag: (tag: string) => void;
  disable?: boolean | undefined;
}
interface TagInputState {
  val: string;
  charWidth: number;
  inputActive: boolean;
  inputFocus?: boolean | undefined;
}

export default class TagInput extends Component<TagInputProps, TagInputState> {
  declare textWrap: HTMLSpanElement | null | undefined;
  declare tagInput: HTMLInputElement | null | undefined;
  declare userTag: MouseEventHandler<HTMLDivElement> | undefined;

  static override propTypes = {
    defaultValue: PropTypes.string,
    className: PropTypes.string,
    createTag: PropTypes.func,
    delTag: PropTypes.func,
    disable: PropTypes.bool,
  };
  static defaultProps = {
    defaultValue: '',
    disable: false,
  };
  constructor(props: TagInputProps) {
    super(props);
  }
  override state: TagInputState = {
    val: this.props.defaultValue!,
    charWidth: 0,
    inputActive: false,
  };

  /**
   * 创建标签
   */
  createTag = (e: KeyboardEvent<HTMLInputElement> | FocusEvent<HTMLInputElement>) => {
    const val = (e.target as HTMLInputElement).value.trim();
    const { tags } = this.props;

    if ((e as KeyboardEvent<HTMLInputElement>).keyCode === 13 || e.type === 'blur') {
      this.setState({ val: '', inputActive: false, charWidth: 12 });
      if (tags.indexOf(val) === -1 && val) {
        this.props['createTag'](val);
      }
    }
  };

  onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;

    this.setState({ val }, () => {
      const textWidth = this.textWrap!.offsetWidth;
      const charWidth = textWidth;

      this.setState({ charWidth });
    });
  };

  handleClick = () => {
    this.tagInput!.focus();
  };

  handleFocus = () => {
    this.setState({
      inputActive: true,
    });
  };

  delTag = (item: string) => {
    this.props['delTag'](item);
  };

  override render() {
    const { tags, className, disable } = this.props;
    const { val, inputActive, charWidth, inputFocus } = this.state;
    return (
      <div className={cx('tagInputWrap', { [className!]: className, disable, active: inputActive })}>
        <ul className="tagWrap">
          {tags.map((item, i) => (
            <li key={i} className="tagItem flexRow">
              <span className="tag" title={item}>
                {item}
              </span>
              <span className="delTag" onClick={() => this.delTag(item)}>
                <Icon icon="close" className="pointer" />
              </span>
            </li>
          ))}
          <li className="flex" onClick={this.handleClick}>
            <div className="inputBox">
              <input
                name="tagInput"
                autoComplete="off"
                type="text"
                autoFocus={inputFocus}
                disabled={disable}
                ref={node => { this.tagInput = node; }}
                style={{ width: charWidth + 12 }}
                value={val}
                onFocus={this.handleFocus}
                onChange={this.onChange}
                onKeyDown={this.createTag}
                onBlur={this.createTag}
              />
            </div>
          </li>
        </ul>
        <span ref={node => { this.textWrap = node; }} style={{ visibility: 'hidden', position: 'absolute' }}>
          {val}
        </span>
        <div className={cx('createTag ellipsis', { show: val.length !== 0 })} onClick={this.userTag}>
          {_l('使用 “%0”', val)}
        </div>
      </div>
    );
  }
}
