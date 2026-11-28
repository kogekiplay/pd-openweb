import { Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Checkbox, Icon } from 'ming-ui';
import InputValue from 'src/pages/widgetConfig/widgetSetting/components/WidgetVerify/InputValue.jsx';
import { AnimationWrap, DisplayMode, SettingItem } from '../../../styled';
import { fixedBottomWidgets, getAdvanceSetting, isCustomWidget } from '../../../util';
import { styleSetting } from '../../../util/advancedSettingBoundary';
import { canSetWidgetStyle, handleAdvancedSettingChange, updateConfig } from '../../../util/setting';
import { SectionItem } from '../SplitLineConfig/style';
import WidgetColor from '../WidgetColor';

const DISPLAY_STYLE_TYPES = [
  { icon: 'format_bold', value: 0, label: _l('加粗') },
  { icon: 'format_italic', value: 1, label: _l('倾斜') },
  { icon: 'format_underlined', value: 2, label: _l('下划线') },
  { icon: 'strikethrough_s', value: 3, label: _l('删除线') },
];

const DISPLAY_SIZE_TYPES = [
  { text: '1', value: '0' },
  { text: '1.2', value: '1' },
  { text: '1.4', value: '2' },
  { text: '1.6', value: '3' },
  { text: '1.8', value: '4' },
];

// const DISPLAY_CARD_SIZE_TYPES = [
//   { text: '1.2', value: '1' },
//   { text: '1.4', value: '2' },
//   { text: '1.6', value: '3' },
//   { text: '1.8', value: '4' },
//   { text: '2', value: '5' },
// ];

const DISPLAY_POSITION_TYPES = [
  { text: _l('常规'), value: '1', icon: 'horizontal-fieldvalue' },
  { text: _l('强调值'), value: '2', icon: 'highlight-fieldvalue' },
];

const DISPLAY_OTHER_COLOR_TYPES: Array<{
  text: string;
  key: 'bordercolor' | 'background';
  isDefault?: boolean | undefined;
}> = [
  { text: _l('边框'), key: 'bordercolor', isDefault: true },
  { text: _l('背景'), key: 'background' },
];

// 样式
const StyleDefault = props => {
  const { data = {}, editKey = '', ignoreFormat = [], onChange, defaultStyle } = props;
  const isOldConfig = _.includes(['titledefault', 'valuedefault'], editKey);
  const defaultConfig = styleSetting(
    isOldConfig ? safeParse(defaultStyle || '{}') : getAdvanceSetting(data, [editKey]),
  );
  const sizeResult = defaultConfig.size || (editKey === 'rowtitlestyle' || data.type === 34 ? '1' : '0');
  const colorResult =
    defaultConfig.color ||
    (_.includes(['cardtitlestyle'], editKey) && data.type !== 34
      ? 'var(--color-text-secondary)'
      : editKey.startsWith('title')
        ? 'var(--color-text-primary)'
        : 'var(--color-text-title)');
  return (
    <Fragment>
      <SectionItem key={editKey}>
        <div className="label textSecondary">{_l('样式')}</div>
        <div className="flex flexRow flexCenter">
          <WidgetColor
            fromWidget={true}
            color={colorResult}
            handleChange={value => {
              if (isOldConfig) {
                const colorKey = editKey.startsWith('title') ? 'titlecolor' : 'valuecolor';
                onChange(handleAdvancedSettingChange(data, { [colorKey]: value }));
                return;
              }

              onChange(
                handleAdvancedSettingChange(data, {
                  [editKey]: JSON.stringify({ ...defaultConfig, color: value }),
                }),
              );
            }}
          />

          <AnimationWrap className="flex mLeft8" role="group" aria-label={_l('样式')}>
            {DISPLAY_STYLE_TYPES.map(({ icon, value, label }, idx) => {
              if (_.includes(ignoreFormat, value)) return null;
              const styleValues = defaultConfig.style || '0000';
              const isActive = styleValues[value] === '1';
              const handleToggle = () => {
                const result = updateConfig({
                  config: styleValues,
                  value: isActive ? '0' : '1',
                  index: value,
                });

                if (isOldConfig) {
                  const styleKey = editKey.startsWith('title') ? 'titlestyle' : 'valuestyle';
                  onChange(handleAdvancedSettingChange(data, { [styleKey]: result }));
                  return;
                }

                onChange(
                  handleAdvancedSettingChange(data, {
                    [editKey]: JSON.stringify({ ...defaultConfig, style: result }),
                  }),
                );
              };
              return (
                <button
                  key={idx}
                  type="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  aria-label={label}
                  className={cx('animaItem', { active: isActive })}
                  style={{
                    border: 'none',
                    padding: 0,
                    background: isActive ? undefined : 'transparent',
                    outlineOffset: -2,
                  }}
                  onClick={handleToggle}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleToggle();
                    }
                  }}
                >
                  <Icon icon={icon} className="Font24" />
                </button>
              );
            })}
          </AnimationWrap>
        </div>
      </SectionItem>
      {!fixedBottomWidgets(data) && (
        <SectionItem className="mTop10">
          <div className="label textSecondary">{_l('字号')}</div>
          <AnimationWrap className="flex">
            {DISPLAY_SIZE_TYPES.map(({ text, value }, index) => (
              <div
                key={index}
                className={cx('animaItem', {
                  active: sizeResult === value,
                })}
                onClick={() => {
                  if (isOldConfig) {
                    const sizeKey = editKey.startsWith('title') ? 'titlesize' : 'valuesize';
                    onChange(handleAdvancedSettingChange(data, { [sizeKey]: value }));
                    return;
                  }

                  onChange(
                    handleAdvancedSettingChange(data, {
                      [editKey]: JSON.stringify({ ...defaultConfig, size: value }),
                    }),
                  );
                }}
              >
                {text}
              </div>
            ))}
          </AnimationWrap>
        </SectionItem>
      )}
    </Fragment>
  );
};

