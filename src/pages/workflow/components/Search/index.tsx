import { Component, type FocusEventHandler } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import { func, string } from 'prop-types';
import Icon from 'ming-ui/components/Icon';
import './index.less';

interface SearchProps {
  value?: string;
  className?: string;
  placeholder?: string;
  handleChange: (value: string) => void;
  onFocus: FocusEventHandler<HTMLInputElement>;
}

export default class Search extends Component<SearchProps, { value: string }> {
  static override propTypes = {
    handleChange: func,
    className: string,
    placeholder: string,
    onFocus: func,
  };
  static defaultProps = {
    handleChange: _.noop,
    onFocus: _.noop,
  };
  override state = { value: '' };

  override componentDidUpdate(prevProps: SearchProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.value !== prevProps.value) {
        this.setState({
          value: this.props.value!,
        });
      }
    }
  }
  handleChange = (value: string) => {
    this.setState({ value });
    this.props.handleChange(value);
  };
  override render() {
    const { className, placeholder = _l('搜索名称'), onFocus } = this.props;
    const { value } = this.state;
    return (
      <div className={cx('workflowSearchWrap', className)}>
        <input
          name="search"
          autoComplete="off"
          type="text"
          className="borderColorPrimary"
          onFocus={onFocus}
          value={value}
          placeholder={placeholder}
          onChange={e => this.handleChange(e.target.value)}
        />
        <Icon icon="search" className="search textSecondary Font16" />
        <Icon
          icon="close"
          onClick={() => this.handleChange('')}
          className={cx('close pointer', { hide: !value.length })}
        />
      </div>
    );
  }
}
