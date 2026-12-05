import functionWrap from 'ming-ui/components/FunctionWrap';
import ImportFileToChildTable from './ImportFileToChildTable';

export const importFileToChildTable = (props: Parameters<typeof functionWrap>[1]) => functionWrap(ImportFileToChildTable, props);