// 位置
const PositionDefault = props => {
  const { data = {}, editKey, onChange } = props;
  const defaultConfig = styleSetting(getAdvanceSetting(data, [editKey]));
  const defaultCardValue = getAdvanceSetting(data, 'cardvaluestyle') || {};
  const { direction = '1' } = defaultConfig;
  return (
    <SettingItem>
      <div className="settingItemTitle">{_l('样式')}</div>
      <DisplayMode className="flex">
        {DISPLAY_POSITION_TYPES.map(({ text, value, icon }, idx) => {
          return (
            <div
              key={idx}
              className={cx('displayItem', { active: direction === value })}
              onClick={() => {
                onChange(
                  handleAdvancedSettingChange(data, {
                    [editKey]: JSON.stringify({ ...defaultConfig, direction: value }),

                    cardvaluestyle:
                      value === '2'
                        ? JSON.stringify({
                            ...defaultCardValue,
                            size: '3',
                            style: updateConfig({
                              config: defaultCardValue.style,
                              value: '1',
                              index: 0,
                            }),
                          })
                        : JSON.stringify({
                            ...defaultCardValue,
                            size: '0',
                            style: updateConfig({
                              config: defaultCardValue.style,
                              value: '0',
                              index: 0,
                            }),
                          }),
                  }),
                );
              }}
            >
              <div className="mBottom4">
                <Icon icon={icon} className="Font20" />
              </div>
              <span className="text">{text}</span>
            </div>
          );
        })}
      </DisplayMode>
    </SettingItem>
  );
};

