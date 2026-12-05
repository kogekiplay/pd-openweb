import { Component } from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import './RadioBlockGroup.less';

export default class RadioBlockGroup extends Component<any, any> {
  static override propTypes = {
    data: PropTypes.arrayOf(PropTypes.shape({})),
    value: PropTypes.number,
    onChange: PropTypes.func,
  };
  override render() {
    const { data, value, onChange } = this.props;
    return (
      <div className="radioBlockGroup">
        {data.map((item: { value: number; text: import('react').ReactNode }, index: number) => (
          <div
            key={index}
            className={cx('item', {
              bgColorPrimary: item.value === value,
            })}
            onClick={() => {
              onChange(item.value);
            }}
          >
            {item.text}
          </div>
        ))}
      </div>
    );
  }
}
