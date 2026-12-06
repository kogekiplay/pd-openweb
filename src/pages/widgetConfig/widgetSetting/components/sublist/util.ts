import update from 'immutability-helper';
import _ from 'lodash';

export const dealControlPos = <T extends object>(controls: T[]) => {
  const sortableControls = controls.reduce<T[][]>((p, c) => {
    return update(p, { $push: [[c]] });
  }, []);
  return _.flatten(sortableControls.map((item, row) => item.map((control, col) => ({ ...control, row, col }))));
};

export const getCurrentSheetSavedControls = <T extends { controlId?: string }>(widgets: { data: T }[][]) => {
  return _.filter(
    _.flatten(widgets).map(item => item.data),
    item => item.controlId,
  );
};
