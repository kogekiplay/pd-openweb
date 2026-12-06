import { emitter } from 'src/utils/common';
import { MINGO_TASK_TYPE } from '../../ChatBot/enum';

export const title = _l('创建记录');

export function openMingoCreateRecord(crateRecordInput = '') {
  window.mingoPendingStartTask = { type: MINGO_TASK_TYPE.CREATE_RECORD_ASSIGNMENT };
  window.crateRecordInput = crateRecordInput;
  emitter.emit('SET_MINGO_VISIBLE');
}
