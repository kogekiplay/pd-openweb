import _ from 'lodash';
import { fixedBottomWidgets } from 'src/pages/widgetConfig/util';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';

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
