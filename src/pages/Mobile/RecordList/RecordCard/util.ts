import type { FormControl } from 'src/utils/controlTypes';
import { getCardTitleFieldForView } from 'src/pages/worksheet/views/util.js';
import { renderText as renderCellText } from 'src/utils/control';

export const getMobileCardTitle = (row: Parameters<typeof getCardTitleFieldForView>[0], controls: FormControl[], view: Parameters<typeof getCardTitleFieldForView>[2]) => {
  const titleControl = (getCardTitleFieldForView(row, controls, view) || {}) as FormControl;
  const titleText = titleControl.controlId ? renderCellText(titleControl) || _l('未命名') : _l('未命名');

  return {
    titleControl,
    titleText,
  };
};
