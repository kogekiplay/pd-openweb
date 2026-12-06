import functionWrap from 'ming-ui/components/FunctionWrap';

export function searchRecordInDialog(props: Record<string, unknown>) {
  import('./SearchRelateRecords')
    .then(({ default: SearchRelateRecords }) => {
      functionWrap(SearchRelateRecords, props);
    })
    .catch(() => {
      alert(_l('加载失败，请稍后重试'), 2);
    });
}