// 其他
const OtherDefault = props => {
  const { data = {}, editKey, onChange } = props;
  const defaultConfig = styleSetting(getAdvanceSetting(data, [editKey]));
  return (
    <div className="flexRow flexCenter">
      {DISPLAY_OTHER_COLOR_TYPES.map(({ text, key, isDefault }, index) => {
        const color =
          isDefault && _.isUndefined(defaultConfig[key]) ? 'var(--color-border-secondary)' : defaultConfig[key];
        return (
          <div key={index} className="flexRow flexCenter flex">
            <Checkbox
              className="mRight20"
              size="small"
              text={text}
              checked={!!color}
              onClick={(checked: boolean) =>
                onChange(
                  handleAdvancedSettingChange(data, {
                    [editKey]: JSON.stringify({
                      ...defaultConfig,
                      [key]: checked
                        ? ''
                        : key === 'background'
                          ? 'var(--color-background-secondary)'
                          : 'var(--color-border-secondary)',
                    }),
                  }),
                )
              }
            />
            <WidgetColor
              color={color}
              handleChange={color => {
                onChange(
                  handleAdvancedSettingChange(data, {
                    [editKey]: JSON.stringify({ ...defaultConfig, [key]: color }),
                  }),
                );
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

// 文本框高度
const TextHeightLimit = props => {
  const { data, onChange } = props;
  const { minheight = '90', maxheight } = getAdvanceSetting(data);
  return (
    <SettingItem>
      <div className="settingItemTitle">{_l('文本框高度（px）')}</div>
      <SectionItem>
        <div className="label textSecondary">{_l('最小')}</div>
        <InputValue
          value={minheight}
          className="w100"
          type={2}
          placeholder={_l('最小')}
          onChange={value => {
            onChange(handleAdvancedSettingChange(data, { minheight: value }));
          }}
          onBlur={value => {
            let tempMinValue: number | string = Number(value || 36);

            if (Number(tempMinValue) < 36) {
              tempMinValue = 36;
            }

            if (maxheight && Number(tempMinValue) > Number(maxheight)) {
              tempMinValue = maxheight;
            }

            onChange(handleAdvancedSettingChange(data, { minheight: tempMinValue.toString() }));
          }}
        />
      </SectionItem>
      <div className="textSecondary mTop6" style={{ paddingLeft: '50px' }}>
        {_l('最小可设为36px（单行高度）')}
      </div>
      <SectionItem>
        <div className="label textSecondary">{_l('最大')}</div>
        <InputValue
          value={maxheight || undefined}
          className="w100"
          type={2}
          placeholder={_l('自适应')}
          onChange={value => {
            onChange(handleAdvancedSettingChange(data, { maxheight: value }));
          }}
          onBlur={value => {
            let tempMaxValue = value === '' ? '' : Number(value);

            if (minheight && value && tempMaxValue < Number(minheight)) {
              tempMaxValue = minheight;
            }

            onChange(handleAdvancedSettingChange(data, { maxheight: tempMaxValue.toString() }));
          }}
        />
      </SectionItem>
    </SettingItem>
  );
};

// 字段
export const WidgetItem = props => {
  const { data, from } = props;
  const { type, enumDefault } = data;
  const { titlestyle, titlecolor, titlesize, valuestyle, valuecolor, valuesize } = getAdvanceSetting(data);
  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">{_l('字段标题')}</div>
        <StyleDefault
          {...props}
          editKey="titledefault"
          ignoreFormat={[0]}
          defaultStyle={JSON.stringify({ style: titlestyle, color: titlecolor, size: titlesize })}
        />
      </SettingItem>
      {!isCustomWidget(data) && canSetWidgetStyle(data) && (
        <SettingItem>
          <div className="settingItemTitle">{type === 51 ? _l('字段值（文本）') : _l('字段值')}</div>
          <StyleDefault
            {...props}
            editKey="valuedefault"
            defaultStyle={JSON.stringify({ style: valuestyle, color: valuecolor, size: valuesize })}
          />
        </SettingItem>
      )}
      {from !== 'rule' && ((type === 2 && _.includes([1, 3], enumDefault)) || type === 41) && (
        <TextHeightLimit {...props} />
      )}
      {from !== 'rule' && type === 49 && enumDefault === 0 && (
        <SettingItem>
          <div className="settingItemTitle">{_l('按钮')}</div>
          <OtherDefault {...props} editKey="cardstyle" />
        </SettingItem>
      )}
    </Fragment>
  );
};

//卡片
export const CardItem = props => {
  const { from } = props;
  return (
    <Fragment>
      {from !== 'rule' && <PositionDefault {...props} editKey="cardtitlestyle" />}
      <SettingItem>
        <div className="settingItemTitle">{_l('记录标题')}</div>
        <StyleDefault {...props} editKey="rowtitlestyle" ignoreFormat={[0]} />
      </SettingItem>
      <SettingItem>
        <div className="settingItemTitle">{_l('字段标题')}</div>
        <StyleDefault {...props} editKey="cardtitlestyle" />
      </SettingItem>
      <SettingItem>
        <div className="settingItemTitle">{_l('字段值（文本）')}</div>
        <StyleDefault {...props} editKey="cardvaluestyle" />
      </SettingItem>
      <SettingItem>
        <div className="settingItemTitle">{_l('其他')}</div>
        <OtherDefault {...props} editKey="cardstyle" />
      </SettingItem>
    </Fragment>
  );
};
