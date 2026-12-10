import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { Button, Checkbox, ConfigProvider, Input, Modal, Select } from 'antd';
import { ColorPicker, Icon } from 'ming-ui';
import { INK_LIGHT_HEX } from 'src/common/theme/palette';
import { formatNumberFromInput } from 'src/utils/control';

export default class DataBarColor extends Component<Record<string, any> & { visible?: any; onSave?: any }, any> {
  constructor(props: any) {
    super(props);
    this.state = {
      min: 0,
      max: undefined,
      positiveNumberColor: '#44b9b0',
      negativeNumberColor: '#fe423f',
      axisColor: INK_LIGHT_HEX,
      direction: 1,
      onlyShowBar: false,
    };
  }

  override componentDidUpdate(prevProps: any) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.visible) {
        const { colorRule } = this.props;
        this.setState(colorRule);
      }
    }
  }
  handleSave = () => {
    const { min, max, positiveNumberColor, negativeNumberColor, axisColor, direction, onlyShowBar } = this.state;
    this.props.onSave({
      min,
      max,
      positiveNumberColor,
      negativeNumberColor,
      axisColor,
      direction,
      onlyShowBar,
    });
  };
  renderRuleColorFooter() {
    const { onCancel } = this.props;
    return (
      <div className="mTop20 mBottom10 pRight8">
        <ConfigProvider button={{ autoInsertSpace: false }}>
          <Button type="link" onClick={onCancel}>
            {_l('取消')}
          </Button>
          <Button type="primary" onClick={this.handleSave}>
            {_l('确认')}
          </Button>
        </ConfigProvider>
      </div>
    );
  }
  renderContent() {
    const { min, max, positiveNumberColor, negativeNumberColor, axisColor, direction, onlyShowBar } = this.state;
    return (
      <Fragment>
        <div className="flexRow dataBarColorContent">
          <div className="flex mRight10">
            <div className="mBottom8">{_l('最小值')}</div>
            <Input
              value={min}
              className="chartInput mRight10"
              placeholder={_l('最小值')}
              onChange={() => {
                const value = formatNumberFromInput((event!.target as HTMLInputElement).value);
                this.setState({ min: value ? value : undefined });
              }}
              onBlur={() => {
                this.setState({ min: min ? Number(min) : undefined });
              }}
            />
            <div className="mTop12 mBottom8">{_l('正值条形图')}</div>
            <ColorPicker
              isPopupBody
              value={positiveNumberColor}
              onChange={(value: any) => {
                this.setState({ positiveNumberColor: value });
              }}
            >
              <div className="palette valignWrapper pointer" style={{ width: 56 }}>
                <div className="colorBox" style={{ backgroundColor: positiveNumberColor }}></div>
                <Icon icon="expand_more" className="textTertiary Font20" />
              </div>
            </ColorPicker>
            <div className="mTop12 mBottom8">{_l('负值条形图')}</div>
            <ColorPicker
              isPopupBody
              value={negativeNumberColor}
              onChange={(value: any) => {
                this.setState({ negativeNumberColor: value });
              }}
            >
              <div className="palette valignWrapper pointer" style={{ width: 56 }}>
                <div className="colorBox" style={{ backgroundColor: negativeNumberColor }}></div>
                <Icon icon="expand_more" className="textTertiary Font20" />
              </div>
            </ColorPicker>
            <div className="mTop12">
              <Checkbox
                checked={onlyShowBar}
                onChange={e => {
                  this.setState({ onlyShowBar: e.target.checked });
                }}
              >
                {_l('仅显示条形图')}
              </Checkbox>
            </div>
          </div>
          <div className="flex">
            <div className="mBottom8">{_l('最大值')}</div>
            <Input
              value={max}
              className="chartInput mRight10"
              placeholder={_l('最大值')}
              onChange={() => {
                const value = formatNumberFromInput((event!.target as HTMLInputElement).value);
                this.setState({ max: value ? value : undefined });
              }}
              onBlur={() => {
                this.setState({ max: max ? Number(max) : undefined });
              }}
            />
            <div className="mTop12 mBottom8">{_l('条形图方向')}</div>
            <Select
              style={{ width: 230 }}
              className="chartSelect mRight10"
              value={direction}
              suffixIcon={<Icon icon="expand_more" className="textTertiary Font20" />}
              onChange={type => {
                this.setState({ direction: type });
              }}
            >
              <Select.Option className="selectOptionWrapper" value={1}>
                {_l('从左到右')}
              </Select.Option>
              <Select.Option className="selectOptionWrapper" value={2}>
                {_l('从右到左')}
              </Select.Option>
            </Select>
            <div className="mTop12 mBottom8">{_l('轴')}</div>
            <ColorPicker
              isPopupBody
              value={axisColor}
              onChange={(value: any) => {
                this.setState({ axisColor: value });
              }}
            >
              <div className="palette valignWrapper pointer" style={{ width: 56 }}>
                <div className="colorBox" style={{ backgroundColor: axisColor }}></div>
                <Icon icon="expand_more" className="textTertiary Font20" />
              </div>
            </ColorPicker>
          </div>
        </div>
      </Fragment>
    );
  }
  override render() {
    const { visible, onCancel } = this.props;
    return (
      <Modal
        title={_l('数据条')}
        width={580}
        className="chartModal chartRuleColorModal"
        open={visible}
        centered={true}
        destroyOnHidden={true}
        closeIcon={<Icon icon="close" className="Font20 pointer textTertiary" />}
        footer={this.renderRuleColorFooter()}
        onCancel={onCancel}
      >
        {this.renderContent()}
      </Modal>
    );
  }
}
