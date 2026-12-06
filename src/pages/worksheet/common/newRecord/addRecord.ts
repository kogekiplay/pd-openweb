import functionWrap from 'ming-ui/components/FunctionWrap';

export default function addRecord(props: Record<string, unknown>) {
  return import('./NewRecord')
    .then(({ default: NewRecord }) => {
      functionWrap(NewRecord, { ...props, closeFnName: 'hideNewRecord' });
    })
    .catch((error: unknown) => {
      console.error(error);
      alert(_l('加载失败，请稍后重试'), 2);
    });
}
