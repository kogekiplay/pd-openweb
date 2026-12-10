import React, { cloneElement, Component } from 'react';
import { HexAlphaColorPicker, HexColorInput, RgbaColorPicker } from 'react-colorful';
import { generate } from '@ant-design/colors';
import { InputNumber } from 'antd';
import { TinyColor } from '@ctrl/tinycolor';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Dropdown } from 'ming-ui';
import {
  INK_LIGHT_HEX,
  LIGHT_BG_F5,
  LIGHT_BORDER_PRIMARY,
  LIGHT_GRAY_BD,
  MID_GRAY_9E,
  PLATFORM_PRIMARY,
  PURE_INK,
  PURE_PAPER,
} from 'src/common/theme/palette';
import { OPTION_COLORS_LIST } from 'src/pages/widgetConfig/config';
import Icon from '../Icon';
import { getColorValue } from 'src/utils/controlCommon';
import '../less/ColorPicker.less';

const TYPES = ['HEX', 'RGB'];
const THEME_COLOR_VALUE = ['DARK_COLOR', 'LIGHT_COLOR'];
const withOpaqueHex = (hex: string) => `${hex.toLowerCase()}ff`;
const DEFAULT_COLORS_ROW_1 = [
  withOpaqueHex(PURE_INK),
  withOpaqueHex(INK_LIGHT_HEX),
  '#5a5a5aff',
  '#757575ff',
  withOpaqueHex(MID_GRAY_9E),
  withOpaqueHex(LIGHT_GRAY_BD),
  withOpaqueHex(LIGHT_BORDER_PRIMARY),
  withOpaqueHex(LIGHT_BG_F5),
  withOpaqueHex(PURE_PAPER),
];

const DEFAULT_DYNAMIC_COLORS_ROW_1 = [
  'var(--color-picker-dynamic-default)',
  'var(--color-text-primary)',
  'var(--color-text-title)',
  'var(--color-text-secondary)',
  'var(--color-text-tertiary)',
  'var(--color-border-hover)',
  'var(--color-border-primary)',
  'var(--color-background-tertiary)',
  'var(--color-background-card)',
];

const DEFAULT_COLORS_ROW_2 = OPTION_COLORS_LIST.slice(10, 19).map(withOpaqueHex);

const DEFAULT_COLORS_ROW_3 = OPTION_COLORS_LIST.slice(0, 9).map(withOpaqueHex);

const DEFAULT_COLORS2 = ['var(--color-text-primary)', 'var(--color-text-secondary)', ...DEFAULT_COLORS_ROW_2];

const TYPE_COMP = {
  HEX: HexAlphaColorPicker,
  RGB: RgbaColorPicker,
};

const COLOR_BOX = styled.span(
  ({ background }) => `
    min-width: 32px;
    height: 32px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--color-background-primary);
    padding: 3px;
    .color_box_content {
      width: 100%;
      height: 100%;
      border-radius: var(--radius-sm);
      background: ${background};
    }
    `,
);

const isSameColor = (propsColor, stateColor) => {
  propsColor = getColorValue(propsColor);
  return new TinyColor(propsColor).toHex8String() === new TinyColor(stateColor).toHex8String();
};

const isColorString = value => {
  return value.startsWith('#') || value.startsWith('rgb') || value.includes('-');
};

class ColorPicker extends Component<any, any> {
  declare trigger: HTMLSpanElement | null | undefined;

  static override propTypes = {
    visible: PropTypes.bool,
    notTrigger: PropTypes.bool,
    children: PropTypes.node,
    className: PropTypes.string,
    value: PropTypes.string, // 颜色值
    onChange: PropTypes.func.isRequired, // 颜色变换时回调函数 输出8位十六进制字符串
    getPopupContainer: PropTypes.func, // 自定义挂载位置函数
    isPopupBody: PropTypes.bool, // true 挂载在body false 挂载在当前元素
    handleClose: PropTypes.func, // 弹层关闭回调函数
    sysColor: PropTypes.bool, // 左侧系统预设 默认false
    themeFollow: PropTypes.bool, // 左侧多一组「跟随主题色」，选中后存的是 var(--color-primary)
    themeColor: PropTypes.string, // 主题色
    lightBefore: false, // 是否浅色在前
    disabled: false, //是否禁用
    dynamicColor: false, // 是否包含颜色变量
  };

