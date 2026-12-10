import update from 'immutability-helper';
import _, { find, head, includes, isArray, isEmpty } from 'lodash';
import { v4 as uuidv4 } from 'uuid';
import { SYSTEM_CONTROLS } from 'src/pages/worksheet/constants/enum';
import {
  canAsUniqueWidget,
  canSetWidgetStyle,
  getAreaHintText,
  getDatePickerConfigs,
  getDateToEn,
  getShowFormat,
  getTitleStyle,
} from 'src/utils/controlCommon';
import type { ControlOption } from 'src/utils/controlTypes';
import type { FormControl } from 'src/utils/controlTypes';
import { getMaxControlsCount, NO_CONTENT_CONTROL, NOT_HAVE_WIDTH_CONFIG, OPTION_COLORS_LIST } from '../config';
import { DISPLAY_TYPE } from '../config/setting';
import { getWidgetAdvanceSetting as getAdvanceSetting, stringSettings } from './advancedSettingBoundary';
import { getRowById, isFullLineControl } from './widgets';

export {
  canAsUniqueWidget,
  canSetWidgetStyle,
  getAdvanceSetting,
  getAreaHintText,
  getDatePickerConfigs,
  getDateToEn,
  getShowFormat,
  getTitleStyle,
};

// 更新advancedSetting数据
export const handleAdvancedSettingChange = (data, obj) => {
  return {
    ...data,
    advancedSetting: update(data.advancedSetting || {}, { $apply: item => ({ ...item, ...obj }) }),
  };
};

// 根据row、col排序controls
export const sortControlsByRowAndCol = (controls: FormControl[] = []) => {
  return controls.sort((a, b) => {
    if (a.row === b.row) {
      return a.col - b.col;
    }

    return a.row - b.row;
  });
};

export const getControlsSorts = (data, controls, key = 'controlssorts') => {
  const parsedSorts = stringSettings(getAdvanceSetting(data, [key]));
  // 显示字段没有配置，默认按原表row、col排序
  const defaultSorts = sortControlsByRowAndCol(controls).map(item => item.controlId);

  try {
    if (_.isEmpty(parsedSorts)) return defaultSorts;
    return parsedSorts;
  } catch (error) {
    console.log(error);
    return defaultSorts;
  }
};

// 默认取标题控件 和 前三个控件
export const getDefaultShowControls = allControls => {
  if (allControls.length <= 3) return allControls.map(({ controlId }: FormControl) => controlId);
  const titleControlIndex = _.findIndex(allControls, item => item.attribute === 1);
  if (titleControlIndex <= 3) return allControls.slice(0, 4).map(({ controlId }: FormControl) => controlId);
  return allControls
    .slice(0, 3)
    .concat(allControls[titleControlIndex])
    .map(({ controlId }: FormControl) => controlId);
};

export const filterByTypeAndSheetFieldType = (controls: FormControl[] = [], filter) => {
  return controls
    .filter(item => {
      if (item.type === 30) return filter(item.sourceControlType);
      return filter(item.type);
    })
    .map(item => ({ ...item, type: item.type === 30 ? item.sourceControlType : item.type }));
};

// 获取关联表显示方式
export const getDisplayType = ({ from, type }) => {
  if (type === 2 && from !== 'subList') {
    return [
      {
        key: 'list',
        text: _l('表格（旧）'),
        value: '2',
        disabled: true,
      },
      ...DISPLAY_TYPE,
      {
        key: 'embed_list',
        text: _l('表格'),
        value: '5',
      },
      {
        key: 'tab_list',
        text: _l('标签页表格'),
        value: '6',
      },
    ];
  }

  return DISPLAY_TYPE;
};

export const updateConfig = ({ config = '', value, index } = {}) => {
  const arrConfig = config.split('');
  return update(arrConfig, { $splice: [[index, 1, value]] }).join('');
};

export const isSingleRelateSheet = data => data.type === 29 && data.enumDefault === 1;

export const adjustWidthList = (widgets, data) => {
  const { row } = getRowById(widgets, data.controlId);
  if (!row) return [];
  switch (row.length) {
    // 单行1列调整宽度
    case 1:
      return [3, 4, 6, 8, 9, 12];
    // 单行2列调整宽度
    case 2:
      return [3, 4, 6, 8, 9];
    // 单行3列调整宽度
    case 3:
      return [4, 6];
    default:
      return [];
  }
};

