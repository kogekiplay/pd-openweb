import { get, isEmpty } from 'lodash';
import { emitter } from 'src/utils/common';
import { MINGO_TASK_TYPE } from '../../ChatBot/enum';

export const title = _l('创建工作表');

export const STEP_STATUS = {
  GET_WORKSHEET_NAME_AND_ICON: 0,
  CREATING_WORKSHEET: 1,
  CREATING_WORKSHEET_WIDGETS: 2,
};

export function openMingoCreateWorksheet(params: { worksheetName?: string; worksheetDescription?: string }) {
  window.mingoPendingStartTask = { type: MINGO_TASK_TYPE.CREATE_WORKSHEET_ASSIGNMENT, params };
  localStorage.removeItem(`MINGO_CACHE_CREATE_WORKSHEET_BOT_${get(md, 'global.Account.accountId')}`);
  if (!isEmpty(params)) {
    window['createWorksheetParams'] = params;
    emitter.emit('MINGO_START_CRETE_WORKSHEET', params);
  }

  emitter.emit('SET_MINGO_VISIBLE');
}