  static defaultProps = {
    visible: false,
    notTrigger: false,
    value: PLATFORM_PRIMARY,
    isPopupBody: false,
    sysColor: false,
    themeColor: '',
    disabled: false,
    onChange: () => {},
    handleClose: () => {},
  };

  constructor(props) {
    super(props);
    const { value, visible } = props;

    this.state = {
      ...this.initValue(value),
      visible,
      themeExpand: true,
      defaultExpand: true,
      recentExpand: true,
      recentColors: JSON.parse(localStorage.getItem('recentColorsMing') || '[]'),
    };
  }

  override componentDidUpdate(prevProps) {
    if (prevProps.value !== this.props.value) {
      const { value } = this.props;
      const { color } = this.state;

      if (!isSameColor(value, color) && isColorString(value)) {
        this.setState(this.initValue(value));
      }
    }
  }

  setRecentColorsLocal = color => {
    const { recentColors } = this.state;

    if (recentColors.find(l => isSameColor(l, color))) return;

    let newRecentColors = [];

    if (recentColors.length === 5) {
      newRecentColors = _.slice(recentColors, 1, 5).concat(color);
    } else {
      newRecentColors = recentColors.concat(color);
    }

    this.setState({ recentColors: newRecentColors });
    localStorage.setItem('recentColorsMing', JSON.stringify(newRecentColors));
  };

  initValue = value => {
    const isHex = value.startsWith('#');

    return {
      color: new TinyColor(getColorValue(value)),
      type: TYPES[isHex ? 0 : 1],
    };
  };

  handleChangeColor = value => {
    this.setColor({ color: new TinyColor(value) });
  };

  setColor = (value: { color: TinyColor }, themeValue?: string | undefined) => {
    const stringColor = value.color.toHex8String();

    this.setState({ ...value });
    this.props.onChange(themeValue || stringColor);
  };

  setDynamicColor = value => {
    this.setState(
      {
        color: new TinyColor(getColorValue(value)),
      },
      () => {
        this.props.onChange(value);
      },
    );
  };

  getPopupContainer = () => {
    const { isPopupBody, getPopupContainer } = this.props;

    if (getPopupContainer) {
      return getPopupContainer();
    }

    return isPopupBody ? document.body : document.querySelector('.ColorPickerPanel');
  };

  getStringColor = color => {
    return new TinyColor(color).toHex8String();
  };

  getSelectedIconColor = backgroundColor => {
    return new TinyColor(backgroundColor).isDark() ? 'var(--color-white)' : 'var(--color-black)';
  };

  renderSysColors = (expand, list, isTheme = false) => {
    const { color } = this.state;
    return (
      <div className={cx('commonColors', { hide: !expand })}>
        {list.map((colorItem, index: number) => (
          <div
            key={index}
            className="commonColorItem"
            /* 第四行是变量色，光看色块分不出它会随主题变 —— 悬停说一声 */
            title={colorItem.includes('var(') ? _l('跟随主题：应用主题色变了，这个颜色也会跟着变') : undefined}
            style={{ background: colorItem }}
            onClick={() => {
              if (colorItem.includes('-')) {
                this.setDynamicColor(colorItem);
                return;
              }

              this.setColor({ color: new TinyColor(colorItem) }, isTheme ? THEME_COLOR_VALUE[index] : undefined);
            }}
          >
            <Icon
              icon="done"
              className={cx('selectedIcon', { hide: !isSameColor(colorItem, color) })}
              style={{ color: this.getSelectedIconColor(colorItem) }}
            />
          </div>
        ))}
      </div>
    );
  };