// 是否可以进行宽度调整
export const canAdjustWidth = (widgets, data = {}) => {
  const { type, controlId, sourceControl, enumDefault } = data;
  if (NOT_HAVE_WIDTH_CONFIG.includes(type)) return false;
  // 嵌入视图没有宽度设置
  if (type === 45 && enumDefault === 3) return false;

  const { row } = getRowById(widgets, controlId);
  if (!row) return false;

  /**
   * 他表字段关联的显示字段如果是整行控件则此控件不能调整宽度
   */
  if (type === 30) return !isFullLineControl(sourceControl);

  if (isFullLineControl(data) || row.length === 4) return false;
  return true;
};

// 是否是正常配置
export const isValidConfig = data => {
  const { type, dataSource, sourceControlId } = data;

  if (type === 30) {
    return !!sourceControlId;
  }

  if (type === 31) {
    return !!dataSource;
  }

  // 文本组合、汇总
  if (includes([32, 37], type)) {
    return !!dataSource;
  }

  return true;
};

export { getVerifyInfo } from './verifyInfo';

// 自动编号可选控件
export const isAutoNumberSelectableControl = item => {
  const types = [2, 9, 10, 11, 15, 16, 19, 23, 24, 46];
  return types.includes(item.type);
};

/**
 * 超出控件最大数量
 * 控件数量200以内
 * @param {*} controls
 */
export const isExceedMaxControlLimit = (controls: FormControl[] = [], addCount = 0) => {
  const existedControls = controls.filter(item => !NO_CONTENT_CONTROL.includes(item.type)) || [];
  const maxControlsCount = getMaxControlsCount();

  if (existedControls.length + addCount > maxControlsCount) {
    alert(_l('表单中添加字段数量已达上限（%0个)', maxControlsCount), 3);
    return true;
  }

  return false;
};

// 获取可用的option
export const getOptions = (data: FormControl): ControlOption[] => (data.options || []).filter(item => !item.isDeleted);

export const getShowControls = (controls: FormControl[] = [], showControls = []) => {
  // 删除掉showControls 中已经被删掉的控件
  const allControlId = controls
    .filter(i => !_.includes([51], i.type))
    .concat(SYSTEM_CONTROLS)
    .map(item => item.controlId);
  return showControls
    .map(id => {
      if (!allControlId.includes(id)) return '';
      return id;
    })
    .filter(item => !isEmpty(item));
};

export const getDefaultOptions = () => {
  return [
    { key: uuidv4(), value: _l('选项1'), isDeleted: false, index: 1, checked: true, color: OPTION_COLORS_LIST[0]! },
    { key: uuidv4(), value: _l('选项2'), isDeleted: false, index: 2, checked: false, color: OPTION_COLORS_LIST[1]! },
    { key: uuidv4(), value: _l('选项3'), isDeleted: false, index: 3, checked: false, color: OPTION_COLORS_LIST[12]! },
  ];
};

export const getDefaultCheckedOption = (
  options: { key: string; value: string; isDeleted: boolean; index: number; checked: boolean; color: string }[],
) => {
  if (isEmpty(options)) return '';
  return JSON.stringify([head(options).key]);
};

export const genDefaultOptionsAndChecked = () => {
  const defaultOptions = getDefaultOptions();
  return { options: defaultOptions, default: getDefaultCheckedOption(defaultOptions) };
};

export const parseOptionValue = value => {
  if (isArray(value)) return value;
  try {
    if (value && typeof value === 'string') {
      return JSON.parse(value);
    }

    return [];
  } catch (error) {
    console.log(error);
    return [];
  }
};

export const getSortControls = (data, controls) => {
  const sorts = getControlsSorts(data, controls);
  return sorts.map(id => find(controls, item => item.controlId === id));
};

// 计算矩阵选项均分多少份
export const getItemOptionWidth = (data, fromType) => {
  let itemWidth = 100;
  const options = getOptions(data);
  const displayWidth =
    fromType === 'public'
      ? (document.querySelector('.publicWorksheetForm .rowsWrap') || {}).clientWidth
      : (document.querySelector('#widgetDisplayWrap .rowsWrap') || {}).clientWidth;
  const widthSize = data.size / 12;
  const { direction = '2', width = '200' } = getAdvanceSetting(data);

  if (displayWidth && direction === '0') {
    // padding: 8
    const boxWidth = (displayWidth - 8 * 2) * widthSize;
    // padding: 12, border: 2
    const optionsWidth = boxWidth - 14 * 2;
    const num = Math.floor(optionsWidth / Number(width)) || 1;
    itemWidth = 100 / (num > options.length ? options.length : num);
  }

  return itemWidth;
};
