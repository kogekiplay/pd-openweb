import functionWrap from 'ming-ui/components/FunctionWrap';
import ExportSheet from './ExportSheet';

export default (props: Parameters<typeof functionWrap>[1]) => functionWrap(ExportSheet, { ...props });