  onClose = () => {
    const { handleClose } = this.props;
    const stringColor = this.state.color.toHex8String();
    this.setRecentColorsLocal(stringColor);
    handleClose(stringColor);
  };

  override render() {
    const {
      children,
      className,
      notTrigger,
      sysColor,
      themeFollow,
      themeColor,
      fromWidget,
      popupAlign = {},
      defaultColors,
      lightBefore,
      disabled,
      dynamicColor = false,
    } = this.props;
    const { color, visible, type, defaultExpand, recentExpand, recentColors, themeExpand } = this.state;
    const themeColors = [themeColor, generate(themeColor)[0]];
    // 【字面灰和变量灰分成两行，不是二选一】
    // 原来 dynamicColor 开着时，那行中性灰【整体被换成】CSS 变量，点下去
    // 存进业务数据的是变量名（见 setDynamicColor）。主题引擎把中性色按应用色
    // 掺了色相之后，存过变量的数据会跟着应用主题漂移 —— 张奇在 MOM运维 实测：
    // 选项「铁木盘」存的是 var(--color-border-hover)，引擎之前解析成中性灰，
    // 现在偏成蓝灰，看起来就是「我设的颜色自己变了」。
    // 现在两行并存：想要固定颜色点第三行，想要跟随主题点第四行（永远排在最后）。
    const BASE_COLORS = lightBefore
      ? DEFAULT_COLORS_ROW_3.concat(DEFAULT_COLORS_ROW_2, DEFAULT_COLORS_ROW_1)
      : DEFAULT_COLORS_ROW_1.concat(DEFAULT_COLORS_ROW_2, DEFAULT_COLORS_ROW_3);
    const DEFAULT_COLORS = dynamicColor ? BASE_COLORS.concat(DEFAULT_DYNAMIC_COLORS_ROW_1) : BASE_COLORS;

    const Comp = TYPE_COMP[type];
    const triggerClass = sysColor ? 'ColorPickerPanelTriggerMax' : 'ColorPickerPanelTriggerMin';

    const popup = (
      <div className="colorPickerCon">
        {sysColor && (
          <div className="commonColorPickerWrap">
            {/* 【跟它下面的「主题」分组不是一回事】那一组给的是把当前主题色
                【拍扁成十六进制】存下来，主题色再变就跟不上了（它存的是
                DARK_COLOR/LIGHT_COLOR 这类符号值，含义由各调用点自己解释）。
                这一组存的是 var(--color-primary) 字面串，渲染时才解析 ——
                以后应用换色，用了它的地方会一起变。 */}
            {themeFollow && (
              <React.Fragment>
                <div className="title">
                  <span className="mLeft4">{_l('跟随主题色')}</span>
                </div>
                {this.renderSysColors(true, ['var(--color-primary)'])}
              </React.Fragment>
            )}
            {themeColor && (
              <React.Fragment>
                <div className="title" onClick={() => this.setState({ themeExpand: !themeExpand })}>
                  <span
                    className={cx('icon-expand_more Font20 textTertiary expandIcon', { rotate90: !themeExpand })}
                  ></span>
                  <span className="mLeft4">{_l('主题')}</span>
                </div>
                {this.renderSysColors(themeExpand, themeColors, true)}
              </React.Fragment>
            )}
            <div className="title" onClick={() => this.setState({ defaultExpand: !defaultExpand })}>
              <span
                className={cx('icon-expand_more Font20 textTertiary expandIcon', { rotate90: !defaultExpand })}
              ></span>
              <span className="mLeft4">{_l('常用')}</span>
            </div>
            {this.renderSysColors(defaultExpand, fromWidget ? DEFAULT_COLORS2 : defaultColors || DEFAULT_COLORS)}
            <div className="title" onClick={() => this.setState({ recentExpand: !recentExpand })}>
              <span
                className={cx('icon-expand_more Font20 textTertiary expandIcon', { rotate90: !recentExpand })}
              ></span>
              <span className="mLeft4">{_l('最近使用')}</span>
            </div>
            {this.renderSysColors(recentExpand, recentColors)}
          </div>
        )}
        <div className="colorPickerWrap" onClick={e => e.stopPropagation()}>
          <Comp color={type === 'HEX' ? color.toHex8String() : color.toRgb()} onChange={this.handleChangeColor} />
          <div className="inputOptionWrap">
            <Dropdown
              className="selectType"
              value={type}
              isAppendToBody={true}
              menuStyle={{
                width: 180,
              }}
              data={TYPES.map(l => ({ text: l, value: l }))}
              onChange={value => {
                if (value === type) return;

                this.setState({ type: value });
              }}
            />
            <div className="colorInputWrap">
              {type === 'HEX' ? (
                <div className="hexColorInputWrap">
                  <span className="prefix">#</span>
                  <HexColorInput
                    className="hexColorInput"
                    color={color.toHex8String()}
                    onChange={value => {
                      if (value.length !== 7) return;

                      this.setColor({ color: new TinyColor(value) });
                    }}
                  />
                </div>
              ) : (
                <div className="rgbInputWrap">
                  {['r', 'g', 'b'].map((key, index) => (
                    <InputNumber
                      key={index}
                      className="rgbInput"
                      size="small"
                      step="1"
                      controls={false}
                      value={color[key]}
                      min={0}
                      max={255}
                      onChange={value => {
                        if (value === null) return;

                        this.setColor({
                          color: new TinyColor({
                            ...color.toRgb(),
                            [key]: value,
                          }),
                        });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <InputNumber
              className="alphaInput"
              size="small"
              step="1"
              value={color.toRgb().a}
              min={0}
              max={1}
              controls={false}
              formatter={value => `${_.round(value * 100)}%`}
              parser={value => _.round(value.replace('%', '') / 100, 2)}
              onChange={value => {
                if (value === null) return;

                const _tcolor = color.setAlpha(value);
                this.setColor({ color: new TinyColor(_tcolor) });
              }}
            />
          </div>
          <div className="colorValue" style={{ background: this.getStringColor(color) }}></div>
        </div>
      </div>
    );

    if (notTrigger) {
      return <div className="ColorPickerPanelTrigger">{popup}</div>;
    }

    return (
      <span className={cx('ColorPickerPanel ming ColorPicker-wrapper', className)} onClick={e => e.stopPropagation()}>
        <Trigger
          zIndex={1056}
          action={disabled ? [] : ['click']}
          popupVisible={visible}
          onPopupVisibleChange={visible => {
            this.setState({ visible });
            if (visible) {
              const { recentColors } = this.state;
              let recent = JSON.parse(localStorage.getItem('recentColorsMing') || '[]');
              !_.isEqual(recentColors, recent) &&
                this.setState({
                  recentColors: recent,
                });
            } else {
              this.onClose();
            }
          }}
          autoDestroy
          popupClassName={cx('ColorPickerPanelTrigger', triggerClass)}
          popupAlign={{
            points: ['tl', 'bl'],
            ...popupAlign,
            overflow: { adjustX: true, adjustY: true },
          }}
          getPopupContainer={this.getPopupContainer}
          popup={popup}
        >
          <span
            className="ColorPicker-input-container"
            ref={trigger => {
              this.trigger = trigger;
            }}
          >
            {cloneElement(
              children ? (
                children
              ) : (
                <COLOR_BOX background={this.getStringColor(color)}>
                  <span className="color_box_content"></span>
                </COLOR_BOX>
              ),
            )}
          </span>
        </Trigger>
      </span>
    );
  }
}

export default ColorPicker;
