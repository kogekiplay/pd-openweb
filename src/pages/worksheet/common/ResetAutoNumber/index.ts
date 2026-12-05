import functionWrap from 'ming-ui/components/FunctionWrap';
import ResetAutoNumber from './ResetAutoNumber';

export default ResetAutoNumber;
export const openResetAutoNumber = (props: Parameters<typeof functionWrap>[1]) => functionWrap(ResetAutoNumber, { ...props, closeFnName: 'onHide' });
