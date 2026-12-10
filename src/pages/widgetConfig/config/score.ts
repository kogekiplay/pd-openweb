import _ from 'lodash';
import type { FormControl } from 'src/utils/controlTypes';
import { OPTION_COLORS_LIST } from './index';

// 五星配置
export const NUM_5_SETTINGS = {
  max: 5,
  itemicon: 'star',
  itemcolor: JSON.stringify({
    type: 1,
    color: '#FED156',
    colors: [],
  }),
};

const NUM_5 = 5;
export const SCORE_STAR_GOLD_HEX: string = JSON.parse(NUM_5_SETTINGS.itemcolor).color;
const COLOR_1677ff = OPTION_COLORS_LIST[10]!;
const COLOR_00C345 = OPTION_COLORS_LIST[12]!;
const COLOR_FF9300 = OPTION_COLORS_LIST[14]!;
const COLOR_F52222 = OPTION_COLORS_LIST[15]!;
const COLOR_EB2F96 = OPTION_COLORS_LIST[16]!;

export const SCORE_COLORS_LIST = OPTION_COLORS_LIST.slice(10);

// 十星配置
const NUM_10_SETTINGS = {
  max: 10,
  itemicon: 'rectangle',
  itemcolor: JSON.stringify({
    type: 2,
    color: '',
    colors: [
      { key: '1', value: COLOR_F52222 },
      { key: '2', value: COLOR_F52222 },
      { key: '3', value: COLOR_F52222 },
      { key: '4', value: COLOR_F52222 },
      { key: '5', value: SCORE_STAR_GOLD_HEX },
      { key: '6', value: SCORE_STAR_GOLD_HEX },
      { key: '7', value: SCORE_STAR_GOLD_HEX },
      { key: '8', value: COLOR_00C345 },
      { key: '9', value: COLOR_00C345 },
      { key: '10', value: COLOR_00C345 },
    ],
  }),
};

// 获取动态默认颜色组
export const getDynamicColors = (colors: { key?: string | undefined; value?: string | undefined; color?: string | undefined; min?: number | undefined; max?: number | undefined }[] | null | undefined, max: number) => {
  if (colors && colors.length === max && colors.length > 0) {
    return colors;
  } else {
    return Array.from({ length: max }).map((_item, index) => ({ key: `${index + 1}`, value: SCORE_STAR_GOLD_HEX }));
  }
};

// 获取展示颜色
export const getColor = (data: FormControl = {}) => {
  const { itemicon, itemcolor } = data.advancedSetting || {};
  const selectColor = JSON.parse(itemcolor || '{}');
  return selectColor.type === 1
    ? selectColor.color
    : _.get(
        _.find(DISPLAY_ICON, i => i.name === itemicon),
        'defaultColor',
      );
};

// 根据enumDefault将老配置替换成新的
export const getDefaultData = (data: Pick<FormControl, 'enumDefault'>) => {
  return data.enumDefault === 2 ? NUM_10_SETTINGS : NUM_5_SETTINGS;
};

export const DISPLAY_ICON = [
  {
    name: 'star',
    defaultColor: SCORE_STAR_GOLD_HEX,
    defaultNum: NUM_5,
  },
  {
    name: 'sentiment_very_satisfied',
    defaultColor: SCORE_STAR_GOLD_HEX,
    defaultNum: NUM_5,
  },
  {
    name: 'lightbulb1',
    defaultColor: SCORE_STAR_GOLD_HEX,
    defaultNum: NUM_5,
  },
  {
    name: 'wb_sunny',
    defaultColor: SCORE_STAR_GOLD_HEX,
    defaultNum: NUM_5,
  },
  {
    name: 'thumb_up_14',
    defaultColor: COLOR_FF9300,
    defaultNum: NUM_5,
  },
  {
    name: 'rocket_launch',
    defaultColor: COLOR_FF9300,
    defaultNum: NUM_5,
  },
  {
    name: 'fire',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'favorite',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'bug',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'warning',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'emergency',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'set_top',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'flag',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'bookmark',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'clear_bold',
    defaultColor: COLOR_F52222,
    defaultNum: NUM_5,
  },
  {
    name: 'flower',
    defaultColor: COLOR_EB2F96,
    defaultNum: NUM_5,
  },
  {
    name: 'inbox',
    defaultColor: COLOR_1677ff,
    defaultNum: NUM_5,
  },
  {
    name: 'snow',
    defaultColor: COLOR_1677ff,
    defaultNum: NUM_5,
  },
  {
    name: 'shield',
    defaultColor: COLOR_1677ff,
    defaultNum: NUM_5,
  },
  {
    name: 'rectangle',
    defaultColor: COLOR_1677ff,
    defaultNum: NUM_5,
  },
  {
    name: 'rounded_square',
    defaultColor: COLOR_00C345,
    defaultNum: NUM_5,
  },
];
