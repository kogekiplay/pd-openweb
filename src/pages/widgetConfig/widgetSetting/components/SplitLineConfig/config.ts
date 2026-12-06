import _ from 'lodash';
import { fixedBottomWidgets } from 'src/pages/widgetConfig/util';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';

export const THEME_COLOR_OPTIONS = [
  '#9A060C',
  '#CF1521',
  '#E91F63',
  '#F9551C',
  '#D48724',
  '#874812',
  '#FF9800',
  '#3A13AF',
  '#9D27B0',
  '#732ED1',
  '#4051B5',
  '#3054EB',
  '#1677ff',
  '#00BCD4',
  '#217107',
  '#4CAF50',
  '#7CB402',
  '#455964',
];

export const TEXT_COLOR_OPTIONS = [...THEME_COLOR_OPTIONS, '#151515', '#757575'];

export const getBgData = (theme: string) => {
  const rgbArr = [0.24, 0.16, 0.08].map(item => {
    return (
      'rgb(' +
      parseInt('0x' + theme.slice(1, 3)) +
      ',' +
      parseInt('0x' + theme.slice(3, 5)) +
      ',' +
      parseInt('0x' + theme.slice(5, 7)) +
      ',' +
      item +
      ')'
    );
  });

  return [...rgbArr, '#fff'];
};

export const getExpandWidgetIds = (controls: FormControl[] = [], data: { controlId?: string; sectionId?: string } = {}, from?: number) => {
  const { controlId, sectionId } = data;
  const expandWidgetIds = [];
  const widgets = controls.sort((a, b) => {
    if (a.row === b.row) {
      return (a.col ?? NaN) - (b.col ?? NaN);
    }

    return (a.row ?? NaN) - (b.row ?? NaN);
  });

  let searchStatus = false;

  for (let item of widgets) {
    if (searchStatus) {
      if (
        fixedBottomWidgets(item) ||
        (_.get(item, 'type') === 22 &&
          (from ? controlState(item, from).visible && !item.hidden : true) &&
          sectionId === (item.sectionId || ''))
      ) {
        searchStatus = false;
      } else {
        expandWidgetIds.push(item.controlId);
      }
    }

    if (item.controlId === controlId) searchStatus = true;
  }

  return expandWidgetIds;
};

export const getExpandWidgetIdsMap = (
  controls: FormControl[] = [],
  from?: number,
): Record<string, Array<string | undefined>> => {
  const expandWidgetIdsMap: Record<string, Array<string | undefined>> = {};
  const activeSections: Array<{ sectionId?: string | undefined; expandWidgetIds: Array<string | undefined> }> = [];
  const widgets = [...(controls || [])].sort((a, b) => {
    if (a.row === b.row) {
      return (a.col ?? NaN) - (b.col ?? NaN);
    }

    return (a.row ?? NaN) - (b.row ?? NaN);
  });

  for (let item of widgets) {
    for (let i = activeSections.length - 1; i >= 0; i--) {
      const section = activeSections[i];

      if (
        fixedBottomWidgets(item) ||
        (_.get(item, 'type') === 22 &&
          (from ? controlState(item, from).visible && !item.hidden : true) &&
          section?.sectionId === (item.sectionId || ''))
      ) {
        activeSections.splice(i, 1);
      } else {
        section?.expandWidgetIds.push(item.controlId);
      }
    }

    if (_.get(item, 'type') === 22) {
      const sectionInfo = {
        sectionId: item.sectionId,
        expandWidgetIds: [],
      };

      expandWidgetIdsMap[item.controlId === undefined ? 'undefined' : item.controlId] = sectionInfo.expandWidgetIds;
      activeSections.push(sectionInfo);
    }
  }

  return expandWidgetIdsMap;
};
