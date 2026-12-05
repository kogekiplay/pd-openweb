import functionWrap from 'ming-ui/components/FunctionWrap';
import WorkSheetTrash from './WorkSheetTrash';

export default WorkSheetTrash;

export const openWorkSheetTrash = (props: Parameters<typeof functionWrap>[1]) => functionWrap(WorkSheetTrash, { ...props, closeFnName: 'onCancel' });
