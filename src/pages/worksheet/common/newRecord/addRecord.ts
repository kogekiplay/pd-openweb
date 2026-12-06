import functionWrap from 'ming-ui/components/FunctionWrap';

export default function addRecord(props: Record<string, unknown>) {
  import('./NewRecord').then(({ default: NewRecord }) => {
    functionWrap(NewRecord, { ...props, closeFnName: 'hideNewRecord' });
  });
}
