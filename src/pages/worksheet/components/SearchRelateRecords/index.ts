import functionWrap from 'ming-ui/components/FunctionWrap';

export function searchRecordInDialog(props: Record<string, unknown>) {
  import('./SearchRelateRecords').then(({ default: SearchRelateRecords }) => {
    functionWrap(SearchRelateRecords, props);
  });
}
