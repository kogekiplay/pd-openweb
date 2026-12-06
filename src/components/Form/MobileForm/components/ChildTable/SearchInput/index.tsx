import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import './index.less';

export default class SearchInput extends Component<any, any> {
  declare inputEl: HTMLInputElement | null | undefined;

  static override propTypes = {
    active: PropTypes.bool,
    className: PropTypes.string,
    focusedClass: PropTypes.string,
    style: PropTypes.shape({}),
    placeholder: PropTypes.string,
    onClear: PropTypes.func,
    onOk: PropTypes.func,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func,
    debounceTime: PropTypes.number,
  };
  static defaultProps = {
    style: {},
    onClear: () => {},
    onOk: () => {},
    onFocus: () => {},
    onBlur: () => {},
    debounceTime: 500,
  };
  constructor(props) {
    super(props);
    this.state = {
      isFocus: false,
    };
    this.handleDebouncedOk = _.debounce(value => {
      this.props.onOk(value);
    }, props.debounceTime);
  }

  override componentDidUpdate(prevProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (typeof this.props.active !== 'undefined') {
        this.setState({
          isFocus: this.props.active,
        });
      }

      if (prevProps.viewId !== this.props.viewId) {
        this.handleDebouncedOk.cancel();
        this.setState({
          value: '',
          isFocus: false,
        });
      }
    }
  }
  override componentWillUnmount() {
    this.handleDebouncedOk.cancel();
  }
  clear() {
    this.setState({ value: '' });
  }
  override render() {
    const { inputWidth, focusedClass, style, searchIcon } = this.props;
    const { value, isFocus } = this.state;
    const { className, keyWords, onOk, onClear, onFocus, onBlur, placeholder, triggerWhenBlurWithEmpty } = this.props;
    return (
      <div
        className={cx(
          'mobileSearchInputComp queryInput mobileQueryInput',
          className,
          isFocus ? `inputFocus ${focusedClass}` : 'inputBlur',
        )}
        style={style}
      >
        <div className="inputCon">
          {!isFocus && searchIcon ? (
            <span
              onClick={() => {
                this.setState(
                  {
                    isFocus: true,
                  },
                  () => {
                    $(this.inputEl).focus();
                  },
                );
              }}
            >
              {searchIcon}
            </span>
          ) : (
            <Icon
              icon="search"
              className="textTertiary"
              onClick={() => {
                this.setState(
                  {
                    isFocus: true,
                  },
                  () => {
                    $(this.inputEl).focus();
                  },
                );
              }}
            />
          )}
          <input
            className="flex"
            ref={inputEl => {
              this.inputEl = inputEl;
            }}
            placeholder={placeholder || _l('搜索')}
            type="search"
            // 同 worksheet/components/SearchInput：name 消掉 DevTools 的 form field 提示，
            // autoComplete="off" 保证不因为新增 name 而开始弹自动填充下拉框。
            name="childTableSearch"
            autoComplete="off"
            value={value}
            style={isFocus && inputWidth ? { width: inputWidth } : {}}
            onKeyUp={e => {
              if (e.keyCode === 13) {
                this.handleDebouncedOk.cancel();
                onOk(e.target.value);
              }
            }}
            onChange={e => {
              const value = e.target.value;
              this.setState({ value });
              this.handleDebouncedOk(value);
            }}
            onFocus={() => {
              this.setState({ isFocus: true });
              onFocus();
            }}
            onBlur={e => {
              if (!value && !keyWords) {
                this.setState({ isFocus: false });
                onBlur();
              }

              if (triggerWhenBlurWithEmpty && e.target.value === '' && keyWords) {
                this.handleDebouncedOk.cancel();
                onOk('');
              }
            }}
          />
          <Icon
            icon="workflow_cancel"
            className={cx('textTertiary Font16', {
              hide: !value,
            })}
            style={{
              minWidth: 36,
              minHeight: 36,
              display: value ? 'inline-flex' : undefined,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
            onClick={() => {
              this.handleDebouncedOk.cancel();
              this.setState({ value: '', isFocus: false }, () => {
                onClear();
              });
            }}
          />
        </div>
      </div>
    );
  }
}
