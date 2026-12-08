import { Component } from 'react';
import type { ReactNode } from 'react';
import { Dropdown, Menu } from 'antd';
import cx from 'classnames';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';

type ColumnValue = string | number;
interface ColumnOption {
  value: ColumnValue;
  text: ReactNode;
  previewContent?: ReactNode;
}
interface Props {
  value: ColumnValue;
  dropDownData: ColumnOption[];
  onChange: (value: ColumnValue) => void;
  className?: string | undefined;
  listWidth?: number | undefined;
}

export default class DropDownItem extends Component<Props, { value: ColumnValue }> {
  static override propTypes = {
    value: PropTypes.any,
    dropDownData: PropTypes.array,
    onChange: PropTypes.func,
    className: PropTypes.string,
    listWidth: PropTypes.number,
  };
  constructor(props: Props) {
    super(props);
    this.state = {
      value: this.props.value,
    };
  }
  getTextByValue(key: 'text' | 'previewContent', value: ColumnValue) {
    const { dropDownData } = this.props;
    let result;
    dropDownData.forEach(item => {
      if (item.value === value) {
        result = item[key] || '';
      }
    });
    return result;
  }
  override render() {
    const { className, listWidth, dropDownData, onChange } = this.props;
    const { value } = this.state;

    const menu = (
      <Menu
        selectedKeys={[value.toString()]}
        className="excelControlDropDownList"
        style={{ width: listWidth }}
        onClick={e => {
          const value = Number(e.key) || '';
          this.setState({ value });
          onChange(value);
        }}
      >
        {dropDownData.map(item => {
          return (
            <Menu.Item key={item.value} className="ellipsis">
              {item.text}
            </Menu.Item>
          );
        })}
      </Menu>
    );

    return (
      <Dropdown
        popupRender={() => menu}
        trigger={['click']}
        align={{ overflow: { adjustY: true } }}
        className={cx(className, 'excelControlDropDown')}
      >
        <div className="fixedDropdownSelected">
          <span className="contentLabel">
            <span className="dropDownLabel TxtBottom">
              {value ? (
                <span className="valueText">{this.getTextByValue('text', value)}</span>
              ) : (
                <span className="valueText textTertiary">{_l('请选择')}</span>
              )}
              <span className="preViewContent textTertiary mLeft12">
                {value ? this.getTextByValue('previewContent', value) : ''}
              </span>
            </span>
            <span className="Right mLeft10 mRight10">
              <Icon icon="arrow-down-border" className="textTertiary Font14" />
            </span>
          </span>
        </div>
      </Dropdown>
    );
  }
}
