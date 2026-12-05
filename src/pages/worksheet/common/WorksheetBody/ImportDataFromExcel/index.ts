import functionWrap from 'ming-ui/components/FunctionWrap';
import ImportDataFromExcel from './ImportDataFromExcel';

export default ImportDataFromExcel;
export const importDataFromExcel = (props: Parameters<typeof functionWrap>[1]) =>
  functionWrap(ImportDataFromExcel, { ...props, closeFnName: 'hideImportDataFromExcel' });
