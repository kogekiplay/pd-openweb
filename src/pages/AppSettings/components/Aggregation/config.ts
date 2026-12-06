import moment from 'moment';
import { SYSTEM_CONTROLS } from 'src/pages/worksheet/constants/enum.js';
import type { FormControl } from 'src/utils/controlTypes';

export const COLORS_LIST = [
  'var(--color-primary)',
  'var(--color-warning)',
  'var(--color-calendar)',
  'var(--color-task)',
  'var(--color-mingo-light)',
  'var(--color-warning-solid)',
  'var(--color-text-tertiary)',
  'var(--color-cyan)',
  'var(--color-mingo)',
  'var(--color-hr)',
];
export const DEFAULT_COLORS = [...COLORS_LIST, ...COLORS_LIST];
export const DATE_TIME_DATA_PARTICLE = [
  { text: _l('年'), value: 'CUR_YEAR', getTime: () => moment().year() },
  { text: _l('月'), value: 'CUR_MONTH', getTime: () => moment().format('YYYY-MM') },
  { text: _l('日'), value: 'TODAY', getTime: () => moment().format('YYYY-MM-DD') },
  { text: _l('时'), value: 'CUR_HOUR', getTime: () => moment().format('YYYY-MM-DD HH') },
  { text: _l('分'), value: 'CUR_MINUTE', getTime: () => moment().format('YYYY-MM-DD HH:mm') },
];
export const systemControls = SYSTEM_CONTROLS.filter(o => ['ownerid', 'caid', 'ctime'].includes(o.controlId));

//是否支持拆分
export const canArraySplit = (control: Pick<FormControl, 'type'>) => {
  // 单选/多选、成员、部门、组织角色字段
  return [9, 10, 11, 26, 27, 48].includes(control.type!);
};

//单选类型
export const isUnique = (control: Pick<FormControl, 'type' | 'enumDefault'>) => {
  return [9, 11].includes(control.type!) || ([26, 27, 48].includes(control.type!) && control.enumDefault !== 1);
};

export const GROUPLIMITTYPES = [9, 10, 11, 26, 27, 48];

export const GROUPMAX = 8;
//归组 关联记录数组类型字段最多3个 私有部署5个
export const GROUPMAXBYREL = !window.platformENV.isOverseas && !window.platformENV.isLocal ? 3 : 5;

export const AGG_CONTROL_MAX = 20;
